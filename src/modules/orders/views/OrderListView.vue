<script setup lang="ts">
import { Construction } from '@lucide/vue'

import AppEmptyState from '@/components/common/AppEmptyState.vue'
</script>

<template>
  <header class="page-header">
    <div>
      <h1 class="mb-1">Pedidos</h1>
      <p class="text-body-secondary mb-0">Pedidos registrados no Order Service.</p>
    </div>
  </header>

  <!-- Provisório: sai quando a tela for implementada na Etapa 3. -->
  <div class="card">
    <AppEmptyState
      :icon="Construction"
      title="Tela em construção"
      description="Chega na Etapa 3."
    />
  </div>
</template>
