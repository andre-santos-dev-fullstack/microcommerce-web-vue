<script setup lang="ts">
import { Pause, Play, RefreshCw } from '@lucide/vue'
import { computed } from 'vue'

import AppButton from '@/components/common/AppButton.vue'
import { usePolling } from '@/composables/usePolling'

import ArchitectureFlow from '../components/ArchitectureFlow.vue'
import ServiceHealthCard from '../components/ServiceHealthCard.vue'
import { useServicesHealth } from '../composables/useServicesHealth'

const REFRESH_MS = 30_000

const health = useServicesHealth({ detailed: true })
const polling = usePolling(() => health.refresh(), REFRESH_MS)
polling.start()

const timeFormatter = new Intl.DateTimeFormat('pt-BR', { timeStyle: 'medium' })
const status = computed(() => {
  const last = health.checkedAt.value
  const suffix = last ? ` · última às ${timeFormatter.format(last)}` : ''
  return polling.active.value
    ? `Atualiza a cada ${REFRESH_MS / 1000} s${suffix}`
    : `Atualização automática pausada${suffix}`
})

const services = computed(() => health.components.value.filter((c) => !c.indirect))
const indirect = computed(() => health.components.value.filter((c) => c.indirect))
</script>

<template>
  <header class="page-header">
    <div>
      <h1 class="mb-1">Integrações</h1>
      <p class="text-body-secondary mb-0" aria-live="polite">{{ status }}</p>
    </div>
    <div class="d-flex gap-2">
      <AppButton
        variant="light"
        :icon="polling.active.value ? Pause : Play"
        @click="polling.active.value ? polling.stop() : polling.start()"
      >
        {{ polling.active.value ? 'Pausar' : 'Retomar' }}
      </AppButton>
      <AppButton
        variant="light"
        :icon="RefreshCw"
        :loading="health.loading.value"
        @click="polling.refresh"
      >
        Atualizar
      </AppButton>
    </div>
  </header>

  <section class="card mb-5">
    <div class="card-header">
      <h2 class="h6 mb-0">Fluxo de um pedido</h2>
    </div>
    <div class="card-body">
      <ArchitectureFlow :components="health.components.value" />
    </div>
  </section>

  <h2 class="h6 mb-3">Serviços</h2>
  <div class="cards mb-5">
    <ServiceHealthCard v-for="component in services" :key="component.key" :component="component" />
  </div>

  <h2 class="h6 mb-3">Infraestrutura</h2>
  <div class="cards">
    <ServiceHealthCard v-for="component in indirect" :key="component.key" :component="component" />
    <aside class="legend card">
      <div class="card-body">
        <h3 class="h6">Como ler os estados</h3>
        <dl class="legend__list">
          <dt>Saudável</dt>
          <dd>O health check respondeu <code>Healthy</code>.</dd>
          <dt>Degradado</dt>
          <dd>
            Respondeu <code>Degraded</code>: funciona, mas com problema (ex.: outbox atrasado).
          </dd>
          <dt>Indisponível</dt>
          <dd>Respondeu <code>Unhealthy</code> ou não aceitou conexão.</dd>
          <dt>Desconhecido</dt>
          <dd>Não há como saber: sem resposta interpretável ou sinal indireto sem fonte.</dd>
        </dl>
        <p class="legend__note">
          O RabbitMQ não tem endpoint acessível pelo navegador (o painel de administração exige
          credenciais). O estado dele vem da conexão do Notification Service com o broker, nunca da
          resposta do Gateway.
        </p>
      </div>
    </aside>
  </div>
</template>

<style scoped lang="scss">
@use '@/assets/styles/tokens' as *;

.cards {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 20rem), 1fr));
  gap: $space-4;
  align-items: stretch;
}

.legend__list {
  display: grid;
  grid-template-columns: auto 1fr;
  gap: $space-2 $space-3;
  margin-bottom: $space-3;
  font-size: $font-size-sm;

  dt {
    font-weight: $font-weight-medium;
  }

  dd {
    margin: 0;
    color: $color-text-secondary;
  }
}

.legend__note {
  margin: 0;
  font-size: $font-size-xs;
  color: $color-text-muted;
}
</style>
