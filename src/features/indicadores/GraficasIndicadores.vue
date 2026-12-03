<script setup lang="ts">
import { computed, ref } from 'vue'
import type { IndicadorMensual } from '@/lib/calculos'
import { formatearNumero } from '@/lib/formato'

const props = defineProps<{
  serie: readonly IndicadorMensual[]
  maximo: number
}>()

type SerieId = 'frecuencia' | 'severidad' | 'ausentismo'

interface PuntoGrafica {
  etiqueta: string
  valor: number | null
}

interface PuntoXY {
  indice: number
  x: number
  y: number
  etiqueta: string
  valor: number
}

interface Segmento {
  linea: string
  area: string
  puntos: PuntoXY[]
  inicio: number
  fin: number
}

interface DefinicionGrafica {
  id: SerieId
  titulo: string
  corto: string
  descripcion: string
  unidad: string
  decimales: number
  color: string
  datos: PuntoGrafica[]
}

const ANCHO = 720
const ALTO = 224
const MARGEN = { arriba: 18, derecha: 20, abajo: 30, izquierda: 44 }
const ANCHO_UTIL = ANCHO - MARGEN.izquierda - MARGEN.derecha
const ALTO_UTIL = ALTO - MARGEN.arriba - MARGEN.abajo
const BASE = MARGEN.arriba + ALTO_UTIL

const ANCHO_MINI = 300
const ALTO_MINI = 142
const MARGEN_MINI = { arriba: 10, derecha: 10, abajo: 22, izquierda: 34 }
const ANCHO_UTIL_MINI = ANCHO_MINI - MARGEN_MINI.izquierda - MARGEN_MINI.derecha
const ALTO_UTIL_MINI = ALTO_MINI - MARGEN_MINI.arriba - MARGEN_MINI.abajo
const BASE_MINI = MARGEN_MINI.arriba + ALTO_UTIL_MINI

const activaId = ref<SerieId>('frecuencia')
const indiceHover = ref<number | null>(null)
const svgPrincipalRef = ref<SVGSVGElement | null>(null)

const visibles = computed(() => props.serie.slice(-props.maximo))

function construirCurvaSuave(puntos: readonly PuntoXY[]): string {
  if (puntos.length === 0) return ''
  if (puntos.length === 1) return `M ${puntos[0].x.toFixed(1)} ${puntos[0].y.toFixed(1)}`
  if (puntos.length === 2) {
    return `M ${puntos[0].x.toFixed(1)} ${puntos[0].y.toFixed(1)} L ${puntos[1].x.toFixed(1)} ${puntos[1].y.toFixed(1)}`
  }

  let d = `M ${puntos[0].x.toFixed(1)} ${puntos[0].y.toFixed(1)}`
  for (let i = 0; i < puntos.length - 1; i++) {
    const p0 = puntos[i - 1] ?? puntos[i]
    const p1 = puntos[i]
    const p2 = puntos[i + 1]
    const p3 = puntos[i + 2] ?? p2

    const tension = 0.22
    const c1x = p1.x + (p2.x - p0.x) * tension
    const c1y = p1.y + (p2.y - p0.y) * tension
    const c2x = p2.x - (p3.x - p1.x) * tension
    const c2y = p2.y - (p3.y - p1.y) * tension

    d += ` C ${c1x.toFixed(1)} ${c1y.toFixed(1)}, ${c2x.toFixed(1)} ${c2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`
  }
  return d
}

