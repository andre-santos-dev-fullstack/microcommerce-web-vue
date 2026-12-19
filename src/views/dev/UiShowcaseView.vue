<script setup lang="ts">
import { PackageSearch, Plus, Trash2 } from '@lucide/vue'
import { ref } from 'vue'

import AppButton from '@/components/common/AppButton.vue'
import AppConfirmDialog from '@/components/common/AppConfirmDialog.vue'
import AppDataTable from '@/components/common/AppDataTable.vue'
import AppEmptyState from '@/components/common/AppEmptyState.vue'
import AppLoading from '@/components/common/AppLoading.vue'
import AppModal from '@/components/common/AppModal.vue'
import AppStatusBadge from '@/components/common/AppStatusBadge.vue'
import type { StockLevel } from '@/config/catalog'
import { useToastStore } from '@/stores/toast'
import type { OrderStatus } from '@/types/api'
import type { HealthState } from '@/types/health'
import type { TableColumn } from '@/types/ui'
import { formatCurrency, formatDateTime, shortId } from '@/utils/format'

/**
 * Vitrine dos componentes comuns, só em desenvolvimento (/dev/ui). Os dados são fixos e servem
 * apenas para ver os estados visuais; nenhuma tela real usa esta página.
 */

const toast = useToastStore()

const modalOpen = ref(false)
const confirmOpen = ref(false)
const confirmLoading = ref(false)
const tableLoading = ref(false)

const healthStates: HealthState[] = ['healthy', 'degraded', 'unhealthy', 'unknown']
const orderStatuses: OrderStatus[] = ['Created', 'Cancelled']
const stockLevels: StockLevel[] = ['ok', 'low', 'out']

const columns: TableColumn[] = [
  { key: 'id', label: 'Pedido' },
  { key: 'customerEmail', label: 'Cliente', class: 'd-none d-md-table-cell' },
  { key: 'status', label: 'Status' },
  { key: 'totalAmount', label: 'Total', class: 'text-end' },
  { key: 'createdAt', label: 'Data', class: 'd-none d-lg-table-cell' },
]

const rows = [
  {
    id: '3f2a9c1b-0000-4000-8000-000000000001',
    customerEmail: 'cliente@exemplo.com',
    status: 'Created' as OrderStatus,
    totalAmount: 2599.8,
    createdAt: '2026-12-19T13:30:00Z',
  },
  {
    id: '8b41d7e2-0000-4000-8000-000000000002',
    customerEmail: 'outra.pessoa@exemplo.com',
    status: 'Cancelled' as OrderStatus,
    totalAmount: 149.9,
    createdAt: '2026-12-18T09:05:00Z',
  },
]

function reloadTable(): void {
  tableLoading.value = true
  setTimeout(() => (tableLoading.value = false), 1200)
}

function confirmDelete(): void {
  confirmLoading.value = true
  setTimeout(() => {
    confirmLoading.value = false
    confirmOpen.value = false
    toast.success('Produto excluído.')
  }, 1000)
}
</script>

