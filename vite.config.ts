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

export default defineConfig(({ mode }) => ({
  plugins: [react(), tailwindcss(), localApi(mode)],
}))
