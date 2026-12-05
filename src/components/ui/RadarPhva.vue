<script setup lang="ts">
import { computed, ref } from 'vue'
import type { ResumenFase } from '@/lib/calculos'

const props = defineProps<{ fases: ResumenFase[] }>()

const CENTRO = 100
const RADIO = 72
const ejes = computed(() => props.fases.slice(0, 4))
const faseActiva = ref<number | null>(null)

function punto(indice: number, valor: number | null): [number, number] {
  const angulo = (Math.PI * 2 * indice) / 4 - Math.PI / 2
  const radio = (RADIO * Math.min(100, Math.max(0, valor ?? 0))) / 100
  return [CENTRO + Math.cos(angulo) * radio, CENTRO + Math.sin(angulo) * radio]
}

function etiqueta(indice: number): [number, number] {
  const angulo = (Math.PI * 2 * indice) / 4 - Math.PI / 2
  return [CENTRO + Math.cos(angulo) * (RADIO + 19), CENTRO + Math.sin(angulo) * (RADIO + 19)]
}

const poligono = computed(() =>
  ejes.value
    .map((fase, indice) => {
      const [x, y] = punto(indice, fase.puntaje)
      return `${x.toFixed(1)},${y.toFixed(1)}`
    })
    .join(' '),
)

const anillos = [25, 50, 75, 100].map((nivel) => {
  const puntos = [0, 1, 2, 3].map((indice) => {
    const [x, y] = punto(indice, nivel)
    return `${x.toFixed(1)},${y.toFixed(1)}`
  })
  return puntos.join(' ')
})

const faseInspeccion = computed(() =>
  faseActiva.value === null ? null : (ejes.value[faseActiva.value] ?? null),
)
</script>

<template>
  <div class="relative mx-auto w-full max-w-[19rem]">
    <svg viewBox="-26 -14 252 234" class="block w-full overflow-visible" role="img" aria-label="Radar de avance por fase PHVA">
      <defs>
        <radialGradient id="radar-relleno" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="#2DD4BF" stop-opacity="0.42" />
          <stop offset="100%" stop-color="#22C55E" stop-opacity="0.12" />
        </radialGradient>
        <linearGradient id="radar-sector" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#2DD4BF" stop-opacity="0.34" />
          <stop offset="100%" stop-color="#2DD4BF" stop-opacity="0" />
        </linearGradient>
      </defs>

      <!-- Anillos y ejes de referencia -->
      <g stroke="#2a4a35" stroke-width="0.65" fill="none">
        <polygon v-for="(anillo, indice) in anillos" :key="indice" :points="anillo" :opacity="1 - indice * 0.14" />
        <line
          v-for="indice in 4"
          :key="`eje-${indice}`"
          x1="100"
          y1="100"
          :x2="punto(indice - 1, 100)[0]"
          :y2="punto(indice - 1, 100)[1]"
        />
      </g>

      <!-- Barrido sonar rotativo continuo -->
      <g class="radar-barrido" style="transform-origin: 100px 100px" aria-hidden="true">
        <path d="M 100 100 L 100 28 A 72 72 0 0 1 151 49 Z" fill="url(#radar-sector)" />
        <line x1="100" y1="100" x2="100" y2="28" stroke="#2DD4BF" stroke-width="0.9" stroke-opacity="0.65" />
      </g>

      <!-- Polígono vivo de cumplimiento -->
      <polygon
        :points="poligono"
        fill="url(#radar-relleno)"
        stroke="#2DD4BF"
        stroke-width="1.8"
        stroke-linejoin="round"
        class="radar-poligono"
      />

      <!-- Nodos interactivos por fase -->
      <g>
        <template v-for="(fase, indice) in ejes" :key="fase.fase">
          <circle
            v-if="faseActiva === indice"
            :cx="punto(indice, fase.puntaje)[0]"
            :cy="punto(indice, fase.puntaje)[1]"
            r="6.5"
            fill="#2DD4BF"
            fill-opacity="0.22"
            aria-hidden="true"
          />
          <circle
            :cx="punto(indice, fase.puntaje)[0]"
            :cy="punto(indice, fase.puntaje)[1]"
            :r="faseActiva === indice ? 3.8 : 2.8"
            :fill="faseActiva === indice ? '#2DD4BF' : '#050B07'"
            stroke="#7DF5B0"
            stroke-width="1.35"
            class="cursor-pointer transition-all duration-150"
            @pointerenter="faseActiva = indice"
            @pointerleave="faseActiva = null"
          />
        </template>
      </g>

      <g fill="#9DB9A8" font-size="7" font-family="monospace" text-anchor="middle">
        <text
          v-for="(fase, indice) in ejes"
          :key="`et-${fase.fase}`"
          :x="etiqueta(indice)[0]"
          :y="etiqueta(indice)[1]"
          dominant-baseline="middle"
          :fill="faseActiva === indice ? '#A3E635' : '#9DB9A8'"
        >
          {{ fase.nombre.toUpperCase() }}
        </text>
      </g>
      <g fill="#E8FFF1" font-size="7.5" font-family="monospace" text-anchor="middle" font-weight="bold">
        <text
          v-for="(fase, indice) in ejes"
          :key="`va-${fase.fase}`"
          :x="etiqueta(indice)[0]"
          :y="etiqueta(indice)[1] + 8.5"
          dominant-baseline="middle"
        >
          {{ fase.puntaje === null ? '—' : `${fase.puntaje.toFixed(0)}%` }}
        </text>
      </g>
      <circle cx="100" cy="100" r="2.2" fill="#2DD4BF" />
    </svg>

    <p
      v-if="faseInspeccion"
      class="mt-1 text-center font-mono text-[10px] text-riesgo-acento"
      aria-live="polite"
    >
      {{ faseInspeccion.nombre }} · {{ faseInspeccion.cumplidos }}/{{ faseInspeccion.estandares }} estándares · peso
      {{ faseInspeccion.pesoReferencia }} %
    </p>
  </div>
</template>
