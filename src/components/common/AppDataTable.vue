<script setup lang="ts" generic="T extends { id: string }">
import type { TableColumn } from '@/types/ui'

import AppLoading from './AppLoading.vue'

/**
 * Tabela de listagem: cabeçalho a partir das colunas e cada célula por slot (`cell-{key}`), para
 * que a tela decida o conteúdo (badge, link, ações) sem a tabela conhecer o tipo da linha.
 * Ao recarregar com linhas na tela, mantém-nas esmaecidas em vez de piscar o carregamento.
 */
const { loading = false, caption } = defineProps<{
  columns: readonly TableColumn[]
  rows: readonly T[]
  loading?: boolean
  /** Descrição da tabela para leitor de tela. */
  caption?: string
}>()

defineSlots<{
  [key: `cell-${string}`]: (props: { row: T }) => unknown
  empty?: () => unknown
}>()

function cellText(row: T, key: string): string {
  const value = (row as Record<string, unknown>)[key]
  return value === null || value === undefined ? '' : String(value)
}
</script>

<template>
  <div class="data-table" :class="{ 'is-reloading': loading && rows.length }" :aria-busy="loading">
    <AppLoading v-if="loading && !rows.length" />

    <template v-else-if="rows.length">
      <div class="table-responsive">
        <!-- aria-label em vez de <caption>: o .visually-hidden do Bootstrap não se aplica a caption
             e a legenda ocuparia espaço, gerando rolagem vertical na tabela. -->
        <table class="table table-hover align-middle mb-0" :aria-label="caption">
          <thead>
            <tr>
              <th v-for="column in columns" :key="column.key" scope="col" :class="column.class">
                <span :class="{ 'visually-hidden': column.srOnly }">{{ column.label }}</span>
              </th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="row in rows" :key="row.id">
              <td v-for="column in columns" :key="column.key" :class="column.class">
                <slot :name="`cell-${column.key}`" :row="row">{{ cellText(row, column.key) }}</slot>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </template>

    <slot v-else name="empty" />
  </div>
</template>

<style scoped lang="scss">
@use '@/assets/styles/tokens' as *;

.data-table {
  transition: opacity $transition-fast;

  &.is-reloading {
    pointer-events: none;
    opacity: 0.55;
  }
}

.table {
  thead th {
    font-size: $font-size-xs;
    color: $color-text-muted;
    text-transform: uppercase;
    letter-spacing: 0.04em;
    white-space: nowrap;
    background: $gray-50;
  }

  th:first-child,
  td:first-child {
    padding-left: $space-5;
  }

  th:last-child,
  td:last-child {
    padding-right: $space-5;
  }

  tbody tr:last-child td {
    border-bottom: 0;
  }
}
</style>
