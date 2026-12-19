/**
 * Configuração lida das variáveis de ambiente do Vite, validada uma única vez na carga.
 * O resto da aplicação importa daqui, nunca de `import.meta.env` diretamente.
 */
function required(name: keyof ImportMetaEnv): string {
  const value = import.meta.env[name]?.trim()

  if (!value) {
    throw new Error(`Variável de ambiente ${name} não definida. Veja .env.example.`)
  }

  return value
}

function positiveInt(name: keyof ImportMetaEnv, fallback: number): number {
  const value = Number(import.meta.env[name])
  return Number.isInteger(value) && value > 0 ? value : fallback
}

export const env = {
  /** API Gateway, sem barra final, para concatenar rotas sem duplicar separadores. */
  apiBaseUrl: required('VITE_API_BASE_URL').replace(/\/+$/, ''),
  orderPollingIntervalMs: positiveInt('VITE_ORDER_POLLING_INTERVAL_MS', 5000),
  /** Prefixo do proxy do Vite para os serviços internos. Igual a SERVICES_PREFIX no vite.config. */
  servicesPrefix: '/_services',
} as const
