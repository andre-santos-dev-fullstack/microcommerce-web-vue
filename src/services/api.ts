import axios, { type AxiosInstance, isAxiosError } from 'axios'

import { env } from '@/config/env'
import type { ProblemDetails } from '@/types/api'

import { ApiError } from './apiError'

function toApiError(error: unknown): ApiError {
  if (isAxiosError<ProblemDetails>(error)) {
    const data: unknown = error.response?.data
    const problem = data && typeof data === 'object' ? (data as ProblemDetails) : undefined
    const rawBody = typeof data === 'string' ? data : undefined
    return new ApiError(error.response?.status, problem, rawBody)
  }
  return new ApiError(undefined, undefined)
}

function create(baseURL: string, timeout: number): AxiosInstance {
  const instance = axios.create({
    baseURL,
    timeout,
    headers: { Accept: 'application/json, application/problem+json' },
  })

  // Cancelamento (AbortController ao sair da tela) segue como está, para quem chamou ignorar.
  instance.interceptors.response.use(undefined, (error: unknown) =>
    Promise.reject(axios.isCancel(error) ? error : toApiError(error)),
  )

  return instance
}

/**
 * API Gateway: produtos e pedidos. Os serviços de cada módulo importam esta instância;
 * componentes nunca fazem chamadas HTTP diretamente.
 */
export const gatewayApi = create(env.apiBaseUrl, 15_000)

/**
 * Serviços internos via proxy do Vite (/_services/<nome>): health checks e notificações, que o
 * Gateway não expõe. Timeout curto: o painel não fica preso esperando um serviço travado.
 */
export const servicesApi = create(env.servicesPrefix, 5_000)
