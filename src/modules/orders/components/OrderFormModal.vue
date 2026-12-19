<script setup lang="ts">
import { Plus, Trash2 } from '@lucide/vue'
import { computed, reactive, ref, shallowRef, watch } from 'vue'

import AppButton from '@/components/common/AppButton.vue'
import AppLoading from '@/components/common/AppLoading.vue'
import AppModal from '@/components/common/AppModal.vue'
import FormInput from '@/components/forms/FormInput.vue'
import { isCanceled, useLatestRequest } from '@/composables/useLatestRequest'
import { limits } from '@/config/limits'
import { catalogService } from '@/modules/catalog/services/catalogService'
import { isApiError } from '@/services/apiError'
import type { Order, Product } from '@/types/api'
import { formatCurrency, formatNumber } from '@/utils/format'
import { fieldErrorsFromApi, parseInteger, rules } from '@/utils/validation'

import { orderService } from '../services/orderService'

interface Line {
  key: number
  productId: string
  quantity: string
}

const emit = defineEmits<{ created: [order: Order] }>()

const open = defineModel<boolean>('open', { required: true })

const productsRequest = useLatestRequest()

const products = shallowRef<Product[]>([])
const productsTruncated = ref(false)
const productsLoading = ref(false)
const productsError = ref<string | null>(null)

const customerEmail = ref('')
const lines = reactive<Line[]>([])
let nextKey = 1

const emailError = ref<string | undefined>()
const lineErrors = ref<Record<number, string>>({})
const itemsError = ref<string | null>(null)
const formError = ref<string | null>(null)
const rejectionReasons = ref<readonly string[]>([])
const saving = ref(false)

const { order: o } = limits

const productsById = computed(() => new Map(products.value.map((p) => [p.id, p])))

const emailRules = [
  rules.required('Informe o e-mail do cliente.'),
  rules.maxLength(o.customerEmailMax),
  rules.email(),
]
const quantityRule = rules.integer(
  o.quantityMin,
  o.quantityMax,
  `Quantidade entre ${o.quantityMin} e ${formatNumber(o.quantityMax)}.`,
)

function newLine(): Line {
  return { key: nextKey++, productId: '', quantity: '1' }
}

/** Produtos que a linha pode escolher: os ainda não usados em outra linha, mais o dela. */
function optionsFor(line: Line): Product[] {
  const taken = new Set(lines.filter((l) => l !== line).map((l) => l.productId))
  return products.value.filter((p) => !taken.has(p.id))
}

function lineProduct(line: Line): Product | undefined {
  return productsById.value.get(line.productId)
}

function lineSubtotal(line: Line): number | null {
  const product = lineProduct(line)
  const quantity = parseInteger(line.quantity)
  return product && quantity !== null ? product.price * quantity : null
}

/** Aviso, não bloqueio: o Order Service é quem decide, e a recusa (422) também é demonstrável. */
function stockWarning(line: Line): string | null {
  const product = lineProduct(line)
  const quantity = parseInteger(line.quantity)
  if (!product || quantity === null || quantity <= product.stockQuantity) return null
  return `Acima do estoque atual (${formatNumber(product.stockQuantity)}); o pedido deve ser recusado.`
}

const estimatedTotal = computed(() =>
  lines.reduce((sum, line) => sum + (lineSubtotal(line) ?? 0), 0),
)

const canAddLine = computed(() => lines.length < products.value.length)

async function loadProducts(): Promise<void> {
  const signal = productsRequest.start()
  productsLoading.value = true
  productsError.value = null

  try {
    const result = await catalogService.listAll(signal)
    products.value = result.products
    productsTruncated.value = result.truncated
  } catch (caught) {
    if (isCanceled(caught)) return
    if (!isApiError(caught)) throw caught
    productsError.value = caught.message
  } finally {
    if (!signal.aborted) productsLoading.value = false
  }
}

