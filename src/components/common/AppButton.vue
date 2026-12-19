<script setup lang="ts">
import type { Component } from 'vue'

type ButtonVariant =
  'primary' | 'secondary' | 'danger' | 'outline-primary' | 'outline-secondary' | 'light' | 'link'

const {
  variant = 'primary',
  size = 'md',
  type = 'button',
  loading = false,
  disabled = false,
  block = false,
  icon,
} = defineProps<{
  variant?: ButtonVariant
  size?: 'sm' | 'md' | 'lg'
  type?: 'button' | 'submit' | 'reset'
  /** Mostra o spinner e bloqueia novos cliques enquanto a operação roda. */
  loading?: boolean
  disabled?: boolean
  block?: boolean
  icon?: Component
}>()
</script>

<template>
  <button
    :type="type"
    class="btn app-button"
    :class="[`btn-${variant}`, size !== 'md' && `btn-${size}`, { 'w-100': block }]"
    :disabled="disabled || loading"
    :aria-busy="loading || undefined"
  >
    <span v-if="loading" class="spinner-border spinner-border-sm" aria-hidden="true" />
    <component :is="icon" v-else-if="icon" :size="size === 'sm' ? 15 : 17" aria-hidden="true" />
    <span><slot /></span>
  </button>
</template>

<style scoped lang="scss">
@use '@/assets/styles/tokens' as *;

.app-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: $space-2;
}
</style>
