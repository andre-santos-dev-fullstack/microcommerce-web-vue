<script setup lang="ts">
import { BellOff, RefreshCw, ServerOff } from '@lucide/vue'
import { computed, onMounted, ref, shallowRef, watch } from 'vue'
import { RouterLink } from 'vue-router'

import AppButton from '@/components/common/AppButton.vue'
import AppDataTable from '@/components/common/AppDataTable.vue'
import AppEmptyState from '@/components/common/AppEmptyState.vue'
import { isCanceled, useLatestRequest } from '@/composables/useLatestRequest'
import { ApiError, isApiError } from '@/services/apiError'
import type { NotificationRecord } from '@/types/api'
import type { TableColumn } from '@/types/ui'
import { formatCurrency, formatDateTime, shortId } from '@/utils/format'

import { NOTIFICATIONS_MAX, notificationService } from '../services/notificationService'

const COUNTS = [20, 50, NOTIFICATIONS_MAX] as const

const request = useLatestRequest()

const count = ref<number>(COUNTS[0])
const records = shallowRef<NotificationRecord[]>([])
const loading = ref(false)
const loaded = ref(false)
const error = shallowRef<ApiError | null>(null)

const columns: TableColumn[] = [
  { key: 'subject', label: 'Notificação' },
  { key: 'orderId', label: 'Pedido' },
  { key: 'totalAmount', label: 'Total', class: 'text-end d-none d-md-table-cell' },
  { key: 'sentAt', label: 'Processada em', class: 'd-none d-sm-table-cell' },
  { key: 'correlationId', label: 'Correlation ID', class: 'd-none d-xl-table-cell' },
]

// O serviço fica fora do Gateway: o painel o alcança pelo proxy do Vite (/_services/notification).
const errorDescription = computed(() => {
  const status = error.value?.status
  if (status === 502) {
    return 'O serviço não aceitou conexão. O painel o acessa pelo proxy do Vite (/_services/notification), fora do Gateway.'
  }
  // 404 do próprio Vite: o proxy não existe (NOTIFICATION_SERVICE_URL ausente).
  if (status === 404) {
    return 'O proxy /_services/notification não está configurado. Confira NOTIFICATION_SERVICE_URL no .env.'
  }
  return error.value?.message
})

// O evento não tem outro identificador único na tela; o EventId é único por notificação.
const rows = computed(() => records.value.map((r) => ({ ...r, id: r.eventId })))

async function load(): Promise<void> {
  const signal = request.start()
  loading.value = true
  error.value = null

  try {
    records.value = await notificationService.listRecent(count.value, signal)
    loaded.value = true
  } catch (caught) {
    if (isCanceled(caught)) return
    if (!isApiError(caught)) throw caught
    error.value = caught
  } finally {
    if (!signal.aborted) loading.value = false
  }
}

onMounted(load)
watch(count, load)
</script>

<template>
  <header class="page-header">
    <div>
      <h1 class="mb-1">Notificações</h1>
      <p class="text-body-secondary mb-0">
        E-mails de confirmação processados pelo Notification Service ao consumir o OrderCreated.
      </p>
    </div>
    <div class="d-flex gap-2">
      <select v-model.number="count" class="form-select" aria-label="Quantidade de notificações">
        <option v-for="value in COUNTS" :key="value" :value="value">
          {{ value }} mais recentes
        </option>
      </select>
      <AppButton variant="light" :icon="RefreshCw" :loading="loading" @click="load">
        Atualizar
      </AppButton>
    </div>
  </header>

  <!-- Limitação do backend: sai se o Notification Service passar a persistir o registro. -->
  <div class="alert alert-light border small" role="note">
    O registro é <strong>em memória e por instância</strong>: mostra só o que esta instância do
    Notification Service processou desde que subiu, e some quando ela reinicia. O envio de e-mail é
    simulado.
  </div>

  <div class="card">
    <div v-if="error" class="card-body">
      <AppEmptyState
        :icon="ServerOff"
        title="Notification Service sem resposta"
        :description="errorDescription"
      >
        <AppButton variant="light" @click="load">Tentar de novo</AppButton>
      </AppEmptyState>
    </div>

    <AppDataTable
      v-else
      :columns="columns"
      :rows="rows"
      :loading="loading || !loaded"
      caption="Notificações processadas"
    >
      <template #cell-subject="{ row }">
        <span class="row-title">{{ row.subject }}</span>
        <p class="row-subtitle">Para {{ row.recipient }}</p>
      </template>

      <template #cell-orderId="{ row }">
        <RouterLink
          :to="{ name: 'order-detail', params: { id: row.orderId } }"
          class="font-monospace"
          :title="row.orderId"
        >
          {{ shortId(row.orderId) }}
        </RouterLink>
      </template>

      <template #cell-totalAmount="{ row }">{{ formatCurrency(row.totalAmount) }}</template>

      <template #cell-sentAt="{ row }">
        <span class="small text-body-secondary">{{ formatDateTime(row.sentAt) }}</span>
      </template>

      <template #cell-correlationId="{ row }">
        <code class="small" :title="row.correlationId">{{ shortId(row.correlationId) }}</code>
      </template>

      <template #empty>
        <AppEmptyState
          :icon="BellOff"
          title="Nenhuma notificação nesta instância"
          description="Crie um pedido: o Notification Service consome o OrderCreated e registra a notificação aqui."
        >
          <RouterLink :to="{ name: 'orders' }" class="btn btn-light">Ir para pedidos</RouterLink>
        </AppEmptyState>
      </template>
    </AppDataTable>

    <div v-if="!error && loaded && records.length" class="list-footer small text-body-secondary">
      {{ records.length }} {{ records.length === 1 ? 'notificação' : 'notificações' }}, mais
      recentes primeiro.
    </div>
  </div>
</template>
