-- ============================================================================
-- Nouveau style des emails : alerte pour vous, confirmation pour le client
-- À exécuter dans Supabase > SQL Editor, après email_notifications.sql et
-- site_features.sql. Peut être ré-exécuté sans risque. Ne touche à aucune donnée
-- et garde votre clé Brevo. Si vous relancez un des deux autres scripts plus
-- tard, relancez aussi celui-ci : sinon l'ancien style revient.
-- ============================================================================
BEGIN;

DO $$
BEGIN
  IF to_regclass('private.email_settings') IS NULL THEN
    RAISE EXCEPTION 'ARRÊT : exécutez d''abord email_notifications.sql. Rien n''a été modifié.';
  END IF;
END $$;

-- « samedi 12 juin 2027 », dans la langue du client
CREATE OR REPLACE FUNCTION private.long_date(day DATE, lang TEXT) RETURNS TEXT
LANGUAGE sql IMMUTABLE SET search_path = '' AS $$
  SELECT CASE lang
    WHEN 'en' THEN (ARRAY['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'])[extract(dow FROM day)::int + 1]
      || ' ' || extract(day FROM day) || ' ' || (ARRAY['January','February','March','April','May','June','July','August','September','October','November','December'])[extract(month FROM day)::int]
    WHEN 'ar' THEN (ARRAY['الأحد','الاثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'])[extract(dow FROM day)::int + 1]
      || ' ' || extract(day FROM day) || ' ' || (ARRAY['جانفي','فيفري','مارس','أفريل','ماي','جوان','جويلية','أوت','سبتمبر','أكتوبر','نوفمبر','ديسمبر'])[extract(month FROM day)::int]
    ELSE (ARRAY['dimanche','lundi','mardi','mercredi','jeudi','vendredi','samedi'])[extract(dow FROM day)::int + 1]
      || ' ' || CASE extract(day FROM day) WHEN 1 THEN '1er' ELSE extract(day FROM day)::text END || ' ' || (ARRAY['janvier','février','mars','avril','mai','juin','juillet','août','septembre','octobre','novembre','décembre'])[extract(month FROM day)::int]
  END || ' ' || extract(year FROM day);
$$;

-- Numéro sans espaces, prêt pour « tel: » (avec +) et WhatsApp (sans +)
CREATE OR REPLACE FUNCTION private.phone_digits(phone TEXT) RETURNS TEXT
LANGUAGE sql IMMUTABLE SET search_path = '' AS $$
  SELECT CASE WHEN length(d) = 8 THEN '216' || d ELSE regexp_replace(d, '^00', '') END
  FROM (SELECT regexp_replace(coalesce(phone, ''), '\D', '', 'g') AS d) AS x;
$$;

-- Page commune aux deux emails.
-- lines : [["Date", "samedi 12 juin", "big"], ["Téléphone", "+216…"], …]   « big » : affiché en grand, en haut
-- buttons : [["Appeler", "tel:…"], …]   title, intro, footer : texte simple, protégé ici
CREATE OR REPLACE FUNCTION private.email_page(lang TEXT, title TEXT, intro TEXT, lines JSONB, buttons JSONB, footer TEXT) RETURNS TEXT
LANGUAGE plpgsql STABLE SET search_path = '' AS $$
DECLARE
  site TEXT := (SELECT site_url FROM private.email_settings LIMIT 1);
  rtl BOOLEAN := lang = 'ar';
  side TEXT := CASE WHEN lang = 'ar' THEN 'right' ELSE 'left' END;
  body_font TEXT := CASE WHEN lang = 'ar' THEN '''Yakoo Arabe'',''Yakoo Texte'',Tahoma,Arial,sans-serif' ELSE '''Yakoo Texte'',''Yakoo Arabe'',Arial,Helvetica,sans-serif' END;
  title_font TEXT := CASE WHEN lang = 'ar' THEN 'Tahoma,Arial,sans-serif' ELSE 'Tanker,Impact,''Arial Narrow'',Arial,sans-serif' END;
  -- Gmail et Outlook ignorent les polices : les titres connus sont des images, dans la police du site
  title_image TEXT;
  title_width INT;
  big_html TEXT;
  rows_html TEXT;
  buttons_html TEXT;
