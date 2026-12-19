<script setup lang="ts">
import AppStatusBadge from '@/components/common/AppStatusBadge.vue'

import type { ComponentStatus } from '../utils/services'

const { component } = defineProps<{ component: ComponentStatus }>()

// O Gateway é chamado direto; os serviços, pelo proxy do Vite (não estão no Gateway nem têm CORS).
const route =
  component.key === 'gateway' ? 'VITE_API_BASE_URL' : `proxy /_services/${component.key}`

const timeFormatter = new Intl.DateTimeFormat('pt-BR', { timeStyle: 'medium' })
</script>

<template>
  <section class="card h-100 service-card" :class="`is-${component.state}`">
    <header class="service-card__header">
      <div class="min-w-0">
        <h3 class="h6 mb-1">
          {{ component.name }}
          <span v-if="component.indirect" class="service-card__tag">sinal indireto</span>
        </h3>
        <p class="service-card__covers">{{ component.covers }}</p>
      </div>
      <AppStatusBadge kind="health" :value="component.state" />
    </header>

    <div class="service-card__body">
      <p class="service-card__detail">{{ component.detail }}</p>

      <table v-if="component.probes" class="probe-table">
        <caption class="visually-hidden">
          Sondas de saúde de
          {{
            component.name
          }}
        </caption>
        <tbody>
          <tr v-for="probe in component.probes" :key="probe.probe">
            <th scope="row">
              <code>/{{ probe.probe }}</code>
              <span class="probe-table__meaning">{{ probe.meaning }}</span>
            </th>
            <td>
              <AppStatusBadge kind="health" :value="probe.result?.state ?? 'unknown'" />
              <span v-if="probe.result?.status" class="probe-table__http">
                HTTP {{ probe.result.status }}
              </span>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <footer class="service-card__footer">
      <span v-if="!component.indirect">Via {{ route }}</span>
      <span v-if="component.checkedAt">
        Verificado às {{ timeFormatter.format(component.checkedAt) }}
      </span>
    </footer>
  </section>
</template>

<style scoped lang="scss">
@use '@/assets/styles/tokens' as *;

.service-card {
  border-top: 3px solid $gray-300;

  &.is-healthy {
    border-top-color: $green-700;
  }

  &.is-degraded {
    border-top-color: $amber-500;
  }

  &.is-unhealthy {
    border-top-color: $red-700;
  }

  &.is-unknown {
    border-top-style: dashed;
  }
}

.service-card__header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: $space-3;
  padding: $space-4 $space-5 0;
}

.service-card__tag {
  padding: 0 $space-2;
  margin-left: $space-1;
  font-size: $font-size-xs;
  font-weight: $font-weight-normal;
  color: $color-text-secondary;
  vertical-align: middle;
  border: $border-width dashed $gray-300;
  border-radius: $radius-pill;
}

.service-card__covers {
  margin: 0;
  font-size: $font-size-xs;
  color: $color-text-muted;
}

.service-card__body {
  flex: 1;
  padding: $space-3 $space-5 $space-4;
}

.service-card__detail {
  margin-bottom: $space-3;
  font-size: $font-size-sm;
}

.probe-table {
  width: 100%;
  font-size: $font-size-sm;

  th,
  td {
    padding: $space-2 0;
    vertical-align: top;
    border-top: $border-width solid $color-border;
  }

  th {
    padding-right: $space-3;
    font-weight: $font-weight-normal;
  }

  td {
    text-align: right;
    white-space: nowrap;
  }

  code {
    font-size: $font-size-xs;
    color: $color-text;
  }
}

.probe-table__meaning {
  display: block;
  margin-top: 2px;
  font-size: $font-size-xs;
  color: $color-text-muted;
}

.probe-table__http {
  display: block;
  margin-top: 2px;
  font-family: $font-family-mono;
  font-size: 0.6875rem;
  color: $color-text-muted;
}

.service-card__footer {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: $space-2;
  padding: $space-2 $space-5;
  font-size: $font-size-xs;
  color: $color-text-muted;
  border-top: $border-width solid $color-border;
}
</style>
