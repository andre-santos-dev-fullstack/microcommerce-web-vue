<script setup lang="ts">
import { ArrowLeft, Boxes, PackageX, Pencil, Trash2 } from '@lucide/vue'
import { ref, shallowRef, watch } from 'vue'
import { RouterLink, useRouter } from 'vue-router'

import AppButton from '@/components/common/AppButton.vue'
import AppConfirmDialog from '@/components/common/AppConfirmDialog.vue'
import AppEmptyState from '@/components/common/AppEmptyState.vue'
import AppLoading from '@/components/common/AppLoading.vue'
import AppStatusBadge from '@/components/common/AppStatusBadge.vue'
import { isCanceled, useLatestRequest } from '@/composables/useLatestRequest'
import { stockLevel } from '@/config/catalog'
import { ApiError, isApiError } from '@/services/apiError'
import { useToastStore } from '@/stores/toast'
import type { Product } from '@/types/api'
import { formatCurrency, formatDateTime, formatNumber } from '@/utils/format'

import ProductFormModal from '../components/ProductFormModal.vue'
import ProductStockModal from '../components/ProductStockModal.vue'
import StockAvailabilityCheck from '../components/StockAvailabilityCheck.vue'
import { catalogService } from '../services/catalogService'

const props = defineProps<{ id: string }>()

const router = useRouter()
const toast = useToastStore()
const request = useLatestRequest()

const product = shallowRef<Product | null>(null)
const loading = ref(true)
const error = shallowRef<ApiError | null>(null)

const formOpen = ref(false)
const stockOpen = ref(false)
const deleteOpen = ref(false)
const deleting = ref(false)

async function load(): Promise<void> {
  const signal = request.start()
  loading.value = true
  error.value = null

  try {
    product.value = await catalogService.getById(props.id, signal)
  } catch (caught) {
    if (isCanceled(caught)) return
    if (!isApiError(caught)) throw caught
    product.value = null
    error.value = caught
  } finally {
    if (!signal.aborted) loading.value = false
  }
}

watch(() => props.id, load, { immediate: true })

function onSaved(saved: Product, message: string): void {
  product.value = saved
  toast.success(message)
}

async function confirmDelete(): Promise<void> {
  if (!product.value) return
  const { name } = product.value

  deleting.value = true
  try {
    await catalogService.remove(props.id)
    toast.success(`“${name}” excluído do catálogo.`)
  } catch (caught) {
    if (!isApiError(caught)) throw caught
    if (caught.kind !== 'notFound') {
      toast.error(caught.message, { title: 'Não foi possível excluir' })
      return
    }
    toast.info('O produto já tinha sido excluído.')
  } finally {
    deleting.value = false
    deleteOpen.value = false
  }
  void router.push({ name: 'catalog' })
}
</script>

<template>
  <AppLoading v-if="loading && !product" />

  <div v-else-if="error?.kind === 'notFound'" class="card">
    <AppEmptyState
      :icon="PackageX"
      title="Produto não encontrado"
      description="Ele pode ter sido excluído do catálogo."
    >
      <RouterLink :to="{ name: 'catalog' }" class="btn btn-light">Voltar ao catálogo</RouterLink>
    </AppEmptyState>
  </div>

  <div v-else-if="error" class="alert alert-danger d-flex flex-wrap align-items-center gap-3">
    <span class="flex-grow-1">{{ error.message }}</span>
    <AppButton size="sm" variant="light" @click="load">Tentar de novo</AppButton>
  </div>

  <template v-else-if="product">
    <header class="page-header">
      <div class="min-w-0">
        <RouterLink :to="{ name: 'catalog' }" class="back-link">
          <ArrowLeft :size="16" aria-hidden="true" /> Catálogo
        </RouterLink>
        <h1 class="mb-1 text-break">{{ product.name }}</h1>
        <p class="text-body-secondary mb-0 font-monospace small">{{ product.id }}</p>
      </div>
      <div class="d-flex flex-wrap gap-2">
        <AppButton variant="light" :icon="Pencil" @click="formOpen = true">Editar</AppButton>
        <AppButton variant="light" :icon="Boxes" @click="stockOpen = true">
          Ajustar estoque
        </AppButton>
        <AppButton variant="outline-primary" :icon="Trash2" @click="deleteOpen = true">
          Excluir
        </AppButton>
      </div>
    </header>

    <div class="detail-grid">
      <section class="card">
        <div class="card-body">
          <h2 class="h6">Descrição</h2>
          <p v-if="product.description" class="mb-0 text-pre-line">{{ product.description }}</p>
          <p v-else class="mb-0 text-body-secondary">Sem descrição.</p>
        </div>

        <dl class="detail-list">
          <div>
            <dt>Preço</dt>
            <dd class="fs-5 fw-semibold">{{ formatCurrency(product.price) }}</dd>
          </div>
          <div>
            <dt>Estoque</dt>
            <dd>
              <span class="fs-5 fw-semibold">{{ formatNumber(product.stockQuantity) }}</span>
              <AppStatusBadge kind="stock" :value="stockLevel(product.stockQuantity)" />
            </dd>
          </div>
          <div>
            <dt>Cadastrado em</dt>
            <dd>{{ formatDateTime(product.createdAt) }}</dd>
          </div>
          <div>
            <dt>Atualizado em</dt>
            <dd>{{ product.updatedAt ? formatDateTime(product.updatedAt) : '—' }}</dd>
          </div>
        </dl>
      </section>

      <StockAvailabilityCheck :product-id="product.id" :stock-quantity="product.stockQuantity" />
    </div>

    <ProductFormModal
      v-model:open="formOpen"
      :product="product"
      @saved="(saved) => onSaved(saved, 'Produto atualizado.')"
    />
    <ProductStockModal
      v-model:open="stockOpen"
      :product="product"
      @saved="(saved) => onSaved(saved, 'Estoque atualizado.')"
    />
    <AppConfirmDialog
      v-model:open="deleteOpen"
      title="Excluir produto"
      :message="`“${product.name}” sai do catálogo e não poderá mais ser pedido. Pedidos já registrados mantêm o nome e o preço do produto.`"
      confirm-label="Excluir"
      :loading="deleting"
      @confirm="confirmDelete"
    />
  </template>
</template>

<style scoped lang="scss">
@use '@/assets/styles/tokens' as *;
@use '@/assets/styles/mixins' as *;

.back-link {
  display: inline-flex;
  align-items: center;
  gap: $space-1;
  margin-bottom: $space-2;
  font-size: $font-size-sm;
  color: $color-text-secondary;
}

.detail-grid {
  display: grid;
  gap: $space-5;
  align-items: start;

  @include media-up(lg) {
    grid-template-columns: minmax(0, 2fr) minmax(18rem, 1fr);
  }
}

.text-pre-line {
  white-space: pre-line;
}
</style>
