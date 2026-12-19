/** Regras do catálogo que existem só no painel; o backend não define nenhuma delas. */
export const catalogConfig = {
  /** Produtos por página na listagem. */
  pageSize: 20,
  /** Abaixo ou igual a isto, o estoque é destacado como baixo (zero é "sem estoque"). */
  lowStockThreshold: 5,
} as const

export type StockLevel = 'out' | 'low' | 'ok'

export function stockLevel(quantity: number): StockLevel {
  if (quantity <= 0) return 'out'
  if (quantity <= catalogConfig.lowStockThreshold) return 'low'
  return 'ok'
}
