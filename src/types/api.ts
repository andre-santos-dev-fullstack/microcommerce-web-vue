// Contratos do MicroCommerce Lite, espelhados dos DTOs do backend (System.Text.Json, camelCase).
// Guid → string; decimal → number; DateTime → string ISO 8601 (UTC).
// Fonte: src/Services/*/Application/*Dtos.cs e NotificationService/Notifications/INotificationStore.cs.

// ─── Erros (ProblemDetails, RFC 9457) ────────────────────────────────────────

export interface ProblemDetails {
  type?: string
  title?: string
  status?: number
  detail?: string
  instance?: string
  traceId?: string
  /**
   * 400 de validação de modelo ([ApiController]): campo → mensagens (nomes em PascalCase do C#).
   * 422 do Order Service ("Pedido recusado."): lista de motivos.
   */
  errors?: Record<string, string[]> | string[]
}

// ─── Catalog Service (/api/products) ─────────────────────────────────────────

export interface Product {
  id: string
  name: string
  description: string | null
  price: number
  stockQuantity: number
  createdAt: string
  updatedAt: string | null
}

/** Nome ≤ 200, descrição ≤ 1000, preço 0,01–1.000.000.000, estoque ≥ 0. */
export interface CreateProductRequest {
  name: string
  description: string | null
  price: number
  stockQuantity: number
}

/** Não altera estoque: para isso há PUT /api/products/{id}/stock. */
export interface UpdateProductRequest {
  name: string
  description: string | null
  price: number
}

export interface UpdateStockRequest {
  quantity: number
}

export interface StockAvailability {
  productId: string
  requestedQuantity: number
  availableQuantity: number
  isAvailable: boolean
}

// ─── Order Service (/api/orders) ─────────────────────────────────────────────

/** Enum OrderStatus serializado como texto (Status.ToString()). Não existe outro estado. */
export type OrderStatus = 'Created' | 'Cancelled'

export interface OrderItem {
  productId: string
  productName: string
  unitPrice: number
  quantity: number
  subtotal: number
}

export interface Order {
  id: string
  customerEmail: string
  status: OrderStatus
  totalAmount: number
  createdAt: string
  cancelledAt: string | null
  items: OrderItem[]
}

/** E-mail ≤ 254; ao menos um item; quantidade 1–1000. Preço vem sempre do catálogo. */
export interface CreateOrderRequest {
  customerEmail: string
  items: CreateOrderItemRequest[]
}

export interface CreateOrderItemRequest {
  productId: string
  quantity: number
}

// ─── Notification Service (/api/notifications, fora do Gateway) ──────────────

/** Registro em memória, por instância: some quando o serviço reinicia. */
export interface NotificationRecord {
  eventId: string
  orderId: string
  recipient: string
  subject: string
  totalAmount: number
  correlationId: string
  sentAt: string
}

// ─── Paginação (products e orders) ───────────────────────────────────────────

/** page ≥ 1; pageSize 1–100 (padrão 20). A resposta é só o array, sem total de registros. */
export interface PageQuery {
  page?: number
  pageSize?: number
}

export const MAX_PAGE_SIZE = 100
