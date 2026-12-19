<script setup lang="ts">
import AppStatusBadge from '@/components/common/AppStatusBadge.vue'

import type { ComponentStatus } from '../utils/services'

defineProps<{ components: readonly ComponentStatus[] }>()
</script>

<template>
  <ul class="service-list">
    <li v-for="component in components" :key="component.key" class="service-list__item">
      <div class="min-w-0">
        <p class="service-list__name">
          {{ component.name }}
          <span v-if="component.indirect" class="service-list__tag">sinal indireto</span>
        </p>
        <p class="service-list__detail">{{ component.detail }}</p>
      </div>
      <AppStatusBadge kind="health" :value="component.state" />
    </li>
  </ul>
</template>

<style scoped lang="scss">
@use '@/assets/styles/tokens' as *;

.service-list {
  padding: 0;
  margin: 0;
  list-style: none;
}

.service-list__item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: $space-3;
  padding: $space-3 $space-5;

  & + & {
    border-top: $border-width solid $color-border;
  }
}

.service-list__name {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: $space-2;
  margin: 0;
  font-weight: $font-weight-medium;
}

.service-list__tag {
  padding: 0 $space-2;
  font-size: $font-size-xs;
  font-weight: $font-weight-normal;
  color: $color-text-secondary;
  border: $border-width dashed $gray-300;
  border-radius: $radius-pill;
}

.service-list__detail {
  margin: 2px 0 0;
  font-size: $font-size-xs;
  color: $color-text-muted;
}
</style>
