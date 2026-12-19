import { computed, ref, shallowRef, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import { isCanceled, useLatestRequest } from '@/composables/useLatestRequest'
import { catalogConfig } from '@/config/catalog'
import { ApiError, isApiError } from '@/services/apiError'
import { fetchPage } from '@/services/pagination'
import type { Product } from '@/types/api'
import { normalizeText, queryPositiveInt, queryString } from '@/utils/text'

import { catalogService } from '../services/catalogService'

/**
 * Estado da listagem de produtos. Página e busca ficam na URL (?page=2&q=cadeira), para que
 * recarregar ou compartilhar o link mantenha a mesma visão.
 *
 * A busca é local, sobre a página carregada: o Catalog Service não tem filtro por nome.
 */
export function useProductList() {
  const route = useRoute()
  const router = useRouter()
  const request = useLatestRequest()

  const products = shallowRef<Product[]>([])
  const hasNext = ref(false)
  const loading = ref(false)
  const error = shallowRef<ApiError | null>(null)

  const page = computed({
    get: () => queryPositiveInt(route.query.page),
    set: (value: number) => updateQuery({ page: value > 1 ? String(value) : undefined }),
  })

  const search = computed({
    get: () => queryString(route.query.q),
    set: (value: string) => updateQuery({ q: value.trim() || undefined }),
  })

  const visibleProducts = computed(() => {
    const term = normalizeText(search.value)
    if (!term) return products.value

    return products.value.filter((product) =>
      normalizeText(`${product.name} ${product.description ?? ''}`).includes(term),
    )
  })

  function updateQuery(changes: Record<string, string | undefined>): void {
    void router.replace({ query: { ...route.query, ...changes } })
  }

  async function load(): Promise<void> {
    const signal = request.start()
    loading.value = true
    error.value = null

    try {
      const result = await fetchPage(
        catalogService.list,
        page.value,
        catalogConfig.pageSize,
        signal,
      )
      products.value = result.items
      hasNext.value = result.hasNext
    } catch (caught) {
      if (isCanceled(caught)) return
      if (!isApiError(caught)) throw caught
      error.value = caught
    } finally {
      if (!signal.aborted) loading.value = false
    }
  }

  // Só a página dispara consulta; a busca filtra o que já está na tela.
  watch(page, load, { immediate: true })

  return { products, visibleProducts, hasNext, loading, error, page, search, reload: load }
}
