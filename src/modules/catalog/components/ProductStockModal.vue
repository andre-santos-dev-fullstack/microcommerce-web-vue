<script setup lang="ts">
import { computed, ref, watch } from 'vue'

import AppButton from '@/components/common/AppButton.vue'
import AppModal from '@/components/common/AppModal.vue'
import FormInput from '@/components/forms/FormInput.vue'
import { limits } from '@/config/limits'
import { isApiError } from '@/services/apiError'
import type { Product } from '@/types/api'
import { formatNumber } from '@/utils/format'
import { fieldErrorsFromApi, parseInteger, rules } from '@/utils/validation'

import { catalogService } from '../services/catalogService'

const { product } = defineProps<{ product: Product | null }>()

const emit = defineEmits<{ saved: [product: Product] }>()

const open = defineModel<boolean>('open', { required: true })

const quantity = ref('')
const error = ref<string | undefined>()
const formError = ref<string | null>(null)
const saving = ref(false)

const rule = rules.integer(
  0,
  limits.product.stockMax,
  'Informe um número inteiro igual ou maior que zero.',
)

const difference = computed(() => {
  const next = parseInteger(quantity.value)
  if (next === null || !product) return null
  return next - product.stockQuantity
})

watch(open, (isOpen) => {
  if (!isOpen) return
  quantity.value = product ? String(product.stockQuantity) : ''
  error.value = undefined
  formError.value = null
})

async function submit(): Promise<void> {
  if (!product) return
  formError.value = null
  error.value = rule(quantity.value) ?? undefined
  if (error.value) return

  saving.value = true
  try {
    const saved = await catalogService.updateStock(
      product.id,
      parseInteger(quantity.value) as number,
    )
    emit('saved', saved)
    open.value = false
  } catch (caught) {
    if (!isApiError(caught)) throw caught
    error.value = fieldErrorsFromApi<{ quantity: string }>(caught.fieldErrors, [
      'quantity',
    ]).quantity
    formError.value = error.value ? null : caught.message
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <AppModal v-model:open="open" title="Ajustar estoque" size="sm" :persistent="saving">
    <form id="stock-form" novalidate class="d-grid gap-3" @submit.prevent="submit">
      <div v-if="formError" class="alert alert-danger py-2 mb-0" role="alert">{{ formError }}</div>

      <p v-if="product" class="mb-0">
        <span class="fw-medium">{{ product.name }}</span>
        <span class="d-block text-body-secondary small">
          Estoque atual: {{ formatNumber(product.stockQuantity) }}
        </span>
      </p>

      <FormInput
        v-model="quantity"
        label="Nova quantidade em estoque"
        inputmode="numeric"
        :error="error"
        hint="Substitui a quantidade atual; não é somada a ela."
        required
      />

      <p
        v-if="difference"
        class="small mb-0"
        :class="difference > 0 ? 'text-success' : 'text-danger'"
      >
        {{ difference > 0 ? '+' : '' }}{{ formatNumber(difference) }} em relação ao atual
      </p>
    </form>

    <template #footer>
      <AppButton variant="light" :disabled="saving" @click="open = false">Cancelar</AppButton>
      <AppButton type="submit" form="stock-form" :loading="saving">Salvar estoque</AppButton>
    </template>
  </AppModal>
</template>
