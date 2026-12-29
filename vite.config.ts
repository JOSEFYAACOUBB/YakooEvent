import { defineConfig, loadEnv, type Plugin } from 'vite'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'

/** En local, sert la fonction Vercel /api/cloudinary-signature avec `npm run dev`. */
function localApi(mode: string): Plugin {
  return {
    name: 'local-api',
    configureServer(server) {
      const env = loadEnv(mode, process.cwd(), ['VITE_', 'CLOUDINARY_'])
      server.middlewares.use('/api/cloudinary-signature', async (req, res) => {
        const { default: handler } = await import('./api/cloudinary-signature.js')
        // Valeurs prêtées le temps de la requête : laissées en place, elles
        // masqueraient un .env corrigé, même après le redémarrage de Vite.
        const added = Object.keys(env).filter((key) => !(key in process.env))
        for (const key of added) process.env[key] = env[key]
        try {
          await handler(req, res)
        } finally {
          for (const key of added) delete process.env[key]
        }
      })
    },
  }
}

/**
 * Adresse publique du site. Vercel fournit le domaine principal du projet : si un
 * nom de domaine est ajouté plus tard, tout suit à la publication suivante.
 */
const SITE_URL = `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL || 'yakoo-event.vercel.app'}`

/** Adresse du site dans index.html, robots.txt et sitemap.xml. */
function searchFiles(): Plugin {
  const paths = ['/', '/entreprises', '/ecoles', '/preparer', '/repas', '/mentions-legales', '/confidentialite', '/cgv']
  const langs = [['fr', ''], ['en', '?lang=en'], ['ar', '?lang=ar']]
  const alternates = (path: string) => [...langs, ['x-default', '']]
    .map(([lang, query]) => `    <xhtml:link rel="alternate" hreflang="${lang}" href="${SITE_URL}${path}${query}"/>`)
    .join('\n')
  return {
    name: 'search-files',
    transformIndexHtml: (html) => html.replaceAll('__SITE_URL__', SITE_URL),
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'robots.txt', source: `User-agent: *\nAllow: /\n\nSitemap: ${SITE_URL}/sitemap.xml\n` })
      this.emitFile({
        type: 'asset',
        fileName: 'sitemap.xml',
        source: `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${paths.flatMap((path) => langs.map(([, query]) => `  <url>\n    <loc>${SITE_URL}${path}${query}</loc>\n${alternates(path)}\n  </url>`)).join('\n')}
</urlset>
`,
      })
    },
  }
}

export default defineConfig(({ mode }) => ({
  plugins: [react(), tailwindcss(), localApi(mode), searchFiles()],
  define: { __SITE_URL__: JSON.stringify(SITE_URL) },
}))
