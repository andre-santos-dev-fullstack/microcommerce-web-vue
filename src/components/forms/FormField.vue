<script setup lang="ts">
import { computed, useId } from 'vue'

/**
 * Moldura comum dos campos: rótulo, mensagem de erro e dica, ligados ao controle por id e
 * aria-describedby. O controle (input, textarea, select) vem pelo slot, que recebe esses atributos.
 */
const { error, hint } = defineProps<{
  label: string
  /** Quando presente, substitui a dica e é anunciada pelo leitor de tela. */
  error?: string
  hint?: string
  required?: boolean
}>()

defineSlots<{
  default(props: { id: string; describedBy: string | undefined; invalid: boolean }): unknown
}>()

const id = useId()
const errorId = `${id}-error`
const hintId = `${id}-hint`

const describedBy = computed(() => (error ? errorId : hint ? hintId : undefined))
</script>

<template>
  <div class="form-field">
    <label :for="id" class="form-label">
      {{ label }}
      <span v-if="required" class="text-danger" aria-hidden="true">*</span>
    </label>

    <slot v-bind="{ id, describedBy, invalid: Boolean(error) }" />

    <p v-if="error" :id="errorId" class="invalid-feedback d-block mb-0">{{ error }}</p>
    <p v-else-if="hint" :id="hintId" class="form-text mb-0">{{ hint }}</p>
  </div>
</template>
