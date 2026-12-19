<script setup lang="ts">
import { ArrowRight } from '@lucide/vue'
import { computed } from 'vue'

import type { HealthState } from '@/types/health'
import { healthLabels } from '@/utils/status'

import type { ComponentKey, ComponentStatus } from '../utils/services'

const props = defineProps<{ components: readonly ComponentStatus[] }>()

interface Node {
  key: ComponentKey | 'browser'
  label: string
}

interface Lane {
  title: string
  description: string
  nodes: Node[]
  /** Rótulo de cada ligação, entre o nó i e o i+1. */
  links: string[]
}

// O caminho de um pedido pelo sistema, como está no backend.
const lanes: Lane[] = [
  {
    title: 'Requisição (síncrona)',
    description: 'Criar pedido: o Order valida cada item no Catalog antes de gravar.',
    nodes: [
      { key: 'browser', label: 'Painel' },
      { key: 'gateway', label: 'API Gateway' },
      { key: 'order', label: 'Order Service' },
      { key: 'catalog', label: 'Catalog Service' },
    ],
    links: ['HTTP', 'YARP', 'HTTP'],
  },
  {
    title: 'Evento (assíncrono)',
    description: 'OrderCreated sai pelo outbox depois do commit e chega ao consumidor.',
    nodes: [
      { key: 'order', label: 'Order Service' },
      { key: 'rabbitmq', label: 'RabbitMQ' },
      { key: 'notification', label: 'Notification Service' },
    ],
    links: ['outbox', 'MassTransit'],
  },
]

const byKey = computed(() => new Map(props.components.map((c) => [c.key, c])))

function state(key: Node['key']): HealthState | 'none' {
  return key === 'browser' ? 'none' : (byKey.value.get(key)?.state ?? 'unknown')
}

function stateLabel(key: Node['key']): string {
  const value = state(key)
  return value === 'none' ? 'você está aqui' : healthLabels[value]
}
</script>

<template>
  <div class="flow">
    <section v-for="lane in lanes" :key="lane.title" class="flow__lane">
      <h3 class="flow__title">{{ lane.title }}</h3>
      <p class="flow__description">{{ lane.description }}</p>

      <ol class="flow__nodes">
        <template v-for="(node, index) in lane.nodes" :key="node.key">
          <li class="flow__node" :class="`is-${state(node.key)}`">
            <span class="flow__dot" aria-hidden="true" />
            <span class="flow__label">{{ node.label }}</span>
            <span class="flow__state">{{ stateLabel(node.key) }}</span>
          </li>
          <li v-if="index < lane.links.length" class="flow__link" aria-hidden="true">
            <span class="flow__link-label">{{ lane.links[index] }}</span>
            <ArrowRight :size="16" class="flow__arrow" />
          </li>
        </template>
      </ol>
    </section>
  </div>
</template>

<style scoped lang="scss">
@use '@/assets/styles/tokens' as *;
@use '@/assets/styles/mixins' as *;

.flow {
  display: grid;
  gap: $space-6;
}

.flow__title {
  margin-bottom: $space-1;
  font-size: $font-size-sm;
  font-weight: $font-weight-semibold;
}

.flow__description {
  margin-bottom: $space-3;
  font-size: $font-size-xs;
  color: $color-text-muted;
}

.flow__nodes {
  display: flex;
  flex-direction: column;
  align-items: stretch;
  gap: $space-1;
  padding: 0;
  margin: 0;
  list-style: none;

  @include media-up(md) {
    flex-direction: row;
    flex-wrap: wrap;
    align-items: center;
  }
}

.flow__node {
  --node-color: #{$gray-500};
  --node-bg: #{$color-surface};

  display: grid;
  grid-template-columns: auto 1fr;
  column-gap: $space-2;
  align-items: center;
  min-width: 9.5rem;
  padding: $space-2 $space-3;
  background: var(--node-bg);
  border: $border-width solid $color-border;
  border-left: 3px solid var(--node-color);
  border-radius: $radius-md;

  &.is-healthy {
    --node-color: #{$green-700};
  }

  &.is-degraded {
    --node-color: #{$amber-500};
    --node-bg: #{$amber-50};
  }

  &.is-unhealthy {
    --node-color: #{$red-700};
    --node-bg: #{$red-50};
  }

  &.is-unknown {
    border-left-style: dashed;
  }

  // O próprio painel não tem estado: teal, para não se confundir com o vermelho de indisponível.
  &.is-none {
    --node-color: #{$color-secondary};
  }
}

.flow__dot {
  grid-row: span 2;
  width: 0.5rem;
  height: 0.5rem;
  background: var(--node-color);
  border-radius: 50%;

  .is-unknown & {
    background: transparent;
    border: 1.5px solid var(--node-color);
  }
}

.flow__label {
  font-size: $font-size-sm;
  font-weight: $font-weight-medium;
}

.flow__state {
  font-size: $font-size-xs;
  color: $color-text-muted;
}

.flow__link {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: $space-1;
  padding: 0 $space-1;
  color: $color-text-muted;

  @include media-down(md) {
    flex-direction: column-reverse;
    padding: $space-1 0;

    .flow__arrow {
      transform: rotate(90deg);
    }
  }
}

.flow__link-label {
  font-family: $font-family-mono;
  font-size: 0.6875rem;
}
</style>