// Cada abertura começa vazia e recarrega o catálogo (preço e estoque podem ter mudado).
watch(open, (isOpen) => {
  if (!isOpen) {
    productsRequest.cancel()
    return
  }
  customerEmail.value = ''
  lines.splice(0, lines.length, newLine())
  emailError.value = undefined
  lineErrors.value = {}
  itemsError.value = null
  formError.value = null
  rejectionReasons.value = []
  void loadProducts()
})

// A recusa do Order Service descreve os itens enviados; depois que eles mudam, ela não vale mais.
watch(
  lines,
  () => {
    if (!rejectionReasons.value.length) return
    rejectionReasons.value = []
    formError.value = null
  },
  { deep: true },
)

function addLine(): void {
  lines.push(newLine())
}

function removeLine(line: Line): void {
  lines.splice(lines.indexOf(line), 1)
}

function validateForm(): boolean {
  emailError.value = undefined
  for (const rule of emailRules) {
    const message = rule(customerEmail.value)
    if (message) {
      emailError.value = message
      break
    }
  }

  const errors: Record<number, string> = {}
  for (const line of lines) {
    if (!line.productId) errors[line.key] = 'Selecione o produto.'
    else {
      const message = quantityRule(line.quantity)
      if (message) errors[line.key] = message
    }
  }
  lineErrors.value = errors

  itemsError.value = lines.length ? null : 'Adicione ao menos um item.'

  return !emailError.value && !Object.keys(errors).length && !itemsError.value
}

