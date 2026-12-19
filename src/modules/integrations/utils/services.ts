import type { HealthProbe, HealthResult, ServiceName } from '@/services/healthService'
import type { HealthState } from '@/types/health'

export type ComponentKey = ServiceName | 'rabbitmq'

export interface ProbeDefinition {
  probe: HealthProbe
  /** O que esta sonda verifica neste serviço, conforme os checks registrados no backend. */
  meaning: string
}

export interface ServiceDefinition {
  key: ServiceName
  name: string
  /** O que o health check consultado cobre, conforme os checks registrados no backend. */
  covers: string
  /** Sonda que define o estado do serviço no resumo. */
  probe: HealthProbe
  /** Sondas mostradas no painel de integrações. */
  probes: readonly ProbeDefinition[]
}

const LIVE: ProbeDefinition = {
  probe: 'health/live',
  meaning: 'O processo responde; nenhuma dependência é consultada.',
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
    // Sem checks registrados, live, ready e health respondem igual: uma sonda basta.
    probes: [
      {
        probe: 'health',
        meaning: 'O processo do Gateway responde. Não consulta os serviços para onde ele roteia.',
      },
    ],
  },
  {
    key: 'catalog',
    name: 'Catalog Service',
    covers: 'Processo e banco do catálogo.',
    probe: 'health',
    probes: [
      LIVE,
      { probe: 'health/ready', meaning: 'Banco do catálogo (PostgreSQL) acessível.' },
      { probe: 'health', meaning: 'Todos os checks: hoje, só o banco do catálogo.' },
    ],
  },
  {
    key: 'order',
    name: 'Order Service',
    covers: 'Processo, banco de pedidos e entrega do outbox.',
    probe: 'health',
    probes: [
      LIVE,
      {
        probe: 'health/ready',
        meaning:
          'Banco de pedidos acessível. O RabbitMQ fica de fora: com o outbox, o serviço aceita pedidos sem ele.',
      },
      {
        probe: 'health',
        meaning:
          'Banco, MassTransit e outbox: Degraded quando há eventos sem entrega há mais de 30 s.',
      },
    ],
  },
  {
    key: 'notification',
    name: 'Notification Service',
    covers: 'Processo e conexão com o RabbitMQ.',
    probe: 'health/ready',
    probes: [
      LIVE,
      {
        probe: 'health/ready',
        meaning: 'Conexão do MassTransit com o RabbitMQ, o único check essencial do serviço.',
      },
    ],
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
  /** Resultado de cada sonda, quando o levantamento é detalhado (painel de integrações). */
  probes?: { probe: HealthProbe; meaning: string; result: HealthResult | undefined }[]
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
