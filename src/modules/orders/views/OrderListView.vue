<script setup lang="ts">
import { Ban, Eye, FilterX, Plus, RefreshCw, Search, ShoppingCart } from '@lucide/vue'
import { ref } from 'vue'
import { RouterLink, useRouter } from 'vue-router'

import AppButton from '@/components/common/AppButton.vue'
import AppConfirmDialog from '@/components/common/AppConfirmDialog.vue'
import AppDataTable from '@/components/common/AppDataTable.vue'
import AppEmptyState from '@/components/common/AppEmptyState.vue'
import AppPagination from '@/components/common/AppPagination.vue'
import AppStatusBadge from '@/components/common/AppStatusBadge.vue'
import { useToastStore } from '@/stores/toast'
import type { Order } from '@/types/api'
import type { TableColumn } from '@/types/ui'
import { formatCurrency, formatDateTime, formatNumber, shortId } from '@/utils/format'
import { orderStatusLabels } from '@/utils/status'

import OrderFormModal from '../components/OrderFormModal.vue'
import { useOrderCancel } from '../composables/useOrderCancel'
import { useOrderList } from '../composables/useOrderList'

const router = useRouter()
const toast = useToastStore()
const { orders, visibleOrders, hasNext, loading, error, page, status, statuses, reload } =
  useOrderList()

const cancel = useOrderCancel(() => void reload())

const columns: TableColumn[] = [
  { key: 'id', label: 'Pedido' },
  { key: 'customerEmail', label: 'Cliente', class: 'd-none d-md-table-cell' },
  { key: 'items', label: 'Itens', class: 'text-end d-none d-sm-table-cell' },
  { key: 'totalAmount', label: 'Total', class: 'text-end' },
  { key: 'status', label: 'Status' },
  { key: 'createdAt', label: 'Criado em', class: 'd-none d-lg-table-cell' },
  { key: 'actions', label: 'Ações', class: 'text-end', srOnly: true },
]

const formOpen = ref(false)

const lookupId = ref('')
const lookupError = ref<string | null>(null)
const GUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

// A API só consulta pelo ID completo. O resumo (8+ caracteres) só é resolvido entre os pedidos
// já carregados nesta página.
function lookup(): void {
  const text = lookupId.value.trim().toLowerCase()
  const id = GUID.test(text)
    ? text
    : text.length >= 8
      ? orders.value.find((order) => order.id.startsWith(text))?.id
      : undefined

  if (!id) {
    lookupError.value =
      'Informe o ID completo (36 caracteres). O resumo só é encontrado se o pedido estiver nesta página.'
    return
  }
  lookupError.value = null
  void router.push({ name: 'order-detail', params: { id } })
}

function itemCount(order: Order): number {
  return order.items.reduce((sum, item) => sum + item.quantity, 0)
}

function onCreated(order: Order): void {
  toast.success(`Pedido ${shortId(order.id)} criado.`)
  void router.push({ name: 'order-detail', params: { id: order.id } })
}
</script>

