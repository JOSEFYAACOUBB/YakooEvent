-- ============================================================================
-- Emails du site : alerte pour vous ; confirmation, annulation avec son motif,
-- rappel de la veille et demande d'avis pour le client ; rappel de vos crédits. Et le lien privé de suivi d'une réservation.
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
    ('إلى اللقاء قريبا!', 'ar', 256),
    ('À demain !', 'demain-fr', 160),
    ('See you tomorrow!', 'demain-en', 306),
    ('نلتقي غدا!', 'demain-ar', 178),
    ('Merci !', 'merci-fr', 112),
    ('Thank you!', 'merci-en', 172),
    ('شكرا لكم!', 'merci-ar', 177),
    ('Crédits à payer', 'credit', 246),
    ('Réservation annulée', 'annule-fr', 335),
    ('Booking cancelled', 'annule-en', 301),
    ('تم إلغاء الحجز', 'annule-ar', 225)) AS x(title, file, width) WHERE x.title = email_page.title;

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

-- ─── 2. Lien privé de suivi ──────────────────────────────────────
-- Motif d'une annulation, écrit dans l'admin et envoyé au client
ALTER TABLE public.reservations ADD COLUMN IF NOT EXISTS cancel_reason TEXT;

-- Le site crée le code. Pour une réservation saisie dans l'admin, la base en crée un.
CREATE OR REPLACE FUNCTION private.ensure_track() RETURNS TRIGGER
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  -- Un visiteur ne peut pas écrire lui-même le motif
  IF NOT coalesce(public.is_admin(), false) THEN NEW.cancel_reason := NULL; END IF;
  IF coalesce(NEW.booking_details->>'track', '') !~ '^[0-9a-f]{32}$'
     OR EXISTS (SELECT 1 FROM public.reservations r WHERE r.booking_details->>'track' = NEW.booking_details->>'track') THEN
    NEW.booking_details := (CASE WHEN jsonb_typeof(NEW.booking_details) = 'object' THEN NEW.booking_details ELSE '{}'::jsonb END)
      || jsonb_build_object('track', replace(gen_random_uuid()::text, '-', ''));
  END IF;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS ensure_track ON public.reservations;
CREATE TRIGGER ensure_track BEFORE INSERT ON public.reservations FOR EACH ROW EXECUTE FUNCTION private.ensure_track();

-- Heure d'arrivée convenue (la colonne existe déjà dans la plupart des bases)
ALTER TABLE public.reservations ADD COLUMN IF NOT EXISTS reservation_time TIME;

-- Réservations déjà enregistrées : elles reçoivent aussi un lien
UPDATE public.reservations SET booking_details =
    (CASE WHEN jsonb_typeof(booking_details) = 'object' THEN booking_details ELSE '{}'::jsonb END)
    || jsonb_build_object('track', replace(gen_random_uuid()::text, '-', ''))
  WHERE coalesce(booking_details->>'track', '') !~ '^[0-9a-f]{32}$';
CREATE INDEX IF NOT EXISTS reservations_track ON public.reservations ((booking_details->>'track'));

