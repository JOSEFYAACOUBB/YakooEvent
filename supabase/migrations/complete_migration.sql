-- Les règles d'accès sont définies dans migrations/security_lockdown.sql, à exécuter en dernier.

-- ================================================================
-- COMPLETE SUPABASE MIGRATION — ALL MISSING TABLES
-- Run this in your Supabase SQL Editor
-- Project: Yakoo Events
-- ================================================================

-- ──────────────────────────────────────────────────────────────────
-- HELPER: make sure updated_at trigger function exists
-- ──────────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = timezone('utc', now());
    RETURN NEW;
END;
$$ language 'plpgsql';

-- ──────────────────────────────────────────────────────────────────
-- 1. OPEN site_content FOR PUBLIC READ/WRITE
--    (table already exists, just fix RLS)
-- ──────────────────────────────────────────────────────────────────
DROP POLICY IF EXISTS "Content viewable by everyone" ON site_content;
DROP POLICY IF EXISTS "Admins manage content" ON site_content;


-- Seed default site_content keys (ignore conflict if already exist)
INSERT INTO site_content (key_name, content_value, description) VALUES
  ('hero_title',      'VIVEZ SAUVAGE ET LIBRE',      'Titre principal du Hero'),
  ('hero_subtitle',   'STAGE ADRÉNALINE !',           'Sous-titre du Hero'),
  ('hero_overlay',    '60',                           'Opacité overlay (0–80)'),
  ('hero_cta1_text',  'Réserver maintenant',          'Bouton CTA 1 texte'),
  ('hero_cta1_url',   '#reservation',                 'Bouton CTA 1 lien'),
  ('hero_cta2_text',  'Voir nos activités',           'Bouton CTA 2 texte'),
  ('hero_cta2_url',   '#activites',                   'Bouton CTA 2 lien'),
  ('about_mission',   'Yakoo Events est une agence événementielle spécialisée dans les activités de plein air, le team building et les aventures en nature.', 'Mission principale'),
  ('about_vision',    '"Créer des expériences qui transcendent le quotidien et forgent des liens durables."', 'Citation vision'),
  ('footer_tagline',  'Vivez l''aventure, forgez les souvenirs.', 'Tagline footer'),
  ('footer_phone',    '+216 71 790 501',              'Téléphone footer'),
  ('footer_email',    'promoscout.contact@gmail.com', 'Email footer'),
  ('footer_address',  'Avenue Jugurtha, Tunis, Tunisie', 'Adresse footer'),
  ('footer_facebook', 'facebook.com/yakooevents',     'URL Facebook'),
  ('footer_instagram','instagram.com/yakooevents',    'URL Instagram'),
  ('footer_youtube',  'youtube.com/@yakooevents',     'URL YouTube'),
  ('seo_title',       'Yakoo Events — Agence Événementielle Aventure Tunisie', 'Titre SEO'),
  ('seo_description', 'Vivez des aventures inoubliables avec Yakoo Events. Accrobranche, kayak, paintball, team building et hébergement en Tunisie. Réservez dès maintenant !', 'Meta description SEO')
ON CONFLICT (key_name) DO NOTHING;

-- ──────────────────────────────────────────────────────────────────
-- 2. FAQ TABLE (public site FAQ + admin FAQ editor)
-- ──────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS faq (
    id BIGSERIAL PRIMARY KEY,
    question TEXT NOT NULL,
    answer TEXT NOT NULL,
    emoji TEXT DEFAULT '❓',
    tag TEXT DEFAULT '',
    display_order INTEGER DEFAULT 0,
    active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc', now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc', now()) NOT NULL
);

ALTER TABLE faq ENABLE ROW LEVEL SECURITY;

DROP TRIGGER IF EXISTS update_faq_updated_at ON faq;
CREATE TRIGGER update_faq_updated_at BEFORE UPDATE ON faq
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