function generarGrafica(
  datos: PuntoGrafica[],
  anchoUtil: number,
  altoUtil: number,
  margenIzq: number,
  margenArr: number,
  base: number,
  niveles: readonly number[],
) {
  const validos = datos.filter(
    (punto): punto is { etiqueta: string; valor: number } => punto.valor !== null && Number.isFinite(punto.valor),
  )
  const maximo = validos.length > 0 ? Math.max(...validos.map((punto) => punto.valor), 0) : 0
  const tope = maximo > 0 ? maximo * 1.16 : 1
  const paso = datos.length > 1 ? anchoUtil / (datos.length - 1) : 0
  const x = (indice: number) => (datos.length === 1 ? margenIzq + anchoUtil / 2 : margenIzq + indice * paso)
  const y = (valor: number) => margenArr + altoUtil - (valor / tope) * altoUtil

  const segmentos: Segmento[] = []
  let actual: PuntoXY[] = []

  const cerrarSegmento = () => {
    if (actual.length === 0) return
    const linea = construirCurvaSuave(actual)
    const inicio = actual[0].x
    const fin = actual[actual.length - 1].x
    const area =
      actual.length === 1
        ? ''
        : `${linea} L ${fin.toFixed(1)} ${base} L ${inicio.toFixed(1)} ${base} Z`
    segmentos.push({ linea, area, puntos: actual, inicio, fin })
    actual = []
  }

  datos.forEach((punto, indice) => {
    if (punto.valor === null || !Number.isFinite(punto.valor)) {
      cerrarSegmento()
      return
    }
    actual.push({
      indice,
      x: x(indice),
      y: y(punto.valor),
      etiqueta: punto.etiqueta,
      valor: punto.valor,
    })
  })
  cerrarSegmento()

  const porIndice = new Map<number, PuntoXY>()
  for (const seg of segmentos) {
    for (const pt of seg.puntos) porIndice.set(pt.indice, pt)
  }

  return {
    segmentos,
    porIndice,
    maximo,
    tope,
    paso,
    ticks: niveles.map((fraccion) => ({ y: base - fraccion * altoUtil, valor: tope * fraccion })),
    etiquetas: datos.map((punto, indice) => ({ indice, x: x(indice), etiqueta: punto.etiqueta })),
  }
}

function resumenAccesible(titulo: string, datos: PuntoGrafica[], unidad: string, decimales: number): string {
  const validos = datos.filter((punto) => punto.valor !== null)
  if (validos.length === 0) return `${titulo}. Sin datos para el periodo.`
  const detalle = validos
    .map((punto) => `${punto.etiqueta}: ${formatearNumero(punto.valor, decimales)} ${unidad}`)
    .join('. ')
  return `${titulo}. ${detalle}.`
}

const definiciones = computed<DefinicionGrafica[]>(() => [
  {
    id: 'frecuencia',
    titulo: 'Índice de frecuencia',
    corto: 'IF · Frecuencia',
    descripcion: 'Accidentes por 240 000 horas-hombre.',
    unidad: 'por 240 000 h',
    decimales: 2,
    color: '#2DD4BF',
    datos: visibles.value.map((punto) => ({ etiqueta: punto.etiqueta, valor: punto.frecuencia })),
  },
  {
    id: 'severidad',
    titulo: 'Índice de severidad',
    corto: 'IS · Severidad',
    descripcion: 'Días perdidos por 240 000 horas-hombre.',
    unidad: 'días',
    decimales: 2,
    color: '#F59E0B',
    datos: visibles.value.map((punto) => ({ etiqueta: punto.etiqueta, valor: punto.severidad })),
  },
  {
    id: 'ausentismo',
    titulo: 'Ausentismo mensual',
    corto: 'Ausentismo %',
    descripcion: 'Días de ausencia sobre días programados.',
    unidad: '%',
    decimales: 2,
    color: '#22C55E',
    datos: visibles.value.map((punto) => ({ etiqueta: punto.etiqueta, valor: punto.ausentismo })),
  },
])

const miniGraficas = computed(() =>
  definiciones.value.map((def) => ({
    ...def,
    ...generarGrafica(
      def.datos,
      ANCHO_UTIL_MINI,
      ALTO_UTIL_MINI,
      MARGEN_MINI.izquierda,
      MARGEN_MINI.arriba,
      BASE_MINI,
      [0, 0.5, 1],
    ),
  })),
)

const principal = computed(() => {
  const def = definiciones.value.find((item) => item.id === activaId.value) ?? definiciones.value[0]
  return {
    ...def,
    ...generarGrafica(def.datos, ANCHO_UTIL, ALTO_UTIL, MARGEN.izquierda, MARGEN.arriba, BASE, [0, 0.33, 0.66, 1]),
  }
})

const puntoInspeccion = computed(() => {
  const serieActual = principal.value
  const total = serieActual.etiquetas.length
  if (total === 0) return null

  const idxPreferido = indiceHover.value
  if (idxPreferido !== null) {
    const exacto = serieActual.porIndice.get(idxPreferido)
    if (exacto) return exacto
  }

  for (let i = total - 1; i >= 0; i--) {
    const ultimo = serieActual.porIndice.get(i)
    if (ultimo) return ultimo
  }
  return null
})

const deltaInspeccion = computed(() => {
  const pt = puntoInspeccion.value
  if (!pt) return null
  const prev = principal.value.porIndice.get(pt.indice - 1)
  if (!prev) return null
  return pt.valor - prev.valor
})

