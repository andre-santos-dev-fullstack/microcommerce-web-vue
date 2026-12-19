import { isCancel } from 'axios'
import { onBeforeUnmount } from 'vue'

/**
 * Só a requisição mais recente vale: cada `start()` cancela a anterior, e sair da tela cancela a
 * que estiver em andamento. Evita que uma resposta atrasada sobrescreva dados mais novos e que
 * telas desmontadas continuem consultando a API.
 */
export function useLatestRequest() {
  let controller: AbortController | null = null

  function start(): AbortSignal {
    controller?.abort()
    controller = new AbortController()
    return controller.signal
  }

  function cancel(): void {
    controller?.abort()
    controller = null
  }

  onBeforeUnmount(cancel)

  return { start, cancel }
}

/** Erro de requisição cancelada: não é falha, só deve ser ignorado. */
export function isCanceled(error: unknown): boolean {
  return isCancel(error)
}
