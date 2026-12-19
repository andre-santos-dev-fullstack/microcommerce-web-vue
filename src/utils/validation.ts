/**
 * Validação de formulários: regras puras que devolvem a mensagem de erro ou null.
 * Antecipa no navegador as regras da API; o servidor valida de novo e os erros dele são
 * mesclados nos mesmos campos (veja `fieldErrorsFromApi`).
 */
export type Rule = (value: string) => string | null

export type FieldErrors<T> = Partial<Record<keyof T & string, string>>

export type Schema<T> = Partial<Record<keyof T & string, Rule[]>>

export const rules = {
  required:
    (message = 'Campo obrigatório.'): Rule =>
    (value) =>
      value.trim() ? null : message,

  maxLength:
    (max: number): Rule =>
    (value) =>
      value.length <= max ? null : `Use no máximo ${max} caracteres.`,

  minLength:
    (min: number): Rule =>
    (value) =>
      value.length >= min ? null : `Use ao menos ${min} caracteres.`,

  // Mesma regra estrutural do domínio: um único @, com texto antes e depois.
  email:
    (message = 'Informe um e-mail válido.'): Rule =>
    (value) =>
      /^[^\s@]+@[^\s@]+$/.test(value.trim()) ? null : message,

  pattern:
    (regex: RegExp, message: string): Rule =>
    (value) =>
      regex.test(value) ? null : message,

  /** Valor monetário entre `min` e `max` (aceita "1.299,90" e "1299.90"). */
  decimal:
    (min: number, max: number, message: string): Rule =>
    (value) => {
      const parsed = parseDecimal(value)
      return parsed !== null && parsed >= min && parsed <= max ? null : message
    },

  /** Número inteiro entre `min` e `max`. */
  integer:
    (min: number, max: number, message: string): Rule =>
    (value) => {
      const parsed = parseInteger(value)
      return parsed !== null && parsed >= min && parsed <= max ? null : message
    },
}

/**
 * Texto do campo → número. Aceita o formato brasileiro ("1.299,90") e o com ponto decimal
 * ("1299.90"). Com vírgula presente, pontos são separadores de milhar. Inválido vira null.
 */
export function parseDecimal(value: string): number | null {
  let text = value.trim().replace(/\s/g, '')
  if (!text) return null

  if (text.includes(',')) text = text.replace(/\./g, '').replace(',', '.')
  if (!/^\d+(\.\d{1,2})?$/.test(text)) return null

  return Number(text)
}

/** Texto do campo → inteiro não negativo; qualquer outra coisa vira null. */
export function parseInteger(value: string): number | null {
  const text = value.trim()
  return /^\d{1,10}$/.test(text) ? Number(text) : null
}

/** Número → texto do campo, no formato brasileiro sem separador de milhar ("1299,90"). */
export function decimalToInput(value: number): string {
  return value.toFixed(2).replace('.', ',')
}

/** Aplica as regras de cada campo; para no primeiro erro de cada um. */
export function validate<T extends Record<keyof T, string>>(
  values: T,
  schema: Schema<T>,
): FieldErrors<T> {
  const errors: FieldErrors<T> = {}

  for (const field of Object.keys(schema) as (keyof T & string)[]) {
    for (const rule of schema[field] ?? []) {
      const message = rule(values[field])
      if (message) {
        errors[field] = message
        break
      }
    }
  }

  return errors
}

export function hasErrors<T>(errors: FieldErrors<T>): boolean {
  return Object.values(errors).some(Boolean)
}

/**
 * Converte os erros por campo da API para o formato do formulário, considerando só os campos que
 * ele exibe. O ASP.NET devolve as chaves com o nome da propriedade C# (`Name`, `StockQuantity`),
 * por isso a comparação ignora maiúsculas.
 */
export function fieldErrorsFromApi<T>(
  apiErrors: Readonly<Record<string, string[]>>,
  fields: readonly (keyof T & string)[],
): FieldErrors<T> {
  const errors: FieldErrors<T> = {}
  const byLowerKey = new Map(
    Object.entries(apiErrors).map(([key, messages]) => [key.toLowerCase(), messages]),
  )

  for (const field of fields) {
    const messages = byLowerKey.get(field.toLowerCase())
    if (messages?.length) errors[field] = messages.join(' ')
  }

  return errors
}
