import type { HealthResult } from '@/services/healthService'
import type { NotificationRecord, Order } from '@/types/api'
import { formatDateTime } from '@/utils/format'

/**
 * Etapas do pedido montadas só com o que o backend informa. O MicroCommerce não guarda histórico
 * de eventos: cada etapa diz de onde vem a confirmação e, quando não há, mostra isso em vez de
 * presumir sucesso.
 *
 * - `done`: o backend confirmou (dado do próprio pedido ou registro do Notification Service).
 * - `indirect`: sinal real, mas global, não específico deste pedido (saúde do outbox).
 * - `pending`: ainda dentro do tempo esperado para acontecer.
 * - `warning`: o backend indica problema (eventos represados no outbox).
 * - `unknown`: não há como saber agora.
 */
export type StepState = 'done' | 'indirect' | 'pending' | 'warning' | 'unknown'

export interface TrackingStep {
  key: 'created' | 'stock' | 'event' | 'notification'
  title: string
  state: StepState
  detail: string
  /** De onde veio a informação, para quem está demonstrando a arquitetura. */
  source: string
}

/** O health check do outbox só acusa eventos parados há mais de 30 s (OutboxBacklogHealthCheck). */
export const OUTBOX_DELIVERY_WINDOW_MS = 30_000

/** Depois disso, notificação ausente deixa de ser "aguardando" e vira "não encontrada". */
export const NOTIFICATION_WAIT_MS = 2 * 60_000

export type NotificationLookup =
  | { status: 'found'; record: NotificationRecord }
  | { status: 'not-found' }
  /** O Notification Service não respondeu (ou o proxy não está configurado). */
  | { status: 'unavailable' }

export interface TrackingInput {
  order: Order
  notification: NotificationLookup | null
  /** /health completo do Order Service, que inclui o check do outbox. */
  orderHealth: HealthResult | null
  now: Date
}

function eventStep({ order, notification, orderHealth, now }: TrackingInput): TrackingStep {
  const base = { key: 'event', title: 'Evento publicado' } as const
  const age = now.getTime() - new Date(order.createdAt).getTime()

  if (notification?.status === 'found') {
    return {
      ...base,
      state: 'done',
      detail: 'O OrderCreated chegou ao Notification Service, então foi entregue ao RabbitMQ.',
      source: 'Registro do Notification Service',
    }
  }

  const source = 'Health check do outbox (Order Service /health)'

  switch (orderHealth?.state) {
    case 'degraded':
      return {
        ...base,
        state: 'warning',
        detail:
          'Há eventos aguardando entrega há mais de 30 s no outbox do Order Service. O RabbitMQ ' +
          'pode estar fora; o evento é entregue quando ele voltar.',
        source,
      }
    case 'healthy':
      return age <= OUTBOX_DELIVERY_WINDOW_MS
        ? {
            ...base,
            state: 'pending',
            detail:
              'Gravado no outbox junto com o pedido; a entrega ao RabbitMQ está em andamento.',
            source,
          }
        : {
            ...base,
            state: 'indirect',
            detail:
              'O outbox está em dia: nenhum evento espera entrega há mais de 30 s. É um sinal ' +
              'geral do serviço; o backend não informa a entrega de cada pedido.',
            source,
          }
    default:
      return {
        ...base,
        state: 'unknown',
        detail: orderHealth
          ? `Não foi possível avaliar o outbox: ${orderHealth.detail}`
          : 'Consultando o health check do Order Service…',
        source,
      }
  }
}

function notificationStep({ order, notification, now }: TrackingInput): TrackingStep {
  const base = {
    key: 'notification',
    title: 'Notificação processada',
    source: 'GET /api/notifications (Notification Service)',
  } as const
  const age = now.getTime() - new Date(order.createdAt).getTime()

  if (!notification) {
    return { ...base, state: 'unknown', detail: 'Consultando o Notification Service…' }
  }

  switch (notification.status) {
    case 'found':
      return {
        ...base,
        state: 'done',
        detail:
          `E-mail “${notification.record.subject}” para ${notification.record.recipient} ` +
          `processado em ${formatDateTime(notification.record.sentAt)}.`,
      }
    case 'unavailable':
      return {
        ...base,
        state: 'unknown',
        detail: 'O Notification Service não respondeu; não há como confirmar agora.',
      }
    case 'not-found':
      return age <= NOTIFICATION_WAIT_MS
        ? {
            ...base,
            state: 'pending',
            detail: 'Aguardando o Notification Service consumir o evento.',
          }
        : {
            ...base,
            state: 'unknown',
            detail:
              'Não está no registro do Notification Service. O registro fica em memória: some ' +
              'quando o serviço reinicia, e só as 100 notificações mais recentes são consultadas.',
          }
  }
}

export function buildTrackingSteps(input: TrackingInput): TrackingStep[] {
  const { order } = input

  return [
    {
      key: 'created',
      title: 'Pedido criado',
      state: 'done',
      detail: `Registrado em ${formatDateTime(order.createdAt)}.`,
      source: 'Order Service',
    },
    {
      key: 'stock',
      title: 'Estoque validado',
      state: 'done',
      detail:
        'O Order Service só grava o pedido depois de conferir produto, preço e estoque no ' +
        'Catalog. Não há reserva: o estoque do catálogo não é baixado.',
      source: 'Garantido pela criação (Order → Catalog via HTTP)',
    },
    eventStep(input),
    notificationStep(input),
  ]
}

/** Nada mais a acompanhar: a última etapa foi confirmada. */
export function isTrackingComplete(steps: readonly TrackingStep[]): boolean {
  return steps.every((step) => step.state === 'done')
}
