import { servicesApi } from '@/services/api'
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
    const { data } = await servicesApi.get<NotificationRecord[]>(
      '/notification/api/notifications',
      { params: { count: Math.min(Math.max(count, 1), NOTIFICATIONS_MAX) }, signal },
    )
    return data
  },
}
