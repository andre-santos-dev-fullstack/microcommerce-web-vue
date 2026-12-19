/** Minúsculas e sem acentos, para comparar buscas ("cafe" encontra "Café"). */
export function normalizeText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .trim()
}

/** Primeiro valor de um parâmetro de query string do Vue Router. */
export function queryString(value: unknown): string {
  const first = Array.isArray(value) ? value[0] : value
  return typeof first === 'string' ? first : ''
}

/** Parâmetro de query como inteiro positivo; ausente ou inválido vira `fallback`. */
export function queryPositiveInt(value: unknown, fallback = 1): number {
  const parsed = Number(queryString(value))
  return Number.isInteger(parsed) && parsed >= 1 ? parsed : fallback
}
