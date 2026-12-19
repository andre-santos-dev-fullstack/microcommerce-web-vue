<script setup lang="ts">
import type { Component } from 'vue'

import type { Tone } from '@/types/ui'
import { formatNumber } from '@/utils/format'

defineProps<{
  label: string
  /** null enquanto carrega ou quando a fonte falhou (`unavailable`). */
  value: number | null
  icon: Component
  tone: Tone
  /** Texto curto abaixo do número: de onde vem ou o que significa. */
  hint?: string
  /** O total pode ser maior (leitura limitada): mostra "1.000+". */
  atLeast?: boolean
  unavailable?: boolean
}>()
</script>

<template>
  <div class="card stat-card h-100">
    <div class="card-body">
      <span class="stat-card__icon" :class="`tone-${tone}`">
        <component :is="icon" :size="18" aria-hidden="true" />
      </span>
      <p class="stat-card__label">{{ label }}</p>
      <p v-if="unavailable" class="stat-card__value is-muted" title="Fonte indisponível">—</p>
      <p v-else-if="value === null" class="stat-card__value">
        <span class="placeholder-glow"><span class="placeholder col-6 rounded" /></span>
        <span class="visually-hidden">Carregando</span>
      </p>
      <p v-else class="stat-card__value">
        {{ formatNumber(value) }}<span v-if="atLeast" title="Há mais do que o carregado">+</span>
      </p>
      <p v-if="hint" class="stat-card__hint">{{ hint }}</p>
    </div>
  </div>
</template>

<style scoped lang="scss">
@use 'sass:list';
@use '@/assets/styles/tokens' as *;

.stat-card__icon {
  display: inline-grid;
  place-items: center;
  width: 2.25rem;
  height: 2.25rem;
  margin-bottom: $space-4;
  border-radius: $radius-md;
}

@each $name, $pair in $tones {
  .tone-#{$name} {
    color: list.nth($pair, 2);
    background: list.nth($pair, 1);
  }
}

.stat-card__label {
  margin-bottom: $space-1;
  font-size: $font-size-sm;
  color: $color-text-secondary;
}

.stat-card__value {
  margin: 0;
  font-size: $font-size-2xl;
  font-weight: $font-weight-semibold;
  font-variant-numeric: tabular-nums;
  line-height: $line-height-tight;

  &.is-muted {
    color: $color-text-muted;
  }
}

.stat-card__hint {
  margin: $space-2 0 0;
  font-size: $font-size-xs;
  color: $color-text-muted;
}
</style>
