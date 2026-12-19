import { computed, ref, shallowRef } from 'vue'

import { isCanceled, useLatestRequest } from '@/composables/useLatestRequest'
import { stockLevel } from '@/config/catalog'
import { catalogService } from '@/modules/catalog/services/catalogService'
import { useServicesHealth } from '@/modules/integrations/composables/useServicesHealth'
import { orderService } from '@/modules/orders/services/orderService'
import { ApiError, isApiError } from '@/services/apiError'
import type { Order, Product } from '@/types/api'

const LATEST_ORDERS = 5
const LOW_STOCK_ITEMS = 5

export interface ProductSummary {
  total: number
  /** Havia mais produtos do que o limite carregado: o total é um mínimo. */
  truncated: boolean
  /** Sem estoque ou com estoque baixo, do menor para o maior. */
  lowStock: Product[]
  lowStockCount: number
}

export interface OrderSummary {
  total: number
  truncated: boolean
  created: number
  cancelled: number
  /** Soma dos pedidos não cancelados. */
  activeAmount: number
  latest: Order[]
}

interface Section<T> {
  data: T | null
  loading: boolean
  error: ApiError | null
}

function emptySection<T>(): Section<T> {
  return { data: null, loading: false, error: null }
}

function summarizeProducts(products: Product[], truncated: boolean): ProductSummary {
  const low = products
    .filter((p) => stockLevel(p.stockQuantity) !== 'ok')
    .sort((a, b) => a.stockQuantity - b.stockQuantity)

  return {
    total: products.length,
    truncated,
    lowStock: low.slice(0, LOW_STOCK_ITEMS),
    lowStockCount: low.length,
  }
}

function summarizeOrders(orders: Order[], truncated: boolean): OrderSummary {
  const active = orders.filter((o) => o.status === 'Created')

  return {
    total: orders.length,
    truncated,
    created: active.length,
    cancelled: orders.length - active.length,
    activeAmount: active.reduce((sum, o) => sum + o.totalAmount, 0),
    // A API já devolve do mais recente para o mais antigo.
    latest: orders.slice(0, LATEST_ORDERS),
  }
}

/**
 * Dados reais do dashboard. As APIs não informam totais, então produtos e pedidos são lidos por
 * inteiro (páginas de 100, até 1.000 de cada). Tudo em sequência: saúde dos serviços, catálogo e
 * pedidos, cada bloco com carregamento e erro próprios.
 */
export function useDashboard() {
  const request = useLatestRequest()
  const health = useServicesHealth()

  const products = ref<Section<ProductSummary>>(emptySection())
  const orders = ref<Section<OrderSummary>>(emptySection())
  const loadedAt = shallowRef<Date | null>(null)

  async function loadSection<T>(
    section: { value: Section<T> },
    loader: () => Promise<T>,
  ): Promise<void> {
    section.value = { ...section.value, loading: true, error: null }
    try {
      section.value = { data: await loader(), loading: false, error: null }
    } catch (caught) {
      if (isCanceled(caught)) throw caught
      if (!isApiError(caught)) throw caught
      section.value = { ...section.value, loading: false, error: caught }
    }
  }

  async function refresh(): Promise<void> {
    const signal = request.start()

    try {
      await health.refresh()
      await loadSection(products, async () => {
        const result = await catalogService.listAll(signal)
        return summarizeProducts(result.products, result.truncated)
      })
      await loadSection(orders, async () => {
        const result = await orderService.listAll(signal)
        return summarizeOrders(result.orders, result.truncated)
      })
      loadedAt.value = new Date()
    } catch (caught) {
      if (!isCanceled(caught)) throw caught
    }
  }

  const loading = computed(
    () => health.loading.value || products.value.loading || orders.value.loading,
  )

  return { health, products, orders, loadedAt, loading, refresh }
}
