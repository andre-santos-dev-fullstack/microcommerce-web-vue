<script setup lang="ts">
import { ArrowLeft, Ban, FileX, Pause, Play, RefreshCw } from '@lucide/vue'
import { computed } from 'vue'
import { RouterLink } from 'vue-router'

import AppButton from '@/components/common/AppButton.vue'
import AppConfirmDialog from '@/components/common/AppConfirmDialog.vue'
import AppDataTable from '@/components/common/AppDataTable.vue'
import AppEmptyState from '@/components/common/AppEmptyState.vue'
import AppLoading from '@/components/common/AppLoading.vue'
import AppStatusBadge from '@/components/common/AppStatusBadge.vue'
import type { TableColumn } from '@/types/ui'
import { formatCurrency, formatDateTime, formatNumber, shortId } from '@/utils/format'

import OrderTimeline from '../components/OrderTimeline.vue'
import { useOrderCancel } from '../composables/useOrderCancel'
import { useOrderTracking } from '../composables/useOrderTracking'

const props = defineProps<{ id: string }>()

const { order, orderError, steps, complete, polling, intervalMs, setOrder } = useOrderTracking(
  () => props.id,
)

const cancel = useOrderCancel((updated) => {
  if (updated) setOrder(updated)
  else void polling.refresh()
})

const intervalLabel = `${formatNumber(intervalMs / 1000)} s`

const timeFormatter = new Intl.DateTimeFormat('pt-BR', { timeStyle: 'medium' })
const lastUpdate = computed(() =>
  polling.lastRunAt.value ? timeFormatter.format(polling.lastRunAt.value) : null,
)

const columns: TableColumn[] = [
  { key: 'productName', label: 'Produto' },
  { key: 'unitPrice', label: 'Preço unitário', class: 'text-end d-none d-sm-table-cell' },
  { key: 'quantity', label: 'Qtd.', class: 'text-end' },
  { key: 'subtotal', label: 'Subtotal', class: 'text-end' },
]

// O item não tem id próprio na API; o produto é único dentro do pedido (regra do domínio).
const rows = computed(
  () => order.value?.items.map((item) => ({ ...item, id: item.productId })) ?? [],
)
</script>

