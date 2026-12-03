<script setup lang="ts">
import { computed } from 'vue'
import { cn } from '@/lib/cn'

type TonoBarra = 'neutro' | 'acento' | 'info' | 'seguro' | 'aviso' | 'critico'

const props = withDefaults(
  defineProps<{
    etiqueta?: string
    valor: number | null
    tono?: TonoBarra
    mostrarValor?: boolean
  }>(),
  { tono: 'acento', mostrarValor: true },
)

const porcentaje = computed(() => {
  if (props.valor === null || !Number.isFinite(props.valor)) return 0
  return Math.min(100, Math.max(0, props.valor))
})

const color = computed(
  () =>
    ({
      neutro: 'bg-apagado',
      acento: 'bg-riesgo-acento',
      info: 'bg-riesgo-info',
      seguro: 'bg-riesgo-seguro',
      aviso: 'bg-riesgo-medio',
      critico: 'bg-riesgo-critico',
    })[props.tono],
)
</script>

<template>
  <div>
    <div v-if="etiqueta || mostrarValor" class="mb-1 flex items-baseline justify-between gap-2">
      <span v-if="etiqueta" class="text-[10px] font-semibold uppercase tracking-[0.08em] text-apagado">{{ etiqueta }}</span>
      <span v-if="mostrarValor" class="tabular text-[10px] font-bold text-tenue">
        {{ valor === null ? 'Sin datos' : `${valor.toFixed(1).replace('.', ',')} %` }}
      </span>
    </div>
    <div class="relative h-2 overflow-hidden rounded-full border border-xbox-borde/65 bg-xbox-abisal-2/90">
      <div
        class="relative h-full overflow-hidden rounded-full transition-[width] duration-600 ease-out"
        :class="cn(color, valor !== null && 'shadow-[0_0_14px_currentColor]')"
        :style="{ width: `${porcentaje}%` }"
      >
        <span
          v-if="porcentaje > 0"
          aria-hidden="true"
          class="pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/45 to-transparent"
          style="animation: barra-flujo 2.8s ease-in-out infinite"
        />
      </div>
    </div>
  </div>
</template>
