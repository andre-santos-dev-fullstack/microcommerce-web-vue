import { fileURLToPath, URL } from 'node:url'

import vue from '@vitejs/plugin-vue'
import { defineConfig, loadEnv, type ProxyOptions } from 'vite'

// Prefixo de onde o navegador enxerga os serviços internos. Precisa bater com SERVICES_PREFIX em
// src/config/env.ts.
const SERVICES_PREFIX = '/_services'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  // Prefixo vazio: lê também variáveis sem VITE_, que ficam só nos servidores locais do Vite e
  // nunca entram no bundle do navegador.
  const env = loadEnv(mode, process.cwd(), '')

  // Negócio (/api/products, /api/orders) vai direto ao API Gateway, que tem CORS para :5173.
  // Health checks e /api/notifications só existem nos serviços, que não estão no Gateway nem têm
  // CORS. Localmente o Vite os repassa: /_services/catalog/health → CATALOG_SERVICE_URL/health.
  // O Gateway também pode passar pelo proxy (VITE_API_BASE_URL=/_services/gateway), para rodar o
  // painel numa porta fora do CORS dele. Opcional: por padrão, a chamada é direta.
  const services: Record<string, string | undefined> = {
    gateway: env.GATEWAY_PROXY_URL,
    catalog: env.CATALOG_SERVICE_URL,
    order: env.ORDER_SERVICE_URL,
    notification: env.NOTIFICATION_SERVICE_URL,
  }

  const proxy: Record<string, ProxyOptions> = {}
  for (const [name, target] of Object.entries(services)) {
    if (!target) continue
    const prefix = `${SERVICES_PREFIX}/${name}`
    proxy[prefix] = {
      target,
      changeOrigin: true,
      rewrite: (path) => path.slice(prefix.length) || '/',
    }
  }

  return {
    plugins: [vue()],
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url)),
      },
    },
    css: {
      preprocessorOptions: {
        scss: {
          // O Bootstrap 5.3 ainda usa @import e funções globais do Sass; os avisos são dele, não
          // do nosso código. Os do nosso código continuam aparecendo.
          quietDeps: true,
          silenceDeprecations: ['import', 'global-builtin', 'color-functions', 'if-function'],
        },
      },
    },
    server: {
      // 5173 é uma das origens liberadas no CORS do Gateway (Cors:AllowedOrigins).
      port: 5173,
      strictPort: true,
      proxy,
    },
    // Mesma porta do dev: o build servido localmente também precisa estar no CORS do Gateway.
    // Por isso dev e preview não rodam ao mesmo tempo.
    preview: {
      port: 5173,
      strictPort: true,
      proxy,
    },
  }
})
