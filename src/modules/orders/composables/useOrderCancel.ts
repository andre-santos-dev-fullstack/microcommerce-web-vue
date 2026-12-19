import { ref, shallowRef } from 'vue'

import { isApiError } from '@/services/apiError'
import { useToastStore } from '@/stores/toast'
import type { Order } from '@/types/api'
import { shortId } from '@/utils/format'

import { orderService } from '../services/orderService'

/**
 * Fluxo de cancelamento com confirmação, usado pela listagem e pelo detalhe. `onDone` recebe o
 * pedido atualizado quando a API confirma, ou nada quando ela recusa (para a tela recarregar).
 */
export function useOrderCancel(onDone: (order: Order | null) => void) {
  const toast = useToastStore()

  const open = ref(false)
  const cancelling = ref(false)
  const target = shallowRef<Order | null>(null)

  function ask(order: Order): void {
    target.value = order
    open.value = true
  }

  async function confirm(): Promise<void> {
    const order = target.value
    if (!order) return

    cancelling.value = true
    try {
      const cancelled = await orderService.cancel(order.id)
      toast.success(`Pedido ${shortId(order.id)} cancelado.`)
      onDone(cancelled)
    } catch (caught) {
      if (!isApiError(caught)) throw caught
      // 400 aqui é a regra do domínio "O pedido já está cancelado." (cancelado em outra aba).
      toast.error(caught.message, { title: 'Não foi possível cancelar' })
      onDone(null)
    } finally {
      cancelling.value = false
      open.value = false
    }
  }

  return { open, cancelling, target, ask, confirm }
}
