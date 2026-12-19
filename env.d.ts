/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** URL do API Gateway. Ex.: http://localhost:5000 */
  readonly VITE_API_BASE_URL: string
  /** Intervalo do polling no acompanhamento do pedido, em ms. */
  readonly VITE_ORDER_POLLING_INTERVAL_MS?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
