import { computed, ref, shallowRef, watch } from 'vue'

import { isCanceled } from '@/composables/useLatestRequest'
import { usePolling } from '@/composables/usePolling'
import { env } from '@/config/env'
import {
  NOTIFICATIONS_MAX,
  notificationService,
} from '@/modules/notifications/services/notificationService'
import { ApiError, isApiError } from '@/services/apiError'
import { healthService, type HealthResult } from '@/services/healthService'
import type { Order } from '@/types/api'

import { orderService } from '../services/orderService'
import {
  buildTrackingSteps,
  isTrackingComplete,
  type NotificationLookup,
} from '../utils/orderTracking'

/**
 * Acompanhamento de um pedido por polling (VITE_ORDER_POLLING_INTERVAL_MS). Cada rodada consulta,
 * em sequência: o pedido (Gateway), o health check do Order Service (outbox) e as notificações
 * recentes (Notification Service). O polling para quando a última etapa é confirmada, ao sair da
 * tela e enquanto a aba está oculta.
 */
export function useOrderTracking(id: () => string) {
  const order = shallowRef<Order | null>(null)
  /** Erro ao obter o pedido. Com o pedido já na tela, a tela continua e mostra o aviso. */
  const orderError = shallowRef<ApiError | null>(null)
  const notification = shallowRef<NotificationLookup | null>(null)
  const orderHealth = shallowRef<HealthResult | null>(null)
  const now = ref(new Date())

  const steps = computed(() =>
    order.value
      ? buildTrackingSteps({
          order: order.value,
          notification: notification.value,
          orderHealth: orderHealth.value,
          now: now.value,
        })
      : [],
  )

  const complete = computed(() => isTrackingComplete(steps.value))

  async function lookupNotification(orderId: string, signal: AbortSignal): Promise<void> {
    try {
      const records = await notificationService.listRecent(NOTIFICATIONS_MAX, signal)
      const record = records.find((r) => r.orderId === orderId)
      notification.value = record ? { status: 'found', record } : { status: 'not-found' }
    } catch (caught) {
      if (isCanceled(caught)) throw caught
      if (!isApiError(caught)) throw caught
      notification.value = { status: 'unavailable' }
    }
  }

  async function tick(signal: AbortSignal): Promise<void> {
    try {
      order.value = await orderService.getById(id(), signal)
      orderError.value = null
    } catch (caught) {
      if (isCanceled(caught)) return
      if (!isApiError(caught)) throw caught
      orderError.value = caught
      // Pedido inexistente não vai aparecer depois: não há o que acompanhar.
      if (caught.kind === 'notFound') {
        order.value = null
        polling.stop()
      }
      return
    }

    try {
      // Já confirmada, a notificação não muda mais; o outbox também deixa de importar.
      // O health check vem antes: o cabeçalho Date dele dá o relógio do Order Service.
      if (notification.value?.status !== 'found') {
        orderHealth.value = await healthService.check('order', 'health', signal)
        await lookupNotification(order.value.id, signal)
      }
    } catch (caught) {
      if (isCanceled(caught)) return
      throw caught
    }

    // A idade do pedido compara createdAt (relógio do Order Service) com "agora". Usar o relógio do
    // navegador erra quando os dois divergem (container ou VM com hora diferente da máquina).
    now.value = orderHealth.value?.serverDate ?? new Date()
    if (complete.value) polling.stop()
  }

  const polling = usePolling(tick, env.orderPollingIntervalMs)

  // Outro pedido na mesma tela (navegação entre detalhes): recomeça do zero.
  watch(
    id,
    () => {
      order.value = null
      orderError.value = null
      notification.value = null
      orderHealth.value = null
      polling.start()
    },
    { immediate: true },
  )

  return {
    order,
    orderError,
    steps,
    complete,
    polling,
    intervalMs: env.orderPollingIntervalMs,
    /** Depois de uma ação na tela (cancelar), sem esperar a próxima rodada. */
    setOrder: (updated: Order) => (order.value = updated),
  }
}
