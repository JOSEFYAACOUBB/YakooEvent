-- ================================================================
-- YAKOO EVENTS — SÉCURISATION DE LA BASE
-- À exécuter dans : Supabase → SQL Editor → New query
--
-- À exécuter EN DERNIER, après schema.sql et les autres migrations.
-- Peut être relancé sans risque. Tout est dans une transaction : si une
-- étape échoue, rien n'est modifié. Aucune donnée n'est supprimée.
--
-- AVANT : votre compte doit exister dans Authentication → Users (email
-- confirmé) et dans admin_users, statut 'Actif', rôle 'Super Admin'.
-- Sinon le script s'arrête, pour ne pas vous bloquer hors de l'admin.
-- ================================================================

BEGIN;

-- ─── 1. Un seul système d'administrateurs : admin_users ──────────
-- Le lien se fait par identifiant de compte (user_id), pas par email.
ALTER TABLE public.admin_users
  ADD COLUMN IF NOT EXISTS user_id UUID UNIQUE REFERENCES auth.users(id) ON DELETE SET NULL;

UPDATE public.admin_users a
SET user_id = u.id
FROM auth.users u
WHERE a.user_id IS NULL
  AND lower(u.email) = lower(a.email)
  AND u.email_confirmed_at IS NOT NULL;

-- Ajouter ou modifier un admin le relie à son compte, s'il existe déjà.
CREATE OR REPLACE FUNCTION public.link_admin_user() RETURNS TRIGGER
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  SELECT u.id INTO NEW.user_id
  FROM auth.users u
  WHERE lower(u.email) = lower(NEW.email) AND u.email_confirmed_at IS NOT NULL
  LIMIT 1;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.link_admin_user() FROM PUBLIC;

DROP TRIGGER IF EXISTS link_admin_user ON public.admin_users;
CREATE TRIGGER link_admin_user BEFORE INSERT OR UPDATE OF email ON public.admin_users
  FOR EACH ROW EXECUTE FUNCTION public.link_admin_user();

CREATE OR REPLACE FUNCTION public.is_admin() RETURNS BOOLEAN
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.admin_users
    WHERE user_id = auth.uid() AND status = 'Actif' AND role IN ('Super Admin', 'Admin')
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.is_super_admin() RETURNS BOOLEAN
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.admin_users
    WHERE user_id = auth.uid() AND status = 'Actif' AND role = 'Super Admin'
  );
END;
$$;
GRANT EXECUTE ON FUNCTION public.is_admin(), public.is_super_admin() TO anon, authenticated;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM public.admin_users
    WHERE user_id IS NOT NULL AND status = 'Actif' AND role = 'Super Admin'
  ) THEN
    RAISE EXCEPTION 'ARRÊT : aucun Super Admin actif relié à un compte. Créez votre compte dans Authentication > Users, puis ajoutez le même email dans admin_users (role ''Super Admin'', status ''Actif''), et relancez. Rien n''a été modifié.';
  END IF;
END $$;

-- ─── 2. Réservations : colonnes utilisées par le site ────────────
ALTER TABLE public.reservations
  ADD COLUMN IF NOT EXISTS contact_name    TEXT,
  ADD COLUMN IF NOT EXISTS contact_phone   TEXT,
  ADD COLUMN IF NOT EXISTS activity_name   TEXT,
  ADD COLUMN IF NOT EXISTS booking_details JSONB,
  ADD COLUMN IF NOT EXISTS internal_note   TEXT;
ALTER TABLE public.reservations ALTER COLUMN user_id DROP NOT NULL; -- visiteurs sans compte

-- ─── 3. Supprimer toutes les anciennes règles d'accès ────────────
-- Les règles s'additionnent : une seule règle ouverte oubliée suffirait
-- à laisser la table ouverte. On repart donc de zéro sur ces tables.
DO $$
DECLARE
  t TEXT;
  p RECORD;
  all_tables TEXT[] := ARRAY[
    'profiles','site_content','statistics','about_pillars','activities','packs',
    'reservations','contacts','reviews','transactions','materiels',
    'materiel_assignments','events','admin_users','booking_options','faq',
    'sponsors','tasks','support_tickets','loyalty_clients','services',
    'admin_contacts','social_settings'];
  public_read TEXT[] := ARRAY[
    'site_content','statistics','about_pillars','activities','packs',
    'booking_options','faq','sponsors','services'];
