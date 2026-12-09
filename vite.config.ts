import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'
import { fileURLToPath, URL } from 'node:url'
import { readFileSync } from 'node:fs'

const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')) as {
  version: string
}

// GitHub Pages sert le dépôt sur https://haris692.github.io/sama-trainer/ :
// la base doit correspondre au nom du dépôt, sinon page blanche (assets en 404).
export const BASE = '/sama-trainer/'

export default defineConfig({
  base: BASE,
  define: { __APP_VERSION__: JSON.stringify(pkg.version) },
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      // « prompt » plutôt qu'« autoUpdate » : on ne recharge jamais l'app d'office
      // (un examen blanc ou une dictée en cours serait perdu). L'utilisateur choisit.
      registerType: 'prompt',
      includeAssets: ['favicon.svg', 'icons/apple-touch-icon.png'],
      manifest: {
        name: 'SAMA Trainer',
        short_name: 'SAMA Trainer',
        description:
          'Révisions et mises en situation pour le titre professionnel Secrétaire assistant médico-administratif.',
        lang: 'fr',
        dir: 'ltr',
        theme_color: '#0f766e',
        background_color: '#f8fafc',
        display: 'standalone',
        scope: BASE,
        start_url: BASE,
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          {
            src: 'icons/icon-maskable-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
          { src: 'favicon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' },
        ],
      },
      workbox: {
        // Tous les chunks (y compris le contenu JSON embarqué) sont mis en cache :
        // l'app fonctionne entièrement hors ligne après la première visite.
        globPatterns: ['**/*.{js,css,html,svg,png,woff2,webmanifest}'],
        maximumFileSizeToCacheInBytes: 6 * 1024 * 1024,
        navigateFallback: null, // HashRouter : pas de fallback SPA nécessaire
        cleanupOutdatedCaches: true,
      },
      devOptions: { enabled: false },
    }),
  ],
  build: {
    target: 'es2022',
    sourcemap: false,
  },
})