INSERT INTO faq (question, answer, emoji, tag, display_order) VALUES
  ('Quelles sont les heures d''ouvertures ?', 'Yakoo Events est ouvert du mardi au dimanche de 8h00 à 18h00. Les réservations de groupes peuvent être organisées en dehors de ces horaires sur demande. Nous sommes fermés le lundi pour maintenance.', '🕗', 'Horaires', 1),
  ('Y a-t-il une buvette à Yakoo Events ?', 'Oui, notre buvette est ouverte tous les jours d''exploitation. Elle propose des boissons fraîches et chaudes, des snacks et des repas légers. Pour les groupes importants, un service traiteur peut être organisé sur réservation.', '🍹', 'Restauration', 2),
  ('Comment effectuer votre réservation ?', 'Vous pouvez réserver directement via notre formulaire en ligne, par téléphone au +216 71 790 501, ou par email à promoscout.contact@gmail.com. Un acompte de 30% est requis pour confirmer la réservation.', '📅', 'Réservation', 3),
  ('Que dois-je prévoir comme vêtements ?', 'Nous recommandons des vêtements confortables et adaptés aux activités de plein air : pantalon long, t-shirt à manches longues, et chaussures fermées et robustes. Évitez les sandales et les vêtements trop larges pour les activités en hauteur.', '👕', 'Équipement', 4),
  ('À partir de quel âge peut-on participer ?', 'La plupart de nos activités sont accessibles dès 6 ans avec encadrement parental. Certaines activités comme le paintball sont réservées aux 12 ans et plus. Contactez-nous pour adapter le programme à votre groupe.', '👨‍👩‍👧', 'Âge & Accès', 5),
  ('Y a-t-il un parking sur place ?', 'Oui, Yakoo Events dispose d''un grand parking gratuit pouvant accueillir cars et véhicules individuels. Le parc est situé Avenue Jugurtha, Tunis, facilement accessible depuis le centre-ville.', '🚗', 'Accès', 6)
ON CONFLICT DO NOTHING;

-- ──────────────────────────────────────────────────────────────────
-- 3. SPONSORS TABLE
-- ──────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS sponsors (
    id BIGSERIAL PRIMARY KEY,
    name TEXT NOT NULL,
    logo TEXT DEFAULT '🏢',
    tier TEXT DEFAULT 'Partenaire' CHECK (tier IN ('Or','Argent','Bronze','Partenaire')),
    website TEXT DEFAULT '',
    description TEXT DEFAULT '',
    active BOOLEAN DEFAULT true,
    since TEXT DEFAULT '',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc', now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc', now()) NOT NULL
);

ALTER TABLE sponsors ENABLE ROW LEVEL SECURITY;

DROP TRIGGER IF EXISTS update_sponsors_updated_at ON sponsors;
CREATE TRIGGER update_sponsors_updated_at BEFORE UPDATE ON sponsors
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();


-- ──────────────────────────────────────────────────────────────────
-- 4. TASKS TABLE (Kanban)
-- ──────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS tasks (
    id BIGSERIAL PRIMARY KEY,
    title TEXT NOT NULL,
    description TEXT DEFAULT '',
    status TEXT DEFAULT 'À faire' CHECK (status IN ('À faire','En cours','Terminé','Annulé')),
    priority TEXT DEFAULT 'Moyenne' CHECK (priority IN ('Haute','Moyenne','Basse')),
    assigned_to TEXT DEFAULT '',
    due_date TEXT DEFAULT '',
    category TEXT DEFAULT '',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc', now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc', now()) NOT NULL
);

ALTER TABLE tasks ENABLE ROW LEVEL SECURITY;

DROP TRIGGER IF EXISTS update_tasks_updated_at ON tasks;
CREATE TRIGGER update_tasks_updated_at BEFORE UPDATE ON tasks
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();


-- ──────────────────────────────────────────────────────────────────
-- 5. SUPPORT TICKETS TABLE
-- ──────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS support_tickets (
    id TEXT PRIMARY KEY,  -- e.g. "TKT-001"
    subject TEXT NOT NULL,
    client TEXT NOT NULL,
    email TEXT NOT NULL,
    category TEXT DEFAULT 'Information',
    priority TEXT DEFAULT 'Moyenne' CHECK (priority IN ('Haute','Moyenne','Basse')),
    status TEXT DEFAULT 'Ouvert' CHECK (status IN ('Ouvert','En cours','Résolu','Fermé')),
    description TEXT DEFAULT '',
    assigned_to TEXT DEFAULT '',
    messages JSONB DEFAULT '[]',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc', now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc', now()) NOT NULL
);

ALTER TABLE support_tickets ENABLE ROW LEVEL SECURITY;

DROP TRIGGER IF EXISTS update_tickets_updated_at ON support_tickets;
CREATE TRIGGER update_tickets_updated_at BEFORE UPDATE ON support_tickets
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();


