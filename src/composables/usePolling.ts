import { onBeforeUnmount, onMounted, ref } from 'vue'

/**
 * Executa `tick` a cada `intervalMs`, contando a partir do fim da execução anterior: nunca há duas
 * rodadas ao mesmo tempo, mesmo com a rede lenta. `tick` recebe um AbortSignal, cancelado ao
 * parar.
 *
 * Para sozinho ao sair da tela e enquanto a aba do navegador está oculta (volta ao reaparecer,
 * com uma rodada imediata). `stop()` encerra de vez até um novo `start()`.
 */
export function usePolling(tick: (signal: AbortSignal) => Promise<void>, intervalMs: number) {
  const active = ref(false)
  const running = ref(false)
  const lastRunAt = ref<Date | null>(null)

  let timer: ReturnType<typeof setTimeout> | undefined
  let controller: AbortController | null = null

  async function run(): Promise<void> {
    clearTimeout(timer)
    controller?.abort()
    controller = new AbortController()
    const { signal } = controller

    running.value = true
    try {
      await tick(signal)
      if (!signal.aborted) lastRunAt.value = new Date()
    } finally {
      if (!signal.aborted) {
        running.value = false
        schedule()
      }
    }
  }

  function schedule(): void {
    clearTimeout(timer)
    if (active.value && !document.hidden) timer = setTimeout(() => void run(), intervalMs)
  }

  function halt(): void {
    clearTimeout(timer)
    controller?.abort()
    controller = null
    running.value = false
  }

  function start(): void {
    active.value = true
    void run()
  }

  function stop(): void {
    active.value = false
    halt()
  }

  /** Rodada imediata fora do intervalo (botão "Atualizar"), sem mudar se o polling está ativo. */
  function refresh(): Promise<void> {
    return run()
  }

  function onVisibilityChange(): void {
    if (!active.value) return
    if (document.hidden) halt()
    else void run()
  }

  onMounted(() => document.addEventListener('visibilitychange', onVisibilityChange))
  onBeforeUnmount(() => {
    document.removeEventListener('visibilitychange', onVisibilityChange)
    stop()
  })

  return { active, running, lastRunAt, start, stop, refresh }
}
