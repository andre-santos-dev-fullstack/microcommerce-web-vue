import { Activity, Bell, LayoutDashboard, Package, ShoppingCart } from '@lucide/vue'
import type { Component } from 'vue'
import type { RouteLocationRaw } from 'vue-router'

export interface NavItem {
  label: string
  to: RouteLocationRaw
  icon: Component
  /**
   * Destaca só na própria rota. Necessário para o Dashboard: com caminho vazio dentro do layout, o
   * Vue Router o trata como ancestral de todas as páginas.
   */
  exact?: boolean
}

export interface NavSection {
  /** Sem título: itens soltos no topo do menu. */
  title?: string
  items: NavItem[]
}

/** Menu lateral, na ordem em que aparece. */
export const mainNavigation: NavSection[] = [
  {
    items: [{ label: 'Dashboard', to: { name: 'dashboard' }, icon: LayoutDashboard, exact: true }],
  },
  {
    title: 'Operação',
    items: [
      { label: 'Catálogo', to: { name: 'catalog' }, icon: Package },
      { label: 'Pedidos', to: { name: 'orders' }, icon: ShoppingCart },
    ],
  },
  {
    title: 'Monitoramento',
    items: [
      { label: 'Notificações', to: { name: 'notifications' }, icon: Bell },
      { label: 'Integrações', to: { name: 'integrations' }, icon: Activity },
    ],
  },
]
