<script setup lang="ts">
import { Boxes, Eye, PackageSearch, Pencil, Plus, RefreshCw, SearchX, Trash2 } from '@lucide/vue'
import { ref, shallowRef } from 'vue'
import { RouterLink } from 'vue-router'

import AppButton from '@/components/common/AppButton.vue'
import AppConfirmDialog from '@/components/common/AppConfirmDialog.vue'
import AppDataTable from '@/components/common/AppDataTable.vue'
import AppEmptyState from '@/components/common/AppEmptyState.vue'
import AppPagination from '@/components/common/AppPagination.vue'
import AppStatusBadge from '@/components/common/AppStatusBadge.vue'
import SearchInput from '@/components/forms/SearchInput.vue'
import { stockLevel } from '@/config/catalog'
import { isApiError } from '@/services/apiError'
import { useToastStore } from '@/stores/toast'
import type { Product } from '@/types/api'
import type { TableColumn } from '@/types/ui'
import { formatCurrency, formatDateTime, formatNumber } from '@/utils/format'

import ProductFormModal from '../components/ProductFormModal.vue'
import ProductStockModal from '../components/ProductStockModal.vue'
import { useProductList } from '../composables/useProductList'
import { catalogService } from '../services/catalogService'

const toast = useToastStore()
const { products, visibleProducts, hasNext, loading, error, page, search, reload } =
  useProductList()

const columns: TableColumn[] = [
  { key: 'name', label: 'Produto' },
  { key: 'price', label: 'Preço', class: 'text-end' },
  { key: 'stockQuantity', label: 'Estoque' },
  { key: 'updatedAt', label: 'Atualizado', class: 'd-none d-lg-table-cell' },
  { key: 'actions', label: 'Ações', class: 'text-end', srOnly: true },
]

const formOpen = ref(false)
const stockOpen = ref(false)
const deleteOpen = ref(false)
const deleting = ref(false)
const selected = shallowRef<Product | null>(null)

function openCreate(): void {
  selected.value = null
  formOpen.value = true
}

function openEdit(product: Product): void {
  selected.value = product
  formOpen.value = true
}

function openStock(product: Product): void {
  selected.value = product
  stockOpen.value = true
}

function openDelete(product: Product): void {
  selected.value = product
  deleteOpen.value = true
}

function onSaved(product: Product, action: 'form' | 'stock'): void {
  if (action === 'stock') toast.success(`Estoque de “${product.name}” atualizado.`)
  else toast.success(selected.value ? 'Produto atualizado.' : `“${product.name}” cadastrado.`)
  void reload()
}

async function confirmDelete(): Promise<void> {
  const product = selected.value
  if (!product) return

  deleting.value = true
  try {
    await catalogService.remove(product.id)
    toast.success(`“${product.name}” excluído do catálogo.`)
  } catch (caught) {
    if (!isApiError(caught)) throw caught
    if (caught.kind === 'notFound') toast.info('O produto já tinha sido excluído.')
    else toast.error(caught.message, { title: 'Não foi possível excluir' })
  } finally {
    deleting.value = false
    deleteOpen.value = false
    void reload()
  }
}
</script>

