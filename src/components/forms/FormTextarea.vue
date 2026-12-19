<script setup lang="ts">
import { computed } from 'vue'

import FormField from './FormField.vue'

const { maxlength, rows = 4 } = defineProps<{
  label: string
  error?: string
  hint?: string
  maxlength?: number
  rows?: number
  required?: boolean
  disabled?: boolean
  placeholder?: string
}>()

const model = defineModel<string>({ required: true })

// Com limite, a dica vira contador: o usuário vê quanto falta antes de a API recusar.
const counter = computed(() =>
  maxlength
    ? `${model.value.length.toLocaleString('pt-BR')} / ${maxlength.toLocaleString('pt-BR')}`
    : undefined,
)
</script>

<template>
  <FormField
    v-slot="field"
    :label="label"
    :error="error"
    :hint="hint ?? counter"
    :required="required"
  >
    <textarea
      :id="field.id"
      v-model="model"
      class="form-control"
      :class="{ 'is-invalid': field.invalid }"
      :rows="rows"
      :maxlength="maxlength"
      :required="required"
      :disabled="disabled"
      :placeholder="placeholder"
      :aria-invalid="field.invalid || undefined"
      :aria-describedby="field.describedBy"
    />
  </FormField>
</template>
