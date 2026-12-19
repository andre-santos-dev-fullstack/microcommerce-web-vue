import type { OrderStatus } from '@/types/api'
import type { HealthState } from '@/types/health'
import type { Tone } from '@/types/ui'

/** Rótulo e cor de cada valor de status, usados pelo AppStatusBadge e por filtros. */

export const orderStatusLabels: Record<OrderStatus, string> = {
  Created: 'Criado',
  Cancelled: 'Cancelado',
}

export const orderStatusTones: Record<OrderStatus, Tone> = {
  Created: 'accent',
  Cancelled: 'danger',
}

export const healthLabels: Record<HealthState, string> = {
  healthy: 'Saudável',
  degraded: 'Degradado',
  unhealthy: 'Indisponível',
  unknown: 'Desconhecido',
}

export const healthTones: Record<HealthState, Tone> = {
  healthy: 'success',
  degraded: 'warning',
  unhealthy: 'danger',
  unknown: 'neutral',
}
