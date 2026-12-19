import { computed, ref, shallowRef } from 'vue'

import { isCanceled, useLatestRequest } from '@/composables/useLatestRequest'
import { healthService, type HealthResult, type ServiceName } from '@/services/healthService'

import { deriveRabbitMq, SERVICES, type ComponentStatus } from '../utils/services'

/**
 * Estado do Gateway, dos três serviços e do RabbitMQ (derivado). As consultas são em sequência,
 * uma por serviço; sair da tela cancela a que estiver em andamento.
 */
export function useServicesHealth() {
  const request = useLatestRequest()

  const results = shallowRef<Partial<Record<ServiceName, HealthResult>>>({})
  const loading = ref(false)
  const checkedAt = ref<Date | null>(null)

  const components = computed<ComponentStatus[]>(() => {
    const services = SERVICES.map((service): ComponentStatus => {
      const result = results.value[service.key]
      return {
        key: service.key,
        name: service.name,
        covers: service.covers,
        indirect: false,
        state: result?.state ?? 'unknown',
        detail: result?.detail ?? 'Consultando…',
        checkedAt: result?.checkedAt ?? null,
      }
    })

    return [...services, deriveRabbitMq(results.value.notification, results.value.order)]
  })

  async function refresh(): Promise<void> {
    const signal = request.start()
    loading.value = true

    try {
      for (const service of SERVICES) {
        const result = await healthService.check(service.key, service.probe, signal)
        results.value = { ...results.value, [service.key]: result }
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
