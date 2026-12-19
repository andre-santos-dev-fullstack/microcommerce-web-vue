<script setup lang="ts">
import { Ban, CircleCheckBig, Package, RefreshCw, ShoppingCart } from '@lucide/vue'
import { computed, onMounted } from 'vue'
import { RouterLink } from 'vue-router'

import AppButton from '@/components/common/AppButton.vue'
import AppEmptyState from '@/components/common/AppEmptyState.vue'
import AppLoading from '@/components/common/AppLoading.vue'
import AppStatusBadge from '@/components/common/AppStatusBadge.vue'
import { catalogConfig, stockLevel } from '@/config/catalog'
import ServiceStatusList from '@/modules/integrations/components/ServiceStatusList.vue'
import { formatCurrency, formatDateTime, formatNumber, shortId } from '@/utils/format'

import DashboardPanel from '../components/DashboardPanel.vue'
import StatCard from '../components/StatCard.vue'
import { useDashboard } from '../composables/useDashboard'

const { health, products, orders, loadedAt, loading, refresh } = useDashboard()

onMounted(refresh)

const timeFormatter = new Intl.DateTimeFormat('pt-BR', { timeStyle: 'short' })
const loadedAtLabel = computed(() =>
  loadedAt.value ? `Atualizado às ${timeFormatter.format(loadedAt.value)}` : null,
)

const p = computed(() => products.value.data)
const o = computed(() => orders.value.data)
</script>

<template>
  <header class="page-header">
    <div>
      <h1 class="mb-1">Dashboard</h1>
      <p class="text-body-secondary mb-0">
        Visão geral do catálogo, dos pedidos e dos serviços<template v-if="loadedAtLabel">
          · {{ loadedAtLabel }}</template
        >.
      </p>
    </div>
    <AppButton variant="light" :icon="RefreshCw" :loading="loading" @click="refresh">
      Atualizar
    </AppButton>
  </header>

  <div class="stats">
    <StatCard
      label="Produtos"
      :value="p?.total ?? null"
      :at-least="p?.truncated"
      :unavailable="!!products.error"
      :icon="Package"
      tone="brand"
      :hint="
        p
          ? `${formatNumber(p.lowStockCount)} com estoque baixo ou zerado`
          : products.error
            ? products.error.message
            : undefined
      "
    />
    <StatCard
      label="Pedidos"
      :value="o?.total ?? null"
      :at-least="o?.truncated"
      :unavailable="!!orders.error"
      :icon="ShoppingCart"
      tone="info"
      :hint="orders.error ? orders.error.message : 'Todos os registrados no Order Service'"
    />
    <StatCard
      label="Pedidos criados"
      :value="o?.created ?? null"
      :at-least="o?.truncated"
      :unavailable="!!orders.error"
      :icon="CircleCheckBig"
      tone="accent"
      :hint="o ? `${formatCurrency(o.activeAmount)} em pedidos não cancelados` : undefined"
    />
    <StatCard
      label="Pedidos cancelados"
      :value="o?.cancelled ?? null"
      :at-least="o?.truncated"
      :unavailable="!!orders.error"
      :icon="Ban"
      tone="danger"
    />
  </div>

  <!-- Limitação do domínio, não do painel: sai se o Order Service ganhar outros status. -->
  <p class="stats-note">
    O Order Service só tem os status Criado e Cancelado; não há pedido pendente ou concluído.
    <template v-if="p?.truncated || o?.truncated">
      Os totais com “+” passaram do limite de leitura (1.000 registros), porque a API não informa
      contagem.
    </template>
  </p>

  <div class="panels">
    <DashboardPanel
      class="panels__orders"
      title="Últimos pedidos"
      :link-to="{ name: 'orders' }"
      link-label="Ver todos"
    >
      <AppLoading v-if="orders.loading && !o" />
      <p v-else-if="orders.error" class="panel-error">{{ orders.error.message }}</p>
      <AppEmptyState
        v-else-if="o && !o.latest.length"
        :icon="ShoppingCart"
        title="Nenhum pedido registrado"
      />
      <ul v-else-if="o" class="mini-list">
        <li v-for="order in o.latest" :key="order.id" class="mini-list__item">
          <div class="min-w-0">
            <RouterLink
              :to="{ name: 'order-detail', params: { id: order.id } }"
              class="row-title font-monospace"
            >
              {{ shortId(order.id) }}
            </RouterLink>
            <p class="mini-list__meta">
              {{ order.customerEmail }} · {{ formatDateTime(order.createdAt) }}
            </p>
          </div>
          <div class="mini-list__end">
            <span class="fw-medium">{{ formatCurrency(order.totalAmount) }}</span>
            <AppStatusBadge kind="order" :value="order.status" />
          </div>
        </li>
      </ul>
    </DashboardPanel>

    <DashboardPanel
      class="panels__services"
      title="Status dos serviços"
      :link-to="{ name: 'integrations' }"
      link-label="Detalhes"
    >
      <ServiceStatusList :components="health.components.value" />
    </DashboardPanel>

    <DashboardPanel
      class="panels__stock"
      title="Estoque baixo"
      :link-to="{ name: 'catalog' }"
      link-label="Ver catálogo"
    >
      <AppLoading v-if="products.loading && !p" />
      <p v-else-if="products.error" class="panel-error">{{ products.error.message }}</p>
      <AppEmptyState
        v-else-if="p && !p.lowStock.length"
        :icon="Package"
        title="Nenhum produto com estoque baixo"
        :description="`Todos têm mais de ${catalogConfig.lowStockThreshold} unidades.`"
      />
      <template v-else-if="p">
        <ul class="mini-list">
          <li v-for="product in p.lowStock" :key="product.id" class="mini-list__item">
            <RouterLink
              :to="{ name: 'product-detail', params: { id: product.id } }"
              class="row-title text-truncate"
            >
              {{ product.name }}
            </RouterLink>
            <div class="mini-list__end">
              <span class="fw-medium">{{ formatNumber(product.stockQuantity) }} un.</span>
              <AppStatusBadge kind="stock" :value="stockLevel(product.stockQuantity)" />
            </div>
          </li>
        </ul>
        <p v-if="p.lowStockCount > p.lowStock.length" class="panel-footnote">
          E mais {{ formatNumber(p.lowStockCount - p.lowStock.length) }} produto(s).
        </p>
      </template>
    </DashboardPanel>
  </div>
