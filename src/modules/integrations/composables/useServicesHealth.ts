import { computed, ref, shallowRef } from 'vue'

import { isCanceled, useLatestRequest } from '@/composables/useLatestRequest'
import {
  healthService,
  type HealthProbe,
  type HealthResult,
  type ServiceName,
} from '@/services/healthService'

import { deriveRabbitMq, SERVICES, type ComponentStatus } from '../utils/services'

type ResultKey = `${ServiceName}:${HealthProbe}`

/**
 * Estado do Gateway, dos três serviços e do RabbitMQ (derivado). As consultas são em sequência;
 * sair da tela cancela a que estiver em andamento.
 *
 * Com `detailed`, consulta todas as sondas de cada serviço (live, ready, health), para o painel
 * de integrações; sem, só a sonda principal, para o dashboard.
 */
export function useServicesHealth(options: { detailed?: boolean } = {}) {
  const request = useLatestRequest()

  const results = shallowRef<Partial<Record<ResultKey, HealthResult>>>({})
  const loading = ref(false)
  const checkedAt = ref<Date | null>(null)

  const result = (service: ServiceName, probe: HealthProbe) => results.value[`${service}:${probe}`]

  const components = computed<ComponentStatus[]>(() => {
    const services = SERVICES.map((service): ComponentStatus => {
      const main = result(service.key, service.probe)
      return {
        key: service.key,
        name: service.name,
        covers: service.covers,
        indirect: false,
        state: main?.state ?? 'unknown',
        detail: main?.detail ?? 'Consultando…',
        checkedAt: main?.checkedAt ?? null,
        probes: options.detailed
          ? service.probes.map((p) => ({ ...p, result: result(service.key, p.probe) }))
          : undefined,
      }
    })

    const rabbit = deriveRabbitMq(result('notification', 'health/ready'), result('order', 'health'))
    return [...services, rabbit]
  })

  async function refresh(): Promise<void> {
    const signal = request.start()
    loading.value = true

    try {
      for (const service of SERVICES) {
        const probes = options.detailed ? service.probes.map((p) => p.probe) : [service.probe]
        for (const probe of probes) {
          const value = await healthService.check(service.key, probe, signal)
          results.value = { ...results.value, [`${service.key}:${probe}`]: value }
        }
      }
      checkedAt.value = new Date()
    } catch (caught) {
      if (!isCanceled(caught)) throw caught
    } finally {
      if (!signal.aborted) loading.value = false
    }
  }

  return { components, loading, checkedAt, refresh }
}
