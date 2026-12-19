<script setup lang="ts">
import { Construction } from '@lucide/vue'

import AppEmptyState from '@/components/common/AppEmptyState.vue'
</script>

<template>
  <header class="page-header">
    <div>
      <h1 class="mb-1">Catálogo de produtos</h1>
      <p class="text-body-secondary mb-0">Produtos e estoque do Catalog Service.</p>
    </div>
  </header>

  <!-- Provisório: sai quando a tela for implementada na Etapa 2. -->
  <div class="card">
    <AppEmptyState
      :icon="Construction"
      title="Tela em construção"
      description="Chega na Etapa 2."
    />
  </div>
</template>
