<script setup lang="ts">
import { Construction } from '@lucide/vue'

import AppEmptyState from '@/components/common/AppEmptyState.vue'
</script>

<template>
  <header class="page-header">
    <div>
      <h1 class="mb-1">Dashboard</h1>
      <p class="text-body-secondary mb-0">Visão geral do catálogo, dos pedidos e dos serviços.</p>
    </div>
  </header>

  <!-- Provisório: sai quando a tela for implementada na Etapa 5. -->
  <div class="card">
    <AppEmptyState
      :icon="Construction"
      title="Tela em construção"
      description="Chega na Etapa 5."
    />
  </div>
</template>