<template>
  <div v-if="orderError?.kind === 'notFound'" class="card">
    <AppEmptyState
      :icon="FileX"
      title="Pedido não encontrado"
      description="Confira o ID informado. O Order Service não tem pedido com esse identificador."
    >
      <RouterLink :to="{ name: 'orders' }" class="btn btn-light">Voltar aos pedidos</RouterLink>
    </AppEmptyState>
  </div>

  <div
    v-else-if="orderError && !order"
    class="alert alert-danger d-flex flex-wrap align-items-center gap-3"
  >
    <span class="flex-grow-1">{{ orderError.message }}</span>
    <AppButton size="sm" variant="light" @click="polling.refresh">Tentar de novo</AppButton>
  </div>

  <AppLoading v-else-if="!order" />

  <template v-else>
    <header class="page-header">
      <div class="min-w-0">
        <RouterLink :to="{ name: 'orders' }" class="back-link">
          <ArrowLeft :size="16" aria-hidden="true" /> Pedidos
        </RouterLink>
        <div class="d-flex flex-wrap align-items-center gap-2 mb-1">
          <h1 class="mb-0">Pedido {{ shortId(order.id) }}</h1>
          <AppStatusBadge kind="order" :value="order.status" />
        </div>
        <p class="text-body-secondary mb-0 font-monospace small text-break">{{ order.id }}</p>
      </div>
      <AppButton
        v-if="order.status !== 'Cancelled'"
        variant="outline-primary"
        :icon="Ban"
        @click="cancel.ask(order)"
      >
        Cancelar pedido
      </AppButton>
    </header>

    <section class="card mb-5">
      <div class="card-header tracking-header">
        <div class="min-w-0">
          <h2 class="h6 mb-0">Acompanhamento</h2>
          <p class="tracking-status" aria-live="polite">
            <template v-if="complete"
              >Todas as etapas confirmadas; atualização automática encerrada.</template
            >
            <template v-else-if="polling.active.value">
              Atualiza a cada {{ intervalLabel
              }}<template v-if="lastUpdate"> · última às {{ lastUpdate }}</template>
            </template>
            <template v-else>Atualização automática pausada.</template>
          </p>
        </div>
        <div class="d-flex gap-2">
          <AppButton
            v-if="!complete"
            size="sm"
            variant="light"
            :icon="polling.active.value ? Pause : Play"
            @click="polling.active.value ? polling.stop() : polling.start()"
          >
            {{ polling.active.value ? 'Pausar' : 'Retomar' }}
          </AppButton>
          <AppButton
            size="sm"
            variant="light"
            :icon="RefreshCw"
            :loading="polling.running.value"
            @click="polling.refresh"
          >
            Atualizar
          </AppButton>
        </div>
      </div>

      <div class="card-body">
        <div v-if="orderError" class="alert alert-warning py-2 small" role="status">
          A última atualização falhou: {{ orderError.message }} Os dados abaixo são da consulta
          anterior.
        </div>

        <div v-if="order.cancelledAt" class="alert alert-light border py-2 small">
          Cancelado em {{ formatDateTime(order.cancelledAt) }}. O cancelamento não publica evento
          nem gera notificação; as etapas abaixo são da criação do pedido.
        </div>

        <OrderTimeline :steps="steps" />

        <!-- Sai quando o backend expuser o histórico de eventos do pedido (docs/analise-backend.md). -->
        <p class="tracking-note">
          O backend não guarda o histórico de eventos do pedido. Cada etapa mostra o estado
          conhecido agora e de onde ele vem; “sinal indireto” e “sem confirmação” não são sucesso
          garantido.
        </p>
      </div>
    </section>

    <div class="detail-grid">
      <section class="card">
        <div class="card-header">
          <h2 class="h6 mb-0">Itens</h2>
        </div>
        <AppDataTable :columns="columns" :rows="rows" caption="Itens do pedido">
          <template #cell-productName="{ row }">
            <RouterLink
              :to="{ name: 'product-detail', params: { id: row.productId } }"
              class="row-title"
            >
              {{ row.productName }}
            </RouterLink>
          </template>
          <template #cell-unitPrice="{ row }">{{ formatCurrency(row.unitPrice) }}</template>
          <template #cell-quantity="{ row }">{{ formatNumber(row.quantity) }}</template>
          <template #cell-subtotal="{ row }">{{ formatCurrency(row.subtotal) }}</template>
        </AppDataTable>
        <div class="order-total">
          <span class="text-body-secondary">Total</span>
          <span class="fs-4 fw-semibold">{{ formatCurrency(order.totalAmount) }}</span>
        </div>
      </section>

      <section class="card">
        <div class="card-header">
          <h2 class="h6 mb-0">Resumo</h2>
        </div>
        <dl class="summary-list">
          <div>
            <dt>Cliente</dt>
            <dd class="text-break">{{ order.customerEmail }}</dd>
          </div>
          <div>
            <dt>Criado em</dt>
            <dd>{{ formatDateTime(order.createdAt) }}</dd>
          </div>
          <div v-if="order.cancelledAt">
            <dt>Cancelado em</dt>
            <dd>{{ formatDateTime(order.cancelledAt) }}</dd>
          </div>
          <div>
            <dt>Status</dt>
            <dd><AppStatusBadge kind="order" :value="order.status" /></dd>
          </div>
        </dl>
        <p class="small text-body-secondary px-4 pb-3 mb-0">
          Nome e preço dos itens foram registrados na criação: alterações posteriores no catálogo
          não mudam este pedido.
        </p>
      </section>
    </div>

    <AppConfirmDialog
      v-model:open="cancel.open.value"
      title="Cancelar pedido"
      :message="`O pedido ${shortId(order.id)} passa para Cancelado. Não é possível desfazer.`"
      confirm-label="Cancelar pedido"
      cancel-label="Voltar"
      :loading="cancel.cancelling.value"
      @confirm="cancel.confirm"
    />
  </template>
</template>

<style scoped lang="scss">
@use '@/assets/styles/tokens' as *;
@use '@/assets/styles/mixins' as *;

.detail-grid {
  display: grid;
  gap: $space-5;
  align-items: start;

  @include media-up(lg) {
    grid-template-columns: minmax(0, 2fr) minmax(18rem, 1fr);
  }
}

.tracking-header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: $space-3;
}

.tracking-status {
  margin: 2px 0 0;
  font-size: $font-size-xs;
  color: $color-text-muted;
}

.tracking-note {
  padding-top: $space-4;
  margin: $space-5 0 0;
  font-size: $font-size-xs;
  color: $color-text-muted;
  border-top: $border-width solid $color-border;
}

.order-total {
  display: flex;
  align-items: baseline;
  justify-content: flex-end;
  gap: $space-3;
  padding: $space-4 $space-5;
  border-top: $border-width solid $color-border;
}

.summary-list {
  display: grid;
  gap: $space-4;
  padding: $space-4 $space-5;
  margin: 0;

  dt {
    margin-bottom: $space-1;
    font-size: $font-size-xs;
    font-weight: $font-weight-medium;
    color: $color-text-muted;
  }

  dd {
    margin: 0;
  }
}
</style>