const bandasContorno = computed(() => {
  const pasos = 5
  return Array.from({ length: pasos }, (_, i) => {
    const fraccion = (i + 1) / pasos
    const y = BASE - fraccion * ALTO_UTIL
    return { y, opacidad: i % 2 === 0 ? 0.18 : 0.09 }
  })
})

function actualizarHover(evento: PointerEvent): void {
  const svg = svgPrincipalRef.value
  const total = principal.value.etiquetas.length
  if (!svg || total === 0) return
  const rect = svg.getBoundingClientRect()
  if (rect.width <= 0) return

  const xSvg = ((evento.clientX - rect.left) / rect.width) * ANCHO
  let mejorIndice = 0
  let menorDist = Infinity
  for (const etiqueta of principal.value.etiquetas) {
    const dist = Math.abs(etiqueta.x - xSvg)
    if (dist < menorDist) {
      menorDist = dist
      mejorIndice = etiqueta.indice
    }
  }
  indiceHover.value = mejorIndice
}
</script>

<template>
  <div class="space-y-4">
    <!-- Contour Line Chart interactivo principal -->
    <figure class="bento-celda relative overflow-hidden p-4">
      <figcaption class="mb-3 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p class="etiqueta-hud text-[9px] text-riesgo-acento">Curva de contorno · inspección interactiva</p>
          <p class="mt-0.5 text-sm font-semibold text-texto">{{ principal.titulo }}</p>
          <p class="text-[11px] text-apagado">{{ principal.descripcion }}</p>
        </div>

        <div
          role="tablist"
          aria-label="Seleccionar serie del gráfico de contorno"
          class="inline-flex flex-wrap gap-1 rounded-[8px] border border-xbox-borde/40 bg-[#040A07]/70 p-1"
        >
          <button
            v-for="item in definiciones"
            :key="item.id"
            type="button"
            role="tab"
            :aria-selected="activaId === item.id"
            class="rounded-[6px] px-2.5 py-1 text-[11px] font-semibold transition-colors"
            :class="
              activaId === item.id
                ? 'bg-riesgo-acento/15 text-texto shadow-[inset_0_0_0_1px_rgba(45,212,191,0.4)]'
                : 'text-apagado hover:text-texto'
            "
            @click="activaId = item.id"
          >
            <span
              aria-hidden="true"
              class="mr-1.5 inline-block size-1.5 rounded-full"
              :style="{ backgroundColor: item.color }"
            />
            {{ item.corto }}
          </button>
        </div>
      </figcaption>

      <div
        v-if="principal.segmentos.length === 0"
        class="flex h-[224px] items-center justify-center rounded-[8px] border border-dashed border-xbox-borde text-xs text-apagado"
      >
        Sin datos para el periodo seleccionado
      </div>

      <div v-else class="relative">
        <div
          v-if="puntoInspeccion"
          class="mb-2 flex flex-wrap items-center justify-between gap-2 rounded-[8px] border border-xbox-borde/35 bg-[#050C08]/75 px-3 py-1.5 text-xs"
        >
          <div class="flex items-center gap-2">
            <span
              aria-hidden="true"
              class="size-2 rounded-full"
              :style="{ backgroundColor: principal.color, boxShadow: `0 0 8px ${principal.color}` }"
            />
            <span class="font-mono text-[11px] uppercase tracking-wider text-apagado">{{ puntoInspeccion.etiqueta }}</span>
            <span class="tabular text-sm font-bold text-texto">
              {{ formatearNumero(puntoInspeccion.valor, principal.decimales) }}
            </span>
            <span class="font-mono text-[10px] text-apagado">{{ principal.unidad }}</span>
          </div>
          <span
            v-if="deltaInspeccion !== null"
            class="tabular font-mono text-[11px] font-semibold"
            :class="deltaInspeccion <= 0 ? 'text-riesgo-seguro' : 'text-riesgo-critico'"
          >
            {{ deltaInspeccion > 0 ? '+' : '' }}{{ formatearNumero(deltaInspeccion, principal.decimales) }} vs mes previo
          </span>
          <span v-else class="font-mono text-[10px] text-apagado">Desliza el cursor sobre la curva</span>
        </div>

        <svg
          ref="svgPrincipalRef"
          :viewBox="`0 0 ${ANCHO} ${ALTO}`"
          class="h-[224px] w-full touch-pan-y select-none"
          role="img"
          :aria-label="resumenAccesible(principal.titulo, principal.datos, principal.unidad, principal.decimales)"
          @pointermove="actualizarHover"
          @pointerleave="indiceHover = null"
        >
          <defs>
            <linearGradient :id="`contour-fill-${principal.id}`" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" :stop-color="principal.color" stop-opacity="0.34" />
              <stop offset="65%" :stop-color="principal.color" stop-opacity="0.09" />
              <stop offset="100%" :stop-color="principal.color" stop-opacity="0" />
            </linearGradient>
            <filter :id="`contour-glow-${principal.id}`" x="-10%" y="-20%" width="120%" height="140%">
              <feGaussianBlur stdDeviation="2.5" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          <!-- Bandas topográficas de contorno -->
          <g aria-hidden="true">
            <line
              v-for="(banda, idx) in bandasContorno"
              :key="`banda-${idx}`"
              :x1="MARGEN.izquierda"
              :x2="ANCHO - MARGEN.derecha"
              :y1="banda.y"
              :y2="banda.y"
              :stroke="`rgba(45, 212, 191, ${banda.opacidad})`"
              stroke-dasharray="2 5"
            />
            <line
              v-for="(tick, indice) in principal.ticks"
              :key="`tick-p-${indice}`"
              :x1="MARGEN.izquierda"
              :x2="ANCHO - MARGEN.derecha"
              :y1="tick.y"
              :y2="tick.y"
              :stroke="indice === 0 ? 'rgba(34, 197, 94, 0.28)' : 'rgba(34, 197, 94, 0.14)'"
            />
            <text
              v-for="(tick, indice) in principal.ticks"
              :key="`lbl-y-${indice}`"
              :x="MARGEN.izquierda - 8"
              :y="tick.y + 3"
              text-anchor="end"
              font-size="9.5"
              fill="#7DA08C"
              font-family="ui-monospace, monospace"
            >
              {{ formatearNumero(tick.valor, principal.maximo < 10 ? 1 : 0) }}
            </text>
          </g>

          <!-- Curva suave + área -->
          <g aria-hidden="true">
            <path
              v-for="(segmento, indice) in principal.segmentos"
              :key="`area-p-${indice}`"
              :d="segmento.area"
              :fill="`url(#contour-fill-${principal.id})`"
            />
            <path
              v-for="(segmento, indice) in principal.segmentos"
              :key="`linea-p-${indice}`"
              :d="segmento.linea"
              fill="none"
              :stroke="principal.color"
              stroke-width="2.4"
              stroke-linecap="round"
              stroke-linejoin="round"
              :filter="`url(#contour-glow-${principal.id})`"
            />
          </g>

          <!-- Crosshair activo -->
          <g v-if="puntoInspeccion" aria-hidden="true">
            <line
              :x1="puntoInspeccion.x"
              :x2="puntoInspeccion.x"
              :y1="MARGEN.arriba"
              :y2="BASE"
              :stroke="principal.color"
              stroke-opacity="0.55"
              stroke-dasharray="4 4"
            />
            <circle
              :cx="puntoInspeccion.x"
              :cy="puntoInspeccion.y"
              r="9"
              :fill="principal.color"
              fill-opacity="0.16"
            >
              <animate attributeName="r" values="6;13;6" dur="2.2s" repeatCount="indefinite" />
              <animate attributeName="fill-opacity" values="0.28;0.04;0.28" dur="2.2s" repeatCount="indefinite" />
            </circle>
          </g>

          <!-- Nodos interactivos y etiquetas X -->
          <g aria-hidden="true">
            <template v-for="(segmento, indice) in principal.segmentos" :key="`pts-p-${indice}`">
              <circle
                v-for="punto in segmento.puntos"
                :key="`nodo-${punto.indice}`"
                :cx="punto.x"
                :cy="punto.y"
                :r="puntoInspeccion?.indice === punto.indice ? 4.4 : 2.6"
                :fill="puntoInspeccion?.indice === punto.indice ? '#040A07' : principal.color"
                :stroke="principal.color"
                :stroke-width="puntoInspeccion?.indice === punto.indice ? 2.2 : 0"
              />
            </template>

            <text
              v-for="etiqueta in principal.etiquetas"
              :key="`x-p-${etiqueta.indice}`"
              :x="etiqueta.x"
              :y="ALTO - 8"
              text-anchor="middle"
              font-size="9.5"
              font-family="ui-monospace, monospace"
              :fill="puntoInspeccion?.indice === etiqueta.indice ? '#ECFDF5' : '#7DA08C'"
              :font-weight="puntoInspeccion?.indice === etiqueta.indice ? '700' : '400'"
            >
              {{ etiqueta.etiqueta }}
            </text>
          </g>
        </svg>
      </div>
    </figure>

    <!-- Comparativa rápida sincronizada de las 3 series -->
    <div class="grid gap-3 lg:grid-cols-3">
      <figure
        v-for="grafica in miniGraficas"
        :key="grafica.id"
        role="button"
        tabindex="0"
        class="bento-celda cursor-pointer p-3 transition-colors"
        :class="activaId === grafica.id ? 'border-riesgo-acento/55 bg-[#081710]/70' : ''"
        @click="activaId = grafica.id"
        @keydown.enter.prevent="activaId = grafica.id"
        @keydown.space.prevent="activaId = grafica.id"
      >
        <figcaption class="mb-2 flex items-start justify-between gap-2">
          <div>
            <p class="text-xs font-semibold text-texto">{{ grafica.titulo }}</p>
            <p class="mt-0.5 text-[10px] text-apagado">{{ grafica.descripcion }}</p>
          </div>
          <span
            class="mt-0.5 size-2 shrink-0 rounded-full"
            :style="{ backgroundColor: grafica.color }"
            aria-hidden="true"
          />
        </figcaption>

        <div
          v-if="grafica.segmentos.length === 0"
          class="flex h-[142px] items-center justify-center rounded-[6px] border border-dashed border-xbox-borde text-[11px] text-apagado"
        >
          Sin datos para el periodo
        </div>

        <svg
          v-else
          :viewBox="`0 0 ${ANCHO_MINI} ${ALTO_MINI}`"
          class="h-[142px] w-full"
          role="img"
          :aria-label="resumenAccesible(grafica.titulo, grafica.datos, grafica.unidad, grafica.decimales)"
        >
          <defs>
            <linearGradient :id="`degradado-${grafica.id}`" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" :stop-color="grafica.color" stop-opacity="0.28" />
              <stop offset="100%" :stop-color="grafica.color" stop-opacity="0.01" />
            </linearGradient>
          </defs>

          <g aria-hidden="true">
            <line
              v-for="(tick, indice) in grafica.ticks"
              :key="`tick-${grafica.id}-${indice}`"
              :x1="MARGEN_MINI.izquierda"
              :x2="ANCHO_MINI - MARGEN_MINI.derecha"
              :y1="tick.y"
              :y2="tick.y"
              stroke="rgba(34, 197, 94, 0.16)"
              :stroke-dasharray="indice === 0 ? undefined : '3 3'"
            />
            <text
              v-for="(tick, indice) in grafica.ticks"
              :key="`etiqueta-y-${grafica.id}-${indice}`"
              :x="MARGEN_MINI.izquierda - 4"
              :y="tick.y + 3"
              text-anchor="end"
              font-size="8"
              fill="#6C8C79"
              font-family="ui-monospace, monospace"
            >
              {{ formatearNumero(tick.valor, 0) }}
            </text>
          </g>

          <g aria-hidden="true">
            <path
              v-for="(segmento, indice) in grafica.segmentos"
              :key="`area-${grafica.id}-${indice}`"
              :d="segmento.area"
              :fill="`url(#degradado-${grafica.id})`"
            />
            <path
              v-for="(segmento, indice) in grafica.segmentos"
              :key="`linea-${grafica.id}-${indice}`"
              :d="segmento.linea"
              fill="none"
              :stroke="grafica.color"
              stroke-width="2"
              stroke-linejoin="round"
              stroke-linecap="round"
            />
            <template v-for="(segmento, indice) in grafica.segmentos" :key="`pts-${grafica.id}-${indice}`">
              <circle
                v-for="punto in segmento.puntos"
                :key="`${grafica.id}-${punto.etiqueta}`"
                :cx="punto.x"
                :cy="punto.y"
                :r="puntoInspeccion?.indice === punto.indice ? 3.5 : 2.1"
                :fill="grafica.color"
              >
                <title>{{ punto.etiqueta }}: {{ formatearNumero(punto.valor, grafica.decimales) }} {{ grafica.unidad }}</title>
              </circle>
            </template>
          </g>

          <g aria-hidden="true">
            <text
              v-for="(etiqueta, indice) in grafica.etiquetas"
              :key="`x-${grafica.id}-${indice}`"
              :x="etiqueta.x"
              :y="ALTO_MINI - 6"
              text-anchor="middle"
              font-size="8"
              fill="#6C8C79"
            >
              {{ etiqueta.etiqueta }}
            </text>
          </g>
        </svg>
      </figure>
    </div>
  </div>
</template>
