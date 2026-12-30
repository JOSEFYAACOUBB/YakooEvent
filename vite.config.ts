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

/** Adresse publique du site : celle que Google doit retenir. */
const SITE_URL = 'https://www.yakooevent.tn'

/** Adresse du site dans index.html. Les autres fichiers viennent de scripts/prerender.mjs. */
const siteUrl = (): Plugin => ({ name: 'site-url', transformIndexHtml: (html) => html.replaceAll('__SITE_URL__', SITE_URL) })

export default defineConfig(({ mode, isSsrBuild }) => ({
  plugins: [react(), tailwindcss(), localApi(mode), siteUrl()],
  build: { manifest: !isSsrBuild, copyPublicDir: !isSsrBuild },
  define: { __SITE_URL__: JSON.stringify(SITE_URL) },
}))
