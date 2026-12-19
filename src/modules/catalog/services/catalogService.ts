import { limits } from '@/config/limits'
import { gatewayApi } from '@/services/api'
import { fetchAll } from '@/services/pagination'
import type {
  CreateProductRequest,
  PageQuery,
  Product,
  StockAvailability,
  UpdateProductRequest,
} from '@/types/api'

/** Endpoints de /api/products do Catalog Service, via API Gateway. */
export const catalogService = {
  /** GET /api/products — ordenado por nome; pageSize até 100; sem total nem busca. */
  async list(query: PageQuery = {}, signal?: AbortSignal): Promise<Product[]> {
    const { data } = await gatewayApi.get<Product[]>('/api/products', { params: query, signal })
    return data
  },

  /** Todos os produtos (até 10 páginas de 100), para seletores e totais. */
  async listAll(
    signal?: AbortSignal,
    maxPages = 10,
  ): Promise<{ products: Product[]; truncated: boolean }> {
    const { items, truncated } = await fetchAll(
      catalogService.list,
      limits.pageSizeMax,
      maxPages,
      signal,
    )
    return { products: items, truncated }
  },

  /** GET /api/products/{id} — 404 se não existir. */
  async getById(id: string, signal?: AbortSignal): Promise<Product> {
    const { data } = await gatewayApi.get<Product>(`/api/products/${id}`, { signal })
    return data
  },

  /** POST /api/products — 201 com o produto; 400 de validação ou regra. */
  async create(request: CreateProductRequest): Promise<Product> {
    const { data } = await gatewayApi.post<Product>('/api/products', request)
    return data
  },

  /** PUT /api/products/{id} — nome, descrição e preço; o estoque não muda aqui. */
  async update(id: string, request: UpdateProductRequest): Promise<Product> {
    const { data } = await gatewayApi.put<Product>(`/api/products/${id}`, request)
    return data
  },

  /** DELETE /api/products/{id} — 204; 404 se já não existir. */
  async remove(id: string): Promise<void> {
    await gatewayApi.delete(`/api/products/${id}`)
  },

  /** GET /api/products/{id}/availability?quantity=N — quantidade deve ser > 0 (senão 400). */
  async checkAvailability(id: string, quantity: number): Promise<StockAvailability> {
    const { data } = await gatewayApi.get<StockAvailability>(`/api/products/${id}/availability`, {
      params: { quantity },
    })
    return data
  },

  /** PUT /api/products/{id}/stock — define (não soma) a quantidade em estoque. */
  async updateStock(id: string, quantity: number): Promise<Product> {
    const { data } = await gatewayApi.put<Product>(`/api/products/${id}/stock`, { quantity })
    return data
  },
}
