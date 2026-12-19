<script setup lang="ts">
import AppButton from './AppButton.vue'
import AppModal from './AppModal.vue'

const {
  confirmLabel = 'Confirmar',
  cancelLabel = 'Cancelar',
  variant = 'danger',
  loading = false,
} = defineProps<{
  title: string
  message: string
  confirmLabel?: string
  cancelLabel?: string
  /** `danger` para ações destrutivas, como excluir. */
  variant?: 'danger' | 'primary'
  /** Enquanto a ação roda, o diálogo não fecha e o botão mostra o spinner. */
  loading?: boolean
}>()

const emit = defineEmits<{ confirm: [] }>()

const open = defineModel<boolean>('open', { required: true })
</script>

<template>
  <AppModal v-model:open="open" :title="title" size="sm" :persistent="loading">
    <p class="mb-0 text-body-secondary">{{ message }}</p>

    <template #footer>
      <AppButton variant="light" :disabled="loading" @click="open = false">
        {{ cancelLabel }}
      </AppButton>
      <AppButton :variant="variant" :loading="loading" @click="emit('confirm')">
        {{ confirmLabel }}
      </AppButton>
    </template>
  </AppModal>
</template>
