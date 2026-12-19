import type { PageQuery } from '@/types/api'

export interface Page<T> {
  items: T[]
  page: number
  pageSize: number
  /** Se existe ao menos um registro depois desta página. */
  hasNext: boolean
}

type Fetcher<T> = (query: Required<PageQuery>, signal?: AbortSignal) => Promise<T[]>

/**
 * As listagens do MicroCommerce devolvem só o array, sem total. Para saber se há próxima página
 * sem chutar, quando a página vem cheia pergunta pelo registro seguinte: com pageSize=1, a página
 * `page * pageSize + 1` é exatamente o primeiro item da próxima.
 */
export async function fetchPage<T>(
  fetcher: Fetcher<T>,
  page: number,
  pageSize: number,
  signal?: AbortSignal,
): Promise<Page<T>> {
  const items = await fetcher({ page, pageSize }, signal)

  let hasNext = false
  if (items.length === pageSize) {
    const next = await fetcher({ page: page * pageSize + 1, pageSize: 1 }, signal)
    hasNext = next.length > 0
  }

  return { items, page, pageSize, hasNext }
}

/**
 * Todos os registros, uma página por vez (sem rajada de requisições), até a última ou até
 * `maxPages`. `truncated` indica que pode haver mais do que o carregado.
 */
export async function fetchAll<T>(
  fetcher: Fetcher<T>,
  pageSize: number,
  maxPages: number,
  signal?: AbortSignal,
): Promise<{ items: T[]; truncated: boolean }> {
  const items: T[] = []

  for (let page = 1; page <= maxPages; page++) {
    const batch = await fetcher({ page, pageSize }, signal)
    items.push(...batch)
    if (batch.length < pageSize) return { items, truncated: false }
  }

  return { items, truncated: true }
}
