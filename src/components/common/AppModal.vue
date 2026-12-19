<script setup lang="ts">
import { X } from '@lucide/vue'
import { nextTick, onBeforeUnmount, useId, useTemplateRef, watch } from 'vue'

const { size = 'md', persistent = false } = defineProps<{
  title: string
  size?: 'sm' | 'md' | 'lg'
  /** Impede fechar por Esc, fundo ou X; use enquanto uma operação está em andamento. */
  persistent?: boolean
}>()

const open = defineModel<boolean>('open', { required: true })

const titleId = useId()
const dialog = useTemplateRef<HTMLElement>('dialog')
let previouslyFocused: HTMLElement | null = null

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

function close(): void {
  if (!persistent) open.value = false
}

// Mantém o Tab circulando dentro do modal enquanto ele está aberto.
function trapFocus(event: KeyboardEvent): void {
  if (event.key === 'Escape') {
    close()
    return
  }

  if (event.key !== 'Tab' || !dialog.value) return

  const focusable = Array.from(dialog.value.querySelectorAll<HTMLElement>(FOCUSABLE))
  const first = focusable[0]
  const last = focusable[focusable.length - 1]

  if (!first || !last) return

  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault()
    last.focus()
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault()
    first.focus()
  }
}

function lockPage(locked: boolean): void {
  document.body.classList.toggle('overflow-hidden', locked)
}

watch(
  open,
  async (isOpen, wasOpen) => {
    lockPage(isOpen)

    if (isOpen) {
      previouslyFocused = document.activeElement as HTMLElement | null
      await nextTick()
      // Foca o primeiro campo, se houver; senão, o próprio diálogo.
      const target = dialog.value?.querySelector<HTMLElement>('input, select, textarea')
      ;(target ?? dialog.value)?.focus()
    } else if (!wasOpen) {
      // Montagem com o modal fechado: não há foco a devolver.
      return
    } else if (previouslyFocused?.isConnected) {
      previouslyFocused.focus()
    } else {
      // O botão que abriu o modal pode ter sumido (ex.: linha excluída); sem isso o foco cairia
      // no <body> e quem usa teclado perderia a posição.
      document.getElementById('main-content')?.focus()
    }
  },
  { immediate: true },
)

onBeforeUnmount(() => lockPage(false))
</script>

<template>
  <Teleport to="body">
    <Transition name="modal">
      <div v-if="open" class="app-modal" @keydown="trapFocus">
        <div class="modal-backdrop show" aria-hidden="true" />

        <div class="modal d-block" @click.self="close">
          <div class="modal-dialog modal-dialog-centered" :class="size !== 'md' && `modal-${size}`">
            <div
              ref="dialog"
              class="modal-content"
              role="dialog"
              aria-modal="true"
              :aria-labelledby="titleId"
              tabindex="-1"
            >
              <div class="modal-header">
                <h2 :id="titleId" class="modal-title h5">{{ title }}</h2>
                <button
                  type="button"
                  class="btn btn-link app-modal__close"
                  aria-label="Fechar"
                  :disabled="persistent"
                  @click="close"
                >
                  <X :size="20" />
                </button>
              </div>

              <div class="modal-body">
                <slot />
              </div>

              <div v-if="$slots.footer" class="modal-footer">
                <slot name="footer" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped lang="scss">
@use '@/assets/styles/tokens' as *;

.modal-content {
  outline: none;
}

.modal-header,
.modal-footer {
  border-color: $color-border;
}

.modal-footer {
  gap: $space-2;

  > :deep(*) {
    margin: 0;
  }
}

.app-modal__close {
  padding: $space-1;
  margin-left: auto;
  color: $color-text-secondary;

  &:hover {
    color: $color-text;
  }
}

.modal-enter-active,
.modal-leave-active {
  transition: opacity $transition-base;

  .modal-dialog {
    transition: transform $transition-base;
  }
}

.modal-enter-from,
.modal-leave-to {
  opacity: 0;

  .modal-dialog {
    transform: translateY(0.75rem) scale(0.98);
  }
}
</style>
