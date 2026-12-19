import { computed } from 'vue'
import { useRoute } from 'vue-router'

import { usePagedList } from '@/composables/usePagedList'
import type { OrderStatus } from '@/types/api'
import { queryString } from '@/utils/text'

import { orderService } from '../services/orderService'

const PAGE_SIZE = 20

const STATUSES: readonly OrderStatus[] = ['Created', 'Cancelled']

function isOrderStatus(value: string): value is OrderStatus {
  return (STATUSES as readonly string[]).includes(value)
}

/**
 * Listagem de pedidos, do mais recente para o mais antigo, com filtro de status (?status=Created).
 * O filtro é local, sobre a página carregada: o Order Service não filtra por status.
 */
export function useOrderList() {
  const route = useRoute()
  const list = usePagedList(orderService.list, PAGE_SIZE)

  const status = computed<OrderStatus | ''>({
    get: () => {
      const value = queryString(route.query.status)
      return isOrderStatus(value) ? value : ''
    },
    set: (value) => list.updateQuery({ status: value || undefined }),
  })

  const visibleOrders = computed(() =>
    status.value
      ? list.items.value.filter((order) => order.status === status.value)
      : list.items.value,
  )

  return {
    orders: list.items,
    visibleOrders,
    hasNext: list.hasNext,
    loading: list.loading,
    error: list.error,
    page: list.page,
    status,
    statuses: STATUSES,
    reload: list.reload,
  }
}
