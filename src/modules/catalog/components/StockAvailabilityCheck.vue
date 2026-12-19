<script setup lang="ts">
import { CircleCheck, CircleX } from '@lucide/vue'
import { ref, shallowRef, watch } from 'vue'

import AppButton from '@/components/common/AppButton.vue'
import FormInput from '@/components/forms/FormInput.vue'
import { limits } from '@/config/limits'
import { isApiError } from '@/services/apiError'
import type { StockAvailability } from '@/types/api'
import { formatNumber } from '@/utils/format'
import { parseInteger, rules } from '@/utils/validation'

import { catalogService } from '../services/catalogService'

/**
 * Consulta o mesmo endpoint que o Order Service usa para validar um pedido
 * (GET /api/products/{id}/availability). Só consulta: não reserva nada.
 */
const { productId, stockQuantity } = defineProps<{
  productId: string
  /** Estoque exibido na tela; quando muda, o resultado anterior deixa de valer. */
  stockQuantity: number
}>()

const quantity = ref('1')
const error = ref<string | undefined>()
const checking = ref(false)
const result = shallowRef<StockAvailability | null>(null)

watch(
  () => stockQuantity,
  () => (result.value = null),
)

const rule = rules.integer(
  limits.order.quantityMin,
  limits.product.stockMax,
  'Informe um número inteiro maior que zero.',
)

async function check(): Promise<void> {
  result.value = null
  error.value = rule(quantity.value) ?? undefined
  if (error.value) return

  checking.value = true
  try {
    result.value = await catalogService.checkAvailability(
      productId,
      parseInteger(quantity.value) as number,
    )
  } catch (caught) {
    if (!isApiError(caught)) throw caught
    error.value = caught.message
  } finally {
    checking.value = false
  }
}
</script>

<template>
  <section class="card">
    <div class="card-header">
      <h2 class="h6 mb-0">Consultar disponibilidade</h2>
    </div>
    <div class="card-body">
      <p class="small text-body-secondary">
        Mesma verificação que o Order Service faz ao receber um pedido. Não reserva estoque.
      </p>

      <form novalidate class="availability-form" @submit.prevent="check">
        <FormInput
          v-model="quantity"
          label="Quantidade"
          inputmode="numeric"
          :error="error"
          class="availability-form__field"
        />
        <AppButton type="submit" variant="outline-primary" :loading="checking">
          Consultar
        </AppButton>
      </form>

      <div
        v-if="result"
        class="availability-result"
        :class="result.isAvailable ? 'is-available' : 'is-unavailable'"
        role="status"
      >
        <component :is="result.isAvailable ? CircleCheck : CircleX" :size="20" aria-hidden="true" />
        <div>
          <p class="fw-semibold mb-0">
            {{ result.isAvailable ? 'Disponível' : 'Estoque insuficiente' }}
          </p>
          <p class="small mb-0">
            Solicitado {{ formatNumber(result.requestedQuantity) }} · disponível
            {{ formatNumber(result.availableQuantity) }}
          </p>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped lang="scss">
@use '@/assets/styles/tokens' as *;

.availability-form {
  display: flex;
  align-items: flex-start;
  gap: $space-2;

  // O botão alinha com o campo, não com o rótulo.
  > .btn {
    margin-top: 1.75rem;
  }
}

.availability-form__field {
  flex: 1;
}

.availability-result {
  display: flex;
  align-items: flex-start;
  gap: $space-3;
  padding: $space-3 $space-4;
  margin-top: $space-4;
  border-radius: $radius-md;

  &.is-available {
    color: $green-700;
    background: $green-50;
  }

  &.is-unavailable {
    color: $red-700;
    background: $red-50;
  }
}
</style>
