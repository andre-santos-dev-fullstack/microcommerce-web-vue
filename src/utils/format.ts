const LOCALE = 'pt-BR'

const dateTimeFormatter = new Intl.DateTimeFormat(LOCALE, {
  dateStyle: 'short',
  timeStyle: 'short',
})
const relativeFormatter = new Intl.RelativeTimeFormat(LOCALE, { numeric: 'auto' })
const numberFormatter = new Intl.NumberFormat(LOCALE)
// Mesma moeda do e-mail do Notification Service ("R$ 1.234,56").
const currencyFormatter = new Intl.NumberFormat(LOCALE, { style: 'currency', currency: 'BRL' })

/** Datas da API vêm em UTC (ISO 8601); a exibição é no fuso do navegador. 19/12/2026, 14:30 */
export function formatDateTime(value: string): string {
  return dateTimeFormatter.format(new Date(value))
}

export function formatNumber(value: number): string {
  return numberFormatter.format(value)
}

/** R$ 1.299,90 */
export function formatCurrency(value: number): string {
  return currencyFormatter.format(value)
}

/** Primeiros 8 caracteres do GUID, como no assunto do e-mail ("Pedido 3f2a9c1b confirmado"). */
export function shortId(id: string): string {
  return id.slice(0, 8)
}

const RELATIVE_UNITS: [Intl.RelativeTimeFormatUnit, number][] = [
  ['year', 365 * 24 * 60 * 60],
  ['month', 30 * 24 * 60 * 60],
  ['week', 7 * 24 * 60 * 60],
  ['day', 24 * 60 * 60],
  ['hour', 60 * 60],
  ['minute', 60],
]

/** "há 3 horas", "ontem". Abaixo de um minuto: "agora". */
export function formatRelative(value: string, now: Date = new Date()): string {
  const seconds = (new Date(value).getTime() - now.getTime()) / 1000

  for (const [unit, size] of RELATIVE_UNITS) {
    if (Math.abs(seconds) >= size) {
      return relativeFormatter.format(Math.round(seconds / size), unit)
    }
  }

  return 'agora'
}
