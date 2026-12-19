import { computed } from 'vue'
import { useRoute } from 'vue-router'

import { usePagedList } from '@/composables/usePagedList'
import { catalogConfig } from '@/config/catalog'
import { normalizeText, queryString } from '@/utils/text'

import { catalogService } from '../services/catalogService'

/**
 * Listagem de produtos com busca (?q=cadeira). A busca é local, sobre a página carregada: o
 * Catalog Service não tem filtro por nome.
 */
export function useProductList() {
  const route = useRoute()
  const list = usePagedList(catalogService.list, catalogConfig.pageSize)

  const search = computed({
    get: () => queryString(route.query.q),
    set: (value: string) => list.updateQuery({ q: value.trim() || undefined }),
  })

  const visibleProducts = computed(() => {
    const term = normalizeText(search.value)
    if (!term) return list.items.value

    return list.items.value.filter((product) =>
      normalizeText(`${product.name} ${product.description ?? ''}`).includes(term),
    )
  })

  return {
    products: list.items,
    visibleProducts,
    hasNext: list.hasNext,
    loading: list.loading,
    error: list.error,
    page: list.page,
    search,
    reload: list.reload,
  }
}