</template>

<style scoped lang="scss">
@use '@/assets/styles/tokens' as *;
@use '@/assets/styles/mixins' as *;

// 2 + 2 ou 4 lado a lado: nunca um cartão sozinho na última linha.
.stats {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: $space-3;

  @include media-up(md) {
    gap: $space-4;
  }

  @include media-up(xl) {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }
}

.stats-note {
  margin: $space-3 0 $space-6;
  font-size: $font-size-xs;
  color: $color-text-muted;
}

.panels {
  display: grid;
  gap: $space-5;
  grid-template-areas:
    'orders'
    'services'
    'stock';

  @include media-up(lg) {
    grid-template-columns: minmax(0, 7fr) minmax(0, 5fr);
    grid-template-areas:
      'orders services'
      'stock services';
    align-items: start;
  }
}

.panels__orders {
  grid-area: orders;
}

.panels__services {
  grid-area: services;
}

.panels__stock {
  grid-area: stock;
}

.mini-list {
  padding: 0;
  margin: 0;
  list-style: none;
}

.mini-list__item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: $space-3;
  padding: $space-3 $space-5;

  & + & {
    border-top: $border-width solid $color-border;
  }
}

.mini-list__meta {
  margin: 2px 0 0;
  overflow: hidden;
  font-size: $font-size-xs;
  color: $color-text-muted;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.mini-list__end {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  gap: $space-3;
  font-variant-numeric: tabular-nums;
}

.panel-error {
  padding: $space-4 $space-5;
  margin: 0;
  font-size: $font-size-sm;
  color: $color-danger;
}

.panel-footnote {
  padding: $space-2 $space-5 $space-3;
  margin: 0;
  font-size: $font-size-xs;
  color: $color-text-muted;
  border-top: $border-width solid $color-border;
}
</style>