-- ──────────────────────────────────────────────────────────────────
-- 6. LOYALTY CLIENTS TABLE
-- ──────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS loyalty_clients (
    id BIGSERIAL PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT NOT NULL,
    phone TEXT DEFAULT '',
    points INTEGER DEFAULT 0,
    total_spent NUMERIC DEFAULT 0,
    reservations INTEGER DEFAULT 0,
    last_activity TEXT DEFAULT '',
    joined TEXT DEFAULT '',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc', now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc', now()) NOT NULL
);

ALTER TABLE loyalty_clients ENABLE ROW LEVEL SECURITY;

DROP TRIGGER IF EXISTS update_loyalty_updated_at ON loyalty_clients;
CREATE TRIGGER update_loyalty_updated_at BEFORE UPDATE ON loyalty_clients
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ──────────────────────────────────────────────────────────────────
-- 7. SERVICES TABLE
-- ──────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS services (
    id BIGSERIAL PRIMARY KEY,
    name TEXT NOT NULL,
    icon TEXT DEFAULT '🎯',
    category TEXT DEFAULT 'Aventure',
    description TEXT DEFAULT '',
    price_from NUMERIC DEFAULT 0,
    price_to NUMERIC,
    duration TEXT DEFAULT '',
    min_group INTEGER DEFAULT 1,
    max_group INTEGER,
    active BOOLEAN DEFAULT true,
    tags JSONB DEFAULT '[]',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc', now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc', now()) NOT NULL
);

ALTER TABLE services ENABLE ROW LEVEL SECURITY;

DROP TRIGGER IF EXISTS update_services_updated_at ON services;
CREATE TRIGGER update_services_updated_at BEFORE UPDATE ON services
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

INSERT INTO services (name, icon, category, description, price_from, price_to, duration, min_group, max_group, active, tags) VALUES
  ('Accrobranche & Escalade','🌲','Aventure','Parcours acrobatiques certifiés CE dans un cadre naturel. Moniteurs diplômés, équipements fournis, niveaux débutant à expert.',25,45,'2h–4h',5,40,true,'["Famille","Enfants","Adrénaline"]'),
  ('Kayak & Sports Nautiques','🚣','Aventure','Descente en kayak solo et double, canoë, activités nautiques encadrées. Gilets et pagaies fournis.',35,60,'2h–Journée',4,null,true,'["Eau","Nature"]'),
  ('Paintball Combat','🎯','Combat & Jeux','Terrain de paintball professionnel homologué. Masques, gilets et billes inclus. Scenarios variés.',40,80,'2h–4h',8,30,true,'["Groupe","Fun","Combat"]'),
  ('Team Building Corporate','🤝','Entreprise','Activités de cohésion d''équipe sur-mesure pour entreprises. Devis personnalisé selon vos objectifs RH.',150,null,'Journée complète',15,100,true,'["RH","Corporate","Sur-mesure"]'),
  ('Tyrolienne & Zip-line','🪂','Aventure','Glissade sur câble à 200m de hauteur avec vue panoramique. Système de freinage magnétique automatique.',30,45,'1h–2h',3,25,true,'["Sensations","Altitude"]'),
  ('Hébergement & Camping','⛺','Hébergement','Nuitées en tentes équipées ou bungalows. Repas inclus, feu de camp, animations nocturnes.',80,150,'1–3 nuits',4,null,true,'["Nuit","Nature","Famille"]'),
  ('Anniversaires & Célébrations','🎂','Événements','Packages anniversaire clé en main : activités, décoration, gâteau, animation. Formules enfants et adultes.',45,120,'3h–5h',10,50,true,'["Fête","Famille","Sur-mesure"]'),
  ('Formation & Séminaires','📚','Entreprise','Salles de formation équipées, espaces outdoor pour ateliers pratiques. Hébergement disponible.',200,null,'1–3 jours',10,null,false,'["Formation","Corporate"]')
ON CONFLICT DO NOTHING;

-- ──────────────────────────────────────────────────────────────────
-- 8. ADMIN USERS TABLE (internal staff)
-- ──────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS admin_users (
    id BIGSERIAL PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    phone TEXT DEFAULT '',
    role TEXT DEFAULT 'Lecteur' CHECK (role IN ('Super Admin','Admin','Éditeur','Modérateur','Lecteur')),
    status TEXT DEFAULT 'Actif' CHECK (status IN ('Actif','Inactif','Suspendu')),
    last_login TEXT DEFAULT '',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc', now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc', now()) NOT NULL
);

ALTER TABLE admin_users ENABLE ROW LEVEL SECURITY;

DROP TRIGGER IF EXISTS update_admin_users_updated_at ON admin_users;
CREATE TRIGGER update_admin_users_updated_at BEFORE UPDATE ON admin_users
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();


