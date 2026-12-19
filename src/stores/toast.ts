import { defineStore } from 'pinia'
import { ref } from 'vue'

export type ToastVariant = 'success' | 'error' | 'warning' | 'info'

export interface Toast {
  id: number
  variant: ToastVariant
  message: string
  title?: string
}

interface ToastOptions {
  title?: string
  /** Em milissegundos; 0 mantém o aviso até o usuário fechar. */
  duration?: number
}

// Erros ficam mais tempo na tela: costumam pedir que o usuário leia e aja.
const DEFAULT_DURATION: Record<ToastVariant, number> = {
  success: 4000,
  info: 5000,
  warning: 6000,
  error: 8000,
}

const MAX_VISIBLE = 4

/**
 * Fila de avisos da aplicação. É estado global de verdade: qualquer tela ou store pode emitir um
 * aviso, e um único AppToast, no App.vue, os exibe.
 */
export const useToastStore = defineStore('toast', () => {
  const toasts = ref<Toast[]>([])
  const timers = new Map<number, ReturnType<typeof setTimeout>>()
  let nextId = 1

  function dismiss(id: number): void {
    clearTimeout(timers.get(id))
    timers.delete(id)
    toasts.value = toasts.value.filter((toast) => toast.id !== id)
  }

  function show(variant: ToastVariant, message: string, options: ToastOptions = {}): number {
    const id = nextId++
    toasts.value.push({ id, variant, message, title: options.title })

    const overflow = toasts.value.length - MAX_VISIBLE
    if (overflow > 0) {
      toasts.value.slice(0, overflow).forEach((toast) => dismiss(toast.id))
    }

    const duration = options.duration ?? DEFAULT_DURATION[variant]
    if (duration > 0) {
      timers.set(
        id,
        setTimeout(() => dismiss(id), duration),
      )
    }

    return id
  }

  return {
    toasts,
    dismiss,
    success: (message: string, options?: ToastOptions) => show('success', message, options),
    error: (message: string, options?: ToastOptions) => show('error', message, options),
    warning: (message: string, options?: ToastOptions) => show('warning', message, options),
    info: (message: string, options?: ToastOptions) => show('info', message, options),
  }
})
