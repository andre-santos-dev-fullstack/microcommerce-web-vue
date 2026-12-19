import type { ProblemDetails } from '@/types/api'

export type ApiErrorKind =
  'network' | 'validation' | 'notFound' | 'rejected' | 'unavailable' | 'server' | 'unknown'

const DEFAULT_MESSAGES: Record<ApiErrorKind, string> = {
  network: 'Não foi possível conectar ao API Gateway. Verifique se o backend está no ar.',
  validation: 'Alguns campos são inválidos.',
  notFound: 'Registro não encontrado.',
  rejected: 'A operação foi recusada.',
  unavailable: 'Um serviço do backend está indisponível. Tente novamente em instantes.',
  server: 'Erro interno no backend. Tente novamente em instantes.',
  unknown: 'Ocorreu um erro inesperado.',
}

function kindFromStatus(status: number | undefined): ApiErrorKind {
  if (status === undefined) return 'network'
  if (status === 400) return 'validation'
  if (status === 404) return 'notFound'
  // Order Service: pedido válido no formato, mas recusado (produto inexistente, estoque insuficiente).
  if (status === 422) return 'rejected'
  // 502/504 vêm do Gateway (serviço de destino fora do ar); 503 também do Order (Catalog fora).
  if (status === 502 || status === 503 || status === 504) return 'unavailable'
  if (status >= 500) return 'server'
  return 'unknown'
}

/**
 * Erro único que a aplicação recebe de qualquer chamada HTTP. Componentes e stores tratam este
 * tipo, nunca o AxiosError, e decidem pelo `kind`, não pelo texto.
 */
export class ApiError extends Error {
  readonly kind: ApiErrorKind
  readonly status: number | undefined
  readonly traceId: string | undefined
  /** 400 de validação: campo (PascalCase, como vem do C#) → mensagens. */
  readonly fieldErrors: Readonly<Record<string, string[]>>
  /** 422 do Order Service: motivos da recusa, um por item. */
  readonly reasons: readonly string[]
  /** Corpo em texto puro, quando não é ProblemDetails (ex.: "Unhealthy" de um health check). */
  readonly rawBody: string | undefined

  constructor(status: number | undefined, problem: ProblemDetails | undefined, rawBody?: string) {
    const kind = kindFromStatus(status)

    // Só `detail` é texto do backend em português. `title` de 400 de modelo e de 404 vem em inglês
    // do ASP.NET, e o de 500 é genérico: nesses casos a mensagem padrão é mais útil.
    const message = (kind !== 'server' && problem?.detail) || DEFAULT_MESSAGES[kind]

    super(message)
    this.name = 'ApiError'
    this.kind = kind
    this.status = status
    this.traceId = problem?.traceId
    this.rawBody = rawBody

    const errors = problem?.errors
    this.reasons = Array.isArray(errors) ? errors : []
    this.fieldErrors = errors && !Array.isArray(errors) ? errors : {}
  }
}

export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError
}
