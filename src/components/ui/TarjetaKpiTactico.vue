<script setup lang="ts">
import { computed } from 'vue'
import { ArrowDownRight, ArrowUpRight, Minus } from '@lucide/vue'
import { cn } from '@/lib/cn'
import { ESTILO_TONO, type Tono } from '@/lib/tonos'

const props = withDefaults(
  defineProps<{
    etiqueta: string
    valor: string
    unidad?: string
    tono?: Tono
    nota?: string
    variacion?: number | null
    mejorSiSube?: boolean
  }>(),
  { tono: 'neutro', mejorSiSube: true },
)

const tendencia = computed(() => {
  if (props.variacion === null || props.variacion === undefined || !Number.isFinite(props.variacion)) {
    return { icono: Minus, texto: 'Sin comparativo', clase: 'text-apagado' }
  }
  if (props.variacion === 0) return { icono: Minus, texto: 'Sin variación', clase: 'text-apagado' }
  const sube = props.variacion > 0
  const positivo = sube === props.mejorSiSube
  return {
    icono: sube ? ArrowUpRight : ArrowDownRight,
    texto: `${sube ? '+' : ''}${props.variacion.toFixed(2).replace('.', ',')}`,
    clase: positivo ? 'text-riesgo-seguro' : 'text-riesgo-critico',
  }
})

const borde = computed(() => ESTILO_TONO[props.tono])
</script>

<template>
  <article class="pod pod-interactivo flex flex-col px-3.5 py-3">
    <div class="flex items-start justify-between gap-2">
      <p class="etiqueta-hud text-[9px]">{{ etiqueta }}</p>
      <span v-if="$slots.icono" :class="cn('flex size-7 shrink-0 items-center justify-center rounded-[5px] border', borde)">
        <slot name="icono" />
      </span>
    </div>
    <p class="tabular mt-2 flex flex-wrap items-baseline gap-x-1.5 text-[1.65rem] font-bold leading-none tracking-tight text-texto">
      {{ valor }}
      <span v-if="unidad" class="font-mono text-[9px] font-medium uppercase tracking-wide text-apagado">{{ unidad }}</span>
    </p>
    <div class="mt-2 flex items-center justify-between gap-2">
      <p v-if="nota" class="line-clamp-2 text-[10px] leading-snug text-apagado">{{ nota }}</p>
      <span
        v-if="variacion !== undefined"
        class="ml-auto inline-flex shrink-0 items-center gap-0.5 font-mono text-[10px] font-semibold"
        :class="tendencia.clase"
        :title="`Variación: ${tendencia.texto}`"
      >
        <component :is="tendencia.icono" aria-hidden class="size-3" />
        {{ tendencia.texto }}
      </span>
    </div>
  </article>
</template>
