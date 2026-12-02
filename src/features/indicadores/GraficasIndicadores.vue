<script setup lang="ts">
import { computed } from 'vue'
import type { IndicadorMensual } from '@/lib/calculos'
import { formatearNumero } from '@/lib/formato'

const props = defineProps<{
  serie: readonly IndicadorMensual[]
  maximo: number
}>()

interface PuntoGrafica {
  etiqueta: string
  valor: number | null
}

interface Segmento {
  linea: string
  area: string
  puntos: { x: number; y: number; etiqueta: string; valor: number }[]
  inicio: number
  fin: number
}

const ANCHO = 300
const ALTO = 148
const MARGEN = { arriba: 10, derecha: 8, abajo: 22, izquierda: 30 }
const ANCHO_UTIL = ANCHO - MARGEN.izquierda - MARGEN.derecha
const ALTO_UTIL = ALTO - MARGEN.arriba - MARGEN.abajo
const BASE = MARGEN.arriba + ALTO_UTIL

const visibles = computed(() => props.serie.slice(-props.maximo))

function generarGrafica(datos: PuntoGrafica[]) {
  const validos = datos.filter(
    (punto): punto is { etiqueta: string; valor: number } => punto.valor !== null && Number.isFinite(punto.valor),
  )
  const maximo = validos.length > 0 ? Math.max(...validos.map((punto) => punto.valor), 0) : 0
  const tope = maximo > 0 ? maximo * 1.15 : 1
  const paso = datos.length > 1 ? ANCHO_UTIL / (datos.length - 1) : 0
  const x = (indice: number) => MARGEN.izquierda + indice * paso
  const y = (valor: number) => MARGEN.arriba + ALTO_UTIL - (valor / tope) * ALTO_UTIL

  const segmentos: Segmento[] = []
  let actual: Segmento | null = null

  datos.forEach((punto, indice) => {
    if (punto.valor === null || !Number.isFinite(punto.valor)) {
      actual = null
      return
    }
    const vx = x(indice)
    const vy = y(punto.valor)
    if (!actual) {
      actual = { linea: `M ${vx.toFixed(1)} ${vy.toFixed(1)}`, area: '', puntos: [], inicio: vx, fin: vx }
      segmentos.push(actual)
    } else {
      actual.linea += ` L ${vx.toFixed(1)} ${vy.toFixed(1)}`
      actual.fin = vx
    }
    actual.puntos.push({ x: vx, y: vy, etiqueta: punto.etiqueta, valor: punto.valor })
  })

  for (const segmento of segmentos) {
    segmento.area = `${segmento.linea} L ${segmento.fin.toFixed(1)} ${BASE} L ${segmento.inicio.toFixed(1)} ${BASE} Z`
  }

  return {
    segmentos,
    maximo,
    ticks: [0, 0.5, 1].map((fraccion) => ({ y: BASE - fraccion * ALTO_UTIL, valor: tope * fraccion })),
    etiquetas: datos.map((punto, indice) => ({ x: x(indice), etiqueta: punto.etiqueta })),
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

const graficas = computed(() =>
  [
    {
      id: 'frecuencia',
      titulo: 'Índice de frecuencia',
      descripcion: 'Accidentes por 240 000 horas-hombre.',
      unidad: 'por 240 000 h',
      decimales: 2,
      color: '#2DD4BF',
      datos: visibles.value.map((punto) => ({ etiqueta: punto.etiqueta, valor: punto.frecuencia })),
    },
    {
      id: 'severidad',
      titulo: 'Índice de severidad',
      descripcion: 'Días perdidos por 240 000 horas-hombre.',
      unidad: 'días',
      decimales: 2,
      color: '#F59E0B',
      datos: visibles.value.map((punto) => ({ etiqueta: punto.etiqueta, valor: punto.severidad })),
    },
    {
      id: 'ausentismo',
      titulo: 'Ausentismo mensual',
      descripcion: 'Días de ausencia sobre días programados.',
      unidad: '%',
      decimales: 2,
      color: '#38BDF8',
      datos: visibles.value.map((punto) => ({ etiqueta: punto.etiqueta, valor: punto.ausentismo })),
    },
  ].map((grafica) => ({ ...grafica, ...generarGrafica(grafica.datos) })),
)
</script>

<template>
  <div class="grid gap-3 lg:grid-cols-3">
    <figure
      v-for="grafica in graficas"
      :key="grafica.id"
      class="rounded-[10px] border border-xbox-borde bg-xbox-abisal-2/50 p-3"
    >
      <figcaption class="mb-2">
        <p class="text-xs font-semibold text-texto">{{ grafica.titulo }}</p>
        <p class="mt-0.5 text-[10px] text-apagado">{{ grafica.descripcion }}</p>
      </figcaption>

      <div
        v-if="grafica.segmentos.length === 0"
        class="flex h-[148px] items-center justify-center rounded-[6px] border border-dashed border-xbox-borde text-[11px] text-apagado"
      >
        Sin datos para el periodo
      </div>

      <svg
        v-else
        :viewBox="`0 0 ${ANCHO} ${ALTO}`"
        class="h-[148px] w-full"
        role="img"
        :aria-label="resumenAccesible(grafica.titulo, grafica.datos, grafica.unidad, grafica.decimales)"
      >
        <defs>
          <linearGradient :id="`degradado-${grafica.id}`" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" :stop-color="grafica.color" stop-opacity="0.28" />
            <stop offset="100%" :stop-color="grafica.color" stop-opacity="0.02" />
          </linearGradient>
        </defs>

        <g aria-hidden="true">
          <line
            v-for="(tick, indice) in grafica.ticks"
            :key="`tick-${grafica.id}-${indice}`"
            :x1="MARGEN.izquierda"
            :x2="ANCHO - MARGEN.derecha"
            :y1="tick.y"
            :y2="tick.y"
            stroke="rgba(34, 197, 94, 0.16)"
            :stroke-dasharray="indice === 0 ? undefined : '3 3'"
          />
          <text
            v-for="(tick, indice) in grafica.ticks"
            :key="`etiqueta-y-${grafica.id}-${indice}`"
            :x="MARGEN.izquierda - 4"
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
              r="2.4"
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
            :y="ALTO - 6"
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
</template>