BEGIN
  SELECT x.file, x.width INTO title_image, title_width FROM (VALUES
    ('Nouvelle réservation', 'reservation', 346),
    ('Nouveau message', 'message', 281),
    ('Test réussi', 'test', 180),
    ('À très bientôt !', 'fr', 242),
    ('See you soon!', 'en', 214),
    ('إلى اللقاء قريبا!', 'ar', 256)) AS x(title, file, width) WHERE x.title = email_page.title;

  SELECT string_agg(format(
      '<tr><td style="padding:16px 22px;text-align:%s;%s"><div style="font-size:14px;color:#6B4A0A">%s</div><div style="font-size:24px;line-height:1.3;font-weight:bold;color:#1B2A4A">%s</div></td></tr>',
      side, CASE WHEN rank > 1 THEN 'border-top:1px solid #F3CE8B' ELSE '' END, private.html(l->>0), private.html(l->>1)), '' ORDER BY rank)
    INTO big_html
    FROM (SELECT l, row_number() OVER (ORDER BY n) AS rank FROM jsonb_array_elements(lines) WITH ORDINALITY AS x(l, n) WHERE coalesce(l->>1, '') <> '' AND l->>2 = 'big') AS b;
  SELECT string_agg(format(
      '<tr><td style="padding:12px 0;border-bottom:1px solid #E4E7EE;text-align:%s"><div style="font-size:14px;color:#56637F">%s</div><div style="font-weight:bold;word-break:break-word">%s</div></td></tr>',
      side, private.html(l->>0), private.html(l->>1)), '' ORDER BY n)
    INTO rows_html FROM jsonb_array_elements(lines) WITH ORDINALITY AS x(l, n) WHERE coalesce(l->>1, '') <> '' AND l->>2 IS DISTINCT FROM 'big';
  SELECT string_agg(format(
      '<a href="%s" style="display:inline-block;margin:0 0 10px;margin-%s:10px;padding:14px 22px;border-radius:4px;text-decoration:none;font-weight:bold;%s">%s</a>',
      private.html(b->>1), CASE WHEN rtl THEN 'left' ELSE 'right' END,
      CASE WHEN n = 1 THEN 'background:#F5A623;color:#1B2A4A' ELSE 'background:#1B2A4A;color:#ffffff' END,
      private.html(b->>0)), '' ORDER BY n)
    INTO buttons_html FROM jsonb_array_elements(buttons) WITH ORDINALITY AS x(b, n);

  RETURN '<!DOCTYPE html><html lang="' || lang || '" dir="' || CASE WHEN rtl THEN 'rtl' ELSE 'ltr' END || '"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'
    || '<style>@font-face{font-family:"Yakoo Texte";font-weight:200 800;src:url("' || site || '/email/texte.woff2") format("woff2")}'
    || '@font-face{font-family:"Yakoo Arabe";font-weight:400;src:url("' || site || '/email/arabe-400.woff2") format("woff2");unicode-range:U+0600-06FF}'
    || '@font-face{font-family:"Yakoo Arabe";font-weight:700;src:url("' || site || '/email/arabe-700.woff2") format("woff2");unicode-range:U+0600-06FF}</style>'
    || '<!--[if mso]><style>*{font-family:Arial,sans-serif !important}</style><![endif]--></head>'
    || '<body style="margin:0;padding:0;background:#EEF0F5">'
    || '<div style="display:none;max-height:0;overflow:hidden">' || private.html(intro) || '</div>'
    || '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#EEF0F5"><tr><td align="center" style="padding:20px 10px">'
    || '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" dir="' || CASE WHEN rtl THEN 'rtl' ELSE 'ltr' END || '" style="max-width:600px;background:#ffffff;font-family:' || body_font || ';font-size:16px;line-height:1.55;color:#1B2A4A">'
    || '<tr><td style="background:#1B2A4A;color:#ffffff;font-size:22px;font-weight:bold"><img src="' || private.html(site) || '/email/tete.jpg" width="600" alt="Yakoo Events" style="display:block;width:100%;height:auto;border:0"></td></tr>'
    || '<tr><td style="background:#1B2A4A;padding:10px 26px 28px;text-align:' || side || '">'
    || '<h1 style="margin:0;font-family:' || title_font || ';font-size:38px;line-height:1.15;font-weight:' || CASE WHEN rtl THEN 'bold' ELSE 'normal' END || ';color:#ffffff">' || CASE WHEN title_image IS NULL THEN private.html(title) ELSE
      '<img src="' || private.html(site) || '/email/titre-' || title_image || '.png" width="' || title_width || '" alt="' || private.html(title) || '" style="display:block;width:' || title_width || 'px;max-width:100%;height:auto;border:0">' END || '</h1>'
    || CASE WHEN coalesce(intro, '') = '' THEN '' ELSE '<p style="margin:12px 0 0;color:#D5DBE8">' || private.html(intro) || '</p>' END || '</td></tr>'
    || '<tr><td style="padding:26px">'
    || CASE WHEN big_html IS NULL THEN '' ELSE '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#FFF1D6;border-' || side || ':6px solid #F5A623;margin-bottom:14px">' || big_html || '</table>' END
    || '<table role="presentation" width="100%" cellpadding="0" cellspacing="0">' || coalesce(rows_html, '') || '</table>'
    || '<div style="padding-top:24px;text-align:' || side || '">' || coalesce(buttons_html, '') || '</div></td></tr>'
    || '<tr><td style="background:#142039;color:#C9D0DF;padding:20px 26px;font-size:14px;text-align:' || side || '">' || private.html(footer) || '</td></tr>'
    || '</table></td></tr></table></body></html>';
