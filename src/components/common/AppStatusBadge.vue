<script setup lang="ts">
import { computed } from 'vue'

import type { StockLevel } from '@/config/catalog'
import type { OrderStatus } from '@/types/api'
import type { HealthState } from '@/types/health'
import type { Tone } from '@/types/ui'
import {
  healthLabels,
  healthTones,
  orderStatusLabels,
  orderStatusTones,
  stockLevelLabels,
  stockLevelTones,
} from '@/utils/status'

type BadgeProps =
  | { kind: 'order'; value: OrderStatus }
  | { kind: 'health'; value: HealthState }
  | { kind: 'stock'; value: StockLevel }

const props = defineProps<BadgeProps>()

// Função com tipo de retorno explícito: o TypeScript garante que o switch cobre todos os `kind`.
function resolveBadge(): { label: string; tone: Tone } {
  switch (props.kind) {
    case 'order':
      return { label: orderStatusLabels[props.value], tone: orderStatusTones[props.value] }
    case 'health':
      return { label: healthLabels[props.value], tone: healthTones[props.value] }
    case 'stock':
      return { label: stockLevelLabels[props.value], tone: stockLevelTones[props.value] }
  }
}

const badge = computed(resolveBadge)

// "Desconhecido" não pode parecer só mais uma cor: o ponto vazado o separa de "saudável" e
// "indisponível" também para quem não distingue as cores.
const hollow = computed(() => props.kind === 'health' && props.value === 'unknown')
</script>

<template>
  <span class="status-badge" :class="`tone-${badge.tone}`">
    <span class="status-badge__dot" :class="{ 'is-hollow': hollow }" aria-hidden="true" />
    {{ badge.label }}
  </span>
</template>

<style scoped lang="scss">
@use 'sass:list';
@use '@/assets/styles/tokens' as *;

.status-badge {
  display: inline-flex;
  align-items: center;
  gap: 0.375rem;
  padding: 0.125rem 0.625rem;
  font-size: $font-size-xs;
  font-weight: $font-weight-medium;
  line-height: 1.5;
  white-space: nowrap;
  border-radius: $radius-pill;
}

.status-badge__dot {
  width: 0.375rem;
  height: 0.375rem;
  background: currentColor;
  border-radius: 50%;

  &.is-hollow {
    background: transparent;
    border: 1.5px solid currentColor;
  }
}

@each $name, $pair in $tones {
  .tone-#{$name} {
    color: list.nth($pair, 2);
    background: list.nth($pair, 1);
  }
}
</style>
