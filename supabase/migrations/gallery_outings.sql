-- ═══════════════════════════════════════════════════════════════════
-- Photos classées par rencontre (nom et date de la sortie).
-- À lancer une fois dans Supabase → SQL Editor, après site_features.sql.
-- N'efface rien. Peut être relancé sans risque.
-- ═══════════════════════════════════════════════════════════════════
ALTER TABLE public.gallery ADD COLUMN IF NOT EXISTS outing TEXT NOT NULL DEFAULT '';
ALTER TABLE public.gallery ADD COLUMN IF NOT EXISTS outing_date DATE;
NOTIFY pgrst, 'reload schema';

SELECT 'Photos par rencontre activées' AS resultat,
  count(*) AS colonnes FROM information_schema.columns
  WHERE table_schema = 'public' AND table_name = 'gallery' AND column_name IN ('outing', 'outing_date');
