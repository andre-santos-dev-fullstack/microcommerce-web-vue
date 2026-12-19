<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'

import AppButton from '@/components/common/AppButton.vue'
import AppModal from '@/components/common/AppModal.vue'
import FormInput from '@/components/forms/FormInput.vue'
import FormTextarea from '@/components/forms/FormTextarea.vue'
import { limits } from '@/config/limits'
import { isApiError } from '@/services/apiError'
import type { Product } from '@/types/api'
import { formatCurrency } from '@/utils/format'
import {
  decimalToInput,
  fieldErrorsFromApi,
  hasErrors,
  parseDecimal,
  parseInteger,
  rules,
  validate,
  type FieldErrors,
  type Schema,
} from '@/utils/validation'

import { catalogService } from '../services/catalogService'

interface ProductForm {
  name: string
  description: string
  price: string
  stockQuantity: string
}

/**
 * Sem `product`, cadastra; com ele, edita nome, descrição e preço. O estoque inicial só existe no
 * cadastro: depois, muda pelo endpoint próprio (ProductStockModal).
 */
const { product = null } = defineProps<{ product?: Product | null }>()

const emit = defineEmits<{ saved: [product: Product] }>()

const open = defineModel<boolean>('open', { required: true })

const isEdit = computed(() => product !== null)

const form = reactive<ProductForm>({ name: '', description: '', price: '', stockQuantity: '' })
const errors = ref<FieldErrors<ProductForm>>({})
const formError = ref<string | null>(null)
const saving = ref(false)

const { product: p } = limits

const priceRange = `${formatCurrency(p.priceMin)} e ${formatCurrency(p.priceMax)}`

const schema = computed<Schema<ProductForm>>(() => ({
  name: [rules.required('Informe o nome do produto.'), rules.maxLength(p.nameMax)],
  description: [rules.maxLength(p.descriptionMax)],
  price: [
    rules.required('Informe o preço.'),
    rules.decimal(p.priceMin, p.priceMax, `Informe um preço entre ${priceRange}.`),
  ],
  ...(isEdit.value
    ? {}
    : {
        stockQuantity: [
          rules.required('Informe o estoque inicial.'),
          rules.integer(0, p.stockMax, 'Informe um número inteiro igual ou maior que zero.'),
        ],
      }),
}))

// Cada abertura começa do estado do produto (ou vazia), descartando edições não salvas.
watch(open, (isOpen) => {
  if (!isOpen) return
  form.name = product?.name ?? ''
  form.description = product?.description ?? ''
  form.price = product ? decimalToInput(product.price) : ''
  form.stockQuantity = product ? String(product.stockQuantity) : '0'
  errors.value = {}
  formError.value = null
})

async function submit(): Promise<void> {
  formError.value = null
  errors.value = validate(form, schema.value)
  if (hasErrors(errors.value)) return

  const name = form.name.trim()
  // O domínio guarda descrição vazia como null.
  const description = form.description.trim() || null
  const price = parseDecimal(form.price) as number

  saving.value = true
  try {
    const saved = product
      ? await catalogService.update(product.id, { name, description, price })
      : await catalogService.create({
          name,
          description,
          price,
          stockQuantity: parseInteger(form.stockQuantity) as number,
        })

    emit('saved', saved)
    open.value = false
  } catch (error) {
    if (!isApiError(error)) throw error

    errors.value = fieldErrorsFromApi<ProductForm>(error.fieldErrors, [
      'name',
      'description',
      'price',
      'stockQuantity',
    ])
    formError.value = hasErrors(errors.value) ? null : error.message
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <AppModal
    v-model:open="open"
    :title="isEdit ? 'Editar produto' : 'Novo produto'"
    :persistent="saving"
  >
    <form id="product-form" novalidate class="d-grid gap-3" @submit.prevent="submit">
      <div v-if="formError" class="alert alert-danger py-2 mb-0" role="alert">{{ formError }}</div>

      <FormInput
        v-model="form.name"
        label="Nome"
        :maxlength="p.nameMax"
        :error="errors.name"
        required
      />
      <FormTextarea
        v-model="form.description"
        label="Descrição"
        :rows="3"
        :maxlength="p.descriptionMax"
        :error="errors.description"
      />

      <div class="row g-3">
        <div :class="isEdit ? 'col-12' : 'col-sm-6'">
          <FormInput
            v-model="form.price"
            label="Preço"
            prefix="R$"
            inputmode="decimal"
            placeholder="0,00"
            :error="errors.price"
            required
          />
        </div>
        <div v-if="!isEdit" class="col-sm-6">
          <FormInput
            v-model="form.stockQuantity"
            label="Estoque inicial"
            inputmode="numeric"
            :error="errors.stockQuantity"
            required
          />
        </div>
      </div>

      <p v-if="isEdit" class="form-text mb-0">
        O estoque é alterado separadamente, pela ação “Ajustar estoque”.
      </p>
    </form>

    <template #footer>
      <AppButton variant="light" :disabled="saving" @click="open = false">Cancelar</AppButton>
      <AppButton type="submit" form="product-form" :loading="saving">
        {{ isEdit ? 'Salvar alterações' : 'Cadastrar produto' }}
      </AppButton>
    </template>
  </AppModal>
</template>
