<script setup lang="ts">
import { CircleAlert, CircleCheck, Info, TriangleAlert, X } from '@lucide/vue'
import type { Component } from 'vue'

import { useToastStore, type ToastVariant } from '@/stores/toast'

// Pilha única de avisos da aplicação, montada uma vez no App.vue.
const toastStore = useToastStore()

const icons: Record<ToastVariant, Component> = {
  success: CircleCheck,
  error: CircleAlert,
  warning: TriangleAlert,
  info: Info,
}
</script>

<template>
  <!-- Região viva fixa: leitores de tela só anunciam conteúdo que entra numa região que já existia.
       Erros, além disso, usam role="alert" para interromper a leitura. -->
  <div class="toast-stack" aria-live="polite" aria-relevant="additions">
    <TransitionGroup name="toast">
      <div
        v-for="toast in toastStore.toasts"
        :key="toast.id"
        class="app-toast"
        :class="`app-toast--${toast.variant}`"
        :role="toast.variant === 'error' ? 'alert' : undefined"
      >
        <component
          :is="icons[toast.variant]"
          class="app-toast__icon"
          :size="20"
          aria-hidden="true"
        />

        <div class="app-toast__body">
          <p v-if="toast.title" class="app-toast__title">{{ toast.title }}</p>
          <p class="app-toast__message">{{ toast.message }}</p>
        </div>

        <button
          type="button"
          class="btn btn-link app-toast__close"
          aria-label="Fechar aviso"
          @click="toastStore.dismiss(toast.id)"
        >
          <X :size="16" />
        </button>
      </div>
    </TransitionGroup>
  </div>
</template>

<style scoped lang="scss">
@use '@/assets/styles/tokens' as *;
@use '@/assets/styles/mixins' as *;

.toast-stack {
  position: fixed;
  right: $space-4;
  bottom: $space-4;
  left: $space-4;
  z-index: $z-toast;
  display: flex;
  flex-direction: column;
  gap: $space-2;
  pointer-events: none;

  @include media-up(sm) {
    left: auto;
    width: 24rem;
  }
}

.app-toast {
  display: flex;
  align-items: flex-start;
  gap: $space-3;
  padding: $space-3 $space-3 $space-3 $space-4;
  pointer-events: auto;
  background: $color-surface;
  border: $border-width solid $color-border;
  border-left-width: 4px;
  border-radius: $radius-md;
  box-shadow: $shadow-md;

  &--success {
    border-left-color: $color-success;
    .app-toast__icon {
      color: $color-success;
    }
  }

  &--error {
    border-left-color: $color-danger;
    .app-toast__icon {
      color: $color-danger;
    }
  }

  &--warning {
    border-left-color: $color-warning;
    .app-toast__icon {
      color: $amber-700;
    }
  }

  &--info {
    border-left-color: $color-secondary;
    .app-toast__icon {
      color: $color-secondary;
    }
  }
}

.app-toast__icon {
  flex-shrink: 0;
  margin-top: 1px;
}

.app-toast__body {
  flex: 1;
  min-width: 0;
}

.app-toast__title {
  margin-bottom: 2px;
  font-weight: $font-weight-semibold;
}

.app-toast__message {
  margin: 0;
  font-size: $font-size-sm;
  color: $color-text-secondary;
}

.app-toast__close {
  padding: 2px;
  color: $color-text-muted;

  &:hover {
    color: $color-text;
  }
}

.toast-enter-active,
.toast-leave-active {
  transition:
    opacity $transition-base,
    transform $transition-base;
}

.toast-enter-from,
.toast-leave-to {
  opacity: 0;
  transform: translateX(1rem);
}
</style>
