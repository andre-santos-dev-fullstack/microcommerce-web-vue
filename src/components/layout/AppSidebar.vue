<script setup lang="ts">
import { ShoppingBag, X } from '@lucide/vue'
import { RouterLink } from 'vue-router'

import { mainNavigation } from '@/config/navigation'

defineProps<{
  /** Aberta no mobile; em telas grandes a barra fica sempre visível. */
  open: boolean
}>()

const emit = defineEmits<{ close: [] }>()
</script>

<template>
  <div v-if="open" class="sidebar-backdrop" aria-hidden="true" @click="emit('close')" />

  <aside id="app-sidebar" class="sidebar" :class="{ 'is-open': open }" aria-label="Menu principal">
    <div class="sidebar__brand">
      <RouterLink :to="{ name: 'dashboard' }" class="brand" @click="emit('close')">
        <span class="brand__mark"><ShoppingBag :size="18" :stroke-width="2.5" /></span>
        <span class="brand__name">MicroCommerce</span>
      </RouterLink>

      <button
        type="button"
        class="btn btn-link sidebar__close d-lg-none"
        aria-label="Fechar menu"
        @click="emit('close')"
      >
        <X :size="20" />
      </button>
    </div>

    <nav class="sidebar__nav">
      <div v-for="(section, index) in mainNavigation" :key="index" class="nav-section">
        <p v-if="section.title" :id="`nav-section-${index}`" class="nav-section__title">
          {{ section.title }}
        </p>
        <ul
          class="list-unstyled mb-0"
          :aria-labelledby="section.title ? `nav-section-${index}` : undefined"
        >
          <li v-for="item in section.items" :key="item.label">
            <RouterLink
              :to="item.to"
              class="nav-item"
              :active-class="item.exact ? 'nav-item--ancestor' : 'is-active'"
              exact-active-class="is-active"
              @click="emit('close')"
            >
              <component :is="item.icon" :size="18" aria-hidden="true" />
              <span>{{ item.label }}</span>
            </RouterLink>
          </li>
        </ul>
      </div>
    </nav>
  </aside>
</template>

<style scoped lang="scss">
@use '@/assets/styles/tokens' as *;
@use '@/assets/styles/mixins' as *;

.sidebar {
  position: fixed;
  inset: 0 auto 0 0;
  z-index: $z-sidebar;
  display: flex;
  flex-direction: column;
  width: $sidebar-width;
  background: $color-surface;
  border-right: $border-width solid $color-border;
  // Fechada no mobile: além de sair da tela, fica invisível para o Tab e o leitor de tela. A
  // visibilidade só muda depois do deslize, para a animação de saída aparecer.
  visibility: hidden;
  transform: translateX(-100%);
  transition:
    transform $transition-base,
    visibility 0s linear $duration-base;

  &.is-open {
    visibility: visible;
    transform: none;
    box-shadow: $shadow-lg;
    transition: transform $transition-base;
  }

  @include media-up(lg) {
    visibility: visible;
    transform: none;

    &.is-open {
      box-shadow: none;
    }
  }
}

.sidebar-backdrop {
  position: fixed;
  inset: 0;
  z-index: $z-sidebar-backdrop;
  background: rgba($gray-900, 0.4);

  @include media-up(lg) {
    display: none;
  }
}

.sidebar__brand {
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: $topbar-height;
  padding: 0 $space-5;
  border-bottom: $border-width solid $color-border;
}

.brand {
  display: inline-flex;
  align-items: center;
  gap: $space-2;
  color: $color-text;
  text-decoration: none;

  &:hover {
    text-decoration: none;
  }
}

.brand__mark {
  display: inline-grid;
  place-items: center;
  width: 2rem;
  height: 2rem;
  color: $gray-0;
  background: linear-gradient(135deg, $coral-400, $coral-600);
  border-radius: $radius-md;
}

.brand__name {
  font-size: $font-size-lg;
  font-weight: $font-weight-bold;
  letter-spacing: -0.01em;
}

.sidebar__close {
  padding: $space-1;
  color: $color-text-secondary;
}

.sidebar__nav {
  flex: 1;
  padding: $space-4 $space-3;
  overflow-y: auto;

  li + li {
    margin-top: $space-1;
  }
}

.nav-section + .nav-section {
  margin-top: $space-5;
}

.nav-section__title {
  padding: 0 $space-3;
  margin-bottom: $space-2;
  font-size: $font-size-xs;
  font-weight: $font-weight-semibold;
  color: $color-text-muted;
  text-transform: uppercase;
  letter-spacing: 0.06em;
}

.nav-item {
  position: relative;
  display: flex;
  align-items: center;
  gap: $space-3;
  padding: $space-2 $space-3;
  font-weight: $font-weight-medium;
  color: $color-text-secondary;
  text-decoration: none;
  border-radius: $radius-md;
  transition:
    background-color $transition-fast,
    color $transition-fast;

  &:hover {
    color: $color-text;
    text-decoration: none;
    background: $gray-100;
  }

  &.is-active {
    color: $coral-700;
    background: $color-primary-soft;

    &::before {
      position: absolute;
      top: $space-2;
      bottom: $space-2;
      left: -$space-3;
      width: 3px;
      content: '';
      background: $color-primary;
      border-radius: 0 $radius-sm $radius-sm 0;
    }
  }
}
</style>