<template>
  <header class="page-header">
    <div>
      <h1 class="mb-1">Pedidos</h1>
      <p class="text-body-secondary mb-0">Pedidos registrados no Order Service.</p>
    </div>
    <AppButton :icon="Plus" @click="formOpen = true">Novo pedido</AppButton>
  </header>

  <div class="card">
    <div class="list-filters border-bottom">
      <form class="list-filters__search lookup" novalidate @submit.prevent="lookup">
        <label for="order-lookup" class="visually-hidden">Consultar pedido por ID</label>
        <div class="input-group has-validation">
          <input
            id="order-lookup"
            v-model="lookupId"
            class="form-control font-monospace"
            :class="{ 'is-invalid': lookupError }"
            placeholder="Consultar por ID do pedido"
            autocomplete="off"
            spellcheck="false"
            :aria-describedby="lookupError ? 'order-lookup-error' : undefined"
          />
          <button type="submit" class="btn btn-outline-primary" aria-label="Consultar">
            <Search :size="16" aria-hidden="true" />
          </button>
          <p id="order-lookup-error" class="invalid-feedback mb-0">{{ lookupError }}</p>
        </div>
      </form>

      <select
        v-model="status"
        class="form-select list-filters__select"
        aria-label="Filtrar por status nesta página"
      >
        <option value="">Todos os status</option>
        <option v-for="value in statuses" :key="value" :value="value">
          {{ orderStatusLabels[value] }}
        </option>
      </select>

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
      :rows="visibleOrders"
      :loading="loading"
      caption="Pedidos"
    >
      <template #cell-id="{ row }">
        <RouterLink
          :to="{ name: 'order-detail', params: { id: row.id } }"
          class="row-title font-monospace"
          :title="row.id"
        >
          {{ shortId(row.id) }}
        </RouterLink>
        <p class="row-subtitle d-md-none">{{ row.customerEmail }}</p>
      </template>

      <template #cell-customerEmail="{ row }">
        <span class="text-break">{{ row.customerEmail }}</span>
      </template>

      <template #cell-items="{ row }">{{ formatNumber(itemCount(row)) }}</template>

      <template #cell-totalAmount="{ row }">{{ formatCurrency(row.totalAmount) }}</template>

      <template #cell-status="{ row }">
        <AppStatusBadge kind="order" :value="row.status" />
      </template>

      <template #cell-createdAt="{ row }">
        <span class="text-body-secondary small">{{ formatDateTime(row.createdAt) }}</span>
      </template>

      <template #cell-actions="{ row }">
        <div class="row-actions">
          <RouterLink
            :to="{ name: 'order-detail', params: { id: row.id } }"
            class="btn row-action"
            :aria-label="`Ver pedido ${shortId(row.id)}`"
            title="Ver pedido"
          >
            <Eye :size="16" aria-hidden="true" />
          </RouterLink>
          <button
            type="button"
            class="btn row-action row-action--danger"
            :aria-label="`Cancelar pedido ${shortId(row.id)}`"
            :title="row.status === 'Cancelled' ? 'Já cancelado' : 'Cancelar pedido'"
            :disabled="row.status === 'Cancelled'"
            @click="cancel.ask(row)"
          >
            <Ban :size="16" aria-hidden="true" />
          </button>
        </div>
      </template>

      <template #empty>
        <AppEmptyState
          v-if="orders.length"
          :icon="FilterX"
          title="Nenhum pedido com este status"
          description="Nenhum pedido desta página tem o status escolhido."
        >
          <AppButton variant="light" @click="status = ''">Mostrar todos</AppButton>
        </AppEmptyState>
        <AppEmptyState
          v-else-if="page > 1"
          :icon="ShoppingCart"
          title="Esta página está vazia"
          description="Volte à primeira página para ver os pedidos mais recentes."
        >
          <AppButton variant="light" @click="page = 1">Voltar à primeira página</AppButton>
        </AppEmptyState>
        <AppEmptyState
          v-else
          :icon="ShoppingCart"
          title="Nenhum pedido registrado"
          description="Crie um pedido para ver o fluxo Order → Catalog → RabbitMQ → Notification."
        >
          <AppButton :icon="Plus" @click="formOpen = true">Novo pedido</AppButton>
        </AppEmptyState>
      </template>
    </AppDataTable>

    <div v-if="!error && (orders.length || page > 1)" class="list-footer">
      <AppPagination
        v-model:page="page"
        :has-next="hasNext"
        :count="orders.length"
        :shown="visibleOrders.length"
        :disabled="loading"
      />
    </div>
  </div>

  <OrderFormModal v-model:open="formOpen" @created="onCreated" />

  <AppConfirmDialog
    v-model:open="cancel.open.value"
    title="Cancelar pedido"
    :message="`O pedido ${cancel.target.value ? shortId(cancel.target.value.id) : ''} passa para Cancelado. Não é possível desfazer.`"
    confirm-label="Cancelar pedido"
    cancel-label="Voltar"
    :loading="cancel.cancelling.value"
    @confirm="cancel.confirm"
  />
</template>
