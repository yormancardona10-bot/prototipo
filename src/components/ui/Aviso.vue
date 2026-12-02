<script setup lang="ts">
import { computed, ref } from 'vue'
import { X } from '@lucide/vue'
import { cn } from '@/lib/cn'
import type { Tono } from '@/lib/tonos'

type TonoAviso = Exclude<Tono, 'acento' | 'naranja'>

const props = withDefaults(
  defineProps<{
    tono?: TonoAviso
    titulo: string
    descartable?: boolean
  }>(),
  { tono: 'info', descartable: true },
)

const visible = ref(true)

const ESTILOS: Record<TonoAviso, string> = {
  info: 'border-riesgo-info/35 bg-riesgo-info/8',
  seguro: 'border-riesgo-seguro/35 bg-riesgo-seguro/8',
  aviso: 'border-riesgo-medio/40 bg-riesgo-medio/9',
  critico: 'border-riesgo-critico/45 bg-riesgo-critico/10',
  neutro: 'border-xbox-borde bg-xbox-panel',
}

const TITULOS: Record<TonoAviso, string> = {
  info: 'text-[#9BD9FF]',
  seguro: 'text-[#8AF7BC]',
  aviso: 'text-riesgo-medio',
  critico: 'text-[#FFAAA3]',
  neutro: 'text-texto',
}

const PUNTOS: Record<TonoAviso, string> = {
  info: 'bg-riesgo-info',
  seguro: 'bg-riesgo-seguro',
  aviso: 'bg-riesgo-medio',
  critico: 'bg-riesgo-critico',
  neutro: 'bg-apagado',
}

const clases = computed(() => cn('relative flex items-start gap-2.5 rounded-[6px] border px-3 py-2.5', ESTILOS[props.tono]))
</script>

<template>
  <div v-if="visible" role="status" :class="clases">
    <span aria-hidden class="mt-1 size-1.5 shrink-0 rounded-full" :class="PUNTOS[tono]" />
    <div class="min-w-0 flex-1">
      <p class="text-[11px] font-bold" :class="TITULOS[tono]">{{ titulo }}</p>
      <div class="mt-0.5 text-[11px] leading-relaxed text-tenue"><slot /></div>
    </div>
    <button
      v-if="descartable"
      type="button"
      class="shrink-0 rounded p-0.5 text-apagado transition-colors hover:text-texto"
      aria-label="Cerrar aviso"
      @click="visible = false"
    >
      <X aria-hidden class="size-3.5" />
    </button>
  </div>
</template>
