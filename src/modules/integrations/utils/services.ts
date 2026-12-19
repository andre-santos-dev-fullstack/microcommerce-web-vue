import type { HealthProbe, HealthResult, ServiceName } from '@/services/healthService'
import type { HealthState } from '@/types/health'

export type ComponentKey = ServiceName | 'rabbitmq'

export interface ServiceDefinition {
  key: ServiceName
  name: string
  /** O que o health check consultado cobre, conforme os checks registrados no backend. */
  covers: string
  probe: HealthProbe
}

/**
 * Serviços com health check próprio. A sonda escolhida é a que diz mais sobre a função de cada
 * um (ver docs/analise-backend.md):
 * - Gateway: não tem checks; só diz que o processo dele responde.
 * - Catalog: banco do catálogo.
 * - Order: banco (essencial) e outbox (Degraded quando há eventos represados), por isso /health.
 * - Notification: conexão com o RabbitMQ, seu único check essencial.
 */
export const SERVICES: readonly ServiceDefinition[] = [
  {
    key: 'gateway',
    name: 'API Gateway',
    covers: 'Processo do Gateway (não verifica os serviços atrás dele).',
    probe: 'health',
  },
  {
    key: 'catalog',
    name: 'Catalog Service',
    covers: 'Processo e banco do catálogo.',
    probe: 'health',
  },
  {
    key: 'order',
    name: 'Order Service',
    covers: 'Processo, banco de pedidos e entrega do outbox.',
    probe: 'health',
  },
  {
    key: 'notification',
    name: 'Notification Service',
    covers: 'Processo e conexão com o RabbitMQ.',
    probe: 'health/ready',
  },
]

export interface ComponentStatus {
  key: ComponentKey
  name: string
  state: HealthState
  detail: string
  covers: string
  /** Estado deduzido de outro serviço, não consultado no próprio componente. */
  indirect: boolean
  checkedAt: Date | null
}

/**
 * O RabbitMQ não tem endpoint acessível ao navegador (o management exige credenciais). O sinal
 * real disponível é a readiness do Notification Service, cujo único check essencial é a conexão
 * do MassTransit com o broker. A resposta do Gateway não diz nada sobre ele.
 */
export function deriveRabbitMq(
  notification: HealthResult | undefined,
  order: HealthResult | undefined,
): ComponentStatus {
  const base = {
    key: 'rabbitmq',
    name: 'RabbitMQ',
    covers: 'Conexão do Notification Service com o broker (sinal indireto).',
    indirect: true,
    checkedAt: notification?.checkedAt ?? null,
  } as const

  if (!notification) {
    return { ...base, state: 'unknown', detail: 'Aguardando o Notification Service.' }
  }

  // Sem resposta do Notification (ou resposta não reconhecida), não há sinal sobre o broker.
  if (notification.state === 'unknown' || notification.status === undefined) {
    return {
      ...base,
      state: 'unknown',
      detail: 'Sem resposta do Notification Service, não há como avaliar o broker.',
    }
  }
  if (notification.status === 502) {
    return {
      ...base,
      state: 'unknown',
      detail: 'O Notification Service está fora; não há outro sinal sobre o broker.',
    }
  }

  if (notification.state === 'unhealthy') {
    return {
      ...base,
      state: 'unhealthy',
      detail: 'O Notification Service responde, mas não está conectado ao broker.',
    }
  }

  if (order?.state === 'degraded') {
    return {
      ...base,
      state: 'degraded',
      detail:
        'O Notification Service está conectado, mas o outbox do Order Service tem eventos ' +
        'aguardando entrega há mais de 30 s.',
    }
  }

  return {
    ...base,
    state: notification.state,
    detail: 'O Notification Service está conectado ao broker.',
  }
}