END;
$$;

-- ─── 1. Email pour vous ──────────────────────────────────────────
CREATE OR REPLACE FUNCTION private.send_email(title TEXT, subject TEXT, lines JSONB, buttons JSONB, reply_to TEXT DEFAULT NULL) RETURNS BIGINT
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  settings private.email_settings;
  api_key TEXT;
  payload JSONB;
BEGIN
  SELECT * INTO settings FROM private.email_settings LIMIT 1;
  SELECT decrypted_secret INTO api_key FROM vault.decrypted_secrets WHERE name = 'brevo_api_key';
  IF settings.recipient IS NULL OR api_key IS NULL THEN RETURN NULL; END IF;

  payload := jsonb_build_object(
    'sender', jsonb_build_object('name', 'Site Yakoo Events', 'email', settings.sender),
    'to', jsonb_build_array(jsonb_build_object('email', settings.recipient)),
    'subject', left(regexp_replace(subject, '\s+', ' ', 'g'), 180),
    'htmlContent', private.email_page('fr', title, NULL, lines, buttons, 'Alerte envoyée par votre site Yakoo Events.'));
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
    digits := private.phone_digits(NEW.contact_phone);
    PERFORM private.send_email(
      'Nouvelle réservation',
      format('Réservation : %s, %s pers., %s', NEW.contact_name, NEW.group_size, to_char(NEW.reservation_date, 'DD/MM/YYYY')),
      jsonb_build_array(
        jsonb_build_array('Date', private.long_date(NEW.reservation_date::date, 'fr'), 'big'),
        jsonb_build_array('Personnes', NEW.group_size::text, 'big'),
        jsonb_build_array('Client', NEW.contact_name),
        jsonb_build_array('Téléphone', NEW.contact_phone),
        jsonb_build_array('Email', CASE WHEN jsonb_typeof(NEW.booking_details->'email') = 'string' THEN NEW.booking_details->>'email' END),
        jsonb_build_array('Activité', NEW.activity_name),
        jsonb_build_array('Détails', replace(regexp_replace(NEW.notes, '^Détails : ', ''), ' · ', E'\n'))),
      jsonb_build_array(
        jsonb_build_array('Ouvrir la réservation', site || '/benyaacoub/reservations/' || NEW.id),
        jsonb_build_array('Appeler', 'tel:+' || digits),
        jsonb_build_array('WhatsApp', 'https://wa.me/' || digits)));
  ELSE
    PERFORM private.send_email(
      'Nouveau message',
      format('Message de %s', NEW.full_name),
      jsonb_build_array(
        jsonb_build_array('De', NEW.full_name, 'big'),
        jsonb_build_array('Email', NEW.email),
        jsonb_build_array('Message', NEW.message)),
      jsonb_build_array(
        jsonb_build_array('Répondre', 'mailto:' || NEW.email),
        jsonb_build_array('Ouvrir les messages', site || '/benyaacoub/messages')),
      NEW.email);
  END IF;
  RETURN NULL;
