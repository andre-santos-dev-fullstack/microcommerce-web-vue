<script setup lang="ts">
import { RouterLink, RouterView } from 'vue-router'

// Navegação provisória: AppSidebar, AppTopbar e o MainLayout chegam na Etapa 1.
const links = [
  { to: { name: 'dashboard' }, label: 'Dashboard' },
  { to: { name: 'catalog' }, label: 'Catálogo' },
  { to: { name: 'orders' }, label: 'Pedidos' },
  { to: { name: 'notifications' }, label: 'Notificações' },
  { to: { name: 'integrations' }, label: 'Integrações' },
]
</script>

<template>
  <nav class="nav border-bottom px-3">
    <RouterLink v-for="link in links" :key="link.label" :to="link.to" class="nav-link">
      {{ link.label }}
    </RouterLink>
  </nav>
  <main class="container-fluid p-4">
    <RouterView />
  </main>
</template>
