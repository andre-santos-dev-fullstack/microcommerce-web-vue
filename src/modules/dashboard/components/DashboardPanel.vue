<script setup lang="ts">
import { ChevronRight } from '@lucide/vue'
import { RouterLink, type RouteLocationRaw } from 'vue-router'

defineProps<{
  title: string
  linkTo: RouteLocationRaw
  linkLabel: string
}>()
</script>

<template>
  <section class="card h-100 panel">
    <header class="panel__header">
      <h2 class="h6 mb-0">{{ title }}</h2>
      <RouterLink :to="linkTo" class="panel__link">
        {{ linkLabel }} <ChevronRight :size="16" aria-hidden="true" />
      </RouterLink>
    </header>
    <slot />
  </section>
</template>

<style scoped lang="scss">
@use '@/assets/styles/tokens' as *;

.panel__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: $space-3;
  padding: $space-4 $space-5;
  border-bottom: $border-width solid $color-border;
}

.panel__link {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  font-size: $font-size-sm;
  font-weight: $font-weight-medium;
}
</style>