<template>
  <header class="page-header">
    <div>
      <h1 class="mb-1">Catálogo de produtos</h1>
      <p class="text-body-secondary mb-0">Produtos e estoque do Catalog Service.</p>
    </div>
    <AppButton :icon="Plus" @click="openCreate">Novo produto</AppButton>
  </header>

  <div class="card">
    <div class="list-filters border-bottom">
      <SearchInput
        v-model="search"
        class="list-filters__search"
        label="Buscar produto"
        placeholder="Buscar por nome ou descrição nesta página"
      />
      <AppButton
        variant="light"
        :icon="RefreshCw"
        :disabled="loading"
        aria-label="Atualizar lista"
        @click="reload"
      >
        <span class="d-none d-sm-inline">Atualizar</span>
      </AppButton>
    </div>

    <div v-if="error" class="p-4">
      <div class="alert alert-danger d-flex flex-wrap align-items-center gap-3 mb-0" role="alert">
        <span class="flex-grow-1">{{ error.message }}</span>
        <AppButton size="sm" variant="light" @click="reload">Tentar de novo</AppButton>
      </div>
    </div>

    <AppDataTable
      v-else
      :columns="columns"
      :rows="visibleProducts"
      :loading="loading"
      caption="Produtos do catálogo"
    >
      <template #cell-name="{ row }">
        <RouterLink :to="{ name: 'product-detail', params: { id: row.id } }" class="row-title">
          {{ row.name }}
        </RouterLink>
        <p v-if="row.description" class="row-subtitle">{{ row.description }}</p>
      </template>

      <template #cell-price="{ row }">{{ formatCurrency(row.price) }}</template>

      <template #cell-stockQuantity="{ row }">
        <div class="d-flex align-items-center gap-2">
          <span class="stock-qty">{{ formatNumber(row.stockQuantity) }}</span>
          <AppStatusBadge
            v-if="stockLevel(row.stockQuantity) !== 'ok'"
            kind="stock"
            :value="stockLevel(row.stockQuantity)"
          />
        </div>
      </template>

      <template #cell-updatedAt="{ row }">
        <span class="text-body-secondary small">
          {{ formatDateTime(row.updatedAt ?? row.createdAt) }}
        </span>
      </template>

      <template #cell-actions="{ row }">
        <div class="row-actions">
          <RouterLink
            :to="{ name: 'product-detail', params: { id: row.id } }"
            class="btn row-action"
            :aria-label="`Ver ${row.name}`"
            title="Ver detalhes"
          >
            <Eye :size="16" aria-hidden="true" />
          </RouterLink>
          <button
            type="button"
            class="btn row-action"
            :aria-label="`Editar ${row.name}`"
            title="Editar"
            @click="openEdit(row)"
          >
            <Pencil :size="16" aria-hidden="true" />
          </button>
          <button
            type="button"
            class="btn row-action"
            :aria-label="`Ajustar estoque de ${row.name}`"
            title="Ajustar estoque"
            @click="openStock(row)"
          >
            <Boxes :size="16" aria-hidden="true" />
          </button>
          <button
            type="button"
            class="btn row-action row-action--danger"
            :aria-label="`Excluir ${row.name}`"
            title="Excluir"
            @click="openDelete(row)"
          >
            <Trash2 :size="16" aria-hidden="true" />
          </button>
        </div>
      </template>

      <template #empty>
        <AppEmptyState
          v-if="products.length"
          :icon="SearchX"
          title="Nenhum produto encontrado"
          :description="`Nenhum produto desta página corresponde a “${search}”.`"
        >
          <AppButton variant="light" @click="search = ''">Limpar busca</AppButton>
        </AppEmptyState>
        <AppEmptyState
          v-else-if="page > 1"
          :icon="PackageSearch"
          title="Esta página está vazia"
          description="Os produtos podem ter sido excluídos enquanto você navegava."
        >
          <AppButton variant="light" @click="page = 1">Voltar à primeira página</AppButton>
        </AppEmptyState>
        <AppEmptyState
          v-else
          :icon="PackageSearch"
          title="Nenhum produto cadastrado"
          description="Cadastre o primeiro produto para começar a registrar pedidos."
        >
          <AppButton :icon="Plus" @click="openCreate">Novo produto</AppButton>
        </AppEmptyState>
      </template>
    </AppDataTable>

    <div v-if="!error && (products.length || page > 1)" class="list-footer">
      <AppPagination
        v-model:page="page"
        :has-next="hasNext"
        :count="products.length"
        :shown="visibleProducts.length"
        :disabled="loading"
      />
    </div>
  </div>

  <ProductFormModal
    v-model:open="formOpen"
    :product="selected"
    @saved="(product) => onSaved(product, 'form')"
  />
  <ProductStockModal
    v-model:open="stockOpen"
    :product="selected"
    @saved="(product) => onSaved(product, 'stock')"
  />
  <AppConfirmDialog
    v-model:open="deleteOpen"
    title="Excluir produto"
    :message="`“${selected?.name}” sai do catálogo e não poderá mais ser pedido. Pedidos já registrados mantêm o nome e o preço do produto.`"
    confirm-label="Excluir"
    :loading="deleting"
    @confirm="confirmDelete"
  />
</template>

<style scoped lang="scss">
.stock-qty {
  min-width: 2.5rem;
  font-variant-numeric: tabular-nums;
}
</style>
