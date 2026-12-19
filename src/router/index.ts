import { createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router'

import MainLayout from '@/layouts/MainLayout.vue'

declare module 'vue-router' {
  interface RouteMeta {
    /** Título da aba do navegador e da trilha de navegação. */
    title?: string
  }
}

const pages: RouteRecordRaw[] = [
  {
    path: '',
    name: 'dashboard',
    component: () => import('@/modules/dashboard/views/DashboardView.vue'),
    meta: { title: 'Dashboard' },
  },
  {
    path: 'catalog',
    name: 'catalog',
    component: () => import('@/modules/catalog/views/ProductListView.vue'),
    meta: { title: 'Catálogo' },
  },
  {
    path: 'orders',
    name: 'orders',
    component: () => import('@/modules/orders/views/OrderListView.vue'),
    meta: { title: 'Pedidos' },
  },
  {
    path: 'notifications',
    name: 'notifications',
    component: () => import('@/modules/notifications/views/NotificationListView.vue'),
    meta: { title: 'Notificações' },
  },
  {
    path: 'integrations',
    name: 'integrations',
    component: () => import('@/modules/integrations/views/IntegrationsView.vue'),
    meta: { title: 'Integrações' },
  },
]

// Vitrine dos componentes, só em desenvolvimento: fora do menu e fora do build de produção.
if (import.meta.env.DEV) {
  pages.push({
    path: 'dev/ui',
    name: 'ui-showcase',
    component: () => import('@/views/dev/UiShowcaseView.vue'),
    meta: { title: 'Componentes' },
  })
}

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    { path: '/', component: MainLayout, children: pages },
    { path: '/:pathMatch(.*)*', redirect: { name: 'dashboard' } },
  ],
  scrollBehavior: () => ({ top: 0 }),
})

router.afterEach((to) => {
  document.title = to.meta.title ? `${to.meta.title} · MicroCommerce` : 'MicroCommerce'
})

export default router
