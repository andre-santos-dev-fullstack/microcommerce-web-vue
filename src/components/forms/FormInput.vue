<script setup lang="ts">
import FormField from './FormField.vue'

const { type = 'text' } = defineProps<{
  label: string
  type?: 'text' | 'email' | 'search'
  /** Teclado no celular: `decimal` para preço, `numeric` para quantidade. */
  inputmode?: 'text' | 'decimal' | 'numeric' | 'email'
  /** Texto fixo antes do campo, como "R$". */
  prefix?: string
  error?: string
  hint?: string
  autocomplete?: string
  maxlength?: number
  required?: boolean
  disabled?: boolean
  placeholder?: string
}>()

const model = defineModel<string>({ required: true })
</script>

<template>
  <FormField v-slot="field" :label="label" :error="error" :hint="hint" :required="required">
    <div :class="{ 'input-group': prefix, 'has-validation': prefix }">
      <span v-if="prefix" class="input-group-text" aria-hidden="true">{{ prefix }}</span>
      <input
        :id="field.id"
        v-model="model"
        :type="type"
        class="form-control"
        :class="{ 'is-invalid': field.invalid }"
        :inputmode="inputmode"
        :autocomplete="autocomplete"
        :maxlength="maxlength"
        :required="required"
        :disabled="disabled"
        :placeholder="placeholder"
        :aria-invalid="field.invalid || undefined"
        :aria-describedby="field.describedBy"
      />
    </div>
  </FormField>
</template>
