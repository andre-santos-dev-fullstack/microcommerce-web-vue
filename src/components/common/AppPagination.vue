<script setup lang="ts">
import { ChevronLeft, ChevronRight } from '@lucide/vue'

/**
 * Rodapé das listagens. As APIs do MicroCommerce não informam o total de registros, então a
 * navegação é por anterior/próxima; `hasNext` vem de `fetchPage`, que confere se há registro
 * depois desta página.
 */
defineProps<{
  hasNext: boolean
  /** Quantos registros a página trouxe. */
  count: number
  /** Quantos sobraram após um filtro local, quando há; vira "3 de 20 registros". */
  shown?: number
  disabled?: boolean
}>()

const page = defineModel<number>('page', { required: true })
</script>

<template>
  <div class="app-pagination">
    <p class="app-pagination__summary" aria-live="polite">
      Página {{ page }} ·
      <template v-if="shown !== undefined && shown !== count">{{ shown }} de </template>
      {{ count }} {{ count === 1 ? 'registro' : 'registros' }}
    </p>

    <nav v-if="page > 1 || hasNext" aria-label="Paginação" class="app-pagination__nav">
      <button
        type="button"
        class="page-button"
        :disabled="disabled || page <= 1"
        @click="page = page - 1"
      >
        <ChevronLeft :size="16" aria-hidden="true" />
        Anterior
      </button>
      <button
        type="button"
        class="page-button"
        :disabled="disabled || !hasNext"
        @click="page = page + 1"
      >
        Próxima
        <ChevronRight :size="16" aria-hidden="true" />
      </button>
    </nav>
  </div>
</template>

<style scoped lang="scss">
@use '@/assets/styles/tokens' as *;

.app-pagination {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: $space-3;
  min-height: 2rem;
}

.app-pagination__summary {
  margin: 0;
  font-size: $font-size-sm;
  color: $color-text-secondary;
}

.app-pagination__nav {
  display: flex;
  gap: $space-1;
}

.page-button {
  display: inline-flex;
  align-items: center;
  gap: $space-1;
  height: 2rem;
  padding: 0 $space-3;
  font-size: $font-size-sm;
  font-weight: $font-weight-medium;
  color: $color-text-secondary;
  background: transparent;
  border: $border-width solid $color-border;
  border-radius: $radius-md;
  transition:
    background-color $transition-fast,
    color $transition-fast;

  &:hover:not(:disabled) {
    color: $color-text;
    background: $gray-100;
  }

  &:focus-visible {
    outline: none;
    box-shadow: $focus-ring;
  }

  &:disabled {
    color: $gray-300;
    cursor: not-allowed;
  }
}
</style>
