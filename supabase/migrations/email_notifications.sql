-- ============================================================================
-- Alerte email (Brevo) à chaque nouvelle réservation et à chaque message
-- À exécuter une fois dans Supabase > SQL Editor, après security_lockdown.sql.
-- Peut être ré-exécuté sans risque. Ne supprime et ne modifie aucune donnée.
--
-- Ce fichier est public : n'y écrivez JAMAIS la clé Brevo. Elle s'enregistre
-- ensuite, chiffrée dans Supabase Vault, avec private.configure_email(...).
-- Un problème d'email n'empêche jamais une réservation d'être enregistrée.
-- ============================================================================
CREATE EXTENSION IF NOT EXISTS pg_net;

BEGIN;

DO $$
BEGIN
  IF to_regprocedure('public.is_admin()') IS NULL THEN
    RAISE EXCEPTION 'ARRÊT : exécutez d''abord security_lockdown.sql. Rien n''a été modifié.';
  END IF;
END $$;

-- Schéma non exposé par l'API
CREATE SCHEMA IF NOT EXISTS private;
REVOKE ALL ON SCHEMA private FROM PUBLIC, anon, authenticated;

CREATE TABLE IF NOT EXISTS private.email_settings (
  id BOOLEAN PRIMARY KEY DEFAULT true CHECK (id),
  sender TEXT NOT NULL,
  recipient TEXT NOT NULL,
  site_url TEXT NOT NULL DEFAULT 'https://yakoo-event.vercel.app'
);

-- Enregistre la clé (chiffrée), l'expéditeur validé dans Brevo et le destinataire.
CREATE OR REPLACE FUNCTION private.configure_email(brevo_key TEXT, sender_email TEXT, recipient_email TEXT) RETURNS TEXT
LANGUAGE plpgsql SET search_path = '' AS $$
DECLARE
  secret_id UUID;
BEGIN
  brevo_key := trim(brevo_key);
  IF brevo_key NOT LIKE 'xkeysib-%' THEN
    RAISE EXCEPTION 'La clé API Brevo doit commencer par « xkeysib- » (une clé SMTP « xsmtpsib- » ne convient pas).';
  END IF;
  IF trim(sender_email) !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' OR trim(recipient_email) !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' THEN
    RAISE EXCEPTION 'Adresse email invalide.';
  END IF;
  SELECT id INTO secret_id FROM vault.decrypted_secrets WHERE name = 'brevo_api_key';
  IF secret_id IS NULL THEN
    PERFORM vault.create_secret(brevo_key, 'brevo_api_key', 'Alertes email du site');
  ELSE
    PERFORM vault.update_secret(secret_id, brevo_key);
  END IF;
  INSERT INTO private.email_settings (sender, recipient) VALUES (trim(sender_email), trim(recipient_email))
    ON CONFLICT (id) DO UPDATE SET sender = excluded.sender, recipient = excluded.recipient;
  RETURN 'Emails configurés';
END;
$$;

CREATE OR REPLACE FUNCTION private.html(value TEXT) RETURNS TEXT
LANGUAGE sql IMMUTABLE SET search_path = '' AS $$
  SELECT replace(replace(replace(replace(replace(coalesce(value, ''), '&', '&amp;'), '<', '&lt;'), '>', '&gt;'), '"', '&quot;'), E'\n', '<br>');
$$;

-- lines : [["Téléphone", "+216…"], …]   buttons : [["Appeler", "tel:…"], …]
CREATE OR REPLACE FUNCTION private.send_email(title TEXT, subject TEXT, lines JSONB, buttons JSONB, reply_to TEXT DEFAULT NULL) RETURNS BIGINT
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  settings private.email_settings;
  api_key TEXT;
  rows_html TEXT;
  buttons_html TEXT;
  payload JSONB;
BEGIN
  SELECT * INTO settings FROM private.email_settings LIMIT 1;
  SELECT decrypted_secret INTO api_key FROM vault.decrypted_secrets WHERE name = 'brevo_api_key';
  IF settings.recipient IS NULL OR api_key IS NULL THEN RETURN NULL; END IF;

  SELECT string_agg(format(
      '<tr><td style="padding:10px 16px 10px 0;color:#56637F;vertical-align:top;white-space:nowrap">%s</td><td style="padding:10px 0;font-weight:bold">%s</td></tr>',
      private.html(l->>0), private.html(l->>1)), '' ORDER BY n)
    INTO rows_html FROM jsonb_array_elements(lines) WITH ORDINALITY AS x(l, n) WHERE coalesce(l->>1, '') <> '';
  SELECT string_agg(format(
      '<a href="%s" style="display:inline-block;margin:0 8px 8px 0;padding:12px 20px;border-radius:4px;text-decoration:none;font-weight:bold;%s">%s</a>',
      private.html(b->>1),
      CASE WHEN n = 1 THEN 'background:#F5A623;color:#1B2A4A' ELSE 'background:#1B2A4A;color:#ffffff' END,
      private.html(b->>0)), '' ORDER BY n)
    INTO buttons_html FROM jsonb_array_elements(buttons) WITH ORDINALITY AS x(b, n);

  payload := jsonb_build_object(
    'sender', jsonb_build_object('name', 'Site Yakoo Events', 'email', settings.sender),
    'to', jsonb_build_array(jsonb_build_object('email', settings.recipient)),
    'subject', left(regexp_replace(subject, '\s+', ' ', 'g'), 180),
    'htmlContent',
      '<!DOCTYPE html><html lang="fr"><body style="margin:0;padding:24px 12px;background:#F2F3F6;font-family:Arial,Helvetica,sans-serif;font-size:16px;line-height:1.5;color:#1B2A4A">'
      || '<div style="max-width:560px;margin:0 auto;background:#ffffff;border-radius:6px;overflow:hidden">'
      || '<div style="background:#F5A623;padding:24px"><div style="font-size:14px;font-weight:bold">YAKOO EVENTS</div>'
      || '<div style="font-size:26px;line-height:1.2;font-weight:bold">' || private.html(title) || '</div></div>'
      || '<div style="padding:16px 24px 20px"><table style="border-collapse:collapse;width:100%;font-size:16px">' || coalesce(rows_html, '') || '</table>'
      || '<div style="padding-top:16px">' || coalesce(buttons_html, '') || '</div></div></div></body></html>'
  );
  IF reply_to ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' THEN
    payload := payload || jsonb_build_object('replyTo', jsonb_build_object('email', reply_to));
  END IF;

  -- Envoi en arrière-plan, après l'enregistrement : le client n'attend pas
  RETURN net.http_post(
    url := 'https://api.brevo.com/v3/smtp/email',
    body := payload,
    headers := jsonb_build_object('Content-Type', 'application/json', 'Accept', 'application/json', 'api-key', api_key),
    timeout_milliseconds := 10000
  );
