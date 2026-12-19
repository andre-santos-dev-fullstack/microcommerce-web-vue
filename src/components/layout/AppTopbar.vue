<script setup lang="ts">
import { Menu } from '@lucide/vue'

import AppBreadcrumb from './AppBreadcrumb.vue'

defineProps<{ sidebarOpen: boolean }>()

const emit = defineEmits<{ 'toggle-sidebar': [] }>()
</script>

<template>
  <header class="topbar">
    <button
      type="button"
      class="btn btn-link topbar__menu d-lg-none"
      aria-label="Abrir menu"
      aria-controls="app-sidebar"
      :aria-expanded="sidebarOpen"
      @click="emit('toggle-sidebar')"
    >
      <Menu :size="22" />
    </button>

    <AppBreadcrumb class="topbar__breadcrumb" />

    <div class="topbar__actions">
      <slot name="actions" />
    </div>
  </header>
</template>

<style scoped lang="scss">
@use '@/assets/styles/tokens' as *;
@use '@/assets/styles/mixins' as *;

.topbar {
  position: sticky;
  top: 0;
  z-index: 1020;
  display: flex;
  align-items: center;
  gap: $space-3;
  height: $topbar-height;
  padding: 0 $space-4;
  background: rgba($color-surface, 0.92);
  backdrop-filter: blur(8px);
  border-bottom: $border-width solid $color-border;

  @include media-up(md) {
    padding: 0 $space-8;
  }
}

.topbar__menu {
  padding: $space-1;
  margin-left: -$space-1;
  color: $color-text;
}

.topbar__breadcrumb {
  min-width: 0;
}

.topbar__actions {
  display: flex;
  align-items: center;
  gap: $space-2;
  margin-left: auto;
}
</style>
