import type { AxiosInstance } from 'axios'

import type { HealthState } from '@/types/health'

import { isApiError } from './apiError'
import { gatewayApi, servicesApi } from './api'

export type ServiceName = 'gateway' | 'catalog' | 'order' | 'notification'

/** `/health` (todos os checks), `/health/ready` (só os essenciais) ou `/health/live` (processo). */
export type HealthProbe = 'health' | 'health/ready' | 'health/live'

export interface HealthResult {
  state: HealthState
  /** Por que o estado é esse, em uma frase para a tela. */
  detail: string
  /** HTTP devolvido, quando houve resposta. */
  status?: number
  checkedAt: Date
  /**
   * Relógio do serviço (cabeçalho Date), quando legível: os serviços passam pelo proxy na mesma
   * origem; no Gateway, chamado direto, o CORS não expõe o cabeçalho.
   */
  serverDate?: Date
}

function serverDateFrom(headers: Record<string, unknown>): Date | undefined {
  const value = headers['date']
  if (typeof value !== 'string') return undefined
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? undefined : date
}

const BODY_STATES: Record<string, HealthState> = {
  Healthy: 'healthy',
  Degraded: 'degraded',
  Unhealthy: 'unhealthy',
}

/**
 * O Gateway é chamado direto (tem CORS); os serviços, pelo proxy do Vite em /_services/<nome>.
 * Os health checks do ASP.NET respondem texto puro: Healthy/Degraded com 200, Unhealthy com 503.
 */
function target(service: ServiceName): { api: AxiosInstance; path: string } {
  return service === 'gateway'
    ? { api: gatewayApi, path: '' }
    : { api: servicesApi, path: `/${service}` }
}

function stateFromBody(body: unknown): HealthState | undefined {
  return typeof body === 'string' ? BODY_STATES[body.trim()] : undefined
}

export const healthService = {
  /**
   * Não lança por falha HTTP: qualquer uma vira um estado (só o cancelamento por `signal` é
   * repassado). Só é `unhealthy` quando o serviço respondeu
   * dizendo isso ou quando o proxy confirmou que ele não aceita conexão; sem resposta
   * interpretável, é `unknown`.
   */
  async check(
    service: ServiceName,
    probe: HealthProbe = 'health',
    signal?: AbortSignal,
  ): Promise<HealthResult> {
    const { api, path } = target(service)
    const checkedAt = new Date()

    try {
      const response = await api.get<string>(`${path}/${probe}`, {
        responseType: 'text',
        // Sem isso o Axios tenta JSON.parse no texto e falha silenciosamente para "Healthy".
        transformResponse: (data: unknown) => data,
        signal,
      })
      const state = stateFromBody(response.data)
      const serverDate = serverDateFrom(response.headers as Record<string, unknown>)
      return state
        ? {
            state,
            detail: `Respondeu ${response.data}.`,
            status: response.status,
            checkedAt,
            serverDate,
          }
        : {
            state: 'unknown',
            detail: 'Resposta não reconhecida como health check (proxy configurado?).',
            status: response.status,
            checkedAt,
          }
    } catch (error) {
      if (!isApiError(error)) throw error

      const { status } = error
      const body = error.rawBody
      const state = stateFromBody(body)

      if (state) return { state, detail: `Respondeu ${body}.`, status, checkedAt }
      // O proxy do Vite responde 502 quando a conexão com o serviço falha (evento "error" do
      // http-proxy). Para o Gateway, chamado direto, falta de conexão chega sem status.
      if (status === 502) {
        return { state: 'unhealthy', detail: 'Não respondeu (sem conexão).', status, checkedAt }
      }
      if (status === undefined) {
        return {
          state: service === 'gateway' ? 'unhealthy' : 'unknown',
          detail:
            service === 'gateway'
              ? 'Não respondeu (sem conexão).'
              : 'Sem resposta do proxy do Vite.',
          checkedAt,
        }
      }
      return { state: 'unknown', detail: `HTTP ${status} inesperado.`, status, checkedAt }
    }
  },
}