<template>
  <header class="page-header">
    <div>
      <h1 class="mb-1">Componentes</h1>
      <p class="text-body-secondary mb-0">
        Vitrine do design system, só em desenvolvimento. Dados de exemplo.
      </p>
    </div>
  </header>

  <div class="showcase">
    <section class="card">
      <div class="card-header"><h2 class="h6 mb-0">Botões</h2></div>
      <div class="card-body d-flex flex-wrap gap-2">
        <AppButton :icon="Plus">Novo produto</AppButton>
        <AppButton variant="secondary">Secundário</AppButton>
        <AppButton variant="outline-primary">Contorno</AppButton>
        <AppButton variant="light">Neutro</AppButton>
        <AppButton variant="danger" :icon="Trash2">Excluir</AppButton>
        <AppButton loading>Salvando</AppButton>
        <AppButton disabled>Desabilitado</AppButton>
      </div>
    </section>

    <section class="card">
      <div class="card-header"><h2 class="h6 mb-0">Status</h2></div>
      <div class="card-body d-flex flex-wrap gap-2">
        <AppStatusBadge v-for="s in orderStatuses" :key="s" kind="order" :value="s" />
        <AppStatusBadge v-for="s in healthStates" :key="s" kind="health" :value="s" />
        <AppStatusBadge v-for="s in stockLevels" :key="s" kind="stock" :value="s" />
      </div>
    </section>

    <section class="card">
      <div class="card-header"><h2 class="h6 mb-0">Avisos e diálogos</h2></div>
      <div class="card-body d-flex flex-wrap gap-2">
        <AppButton variant="light" @click="toast.success('Pedido criado.')">Sucesso</AppButton>
        <AppButton variant="light" @click="toast.error('Catálogo indisponível.')">Erro</AppButton>
        <AppButton variant="light" @click="toast.warning('Outbox com eventos represados.')">
          Alerta
        </AppButton>
        <AppButton variant="light" @click="toast.info('Atualizado agora.')">Info</AppButton>
        <AppButton variant="outline-primary" @click="modalOpen = true">Abrir modal</AppButton>
        <AppButton variant="danger" @click="confirmOpen = true">Confirmar exclusão</AppButton>
      </div>
    </section>

    <section class="card">
      <div class="card-header d-flex align-items-center justify-content-between">
        <h2 class="h6 mb-0">Tabela</h2>
        <AppButton size="sm" variant="light" @click="reloadTable">Recarregar</AppButton>
      </div>
      <AppDataTable :columns="columns" :rows="rows" :loading="tableLoading" caption="Pedidos">
        <template #cell-id="{ row }">
          <span class="row-title font-monospace">{{ shortId(row.id) }}</span>
        </template>
        <template #cell-status="{ row }">
          <AppStatusBadge kind="order" :value="row.status" />
        </template>
        <template #cell-totalAmount="{ row }">{{ formatCurrency(row.totalAmount) }}</template>
        <template #cell-createdAt="{ row }">{{ formatDateTime(row.createdAt) }}</template>
      </AppDataTable>
    </section>

    <div class="showcase__pair">
      <section class="card">
        <div class="card-header"><h2 class="h6 mb-0">Carregando</h2></div>
        <AppLoading />
      </section>

      <section class="card">
        <div class="card-header"><h2 class="h6 mb-0">Estado vazio</h2></div>
        <AppEmptyState
          :icon="PackageSearch"
          title="Nenhum produto cadastrado"
          description="Cadastre o primeiro produto para começar a registrar pedidos."
        >
          <AppButton :icon="Plus">Novo produto</AppButton>
        </AppEmptyState>
      </section>
    </div>
  </div>

  <AppModal v-model:open="modalOpen" title="Novo produto">
    <div class="mb-3">
      <label for="showcase-name" class="form-label">Nome</label>
      <input id="showcase-name" class="form-control" placeholder="Cadeira gamer" />
    </div>
    <div>
      <label for="showcase-price" class="form-label">Preço</label>
      <input id="showcase-price" class="form-control is-invalid" value="0" />
      <div class="invalid-feedback">O preço deve ser maior que zero.</div>
    </div>

    <template #footer>
      <AppButton variant="light" @click="modalOpen = false">Cancelar</AppButton>
      <AppButton @click="modalOpen = false">Salvar</AppButton>
    </template>
  </AppModal>

  <AppConfirmDialog
    v-model:open="confirmOpen"
    title="Excluir produto"
    message="O produto sai do catálogo. Pedidos já registrados mantêm nome e preço."
    confirm-label="Excluir"
    :loading="confirmLoading"
    @confirm="confirmDelete"
  />
</template>

<style scoped lang="scss">
@use '@/assets/styles/tokens' as *;
@use '@/assets/styles/mixins' as *;

.showcase {
  display: grid;
  gap: $space-5;
}

.showcase__pair {
  display: grid;
  gap: $space-5;

  @include media-up(lg) {
    grid-template-columns: 1fr 1fr;
  }
}
</style>
