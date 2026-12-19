<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink, useRoute, type RouteLocationRaw } from 'vue-router'

interface Crumb {
  label: string
  to?: RouteLocationRaw
}

const route = useRoute()

// Trilha: Início (exceto no próprio dashboard) seguida dos registros da rota que têm título.
// O último item é a página atual e não vira link.
const crumbs = computed<Crumb[]>(() => {
  const titled = route.matched.filter((record) => record.meta.title)

  // Grupos de rotas (como /projects) não têm nome: o link usa o caminho do próprio registro.
  const items: Crumb[] = titled.map((record, index) => ({
    label: record.meta.title ?? '',
    to:
      index === titled.length - 1
        ? undefined
        : record.name
          ? { name: record.name, params: route.params }
          : { path: record.path },
  }))

  if (route.name !== 'dashboard') {
    items.unshift({ label: 'Início', to: { name: 'dashboard' } })
  }

  return items
})
</script>

<template>
  <nav aria-label="Trilha de navegação">
    <ol class="breadcrumb">
      <li
        v-for="(crumb, index) in crumbs"
        :key="index"
        class="breadcrumb-item"
        :class="{ active: !crumb.to }"
        :aria-current="crumb.to ? undefined : 'page'"
      >
        <RouterLink v-if="crumb.to" :to="crumb.to">{{ crumb.label }}</RouterLink>
        <template v-else>{{ crumb.label }}</template>
      </li>
    </ol>
  </nav>
</template>

<style scoped lang="scss">
@use '@/assets/styles/tokens' as *;

.breadcrumb {
  font-size: $font-size-sm;

  a {
    color: $color-text-secondary;

    &:hover {
      color: $color-primary;
    }
  }
}
</style>
