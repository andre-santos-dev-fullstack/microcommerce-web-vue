<script setup lang="ts">
import { Inbox } from '@lucide/vue'
import type { Component } from 'vue'

const { icon = Inbox } = defineProps<{
  title: string
  description?: string
  icon?: Component
}>()
</script>

<template>
  <div class="empty-state">
    <span class="empty-state__icon"><component :is="icon" :size="24" aria-hidden="true" /></span>
    <p class="empty-state__title">{{ title }}</p>
    <p v-if="description" class="empty-state__description">{{ description }}</p>
    <div v-if="$slots.default" class="empty-state__action">
      <slot />
    </div>
  </div>
</template>

<style scoped lang="scss">
@use '@/assets/styles/tokens' as *;

.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: $space-12 $space-4;
  text-align: center;
}

.empty-state__icon {
  display: inline-grid;
  place-items: center;
  width: 3rem;
  height: 3rem;
  margin-bottom: $space-4;
  color: $color-secondary;
  background: $color-secondary-soft;
  border-radius: 50%;
}

.empty-state__title {
  margin-bottom: $space-1;
  font-weight: $font-weight-semibold;
}

.empty-state__description {
  max-width: 26rem;
  margin-bottom: 0;
  font-size: $font-size-sm;
  color: $color-text-secondary;
}

.empty-state__action {
  margin-top: $space-5;
}
</style>
