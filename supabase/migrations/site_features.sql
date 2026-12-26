-- ============================================================================
-- Galerie photo, limite de personnes par jour, email de confirmation au client
-- et statistiques de visite.
-- À exécuter une fois dans Supabase > SQL Editor, après security_lockdown.sql.
-- Peut être ré-exécuté sans risque. Ne supprime et ne modifie aucune donnée.
-- L'email de confirmation utilise la configuration de email_notifications.sql.
-- ============================================================================
BEGIN;

DO $$
BEGIN
  IF to_regprocedure('public.is_admin()') IS NULL THEN
    RAISE EXCEPTION 'ARRÊT : exécutez d''abord security_lockdown.sql. Rien n''a été modifié.';
  END IF;
END $$;

CREATE SCHEMA IF NOT EXISTS private;
REVOKE ALL ON SCHEMA private FROM PUBLIC, anon, authenticated;

-- ─── 1. Galerie ──────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.gallery (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  image TEXT NOT NULL CHECK (image ~ '^https://'),
  caption TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL DEFAULT '',
  display_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.gallery ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Public read" ON public.gallery;
CREATE POLICY "Public read" ON public.gallery FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "Admins manage" ON public.gallery;
CREATE POLICY "Admins manage" ON public.gallery FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
REVOKE ALL ON public.gallery FROM anon, authenticated;
GRANT SELECT ON public.gallery TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.gallery TO authenticated;

-- ─── 2. Limite de personnes par jour ─────────────────────────────
-- Réglée dans l'admin (Options de réservation). Vide ou 0 : aucune limite.
-- Seules les réservations confirmées comptent : de fausses demandes ne peuvent
-- donc pas bloquer le calendrier. Les locations seules ne comptent pas.
CREATE OR REPLACE FUNCTION private.day_capacity() RETURNS INT
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT nullif(substring(content_value FROM '^\s*(\d{1,6})\s*$')::int, 0)
  FROM public.site_content WHERE key_name = 'max_people_per_day' LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION private.day_people(p_day DATE) RETURNS INT
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT coalesce(sum(group_size), 0)::int FROM public.reservations
  WHERE reservation_date::date = p_day AND status = 'confirmed'
    AND coalesce(booking_details->>'rental_only', '') <> 'true';
$$;

-- Places restantes des jours déjà entamés, sans aucune donnée sur les clients.
CREATE OR REPLACE FUNCTION public.days_left() RETURNS TABLE (day DATE, places INT)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT d.day, greatest(0, private.day_capacity() - private.day_people(d.day))
  FROM (SELECT DISTINCT reservation_date::date AS day FROM public.reservations
        WHERE status = 'confirmed' AND reservation_date::date BETWEEN current_date - 1 AND current_date + 730) d
  WHERE private.day_capacity() IS NOT NULL AND private.day_people(d.day) > 0;
$$;
REVOKE ALL ON FUNCTION public.days_left() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.days_left() TO anon, authenticated;

CREATE OR REPLACE FUNCTION private.guard_capacity() RETURNS TRIGGER
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  capacity INT := private.day_capacity();
BEGIN
  IF capacity IS NULL OR public.is_admin()
     OR nullif(current_setting('request.headers', true), '') IS NULL
     OR coalesce(NEW.booking_details->>'rental_only', '') = 'true' THEN
    RETURN NEW;
  END IF;
  IF private.day_people(NEW.reservation_date::date) + NEW.group_size > capacity THEN
    RAISE EXCEPTION 'day_full';
  END IF;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS guard_capacity ON public.reservations;
CREATE TRIGGER guard_capacity BEFORE INSERT ON public.reservations FOR EACH ROW EXECUTE FUNCTION private.guard_capacity();

-- ─── 3. Email au client quand sa réservation est confirmée ───────
-- Envoyé seulement après une confirmation dans l'admin : un robot ne peut donc
-- pas utiliser le formulaire pour écrire à des inconnus.
CREATE OR REPLACE FUNCTION private.confirm_email() RETURNS TRIGGER
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  settings RECORD;
  api_key TEXT;
  client TEXT := trim(coalesce(NEW.booking_details->>'email', ''));
  lang TEXT := CASE WHEN NEW.booking_details->>'lang' IN ('en', 'ar') THEN NEW.booking_details->>'lang' ELSE 'fr' END;
  phone TEXT;
  place TEXT;
  w TEXT[]; -- objet, titre, bonjour, texte, date, personnes, activité, adresse, téléphone, fin
  rows_html TEXT;
  label_css CONSTANT TEXT := 'padding:10px 0;color:#56637F;vertical-align:top;width:38%';
BEGIN
  IF client !~ '^[^@\s,;<>"]+@[^@\s,;<>"]+\.[^@\s,;<>"]+$' OR length(client) > 254 THEN RETURN NULL; END IF;
  SELECT * INTO settings FROM private.email_settings LIMIT 1;
  SELECT decrypted_secret INTO api_key FROM vault.decrypted_secrets WHERE name = 'brevo_api_key';
  IF settings.sender IS NULL OR api_key IS NULL THEN RETURN NULL; END IF;

  SELECT nullif(trim(content_value), '') INTO phone FROM public.site_content WHERE key_name = 'footer_phone';
  SELECT nullif(trim(content_value), '') INTO place FROM public.site_content WHERE key_name = 'footer_address';
  phone := coalesce(phone, '+216 56 501 005');
  place := coalesce(place, 'Avenue Jugurtha, Tunis, Tunisie');

  w := CASE lang
    WHEN 'en' THEN ARRAY['Your Yakoo Events booking is confirmed', 'Booking confirmed', 'Hello', 'Good news: your booking is confirmed. Here is a summary.',
      'Date', 'People', 'Booking', 'Address', 'Phone', 'Need to change something? Reply to this email or call us.']
    WHEN 'ar' THEN ARRAY['تم تأكيد حجزكم لدى Yakoo Events', 'تم تأكيد الحجز', 'مرحبا', 'يسعدنا إعلامكم بأن حجزكم مؤكد. إليكم الملخص.',
      'التاريخ', 'عدد الأشخاص', 'الحجز', 'العنوان', 'الهاتف', 'هل تريدون تغيير شيء ما؟ ردّوا على هذه الرسالة أو اتصلوا بنا.']
    ELSE ARRAY['Votre réservation Yakoo Events est confirmée', 'Réservation confirmée', 'Bonjour', 'Bonne nouvelle : votre réservation est confirmée. En voici le résumé.',
      'Date', 'Personnes', 'Réservation', 'Adresse', 'Téléphone', 'Un changement ? Répondez à cet email ou appelez-nous.']
  END;

  SELECT string_agg(format('<tr><td style="%s">%s</td><td style="padding:10px 0;font-weight:bold">%s</td></tr>', label_css, l, v), '' ORDER BY n)
    INTO rows_html
    FROM (VALUES
      (1, w[5], to_char(NEW.reservation_date, 'DD/MM/YYYY')),
      (2, w[6], CASE WHEN coalesce(NEW.booking_details->>'rental_only', '') = 'true' THEN NULL ELSE NEW.group_size::text END),
      (3, w[7], private.html(NEW.activity_name)),
      (4, w[8], private.html(place)),
      (5, w[9], '<span dir="ltr">' || private.html(phone) || '</span>')) AS x(n, l, v)
    WHERE coalesce(v, '') <> '';

  PERFORM net.http_post(
    url := 'https://api.brevo.com/v3/smtp/email',
    body := jsonb_build_object(
      'sender', jsonb_build_object('name', 'Yakoo Events', 'email', settings.sender),
      'to', jsonb_build_array(jsonb_build_object('email', client)),
      'replyTo', jsonb_build_object('email', settings.recipient),
      'subject', w[1],
      'htmlContent',
        '<!DOCTYPE html><html lang="' || lang || '" dir="' || CASE lang WHEN 'ar' THEN 'rtl' ELSE 'ltr' END || '"><body style="margin:0;padding:24px 12px;background:#F2F3F6;font-family:Arial,Helvetica,sans-serif;font-size:16px;line-height:1.6;color:#1B2A4A">'
        || '<div style="max-width:560px;margin:0 auto;background:#ffffff;border-radius:6px;overflow:hidden">'
        || '<div style="background:#F5A623;padding:24px"><div style="font-size:14px;font-weight:bold">YAKOO EVENTS</div>'
        || '<div style="font-size:26px;line-height:1.3;font-weight:bold">' || w[2] || '</div></div>'
        || '<div style="padding:20px 24px 24px"><p style="margin:0 0 6px">' || w[3] || ' ' || private.html(NEW.contact_name) || CASE lang WHEN 'ar' THEN '،' ELSE ',' END || '</p>'
        || '<p style="margin:0 0 14px">' || w[4] || '</p>'
        || '<table style="border-collapse:collapse;width:100%;font-size:16px">' || rows_html || '</table>'
        || '<p style="margin:18px 0 0">' || w[10] || '</p></div></div></body></html>'),
    headers := jsonb_build_object('Content-Type', 'application/json', 'Accept', 'application/json', 'api-key', api_key),
    timeout_milliseconds := 10000
  );
  RETURN NULL;
EXCEPTION WHEN OTHERS THEN
  -- Un problème d'email n'empêche jamais de confirmer une réservation
  RAISE WARNING 'Email client non envoyé : %', SQLERRM;
  RETURN NULL;
END;
$$;
DO $$
BEGIN
  IF to_regclass('private.email_settings') IS NULL THEN
    DROP FUNCTION private.confirm_email();
    RAISE WARNING 'Emails non configurés : exécutez email_notifications.sql, puis relancez ce script.';
  ELSE
    DROP TRIGGER IF EXISTS confirm_email ON public.reservations;
    CREATE TRIGGER confirm_email AFTER UPDATE OF status ON public.reservations
      FOR EACH ROW WHEN (NEW.status = 'confirmed' AND OLD.status IS DISTINCT FROM NEW.status)
      EXECUTE FUNCTION private.confirm_email();
  END IF;
END $$;

-- ─── 4. Statistiques de visite ───────────────────────────────────
-- Seulement des totaux par jour : ni cookie, ni adresse, ni profil de visiteur.
CREATE TABLE IF NOT EXISTS public.visit_stats (
  day DATE NOT NULL DEFAULT current_date,
  kind TEXT NOT NULL,
  label TEXT NOT NULL DEFAULT '',
  total INT NOT NULL DEFAULT 1,
  PRIMARY KEY (day, kind, label)
);
ALTER TABLE public.visit_stats ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Admins read" ON public.visit_stats;
CREATE POLICY "Admins read" ON public.visit_stats FOR SELECT TO authenticated USING (public.is_admin());
REVOKE ALL ON public.visit_stats FROM anon, authenticated;
GRANT SELECT ON public.visit_stats TO authenticated;

-- Seules des valeurs connues sont acceptées : personne ne peut remplir la table.
CREATE OR REPLACE FUNCTION public.track(p_kind TEXT, p_label TEXT DEFAULT '') RETURNS VOID
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  IF public.is_admin() THEN RETURN; END IF;
  p_label := left(coalesce(p_label, ''), 200);
  IF NOT (CASE p_kind
    WHEN 'visit' THEN p_label = ''
    WHEN 'lang' THEN p_label IN ('fr', 'en', 'ar')
    WHEN 'device' THEN p_label IN ('Téléphone', 'Ordinateur')
    WHEN 'source' THEN p_label IN ('Direct', 'Google', 'Facebook', 'Instagram', 'WhatsApp', 'TikTok', 'YouTube', 'Autre site')
    WHEN 'page' THEN p_label IN ('Accueil', 'Entreprises', 'Écoles', 'Pages légales')
    WHEN 'click' THEN p_label IN ('WhatsApp', 'Appel')
    WHEN 'activity' THEN EXISTS (SELECT 1 FROM public.activities WHERE title = p_label)
    WHEN 'pack' THEN EXISTS (SELECT 1 FROM public.packs WHERE upper(tier) = p_label)
    ELSE false
  END) THEN RETURN; END IF;
  INSERT INTO public.visit_stats AS s (day, kind, label) VALUES ((now() AT TIME ZONE 'Africa/Tunis')::date, p_kind, p_label)
    ON CONFLICT (day, kind, label) DO UPDATE SET total = s.total + 1;
END;
$$;
REVOKE ALL ON FUNCTION public.track(TEXT, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.track(TEXT, TEXT) TO anon, authenticated;

REVOKE ALL ON ALL FUNCTIONS IN SCHEMA private FROM PUBLIC, anon, authenticated;

COMMIT;

NOTIFY pgrst, 'reload schema';

SELECT 'Nouvelles fonctions installées' AS resultat,
  EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'confirm_email') AS email_client_actif;
