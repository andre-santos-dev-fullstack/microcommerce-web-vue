<script setup lang="ts">
const { label = 'Carregando…', inline = false } = defineProps<{
  label?: string
  /** Em linha, ao lado de outro conteúdo; sem isso, ocupa o bloco e centraliza. */
  inline?: boolean
}>()
</script>

<template>
  <div class="app-loading" :class="{ 'is-inline': inline }" role="status" aria-live="polite">
    <span
      class="spinner-border text-primary"
      :class="{ 'spinner-border-sm': inline }"
      aria-hidden="true"
    />
    <span class="app-loading__label">{{ label }}</span>
  </div>
</template>

<style scoped lang="scss">
@use '@/assets/styles/tokens' as *;

.app-loading {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: $space-3;
  padding: $space-12 $space-4;
  color: $color-text-secondary;

  &.is-inline {
    display: inline-flex;
    flex-direction: row;
    gap: $space-2;
    padding: 0;
  }
}

.app-loading__label {
  font-size: $font-size-sm;
}
</style>
