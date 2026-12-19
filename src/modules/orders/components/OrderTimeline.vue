<script setup lang="ts">
import { CircleCheck, CircleDot, CircleHelp, Clock, TriangleAlert } from '@lucide/vue'
import type { Component } from 'vue'

import type { StepState, TrackingStep } from '../utils/orderTracking'

defineProps<{ steps: readonly TrackingStep[] }>()

// Ícone e rótulo em texto para cada estado: a cor nunca é o único sinal.
const states: Record<StepState, { icon: Component; label: string }> = {
  done: { icon: CircleCheck, label: 'Confirmado' },
  indirect: { icon: CircleDot, label: 'Sinal indireto' },
  pending: { icon: Clock, label: 'Aguardando' },
  warning: { icon: TriangleAlert, label: 'Atenção' },
  unknown: { icon: CircleHelp, label: 'Sem confirmação' },
}
</script>

<template>
  <ol class="timeline">
    <li
      v-for="(step, index) in steps"
      :key="step.key"
      class="timeline__step"
      :class="`is-${step.state}`"
    >
      <span class="timeline__marker" aria-hidden="true">
        <component :is="states[step.state].icon" :size="18" />
      </span>

      <div class="timeline__body">
        <p class="timeline__title">
          <span class="timeline__number">{{ index + 1 }}.</span>
          {{ step.title }}
          <span class="timeline__state">{{ states[step.state].label }}</span>
        </p>
        <p class="timeline__detail">{{ step.detail }}</p>
        <p class="timeline__source">Fonte: {{ step.source }}</p>
      </div>
    </li>
  </ol>
</template>

<style scoped lang="scss">
@use '@/assets/styles/tokens' as *;

.timeline {
  padding: 0;
  margin: 0;
  list-style: none;
}

.timeline__step {
  --step-color: #{$gray-500};
  --step-bg: #{$gray-100};

  position: relative;
  display: flex;
  gap: $space-4;
  padding-bottom: $space-5;

  // Linha que liga um marcador ao próximo.
  &:not(:last-child)::before {
    position: absolute;
    top: 2.25rem;
    bottom: $space-1;
    left: calc(1rem - 1px);
    width: 2px;
    content: '';
    background: $color-border;
  }

  &:last-child {
    padding-bottom: 0;
  }

  &.is-done {
    --step-color: #{$green-700};
    --step-bg: #{$green-50};

    &:not(:last-child)::before {
      background: rgba($green-700, 0.35);
    }
  }

  &.is-indirect {
    --step-color: #{$teal-700};
    --step-bg: #{$teal-50};
  }

  &.is-pending {
    --step-color: #{$blue-700};
    --step-bg: #{$blue-50};
  }

  &.is-warning {
    --step-color: #{$amber-700};
    --step-bg: #{$amber-50};
  }
}

.timeline__marker {
  display: inline-grid;
  flex-shrink: 0;
  place-items: center;
  width: 2rem;
  height: 2rem;
  color: var(--step-color);
  background: var(--step-bg);
  border-radius: 50%;

  // "Sem confirmação": contorno tracejado, para não parecer uma etapa concluída.
  .is-unknown & {
    background: transparent;
    border: 1.5px dashed $gray-400;
  }
}

.timeline__body {
  min-width: 0;
  padding-top: 0.3rem;
}

.timeline__title {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: $space-2;
  margin-bottom: $space-1;
  font-weight: $font-weight-semibold;
}

.timeline__number {
  color: $color-text-muted;
}

.timeline__state {
  padding: 0 $space-2;
  font-size: $font-size-xs;
  font-weight: $font-weight-medium;
  color: var(--step-color);
  background: var(--step-bg);
  border-radius: $radius-pill;

  .is-unknown & {
    background: $gray-100;
  }
}

.timeline__detail {
  margin-bottom: $space-1;
  font-size: $font-size-sm;
  color: $color-text-secondary;
}

.timeline__source {
  margin: 0;
  font-size: $font-size-xs;
  color: $color-text-muted;
}
</style>
