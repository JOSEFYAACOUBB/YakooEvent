-- ============================================================================
-- Protection anti-spam des formulaires publics (réservations, contact, avis)
-- À exécuter une fois dans Supabase > SQL Editor, après security_lockdown.sql.
-- Peut être ré-exécuté sans risque. Ne supprime et ne modifie aucune donnée.
--
-- Un robot peut écrire à la base sans passer par le site : les limites sont donc
-- appliquées ici. Les administrateurs connectés ne sont pas concernés.
-- ============================================================================
BEGIN;

DO $$
BEGIN
  IF to_regprocedure('public.is_admin()') IS NULL THEN
    RAISE EXCEPTION 'ARRÊT : exécutez d''abord security_lockdown.sql. Rien n''a été modifié.';
  END IF;
END $$;

-- Schéma non exposé par l'API : personne ne peut lire ce journal depuis le site.
CREATE SCHEMA IF NOT EXISTS private;
REVOKE ALL ON SCHEMA private FROM PUBLIC, anon, authenticated;

CREATE TABLE IF NOT EXISTS private.form_salt (value TEXT NOT NULL);
INSERT INTO private.form_salt SELECT gen_random_uuid()::text WHERE NOT EXISTS (SELECT 1 FROM private.form_salt);

-- Adresses de connexion hachées, effacées après 24 heures.
CREATE TABLE IF NOT EXISTS private.form_log (
  form TEXT NOT NULL,
  sender TEXT NOT NULL,
  sent_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS form_log_lookup ON private.form_log (form, sender, sent_at);
CREATE INDEX IF NOT EXISTS form_log_age ON private.form_log (sent_at);

-- Refuse au-delà de p_hour envois par heure ou p_day par jour pour un même expéditeur.
CREATE OR REPLACE FUNCTION private.check_rate(p_form TEXT, p_sender TEXT, p_hour INT, p_day INT) RETURNS VOID
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  who TEXT;
  last_hour INT;
  last_day INT;
BEGIN
  SELECT md5(value || p_sender) INTO who FROM private.form_salt LIMIT 1;
  -- Des envois simultanés passent l'un après l'autre
  PERFORM pg_advisory_xact_lock(hashtext(p_form || who));
  SELECT count(*) FILTER (WHERE sent_at > now() - interval '1 hour'), count(*)
    INTO last_hour, last_day
    FROM private.form_log
    WHERE form = p_form AND sender = who AND sent_at > now() - interval '1 day';
  IF last_hour >= p_hour OR last_day >= p_day THEN
    RAISE EXCEPTION 'spam_limit';
  END IF;
  INSERT INTO private.form_log (form, sender) VALUES (p_form, who);
END;
$$;

CREATE OR REPLACE FUNCTION private.guard_form() RETURNS TRIGGER
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  link CONSTANT TEXT := '(https?://|www\.)';
  headers JSONB := nullif(current_setting('request.headers', true), '')::jsonb;
  address TEXT;
  ip INET;
  digits TEXT;
BEGIN
  -- Requête venant du tableau de bord Supabase, ou administrateur connecté
  IF headers IS NULL OR public.is_admin() THEN RETURN NEW; END IF;

  address := trim(coalesce(headers->>'cf-connecting-ip', split_part(headers->>'x-forwarded-for', ',', 1)));
  BEGIN
    ip := nullif(address, '')::inet;
    -- En IPv6, un seul abonné dispose de tout un bloc /64
    IF family(ip) = 6 THEN ip := network(set_masklen(ip, 64)); END IF;
  EXCEPTION WHEN OTHERS THEN ip := NULL;
  END;

  IF TG_TABLE_NAME = 'reservations' THEN
    digits := regexp_replace(coalesce(NEW.contact_phone, ''), '\D', '', 'g');
    IF length(digits) NOT BETWEEN 8 AND 15 THEN RAISE EXCEPTION 'spam_phone'; END IF;
    IF NEW.contact_name ~* link OR regexp_count(coalesce(NEW.notes, ''), link, 1, 'i') > 2 THEN
      RAISE EXCEPTION 'spam_links';
    END IF;
    PERFORM pg_advisory_xact_lock(hashtext('reservation' || right(digits, 8)));
    IF EXISTS (
      SELECT 1 FROM public.reservations r
      WHERE r.created_at > now() - interval '1 day'
        AND right(regexp_replace(coalesce(r.contact_phone, ''), '\D', '', 'g'), 8) = right(digits, 8)
        AND r.activity_name IS NOT DISTINCT FROM NEW.activity_name
        AND r.reservation_date IS NOT DISTINCT FROM NEW.reservation_date
        AND r.group_size IS NOT DISTINCT FROM NEW.group_size
        AND r.notes IS NOT DISTINCT FROM NEW.notes
    ) THEN RAISE EXCEPTION 'spam_duplicate'; END IF;
    PERFORM private.check_rate('reservations_phone', right(digits, 8), 5, 10);
    -- Limite large : plusieurs clients d'un même opérateur mobile partagent une adresse
    IF ip IS NOT NULL THEN PERFORM private.check_rate('reservations', host(ip), 10, 40); END IF;

  ELSIF TG_TABLE_NAME = 'contacts' THEN
    IF NEW.full_name ~* link OR regexp_count(NEW.message, link, 1, 'i') > 2 THEN
      RAISE EXCEPTION 'spam_links';
    END IF;
    PERFORM pg_advisory_xact_lock(hashtext('contact' || lower(NEW.email)));
    IF EXISTS (
      SELECT 1 FROM public.contacts c
      WHERE c.created_at > now() - interval '1 day' AND lower(c.email) = lower(NEW.email) AND c.message = NEW.message
    ) THEN RAISE EXCEPTION 'spam_duplicate'; END IF;
    PERFORM private.check_rate('contacts_email', lower(NEW.email), 5, 10);
    IF ip IS NOT NULL THEN PERFORM private.check_rate('contacts', host(ip), 10, 40); END IF;

  ELSIF TG_TABLE_NAME = 'reviews' THEN
    IF NEW.name ~* link OR NEW.review ~* link THEN RAISE EXCEPTION 'spam_links'; END IF;
    IF EXISTS (SELECT 1 FROM public.reviews v WHERE v.review = NEW.review) THEN
      RAISE EXCEPTION 'spam_duplicate';
    END IF;
    IF ip IS NOT NULL THEN PERFORM private.check_rate('reviews', host(ip), 5, 15); END IF;
  END IF;

  DELETE FROM private.form_log WHERE sent_at < now() - interval '1 day';
  RETURN NEW;
END;
$$;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA private FROM PUBLIC, anon, authenticated;
REVOKE ALL ON ALL TABLES IN SCHEMA private FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS guard_form ON public.reservations;
CREATE TRIGGER guard_form BEFORE INSERT ON public.reservations FOR EACH ROW EXECUTE FUNCTION private.guard_form();
DROP TRIGGER IF EXISTS guard_form ON public.contacts;
CREATE TRIGGER guard_form BEFORE INSERT ON public.contacts FOR EACH ROW EXECUTE FUNCTION private.guard_form();
DROP TRIGGER IF EXISTS guard_form ON public.reviews;
CREATE TRIGGER guard_form BEFORE INSERT ON public.reviews FOR EACH ROW EXECUTE FUNCTION private.guard_form();

COMMIT;

SELECT 'Protection anti-spam active' AS resultat, count(*) AS formulaires_proteges
FROM pg_trigger WHERE tgname = 'guard_form';
