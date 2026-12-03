<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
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

const GLOW_POR_TONO: Record<Tono, { glow: string; borde: string }> = {
  neutro: { glow: 'rgba(45, 212, 191, 0.2)', borde: 'rgba(45, 212, 191, 0.55)' },
  acento: { glow: 'rgba(45, 212, 191, 0.26)', borde: 'rgba(45, 212, 191, 0.72)' },
  info: { glow: 'rgba(56, 189, 248, 0.24)', borde: 'rgba(56, 189, 248, 0.65)' },
  seguro: { glow: 'rgba(34, 197, 94, 0.26)', borde: 'rgba(34, 197, 94, 0.72)' },
  aviso: { glow: 'rgba(245, 158, 11, 0.26)', borde: 'rgba(245, 158, 11, 0.72)' },
  critico: { glow: 'rgba(239, 68, 68, 0.28)', borde: 'rgba(239, 68, 68, 0.78)' },
  naranja: { glow: 'rgba(251, 146, 60, 0.26)', borde: 'rgba(251, 146, 60, 0.72)' },
}

const tarjetaRef = ref<HTMLElement | null>(null)
const valorMostrado = ref(props.valor)
let rafId: number | null = null

function parsearNumeroSimple(texto: string): { numero: number; decimales: number; sufijo: string; usaComa: boolean } | null {
  const match = texto.trim().match(/^(-?\d+(?:[.,]\d+)?)(.*)$/)
  if (!match) return null
  const bruto = match[1]
  const sufijo = match[2] ?? ''
  const usaComa = bruto.includes(',')
  const decimales = bruto.includes('.') || bruto.includes(',') ? (bruto.split(/[.,]/)[1]?.length ?? 0) : 0
  const numero = Number(bruto.replace(',', '.'))
  if (!Number.isFinite(numero)) return null
  return { numero, decimales, sufijo, usaComa }
}

function animarValor(destinoTexto: string, desdeCero = false): void {
  if (rafId !== null) {
    cancelAnimationFrame(rafId)
    rafId = null
  }
  const destino = parsearNumeroSimple(destinoTexto)
  if (!destino || typeof window === 'undefined' || typeof requestAnimationFrame !== 'function') {
    valorMostrado.value = destinoTexto
    return
  }
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
    valorMostrado.value = destinoTexto
    return
  }
  const actual = desdeCero ? null : parsearNumeroSimple(valorMostrado.value)
  const inicioNum = actual ? actual.numero : 0
  if (Math.abs(destino.numero - inicioNum) < 0.001) {
    valorMostrado.value = destinoTexto
    return
  }

  const duracion = 460
  const t0 = performance.now()
  const paso = (ahora: number) => {
    const t = Math.min(1, (ahora - t0) / duracion)
    const ease = 1 - Math.pow(1 - t, 3)
    const val = inicioNum + (destino.numero - inicioNum) * ease
    const textoNum = val.toFixed(destino.decimales)
    valorMostrado.value = `${destino.usaComa ? textoNum.replace('.', ',') : textoNum}${destino.sufijo}`
    if (t < 1) {
      rafId = requestAnimationFrame(paso)
    } else {
      valorMostrado.value = destinoTexto
      rafId = null
    }
  }
  rafId = requestAnimationFrame(paso)
}

onMounted(() => {
  animarValor(props.valor, true)
})

watch(
  () => props.valor,
  (nuevo) => {
    animarValor(nuevo, false)
  },
)

onBeforeUnmount(() => {
  if (rafId !== null) {
    cancelAnimationFrame(rafId)
    rafId = null
  }
})

function alMoverPuntero(evento: PointerEvent): void {
  const el = tarjetaRef.value
  if (!el) return
  const rect = el.getBoundingClientRect()
  if (rect.width <= 0 || rect.height <= 0) return
  el.style.setProperty('--kx', `${(evento.clientX - rect.left).toFixed(1)}px`)
  el.style.setProperty('--ky', `${(evento.clientY - rect.top).toFixed(1)}px`)
}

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
const estiloGlow = computed(() => {
  const paleta = GLOW_POR_TONO[props.tono]
  return {
    '--kpi-glow-color': paleta.glow,
    '--kpi-border-color': paleta.borde,
  }
})
</script>

<template>
  <article
    ref="tarjetaRef"
    :style="estiloGlow"
    class="kpi-glow group flex flex-col px-3.5 py-3 drop-shadow-[0_2px_10px_rgba(0,0,0,0.85)]"
    @pointermove="alMoverPuntero"
  >
    <div class="relative z-10 flex items-start justify-between gap-2">
      <p class="etiqueta-hud flex items-center gap-1.5 text-[9px] transition-colors group-hover:text-riesgo-acento">
        <span
          v-if="tono === 'critico'"
          aria-hidden="true"
          class="size-1.5 rounded-full bg-riesgo-critico animate-pulse"
        />
        {{ etiqueta }}
      </p>
      <span
        v-if="$slots.icono"
        :class="cn('flex size-7 shrink-0 items-center justify-center rounded-[6px] border transition-transform duration-200 group-hover:scale-105', borde)"
      >
        <slot name="icono" />
      </span>
    </div>
    <p class="tabular relative z-10 mt-2 flex flex-wrap items-baseline gap-x-1.5 text-[1.65rem] font-bold leading-none tracking-tight text-texto">
      {{ valorMostrado }}
      <span v-if="unidad" class="font-mono text-[9px] font-medium uppercase tracking-wide text-apagado">{{ unidad }}</span>
    </p>
    <div class="relative z-10 mt-2 flex items-center justify-between gap-2">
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
