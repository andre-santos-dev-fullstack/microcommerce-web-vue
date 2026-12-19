import { createRouter, createWebHistory } from 'vue-router'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      name: 'dashboard',
      component: () => import('@/modules/dashboard/views/DashboardView.vue'),
      meta: { title: 'Dashboard' },
    },
    {
      path: '/catalog',
      name: 'catalog',
      component: () => import('@/modules/catalog/views/ProductListView.vue'),
      meta: { title: 'Catálogo' },
    },
    {
      path: '/orders',
      name: 'orders',
      component: () => import('@/modules/orders/views/OrderListView.vue'),
      meta: { title: 'Pedidos' },
    },
    {
      path: '/notifications',
      name: 'notifications',
      component: () => import('@/modules/notifications/views/NotificationListView.vue'),
      meta: { title: 'Notificações' },
    },
    {
      path: '/integrations',
      name: 'integrations',
      component: () => import('@/modules/integrations/views/IntegrationsView.vue'),
      meta: { title: 'Integrações' },
    },
    { path: '/:pathMatch(.*)*', redirect: { name: 'dashboard' } },
  ],
})

router.afterEach((to) => {
  const title = to.meta.title
  document.title = typeof title === 'string' ? `${title} · MicroCommerce` : 'MicroCommerce'
})

export default router