-- ──────────────────────────────────────────────────────────────────
-- 9. CONTACTS TABLE (admin contact list — staff/clients/suppliers)
-- ──────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS admin_contacts (
    id BIGSERIAL PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT DEFAULT '',
    phone TEXT DEFAULT '',
    type TEXT DEFAULT 'Client' CHECK (type IN ('Client','Fournisseur','Moniteur','Staff','Partenaire')),
    company TEXT DEFAULT '',
    role TEXT DEFAULT '',
    address TEXT DEFAULT '',
    tags JSONB DEFAULT '[]',
    whatsapp TEXT DEFAULT '',
    website TEXT DEFAULT '',
    notes TEXT DEFAULT '',
    last_contact TEXT DEFAULT '',
    active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc', now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc', now()) NOT NULL
);

ALTER TABLE admin_contacts ENABLE ROW LEVEL SECURITY;

DROP TRIGGER IF EXISTS update_admin_contacts_updated_at ON admin_contacts;
CREATE TRIGGER update_admin_contacts_updated_at BEFORE UPDATE ON admin_contacts
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();


-- ──────────────────────────────────────────────────────────────────
-- 10. ABOUT PILLARS (public site About section cards)
--     (table already exists in schema, open RLS + seed)
-- ──────────────────────────────────────────────────────────────────
DROP POLICY IF EXISTS "Pillars viewable by everyone" ON about_pillars;
DROP POLICY IF EXISTS "Admins manage pillars" ON about_pillars;


INSERT INTO about_pillars (title, description, icon_name, display_order) VALUES
  ('Sécurité absolue', 'Tous nos encadrants sont certifiés. Équipements homologués et contrôlés avant chaque session.', 'Shield', 1),
  ('En pleine nature', '3 hectares de parc forestier préservé. Un cadre naturel unique à seulement quelques minutes de Tunis.', 'Trees', 2),
  ('Éco-responsable', 'Engagement fort pour la préservation de l''environnement naturel et des espèces locales.', 'Leaf', 3),
  ('Adrénaline garantie', '22 activités conçues pour dépasser vos limites et créer des souvenirs inoubliables.', 'Zap', 4)
ON CONFLICT DO NOTHING;

-- ──────────────────────────────────────────────────────────────────
-- 11. STATISTICS (public site hero stats)
--     (table already exists, open RLS + seed)
-- ──────────────────────────────────────────────────────────────────
DROP POLICY IF EXISTS "Stats viewable by everyone" ON statistics;
DROP POLICY IF EXISTS "Admins manage stats" ON statistics;



-- ──────────────────────────────────────────────────────────────────
-- 12. TESTIMONIALS (public site reviews carousel)
--     NB: "reviews" table already exists — map TESTIMONIALS to it
-- ──────────────────────────────────────────────────────────────────
-- Add extra columns to reviews if they don't exist
ALTER TABLE reviews ADD COLUMN IF NOT EXISTS company TEXT DEFAULT '';
ALTER TABLE reviews ADD COLUMN IF NOT EXISTS activity TEXT DEFAULT '';
ALTER TABLE reviews ADD COLUMN IF NOT EXISTS img TEXT DEFAULT '';
ALTER TABLE reviews ADD COLUMN IF NOT EXISTS color TEXT DEFAULT '#F5A623';

-- Open reviews table RLS for public
DROP POLICY IF EXISTS "Reviews viewable by everyone" ON reviews;
DROP POLICY IF EXISTS "Admins manage reviews" ON reviews;


-- ──────────────────────────────────────────────────────────────────
-- 13. SOCIAL MEDIA SETTINGS (SocialPage tokens/config)
-- ──────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS social_settings (
    id BIGSERIAL PRIMARY KEY,
    platform TEXT UNIQUE NOT NULL,  -- 'instagram', 'facebook', etc.
    token TEXT DEFAULT '',
    page_id TEXT DEFAULT '',
    enabled BOOLEAN DEFAULT true,
    auto_post BOOLEAN DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc', now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc', now()) NOT NULL
);

ALTER TABLE social_settings ENABLE ROW LEVEL SECURITY;

DROP TRIGGER IF EXISTS update_social_updated_at ON social_settings;
CREATE TRIGGER update_social_updated_at BEFORE UPDATE ON social_settings
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();


-- ──────────────────────────────────────────────────────────────────
-- DONE — All tables created and seeded
-- ──────────────────────────────────────────────────────────────────
