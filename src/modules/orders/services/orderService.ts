import { limits } from '@/config/limits'
import { gatewayApi } from '@/services/api'
import { fetchAll } from '@/services/pagination'
import type { CreateOrderRequest, Order, PageQuery } from '@/types/api'

/** Endpoints de /api/orders do Order Service, via API Gateway. */
export const orderService = {
  /** GET /api/orders — do mais recente para o mais antigo; pageSize até 100; sem total. */
  async list(query: PageQuery = {}, signal?: AbortSignal): Promise<Order[]> {
    const { data } = await gatewayApi.get<Order[]>('/api/orders', { params: query, signal })
    return data
  },

  /** Todos os pedidos (até 10 páginas de 100), para totais; mais recentes primeiro. */
  async listAll(
    signal?: AbortSignal,
    maxPages = 10,
  ): Promise<{ orders: Order[]; truncated: boolean }> {
    const { items, truncated } = await fetchAll(
      orderService.list,
      limits.pageSizeMax,
      maxPages,
      signal,
    )
    return { orders: items, truncated }
  },

  /** GET /api/orders/{id} — 404 se não existir. */
  async getById(id: string, signal?: AbortSignal): Promise<Order> {
    const { data } = await gatewayApi.get<Order>(`/api/orders/${id}`, { signal })
    return data
  },

  /**
   * POST /api/orders — o Order valida cada item no Catalog (existência, preço e estoque) e publica
   * OrderCreated pelo outbox. 400 formato/regra; 422 recusado (motivos em `reasons`);
   * 503 Catalog indisponível.
   */
  async create(request: CreateOrderRequest): Promise<Order> {
    const { data } = await gatewayApi.post<Order>('/api/orders', request)
    return data
  },

  /** POST /api/orders/{id}/cancel — 400 se já estiver cancelado; não publica evento. */
  async cancel(id: string): Promise<Order> {
    const { data } = await gatewayApi.post<Order>(`/api/orders/${id}/cancel`)
    return data
  },
}
