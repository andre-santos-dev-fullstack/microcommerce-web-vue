import { computed, ref, shallowRef, watch, type Ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import { ApiError, isApiError } from '@/services/apiError'
import { fetchPage } from '@/services/pagination'
import type { PageQuery } from '@/types/api'
import { queryPositiveInt } from '@/utils/text'

import { isCanceled, useLatestRequest } from './useLatestRequest'

type Fetcher<T> = (query: Required<PageQuery>, signal?: AbortSignal) => Promise<T[]>

/**
 * Listagem paginada de uma API sem total. A página fica na URL (?page=2), para que recarregar ou
 * compartilhar o link mantenha a mesma visão; trocar de página consulta de novo, cancelando a
 * consulta anterior.
 */
export function usePagedList<T>(fetcher: Fetcher<T>, pageSize: number) {
  const route = useRoute()
  const router = useRouter()
  const request = useLatestRequest()

  const items = shallowRef<T[]>([]) as Ref<T[]>
  const hasNext = ref(false)
  const loading = ref(false)
  const error = shallowRef<ApiError | null>(null)

  const page = computed({
    get: () => queryPositiveInt(route.query.page),
    set: (value: number) => updateQuery({ page: value > 1 ? String(value) : undefined }),
  })

  function updateQuery(changes: Record<string, string | undefined>): void {
    void router.replace({ query: { ...route.query, ...changes } })
  }

  async function load(): Promise<void> {
    const signal = request.start()
    loading.value = true
    error.value = null

    try {
      const result = await fetchPage(fetcher, page.value, pageSize, signal)
      items.value = result.items
      hasNext.value = result.hasNext
    } catch (caught) {
      if (isCanceled(caught)) return
      if (!isApiError(caught)) throw caught
      error.value = caught
    } finally {
      if (!signal.aborted) loading.value = false
    }
  }

  watch(page, load, { immediate: true })

  return { items, hasNext, loading, error, page, updateQuery, reload: load }
}