async function submit(): Promise<void> {
  formError.value = null
  rejectionReasons.value = []
  if (!validateForm()) return

  saving.value = true
  try {
    const order = await orderService.create({
      customerEmail: customerEmail.value.trim(),
      items: lines.map((line) => ({
        productId: line.productId,
        quantity: parseInteger(line.quantity) as number,
      })),
    })
    emit('created', order)
    open.value = false
  } catch (caught) {
    if (!isApiError(caught)) throw caught

    if (caught.kind === 'rejected') {
      rejectionReasons.value = caught.reasons
      formError.value = caught.message
      return
    }

    const fields = fieldErrorsFromApi<{ customerEmail: string; items: string }>(
      caught.fieldErrors,
      ['customerEmail', 'items'],
    )
    emailError.value = fields.customerEmail
    itemsError.value = fields.items ?? null
    formError.value = fields.customerEmail || fields.items ? null : caught.message
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <AppModal v-model:open="open" title="Novo pedido" size="lg" :persistent="saving">
    <form id="order-form" novalidate class="d-grid gap-4" @submit.prevent="submit">
      <div v-if="formError" class="alert alert-danger py-2 mb-0" role="alert">
        <p class="mb-0" :class="{ 'fw-semibold': rejectionReasons.length }">{{ formError }}</p>
        <ul v-if="rejectionReasons.length" class="mb-0 mt-1 ps-3">
          <li v-for="reason in rejectionReasons" :key="reason">{{ reason }}</li>
        </ul>
      </div>

      <FormInput
        v-model="customerEmail"
        label="E-mail do cliente"
        type="email"
        inputmode="email"
        autocomplete="off"
        :maxlength="o.customerEmailMax"
        :error="emailError"
        hint="Destinatário da confirmação enviada pelo Notification Service."
        required
      />

      <fieldset>
        <legend class="form-label fs-6 mb-2">Itens <span class="text-danger">*</span></legend>

        <AppLoading v-if="productsLoading" inline label="Carregando produtos do catálogo…" />

        <div v-else-if="productsError" class="alert alert-danger py-2 mb-0" role="alert">
          {{ productsError }}
          <AppButton size="sm" variant="light" class="ms-2" @click="loadProducts">
            Tentar de novo
          </AppButton>
        </div>

        <p v-else-if="!products.length" class="text-body-secondary mb-0">
          O catálogo está vazio. Cadastre um produto antes de criar pedidos.
        </p>

        <template v-else>
          <div class="order-lines">
            <div v-for="(line, index) in lines" :key="line.key" class="order-line">
              <div class="order-line__product">
                <label :for="`line-product-${line.key}`" class="visually-hidden">
                  Produto do item {{ index + 1 }}
                </label>
                <select
                  :id="`line-product-${line.key}`"
                  v-model="line.productId"
                  class="form-select"
                  :class="{ 'is-invalid': lineErrors[line.key] && !line.productId }"
                >
                  <option value="" disabled>Selecione o produto…</option>
                  <option v-for="product in optionsFor(line)" :key="product.id" :value="product.id">
                    {{ product.name }} — {{ formatCurrency(product.price) }} ·
                    {{ formatNumber(product.stockQuantity) }} em estoque
                  </option>
                </select>
              </div>

              <div class="order-line__quantity">
                <label :for="`line-qty-${line.key}`" class="visually-hidden">
                  Quantidade do item {{ index + 1 }}
                </label>
                <input
                  :id="`line-qty-${line.key}`"
                  v-model="line.quantity"
                  class="form-control text-end"
                  inputmode="numeric"
                  :class="{ 'is-invalid': lineErrors[line.key] && line.productId }"
                />
              </div>

              <div class="order-line__subtotal">
                {{ lineSubtotal(line) === null ? '—' : formatCurrency(lineSubtotal(line)!) }}
              </div>

              <button
                type="button"
                class="btn row-action row-action--danger"
                :aria-label="`Remover item ${index + 1}`"
                title="Remover item"
                :disabled="lines.length === 1"
                @click="removeLine(line)"
              >
                <Trash2 :size="16" aria-hidden="true" />
              </button>

              <p v-if="lineErrors[line.key]" class="order-line__message text-danger">
                {{ lineErrors[line.key] }}
              </p>
              <p v-else-if="stockWarning(line)" class="order-line__message text-warning-emphasis">
                {{ stockWarning(line) }}
              </p>
            </div>
          </div>

          <p v-if="itemsError" class="invalid-feedback d-block">{{ itemsError }}</p>

          <div class="d-flex flex-wrap align-items-center justify-content-between gap-3 mt-3">
            <AppButton
              variant="light"
              size="sm"
              :icon="Plus"
              :disabled="!canAddLine"
              @click="addLine"
            >
              Adicionar item
            </AppButton>
            <p class="mb-0">
              <span class="text-body-secondary">Total estimado</span>
              <span class="fs-5 fw-semibold ms-2">{{ formatCurrency(estimatedTotal) }}</span>
            </p>
          </div>

          <p class="form-text mb-0 mt-2">
            O preço final vem do catálogo no momento da criação; o total estimado usa os preços
            carregados agora.
            <template v-if="productsTruncated">
              Foram carregados os primeiros {{ formatNumber(products.length) }} produtos.
            </template>
          </p>
        </template>
      </fieldset>
    </form>

    <template #footer>
      <AppButton variant="light" :disabled="saving" @click="open = false">Cancelar</AppButton>
      <AppButton
        type="submit"
        form="order-form"
        :loading="saving"
        :disabled="productsLoading || !products.length"
      >
        Criar pedido
      </AppButton>
    </template>
  </AppModal>
</template>

<style scoped lang="scss">
@use '@/assets/styles/tokens' as *;
@use '@/assets/styles/mixins' as *;

.order-lines {
  display: grid;
  gap: $space-3;
}

.order-line {
  display: grid;
  grid-template-columns: 6rem minmax(0, 1fr) auto;
  grid-template-areas:
    'product product product'
    'quantity subtotal remove'
    'message message message';
  gap: $space-2;
  align-items: center;

  @include media-up(md) {
    grid-template-columns: minmax(0, 1fr) 6rem 8rem auto;
    grid-template-areas:
      'product quantity subtotal remove'
      'message message message message';
  }
}

.order-line__product {
  grid-area: product;
}

.order-line__quantity {
  grid-area: quantity;
}

.order-line__subtotal {
  grid-area: subtotal;
  font-variant-numeric: tabular-nums;
  text-align: right;
  white-space: nowrap;
}

.order-line .row-action {
  grid-area: remove;
}

.order-line__message {
  grid-area: message;
  margin: 0;
  font-size: $font-size-sm;
}
</style>