-- Heure de la réservation, sinon l'heure habituelle réglée dans l'admin, sinon rien
CREATE OR REPLACE FUNCTION private.arrival(at TIME) RETURNS TEXT
LANGUAGE sql STABLE SET search_path = '' AS $$
  SELECT coalesce(to_char(at, 'HH24:MI'),
    (SELECT trim(content_value) FROM public.site_content WHERE key_name = 'arrival_time' AND trim(content_value) ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'));
$$;

-- Ce que voit la personne qui a le lien : ni nom, ni téléphone, ni email, ni message.
CREATE OR REPLACE FUNCTION public.booking_status(p_track TEXT)
RETURNS TABLE (status TEXT, day DATE, arrival TEXT, people INT, activity TEXT)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT r.status::text, r.reservation_date::date,
    CASE WHEN r.status = 'confirmed' THEN private.arrival(r.reservation_time) END,
    CASE WHEN coalesce(r.booking_details->>'rental_only', '') = 'true' THEN NULL ELSE r.group_size END,
    coalesce(r.activity_name, '')
  FROM public.reservations r
  WHERE p_track ~ '^[0-9a-f]{32}$' AND r.booking_details->>'track' = p_track
  LIMIT 1;
$$;
REVOKE ALL ON FUNCTION public.booking_status(TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.booking_status(TEXT) TO anon, authenticated;

-- ─── 3. Emails au client ─────────────────────────────────────────
-- Un email de chaque sorte par réservation et par date : jamais de doublon.
CREATE TABLE IF NOT EXISTS private.client_emails (
  reservation_id TEXT NOT NULL,
  kind TEXT NOT NULL,
  day DATE NOT NULL,
  sent_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (reservation_id, kind, day)
);

-- kind : 'confirm' (confirmée), 'cancel' (annulée), 'reminder' (la veille), 'review' (le lendemain).
-- sent_to : seulement pour un essai, sinon l'adresse du client.
CREATE OR REPLACE FUNCTION private.client_email(r public.reservations, kind TEXT, sent_to TEXT DEFAULT NULL) RETURNS BOOLEAN
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  settings RECORD;
  api_key TEXT;
  client TEXT := coalesce(sent_to, trim(coalesce(r.booking_details->>'email', '')));
  lang TEXT := CASE WHEN r.booking_details->>'lang' IN ('en', 'ar') THEN r.booking_details->>'lang' ELSE 'fr' END;
  query TEXT := CASE WHEN r.booking_details->>'lang' IN ('en', 'ar') THEN '?lang=' || (r.booking_details->>'lang') ELSE '' END;
  phone TEXT;
  place TEXT;
  n INT := CASE kind WHEN 'confirm' THEN 1 WHEN 'reminder' THEN 2 WHEN 'review' THEN 3 WHEN 'cancel' THEN 4 END;
  subjects TEXT[];
  titles TEXT[];
  intros TEXT[];
  w TEXT[]; -- date, heure, personnes, activité, adresse, téléphone, motif
  b TEXT[]; -- itinéraire, suivi, préparer, WhatsApp, avis, nouvelle date
  footers TEXT[];
  lines JSONB;
  buttons JSONB;
BEGIN
  IF n IS NULL OR client !~ '^[^@\s,;<>"]+@[^@\s,;<>"]+\.[^@\s,;<>"]+$' OR length(client) > 254 THEN RETURN false; END IF;
  SELECT * INTO settings FROM private.email_settings LIMIT 1;
  SELECT decrypted_secret INTO api_key FROM vault.decrypted_secrets WHERE name = 'brevo_api_key';
  IF settings.sender IS NULL OR api_key IS NULL THEN RETURN false; END IF;

  SELECT nullif(trim(content_value), '') INTO phone FROM public.site_content WHERE key_name = 'footer_phone';
  SELECT nullif(trim(content_value), '') INTO place FROM public.site_content WHERE key_name = 'footer_address';
  phone := coalesce(phone, '+216 56 501 005');
  place := coalesce(place, 'Avenue Jugurtha, Tunis, Tunisie');

  CASE lang
    WHEN 'en' THEN
      subjects := ARRAY['Your Yakoo Events booking is confirmed', 'Tomorrow: your day at Yakoo Events', 'How was your day at Yakoo Events?', 'Your Yakoo Events booking is cancelled'];
      titles := ARRAY['See you soon!', 'See you tomorrow!', 'Thank you!', 'Booking cancelled'];
      intros := ARRAY['Hello %s, your booking is confirmed.', 'Hello %s, your day is tomorrow. Everything is ready on our side.', 'Hello %s, thank you for coming. Two minutes to tell us about your day? Your review helps the next groups.', 'Hello %s, we are sorry: your booking below is cancelled.'];
      w := ARRAY['Date', 'Arrival time', 'People', 'On the programme', 'Address', 'Phone', 'Reason'];
      b := ARRAY['Get directions', 'Track my booking', 'Prepare my day', 'WhatsApp', 'Leave a review', 'Choose another date'];
      footers := ARRAY['Need to change something? Reply to this email or call us.', 'Running late, or a question about the weather? Call us.', 'We only ask once: you will not receive another email about this outing.', 'A question, or another date in mind? Reply to this email or call us.'];
    WHEN 'ar' THEN
      subjects := ARRAY['تم تأكيد حجزكم لدى Yakoo Events', 'غدا يومكم في Yakoo Events', 'كيف كان يومكم في Yakoo Events؟', 'تم إلغاء حجزكم لدى Yakoo Events'];
      titles := ARRAY['إلى اللقاء قريبا!', 'نلتقي غدا!', 'شكرا لكم!', 'تم إلغاء الحجز'];
      intros := ARRAY['مرحبا %s، تم تأكيد حجزكم.', 'مرحبا %s، يومكم غدا. كل شيء جاهز من جهتنا.', 'مرحبا %s، شكرا على قدومكم. هل لديكم دقيقتان لتحكوا لنا عن يومكم؟ رأيكم يساعد المجموعات القادمة.', 'مرحبا %s، نأسف لإعلامكم بأن حجزكم التالي قد أُلغي.'];
      w := ARRAY['التاريخ', 'وقت الوصول', 'عدد الأشخاص', 'في البرنامج', 'العنوان', 'الهاتف', 'السبب'];
      b := ARRAY['عرض الطريق', 'متابعة حجزي', 'تحضير يومي', 'واتساب', 'اترك رأيك', 'اختيار تاريخ آخر'];
      footers := ARRAY['هل تريدون تغيير شيء ما؟ ردّوا على هذه الرسالة أو اتصلوا بنا.', 'هل ستتأخرون أو لديكم سؤال حول الطقس؟ اتصلوا بنا.', 'نطلب رأيكم مرة واحدة فقط: لن تصلكم رسالة أخرى حول هذه الخرجة.', 'لديكم سؤال أو تفكرون في تاريخ آخر؟ ردّوا على هذه الرسالة أو اتصلوا بنا.'];
    ELSE
      subjects := ARRAY['Votre réservation Yakoo Events est confirmée', 'Demain : votre journée chez Yakoo Events', 'Votre journée chez Yakoo Events vous a plu ?', 'Votre réservation Yakoo Events est annulée'];
      titles := ARRAY['À très bientôt !', 'À demain !', 'Merci !', 'Réservation annulée'];
      intros := ARRAY['Bonjour %s, votre réservation est confirmée.', 'Bonjour %s, votre journée, c''est demain. Tout est prêt de notre côté.', 'Bonjour %s, merci d''être venus. Deux minutes pour raconter votre journée ? Votre avis aide les prochains groupes.', 'Bonjour %s, nous sommes désolés : votre réservation ci-dessous est annulée.'];
      w := ARRAY['Date', 'Heure d''arrivée', 'Personnes', 'Au programme', 'Adresse', 'Téléphone', 'Motif'];
      b := ARRAY['Voir l''itinéraire', 'Suivre ma réservation', 'Préparer ma journée', 'WhatsApp', 'Laisser un avis', 'Choisir une autre date'];
      footers := ARRAY['Un changement ? Répondez à cet email ou appelez-nous.', 'Du retard, ou une question sur la météo ? Appelez-nous.', 'Nous ne le demandons qu''une fois : vous ne recevrez pas d''autre email sur cette sortie.', 'Une question, ou une autre date en tête ? Répondez à cet email ou appelez-nous.'];
  END CASE;

  IF kind = 'review' THEN
    lines := jsonb_build_array(jsonb_build_array(w[4], r.activity_name));
    buttons := jsonb_build_array(jsonb_build_array(b[5], settings.site_url || '/' || CASE WHEN query = '' THEN '?' ELSE query || '&' END || 'avis=1#avis'));
  ELSIF kind = 'cancel' THEN
    lines := jsonb_build_array(
      jsonb_build_array(w[7], trim(r.cancel_reason)),
      jsonb_build_array(w[1], private.long_date(r.reservation_date::date, lang)),
      jsonb_build_array(w[4], r.activity_name),
      jsonb_build_array(w[6], U&'\2066' || phone || U&'\2069'));
    buttons := jsonb_build_array(
      jsonb_build_array(b[6], settings.site_url || '/' || query || '#reservation'),
      jsonb_build_array(b[4], 'https://wa.me/' || private.phone_digits(phone)));
  ELSE
    lines := jsonb_build_array(
      jsonb_build_array(w[1], private.long_date(r.reservation_date::date, lang), 'big'),
      -- U+2066/2069 : heure et numéro restent de gauche à droite dans un email arabe
      jsonb_build_array(w[2], U&'\2066' || private.arrival(r.reservation_time) || U&'\2069', 'big'),
      jsonb_build_array(w[3], CASE WHEN coalesce(r.booking_details->>'rental_only', '') = 'true' THEN NULL ELSE r.group_size::text END, 'big'),
      jsonb_build_array(w[4], r.activity_name),
      jsonb_build_array(w[5], place),
      jsonb_build_array(w[6], U&'\2066' || phone || U&'\2069'));
    buttons := jsonb_build_array(
      jsonb_build_array(b[1], 'https://www.google.com/maps/search/?api=1&query=' || replace(regexp_replace(place, '[&#?%+"]', ' ', 'g'), ' ', '+')),
      jsonb_build_array(b[3], settings.site_url || '/preparer' || query),
      CASE WHEN kind = 'confirm' AND r.booking_details->>'track' ~ '^[0-9a-f]{32}$'
        THEN jsonb_build_array(b[2], settings.site_url || '/suivi' || query || '#' || (r.booking_details->>'track'))
        ELSE jsonb_build_array(b[4], 'https://wa.me/' || private.phone_digits(phone)) END);
  END IF;

  PERFORM net.http_post(
    url := 'https://api.brevo.com/v3/smtp/email',
    body := jsonb_build_object(
      'sender', jsonb_build_object('name', 'Yakoo Events', 'email', settings.sender),
      'to', jsonb_build_array(jsonb_build_object('email', client)),
      'replyTo', jsonb_build_object('email', settings.recipient),
      'subject', subjects[n],
      'htmlContent', private.email_page(lang, titles[n], replace(intros[n], '%s', coalesce(r.contact_name, '')), lines, buttons, footers[n])),
    headers := jsonb_build_object('Content-Type', 'application/json', 'Accept', 'application/json', 'api-key', api_key),
    timeout_milliseconds := 10000
  );
  IF sent_to IS NULL THEN
    INSERT INTO private.client_emails (reservation_id, kind, day) VALUES (r.id::text, client_email.kind, r.reservation_date::date)
      ON CONFLICT ON CONSTRAINT client_emails_pkey DO UPDATE SET sent_at = now();
  END IF;
  RETURN true;
END;
$$;

CREATE OR REPLACE FUNCTION private.confirm_email() RETURNS TRIGGER
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  PERFORM private.client_email(NEW, 'confirm');
  RETURN NULL;
EXCEPTION WHEN OTHERS THEN
  -- Un problème d'email n'empêche jamais de confirmer une réservation
  RAISE WARNING 'Email client non envoyé : %', SQLERRM;
  RETURN NULL;
END;
$$;

-- Annulation dans l'admin : le client reçoit le motif, sauf si la sortie est passée
CREATE OR REPLACE FUNCTION private.cancel_email() RETURNS TRIGGER
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  IF private.last_day(NEW) >= (now() AT TIME ZONE 'Africa/Tunis')::date THEN
    PERFORM private.client_email(NEW, 'cancel');
  END IF;
  RETURN NULL;
EXCEPTION WHEN OTHERS THEN
  RAISE WARNING 'Email d''annulation non envoyé : %', SQLERRM;
  RETURN NULL;
END;
$$;
DROP TRIGGER IF EXISTS cancel_email ON public.reservations;
CREATE TRIGGER cancel_email AFTER UPDATE OF status ON public.reservations
  FOR EACH ROW WHEN (NEW.status = 'cancelled' AND OLD.status IS DISTINCT FROM NEW.status)
  EXECUTE FUNCTION private.cancel_email();

-- Dernier jour d'une sortie qui en a plusieurs
CREATE OR REPLACE FUNCTION private.last_day(r public.reservations) RETURNS DATE
LANGUAGE sql STABLE SET search_path = '' AS $$
  SELECT greatest(r.reservation_date::date, (
    SELECT max(to_date(d.value, 'YYYY-MM-DD')) FROM jsonb_each_text(
      CASE WHEN jsonb_typeof(r.booking_details->'dates') = 'object' THEN r.booking_details->'dates' ELSE '{}'::jsonb END) AS d
    WHERE d.value ~ '^20[0-9]{2}-((0[13578]|1[02])-(0[1-9]|[12][0-9]|3[01])|(0[469]|11)-(0[1-9]|[12][0-9]|30)|02-(0[1-9]|1[0-9]|2[0-8]))$'));
$$;

-- Lancée chaque heure. Le rappel part la veille à partir de 17h, la demande d'avis
-- le lendemain à partir de 10h (heure de Tunis). Une heure manquée est rattrapée.
CREATE OR REPLACE FUNCTION private.follow_up(at TIMESTAMPTZ DEFAULT now()) RETURNS INT
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  here TIMESTAMP := at AT TIME ZONE 'Africa/Tunis';
  today DATE := here::date;
  r public.reservations;
  sent INT := 0;
BEGIN
  IF extract(hour FROM here) BETWEEN 17 AND 21 THEN
    FOR r IN SELECT x.* FROM public.reservations x
      WHERE x.status = 'confirmed' AND x.reservation_date::date = today + 1 AND coalesce(x.booking_details->>'email', '') <> ''
        AND NOT EXISTS (SELECT 1 FROM private.client_emails e WHERE e.reservation_id = x.id::text AND e.day = today + 1
          -- Confirmée il y a moins de 6 heures : le client vient de recevoir les mêmes informations
          AND (e.kind = 'reminder' OR (e.kind = 'confirm' AND e.sent_at > at - interval '6 hours')))
      LIMIT 100
    LOOP
      BEGIN
        IF private.client_email(r, 'reminder') THEN sent := sent + 1; END IF;
      EXCEPTION WHEN OTHERS THEN RAISE WARNING 'Rappel non envoyé : %', SQLERRM;
      END;
    END LOOP;
  END IF;
  IF extract(hour FROM here) BETWEEN 10 AND 20 THEN
    FOR r IN SELECT x.* FROM public.reservations x
      WHERE x.status IN ('confirmed', 'completed') AND x.reservation_date::date BETWEEN today - 60 AND today - 1 AND coalesce(x.booking_details->>'email', '') <> ''
        AND private.last_day(x) BETWEEN today - 3 AND today - 1
        AND NOT EXISTS (SELECT 1 FROM private.client_emails e WHERE e.reservation_id = x.id::text AND e.kind = 'review')
      LIMIT 100
    LOOP
      BEGIN
        IF private.client_email(r, 'review') THEN sent := sent + 1; END IF;
      EXCEPTION WHEN OTHERS THEN RAISE WARNING 'Demande d''avis non envoyée : %', SQLERRM;
      END;
    END LOOP;
  END IF;
  RETURN sent;
END;
$$;

CREATE EXTENSION IF NOT EXISTS pg_cron;
SELECT cron.schedule('yakoo-suivi-clients', '5 * * * *', 'SELECT private.follow_up()');

-- Essai : vous recevez vous-même les quatre emails du client. Aucune réservation n'est créée.
-- SELECT private.test_client_emails();        ou ('en'), ('ar')
CREATE OR REPLACE FUNCTION private.test_client_emails(lang TEXT DEFAULT 'fr') RETURNS TEXT
LANGUAGE plpgsql SET search_path = '' AS $$
DECLARE
  r public.reservations;
  me TEXT := (SELECT recipient FROM private.email_settings LIMIT 1);
  k TEXT;
BEGIN
  r := jsonb_populate_record(NULL::public.reservations, jsonb_build_object('contact_name', 'Test', 'activity_name', 'Kayak, Paintball', 'group_size', 20,
    'reservation_date', current_date + 1, 'reservation_time', '09:00',
    'cancel_reason', CASE lang WHEN 'en' THEN 'The weather forecast does not allow us to run this outing safely.' WHEN 'ar' THEN 'حالة الطقس المتوقعة لا تسمح بتنظيم هذه الخرجة في ظروف آمنة.' ELSE 'La météo annoncée ne permet pas de faire cette sortie en toute sécurité.' END, 'booking_details', jsonb_build_object('lang', lang, 'track', repeat('0', 32))));
  FOREACH k IN ARRAY ARRAY['confirm', 'reminder', 'review', 'cancel'] LOOP
    IF me IS NULL OR NOT private.client_email(r, k, me) THEN RETURN 'Pas encore configuré : lancez d''abord private.configure_email(...)'; END IF;
  END LOOP;
  RETURN 'Quatre emails envoyés à Brevo. Attendez 10 secondes, puis : SELECT * FROM private.email_status;';
END;
$$;

-- ─── 4. Rappel de vos crédits ────────────────────────────────────
-- Un crédit : une dépense « En attente » dans Finances. Un seul email pour tous :
-- chaque semaine, puis chaque jour dès 3 jours avant une date limite et en cas de
-- retard. Il s'arrête quand tout est marqué payé.
ALTER TABLE public.transactions ADD COLUMN IF NOT EXISTS due_date DATE;
CREATE TABLE IF NOT EXISTS private.credit_reminders (day DATE PRIMARY KEY);

CREATE OR REPLACE FUNCTION private.tnd(amount NUMERIC) RETURNS TEXT
LANGUAGE sql IMMUTABLE SET search_path = '' AS $$
  SELECT translate(rtrim(to_char(amount, 'FM999,999,999,990.999'), '.'), ',.', ' ,') || ' TND';
$$;

CREATE OR REPLACE FUNCTION private.credit_reminder(at TIMESTAMPTZ DEFAULT now()) RETURNS BOOLEAN
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  here TIMESTAMP := at AT TIME ZONE 'Africa/Tunis';
  today DATE := here::date;
  n INT;
  owed NUMERIC;
  urgent BOOLEAN;
  rows JSONB;
  site TEXT := (SELECT site_url FROM private.email_settings LIMIT 1);
BEGIN
  IF extract(hour FROM here) NOT BETWEEN 9 AND 20 THEN RETURN false; END IF;
  SELECT count(*), sum(t.amount), coalesce(bool_or(t.due_date <= today + 3), false)
    INTO n, owed, urgent FROM public.transactions t WHERE t.type = 'depense' AND t.status = 'En attente';
  IF n = 0 OR EXISTS (SELECT 1 FROM private.credit_reminders c WHERE c.day > today - CASE WHEN urgent THEN 1 ELSE 7 END) THEN RETURN false; END IF;

  SELECT jsonb_agg(jsonb_build_array(x.label, private.tnd(x.amount) || CASE
      WHEN x.due_date IS NULL THEN ''
      WHEN x.due_date = today THEN E'\nÀ payer aujourd''hui'
      WHEN x.due_date = today - 1 THEN E'\nEn retard d''un jour'
      WHEN x.due_date < today THEN E'\nEn retard de ' || (today - x.due_date) || ' jours'
      WHEN x.due_date = today + 1 THEN E'\nÀ payer demain'
      ELSE E'\nÀ payer avant le ' || private.long_date(x.due_date, 'fr') END) ORDER BY x.due_date NULLS LAST, x.created_at)
    INTO rows FROM (SELECT * FROM public.transactions t WHERE t.type = 'depense' AND t.status = 'En attente'
      ORDER BY t.due_date NULLS LAST, t.created_at LIMIT 40) AS x;

  IF private.send_email('Crédits à payer',
      format('Rappel : %s à payer, %s', CASE WHEN n = 1 THEN '1 crédit' ELSE n || ' crédits' END, private.tnd(owed)),
      jsonb_build_array(jsonb_build_array('Total à payer', private.tnd(owed), 'big')) || rows,
      jsonb_build_array(jsonb_build_array('Voir mes crédits', site || '/benyaacoub/finances'))) IS NULL THEN RETURN false; END IF;
  INSERT INTO private.credit_reminders VALUES (today) ON CONFLICT DO NOTHING;
  RETURN true;
END;
$$;
SELECT cron.schedule('yakoo-credits', '10 * * * *', 'SELECT private.credit_reminder()');

REVOKE ALL ON ALL FUNCTIONS IN SCHEMA private FROM PUBLIC, anon, authenticated;
REVOKE ALL ON ALL TABLES IN SCHEMA private FROM PUBLIC, anon, authenticated;

COMMIT;

NOTIFY pgrst, 'reload schema';

SELECT 'Emails et suivi installés' AS resultat,
  EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'notify_email') AS alerte_active,
  EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'confirm_email') AS email_client_actif,
  EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'cancel_email') AS email_annulation_actif,
  EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'yakoo-suivi-clients' AND active) AS rappels_actifs,
  EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'yakoo-credits' AND active) AS rappel_credits_actif;