END;
$$;

CREATE OR REPLACE FUNCTION private.notify_email() RETURNS TRIGGER
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  site TEXT;
  digits TEXT;
BEGIN
  -- Rien à signaler quand un administrateur ajoute lui-même une réservation
  IF public.is_admin() THEN RETURN NULL; END IF;
  SELECT site_url INTO site FROM private.email_settings LIMIT 1;

  IF TG_TABLE_NAME = 'reservations' THEN
    digits := regexp_replace(coalesce(NEW.contact_phone, ''), '\D', '', 'g');
    PERFORM private.send_email(
      'Nouvelle réservation',
      format('Réservation : %s, %s pers., %s', NEW.contact_name, NEW.group_size, to_char(NEW.reservation_date, 'DD/MM/YYYY')),
      jsonb_build_array(
        jsonb_build_array('Client', NEW.contact_name),
        jsonb_build_array('Téléphone', NEW.contact_phone),
        jsonb_build_array('Activité', NEW.activity_name),
        jsonb_build_array('Date', to_char(NEW.reservation_date, 'DD/MM/YYYY')),
        jsonb_build_array('Personnes', NEW.group_size),
        jsonb_build_array('Détails', NEW.notes)),
      jsonb_build_array(
        jsonb_build_array('Ouvrir la réservation', site || '/benyaacoub/reservations/' || NEW.id),
        jsonb_build_array('Appeler', 'tel:' || CASE WHEN length(digits) = 8 THEN '+216' ELSE '+' END || regexp_replace(digits, '^00', '')),
        jsonb_build_array('WhatsApp', 'https://wa.me/' || CASE WHEN length(digits) = 8 THEN '216' ELSE '' END || regexp_replace(digits, '^00', ''))));
  ELSE
    PERFORM private.send_email(
      'Nouveau message',
      format('Message de %s', NEW.full_name),
      jsonb_build_array(
        jsonb_build_array('Nom', NEW.full_name),
        jsonb_build_array('Email', NEW.email),
        jsonb_build_array('Message', NEW.message)),
      jsonb_build_array(jsonb_build_array('Ouvrir les messages', site || '/benyaacoub/messages')),
      NEW.email);
  END IF;
  RETURN NULL;
EXCEPTION WHEN OTHERS THEN
  RAISE WARNING 'Alerte email non envoyée : %', SQLERRM;
  RETURN NULL;
END;
$$;

-- Envoie un email d'essai : SELECT private.test_email();
CREATE OR REPLACE FUNCTION private.test_email() RETURNS TEXT
LANGUAGE plpgsql SET search_path = '' AS $$
BEGIN
  IF private.send_email('Test réussi', 'Test des alertes du site',
      '[["Résultat", "Vous recevrez un email comme celui-ci à chaque réservation et à chaque message."]]'::jsonb,
      jsonb_build_array(jsonb_build_array('Ouvrir l''administration', (SELECT site_url FROM private.email_settings LIMIT 1) || '/benyaacoub'))) IS NULL THEN
    RETURN 'Pas encore configuré : lancez d''abord private.configure_email(...)';
  END IF;
  RETURN 'Email envoyé à Brevo. Attendez 10 secondes, puis : SELECT * FROM private.email_status;';
END;
$$;

-- Réponses de Brevo, gardées environ 6 heures par Supabase. 201 = accepté.
CREATE OR REPLACE VIEW private.email_status AS
  SELECT created AS date, status_code AS code,
    CASE
      WHEN status_code BETWEEN 200 AND 299 THEN 'Accepté par Brevo'
      WHEN status_code = 401 THEN 'Refusé : clé fausse, ou adresse IP bloquée dans Brevo'
      WHEN status_code IS NULL THEN 'Pas de réponse de Brevo'
      ELSE 'Refusé par Brevo'
    END AS resultat,
    coalesce(error_msg, content) AS details
  FROM net._http_response ORDER BY created DESC LIMIT 20;

REVOKE ALL ON ALL FUNCTIONS IN SCHEMA private FROM PUBLIC, anon, authenticated;
REVOKE ALL ON ALL TABLES IN SCHEMA private FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS notify_email ON public.reservations;
CREATE TRIGGER notify_email AFTER INSERT ON public.reservations FOR EACH ROW EXECUTE FUNCTION private.notify_email();
DROP TRIGGER IF EXISTS notify_email ON public.contacts;
CREATE TRIGGER notify_email AFTER INSERT ON public.contacts FOR EACH ROW EXECUTE FUNCTION private.notify_email();

COMMIT;

SELECT 'Alertes email installées' AS resultat, count(*) AS formulaires FROM pg_trigger WHERE tgname = 'notify_email';