EXCEPTION WHEN OTHERS THEN
  RAISE WARNING 'Alerte email non envoyée : %', SQLERRM;
  RETURN NULL;
END;
$$;

-- ─── 2. Email au client quand sa réservation est confirmée ───────
CREATE OR REPLACE FUNCTION private.confirm_email() RETURNS TRIGGER
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  settings RECORD;
  api_key TEXT;
  client TEXT := trim(coalesce(NEW.booking_details->>'email', ''));
  lang TEXT := CASE WHEN NEW.booking_details->>'lang' IN ('en', 'ar') THEN NEW.booking_details->>'lang' ELSE 'fr' END;
  phone TEXT;
  place TEXT;
  w TEXT[]; -- objet, titre, texte, date, personnes, activité, adresse, téléphone, itinéraire, WhatsApp, fin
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
    WHEN 'en' THEN ARRAY['Your Yakoo Events booking is confirmed', 'See you soon!', 'Hello %s, your booking is confirmed.',
      'Date', 'People', 'On the programme', 'Address', 'Phone', 'Get directions', 'WhatsApp', 'Need to change something? Reply to this email or call us.']
    WHEN 'ar' THEN ARRAY['تم تأكيد حجزكم لدى Yakoo Events', 'إلى اللقاء قريبا!', 'مرحبا %s، تم تأكيد حجزكم.',
      'التاريخ', 'عدد الأشخاص', 'في البرنامج', 'العنوان', 'الهاتف', 'عرض الطريق', 'واتساب', 'هل تريدون تغيير شيء ما؟ ردّوا على هذه الرسالة أو اتصلوا بنا.']
    ELSE ARRAY['Votre réservation Yakoo Events est confirmée', 'À très bientôt !', 'Bonjour %s, votre réservation est confirmée.',
      'Date', 'Personnes', 'Au programme', 'Adresse', 'Téléphone', 'Voir l''itinéraire', 'WhatsApp', 'Un changement ? Répondez à cet email ou appelez-nous.']
  END;

  PERFORM net.http_post(
    url := 'https://api.brevo.com/v3/smtp/email',
    body := jsonb_build_object(
      'sender', jsonb_build_object('name', 'Yakoo Events', 'email', settings.sender),
      'to', jsonb_build_array(jsonb_build_object('email', client)),
      'replyTo', jsonb_build_object('email', settings.recipient),
      'subject', w[1],
      'htmlContent', private.email_page(lang, w[2], replace(w[3], '%s', NEW.contact_name),
        jsonb_build_array(
          jsonb_build_array(w[4], private.long_date(NEW.reservation_date::date, lang), 'big'),
          jsonb_build_array(w[5], CASE WHEN coalesce(NEW.booking_details->>'rental_only', '') = 'true' THEN NULL ELSE NEW.group_size::text END, 'big'),
          jsonb_build_array(w[6], NEW.activity_name),
          jsonb_build_array(w[7], place),
          -- U+2066/2069 : le numéro reste de gauche à droite dans un email arabe
          jsonb_build_array(w[8], U&'\2066' || phone || U&'\2069')),
        jsonb_build_array(
          jsonb_build_array(w[9], 'https://www.google.com/maps/search/?api=1&query=' || replace(regexp_replace(place, '[&#?%+"]', ' ', 'g'), ' ', '+')),
          jsonb_build_array(w[10], 'https://wa.me/' || private.phone_digits(phone))),
        w[11])),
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

REVOKE ALL ON ALL FUNCTIONS IN SCHEMA private FROM PUBLIC, anon, authenticated;

COMMIT;

SELECT 'Nouveau style des emails installé' AS resultat,
  EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'notify_email') AS alerte_active,
  EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'confirm_email') AS email_client_actif;
