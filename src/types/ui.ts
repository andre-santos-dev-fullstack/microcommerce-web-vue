/** Tons de cor semânticos da interface; cada um tem par (fundo, texto) em `$tones` (_tokens.scss). */
export type Tone = 'neutral' | 'brand' | 'accent' | 'success' | 'warning' | 'danger' | 'info'

/** Opção de select e de filtro. */
export interface SelectOption<V extends string = string> {
  value: V
  label: string
}

/** Coluna do AppDataTable: `key` identifica o slot `cell-{key}` que renderiza a célula. */
export interface TableColumn {
  key: string
  label: string
  /** Classes da coluna (th e td), ex.: 'text-end', 'd-none d-md-table-cell'. */
  class?: string
  /** Rótulo só para leitor de tela (ex.: coluna de ações). */
  srOnly?: boolean
}
