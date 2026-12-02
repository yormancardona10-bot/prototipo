<script setup lang="ts">
import { computed } from 'vue'
import type { ResumenFase } from '@/lib/calculos'

const props = defineProps<{ fases: ResumenFase[] }>()

const CENTRO = 100
const RADIO = 72
const ejes = computed(() => props.fases.slice(0, 4))

function punto(indice: number, valor: number | null): [number, number] {
  const angulo = (Math.PI * 2 * indice) / 4 - Math.PI / 2
  const radio = (RADIO * Math.min(100, Math.max(0, valor ?? 0))) / 100
  return [CENTRO + Math.cos(angulo) * radio, CENTRO + Math.sin(angulo) * radio]
}

function etiqueta(indice: number): [number, number] {
  const angulo = (Math.PI * 2 * indice) / 4 - Math.PI / 2
  return [CENTRO + Math.cos(angulo) * (RADIO + 18), CENTRO + Math.sin(angulo) * (RADIO + 18)]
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
</script>

<template>
  <svg viewBox="0 0 200 200" class="mx-auto block w-full max-w-[17rem]" role="img" aria-label="Radar de avance por fase PHVA">
    <defs>
      <radialGradient id="radar-relleno" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="#2DD4BF" stop-opacity="0.35" />
        <stop offset="100%" stop-color="#22C55E" stop-opacity="0.12" />
      </radialGradient>
    </defs>
    <g stroke="#2a4a35" stroke-width="0.6" fill="none">
      <polygon v-for="(anillo, indice) in anillos" :key="indice" :points="anillo" :opacity="1 - indice * 0.15" />
      <line v-for="indice in 4" :key="`eje-${indice}`" x1="100" y1="100" :x2="punto(indice - 1, 100)[0]" :y2="punto(indice - 1, 100)[1]" />
    </g>
    <polygon :points="poligono" fill="url(#radar-relleno)" stroke="#2DD4BF" stroke-width="1.6" class="radar-poligono" />
    <g>
      <circle
        v-for="(fase, indice) in ejes"
        :key="fase.fase"
        :cx="punto(indice, fase.puntaje)[0]"
        :cy="punto(indice, fase.puntaje)[1]"
        r="2.6"
        fill="#050B07"
        stroke="#7DF5B0"
        stroke-width="1.2"
      />
    </g>
    <g fill="#9DB9A8" font-size="7" font-family="monospace" text-anchor="middle">
      <text
        v-for="(fase, indice) in ejes"
        :key="`et-${fase.fase}`"
        :x="etiqueta(indice)[0]"
        :y="etiqueta(indice)[1]"
        dominant-baseline="middle"
      >
        {{ fase.nombre.toUpperCase() }}
      </text>
    </g>
    <g fill="#E8FFF1" font-size="7.5" font-family="monospace" text-anchor="middle" font-weight="bold">
      <text
        v-for="(fase, indice) in ejes"
        :key="`va-${fase.fase}`"
        :x="etiqueta(indice)[0]"
        :y="etiqueta(indice)[1] + 8"
        dominant-baseline="middle"
      >
        {{ fase.puntaje === null ? '—' : `${fase.puntaje.toFixed(0)}%` }}
      </text>
    </g>
    <circle cx="100" cy="100" r="1.6" fill="#2DD4BF" />
  </svg>
</template>
