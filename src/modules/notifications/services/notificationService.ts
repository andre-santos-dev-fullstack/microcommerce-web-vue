import { servicesApi } from '@/services/api'
import { ApiError } from '@/services/apiError'
import type { NotificationRecord } from '@/types/api'

/** Máximo aceito pelo endpoint (count é limitado a 1–100 no serviço). */
export const NOTIFICATIONS_MAX = 100

/**
 * GET /api/notifications do Notification Service, pelo proxy do Vite (fora do Gateway).
 * Registro em memória e por instância: só o que esta instância processou desde que subiu.
 */
export const notificationService = {
  /** Mais recentes primeiro. */
  async listRecent(count = 20, signal?: AbortSignal): Promise<NotificationRecord[]> {
    const response = await servicesApi.get<unknown>('/notification/api/notifications', {
      params: { count: Math.min(Math.max(count, 1), NOTIFICATIONS_MAX) },
      signal,
    })

    // 200 que não é lista: o proxy aponta para outra coisa que não o Notification Service (outra
    // porta, outro servidor). Sem o proxy, o Vite responde 404, tratado pela tela.
    if (!Array.isArray(response.data)) {
      throw new ApiError(response.status, {
        detail:
          'Resposta inesperada em /_services/notification. Confira NOTIFICATION_SERVICE_URL no .env.',
      })
    }

    return response.data as NotificationRecord[]
  },
}
