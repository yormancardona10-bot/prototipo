<script setup lang="ts">
import { BookOpen } from '@lucide/vue'
import { PopoverArrow, PopoverContent, PopoverPortal, PopoverRoot, PopoverTrigger } from 'reka-ui'

defineProps<{ etiquetaBoton?: string; titulo: string; fuente: string }>()
</script>

<template>
  <PopoverRoot>
    <PopoverTrigger
      class="inline-flex items-center gap-1 rounded-[4px] border border-xbox-borde/70 px-1.5 py-0.5 text-[10px] font-semibold text-riesgo-acento transition-colors hover:border-riesgo-acento/40 hover:bg-riesgo-acento/8"
    >
      <BookOpen aria-hidden class="size-3" />
      {{ etiquetaBoton ?? 'Ver referencia' }}
    </PopoverTrigger>
    <PopoverPortal>
      <PopoverContent
        :side-offset="6"
        class="z-50 w-80 rounded-[8px] border border-riesgo-acento/30 bg-[#0B1710] p-3 text-[11px] leading-relaxed text-tenue shadow-[0_20px_60px_-20px_rgba(0,0,0,0.9)] focus:outline-none"
      >
        <p class="text-xs font-bold text-texto">{{ titulo }}</p>
        <div class="mt-1.5 space-y-1.5"><slot /></div>
        <p class="mt-2 font-mono text-[9px] uppercase tracking-wide text-apagado">{{ fuente }}</p>
        <PopoverArrow class="fill-[#0B1710]" />
      </PopoverContent>
    </PopoverPortal>
  </PopoverRoot>
</template>
