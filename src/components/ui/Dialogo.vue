<script setup lang="ts">
import { DialogContent, DialogDescription, DialogOverlay, DialogPortal, DialogRoot, DialogTitle } from 'reka-ui'

const props = withDefaults(
  defineProps<{ abierto: boolean; titulo: string; descripcion?: string; ancho?: 'sm' | 'md' | 'lg' }>(),
  { ancho: 'md' },
)

const emit = defineEmits<{ 'update:abierto': [valor: boolean] }>()

function alCambiar(valor: boolean): void {
  emit('update:abierto', valor)
}

const ANCHOS = { sm: 'max-w-sm', md: 'max-w-lg', lg: 'max-w-2xl' }
</script>

<template>
  <DialogRoot :open="props.abierto" @update:open="alCambiar">
    <DialogPortal>
      <DialogOverlay class="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm data-[state=open]:animate-[fade-in_160ms_ease-out]" />
      <DialogContent
        class="fixed left-1/2 top-1/2 z-50 max-h-[90dvh] w-[calc(100vw-2rem)] -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-[8px] border border-riesgo-seguro/30 bg-[#0B1710] p-0 shadow-[0_0_60px_rgba(34,197,94,0.18)] focus:outline-none"
        :class="ANCHOS[ancho]"
      >
        <header class="flex items-start justify-between gap-3 border-b border-xbox-borde px-4 py-3">
          <div class="min-w-0">
            <DialogTitle class="text-sm font-bold text-texto">{{ titulo }}</DialogTitle>
            <DialogDescription v-if="descripcion" class="mt-0.5 text-[11px] leading-relaxed text-apagado">
              {{ descripcion }}
            </DialogDescription>
          </div>
          <button
            type="button"
            class="rounded p-1 text-apagado transition-colors hover:bg-white/5 hover:text-texto"
            aria-label="Cerrar diálogo"
            @click="alCambiar(false)"
          >
            <span aria-hidden class="text-sm">✕</span>
          </button>
        </header>
        <div class="px-4 py-4">
          <slot />
        </div>
        <footer v-if="$slots.pie" class="flex flex-wrap items-center justify-end gap-2 border-t border-xbox-borde px-4 py-3">
          <slot name="pie" />
        </footer>
      </DialogContent>
    </DialogPortal>
  </DialogRoot>
</template>