BEGIN
  FOREACH t IN ARRAY all_tables LOOP
    CONTINUE WHEN to_regclass('public.' || t) IS NULL;
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
    FOR p IN SELECT policyname FROM pg_policies WHERE schemaname = 'public' AND tablename = t LOOP
      EXECUTE format('DROP POLICY %I ON public.%I', p.policyname, t);
    END LOOP;
    -- Par défaut : réservé aux administrateurs.
    IF t NOT IN ('profiles', 'admin_users') THEN
      EXECUTE format('CREATE POLICY "Admins manage" ON public.%I FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin())', t);
    END IF;
    -- Contenu affiché sur le site : lecture publique.
    IF t = ANY (public_read) THEN
      EXECUTE format('CREATE POLICY "Public read" ON public.%I FOR SELECT TO anon, authenticated USING (true)', t);
    END IF;
  END LOOP;
END $$;

-- ─── 4. Règles particulières ─────────────────────────────────────
-- Admins : visibles par les admins, modifiables par le Super Admin.
CREATE POLICY "Admins read" ON public.admin_users
  FOR SELECT TO authenticated USING (public.is_admin());
CREATE POLICY "Super admins manage" ON public.admin_users
  FOR ALL TO authenticated USING (public.is_super_admin()) WITH CHECK (public.is_super_admin());

-- Profils : chacun le sien, et jamais la colonne "role".
CREATE POLICY "Own profile read" ON public.profiles
  FOR SELECT TO authenticated USING (auth.uid() = id OR public.is_admin());
CREATE POLICY "Own profile update" ON public.profiles
  FOR UPDATE TO authenticated USING (auth.uid() = id) WITH CHECK (auth.uid() = id);
REVOKE INSERT, UPDATE ON public.profiles FROM anon, authenticated;
GRANT UPDATE (full_name, phone, avatar_url) ON public.profiles TO authenticated;

-- Réservations : un visiteur peut en envoyer une, pas lire celles des autres.
CREATE POLICY "Visitors create" ON public.reservations
  FOR INSERT TO anon, authenticated WITH CHECK (
    status = 'pending'
    AND user_id IS NULL
    AND internal_note IS NULL
    AND reservation_date >= current_date - 1
    AND group_size BETWEEN 1 AND 10000
    AND length(trim(coalesce(contact_name, '')))  BETWEEN 1 AND 200
    AND length(trim(coalesce(contact_phone, ''))) BETWEEN 6 AND 40
    AND length(coalesce(activity_name, '')) <= 2000
    AND length(coalesce(notes, '')) <= 10000
    AND length(coalesce(booking_details::text, '')) <= 20000
  );

-- Messages du formulaire de contact.
CREATE POLICY "Visitors create" ON public.contacts
  FOR INSERT TO anon, authenticated WITH CHECK (
    status = 'unread'
    AND length(trim(full_name)) BETWEEN 1 AND 200
    AND length(email) BETWEEN 3 AND 320
    AND length(trim(message)) BETWEEN 1 AND 5000
  );

-- Avis : seuls les avis publiés sont visibles ; un nouvel avis attend validation.
CREATE POLICY "Published read" ON public.reviews
  FOR SELECT TO anon, authenticated USING (status = 'Publié');
CREATE POLICY "Visitors create" ON public.reviews
  FOR INSERT TO anon, authenticated WITH CHECK (
    status = 'En attente'
    AND length(trim(name)) BETWEEN 1 AND 200
    AND length(coalesce(job, '')) <= 200
    AND length(trim(review)) BETWEEN 20 AND 5000
  );

-- Matériel : visible sur le site, sauf le prix d'achat.
CREATE POLICY "Public read" ON public.materiels FOR SELECT TO anon USING (true);
REVOKE SELECT ON public.materiels FROM anon;
GRANT SELECT (id, name, category, image, description, total_qty, available_qty,
              rental_price_per_day, condition, serial_number, purchase_date, location)
  ON public.materiels TO anon;

-- ─── 5. Stockage Supabase : plus aucun envoi (photos sur Cloudinary) ─
-- Les photos déjà en ligne restent visibles.
DO $$
DECLARE p RECORD;
BEGIN
  IF to_regclass('storage.objects') IS NULL THEN RETURN; END IF;
  FOR p IN
    SELECT policyname FROM pg_policies
    WHERE schemaname = 'storage' AND tablename = 'objects' AND cmd <> 'SELECT'
      AND (coalesce(qual, '') || coalesce(with_check, '')) ~ '''(images|materiels)'''
  LOOP
    EXECUTE format('DROP POLICY %I ON storage.objects', p.policyname);
  END LOOP;
EXCEPTION WHEN insufficient_privilege THEN
  RAISE WARNING 'Règles de stockage non modifiées : supprimez à la main INSERT/UPDATE/DELETE dans Storage > Policies.';
END $$;

COMMIT;

-- ─── Vérification : qui a accès à l'admin ? ──────────────────────
-- Suspendez toute personne que vous ne reconnaissez pas.
SELECT name, email, role, status, (user_id IS NOT NULL) AS compte_relie
FROM public.admin_users ORDER BY role, name;
