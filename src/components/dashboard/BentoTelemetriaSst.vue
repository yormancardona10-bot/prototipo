<script setup lang="ts">
import { computed, ref } from 'vue'
import { useSisgesstStore } from '@/stores/useSisgesstStore'
import { calcularPuntajePhva, clasificarSemaforo } from '@/lib/calculos'
import { contarRiesgosPorNivel, peligrosDeEmpresa } from '@/lib/consultas'
import { formatearEntero, formatearPorcentaje } from '@/lib/formato'
import type { FasePhva } from '@/data/types'
import type { NivelRiesgoId } from '@/lib/normativa'
import { BarChart3, SlidersHorizontal, Sparkles } from '@lucide/vue'

type FiltroFase = 'global' | FasePhva

const store = useSisgesstStore()
const nivelActivo = ref<NivelRiesgoId | null>(null)
const faseSeleccionada = ref<FiltroFase>('global')
const avanceSimulado = ref(35)
const barraHover = ref<number | null>(null)

const METADATA_NIVEL: Record<
  NivelRiesgoId,
  { nombre: string; colorHex: string; bgClase: string; glow: string }
> = {
  I: {
    nombre: 'Crítico',
    colorHex: '#EF4444',
    bgClase: 'bg-[#EF4444]',
    glow: 'rgba(239, 68, 68, 0.35)',
  },
  II: {
    nombre: 'No aceptable',
    colorHex: '#F59E0B',
    bgClase: 'bg-[#F59E0B]',
    glow: 'rgba(245, 158, 11, 0.35)',
  },
  III: {
    nombre: 'Mejorable',
    colorHex: '#2DD4BF',
    bgClase: 'bg-[#2DD4BF]',
    glow: 'rgba(45, 212, 191, 0.35)',
  },
  IV: {
    nombre: 'Aceptable',
    colorHex: '#22C55E',
    bgClase: 'bg-[#22C55E]',
    glow: 'rgba(34, 197, 94, 0.35)',
  },
}

const datos = computed(() => {
  const actual = store.estado
  const empresaId = actual.empresaActivaId
  const phva = calcularPuntajePhva(actual.evaluaciones, actual.estandares, empresaId)
  const riesgos = contarRiesgosPorNivel(peligrosDeEmpresa(actual, empresaId))
  const totalRiesgos = riesgos.I + riesgos.II + riesgos.III + riesgos.IV
  return { phva, riesgos, totalRiesgos }
})

const bloquesBento = computed(() => {
  const total = Math.max(1, datos.value.totalRiesgos)
  return (['I', 'II', 'III', 'IV'] as const).map((nivel) => {
    const cantidad = datos.value.riesgos[nivel]
    const porcentaje = datos.value.totalRiesgos > 0 ? (cantidad / total) * 100 : 25
    return {
      nivel,
      ...METADATA_NIVEL[nivel],
      cantidad,
      porcentaje,
      ancho: Math.max(14, porcentaje),
    }
  })
})

const bloqueResaltado = computed(
  () => bloquesBento.value.find((b) => b.nivel === nivelActivo.value) ?? bloquesBento.value[0],
)

const baseFase = computed(() => {
  if (faseSeleccionada.value === 'global') {
    return {
      etiqueta: 'PHVA Global',
      puntajeBase: datos.value.phva.puntaje ?? 0,
    }
  }
  const fase = datos.value.phva.porFase.find((f) => f.fase === faseSeleccionada.value)
  return {
    etiqueta: fase?.nombre ?? 'Fase',
    puntajeBase: fase?.puntaje ?? 0,
  }
})

const puntajeProyectado = computed(() => {
  const base = baseFase.value.puntajeBase
  const brecha = Math.max(0, 100 - base)
  return Math.min(100, base + (brecha * avanceSimulado.value) / 100)
})

const semaforoProyectado = computed(() => clasificarSemaforo(puntajeProyectado.value))

const CORTOS_FASE: Record<FasePhva, string> = {
  planear: 'PL',
  hacer: 'HA',
  verificar: 'VE',
  actuar: 'AC',
}

const barrasTelemetria = computed(() => {
  const fases = datos.value.phva.porFase.map((f, idx) => ({
    id: `f-${f.fase}`,
    corto: CORTOS_FASE[f.fase],
    nombre: `Ciclo ${f.nombre}`,
    valor: Math.round(f.puntaje ?? 0),
    etiquetaValor: f.puntaje === null ? 'N/E' : `${f.puntaje.toFixed(1).replace('.', ',')}%`,
    color: idx === 0 ? '#2DD4BF' : idx === 1 ? '#22C55E' : idx === 2 ? '#A3E635' : '#38BDF8',
  }))

  const maxRiesgo = Math.max(
    1,
    datos.value.riesgos.I,
    datos.value.riesgos.II,
    datos.value.riesgos.III,
    datos.value.riesgos.IV,
  )

  const niveles = (['I', 'II', 'III', 'IV'] as const).map((nivel) => ({
    id: `n-${nivel}`,
    corto: `N${nivel}`,
    nombre: `Riesgo Nivel ${nivel} (${METADATA_NIVEL[nivel].nombre})`,
    valor: Math.max(12, Math.round((datos.value.riesgos[nivel] / maxRiesgo) * 100)),
    etiquetaValor: `${formatearEntero(datos.value.riesgos[nivel])} pel.`,
    color: METADATA_NIVEL[nivel].colorHex,
  }))

  return [...fases, ...niveles]
})

const lecturaBarra = computed(() => {
  const idx = barraHover.value ?? 1
  return barrasTelemetria.value[idx] ?? barrasTelemetria.value[0]
})

function alMoverGlare(evento: PointerEvent): void {
  const el = evento.currentTarget as HTMLElement | null
  if (!el) return
  const rect = el.getBoundingClientRect()
  if (rect.width <= 0 || rect.height <= 0) return
  const x = evento.clientX - rect.left
  const y = evento.clientY - rect.top
  const nx = (x / rect.width - 0.5) * 2
  const ny = (y / rect.height - 0.5) * 2
  el.style.setProperty('--kx', `${x.toFixed(1)}px`)
  el.style.setProperty('--ky', `${y.toFixed(1)}px`)
  el.style.setProperty('--rx', `${(-ny * 3.5).toFixed(2)}deg`)
  el.style.setProperty('--ry', `${(nx * 4.5).toFixed(2)}deg`)
}

function alSalirGlare(evento: PointerEvent): void {
  const el = evento.currentTarget as HTMLElement | null
  if (!el) return
  el.style.setProperty('--rx', '0deg')
  el.style.setProperty('--ry', '0deg')
}
</script>

<template>
  <section aria-label="Telemetría Bento y proyecciones" class="grid gap-4 lg:grid-cols-12">
    <!-- Estilo 6: Analytics Bento proporcional GTC-45 -->
    <article class="bento-celda flex flex-col justify-between gap-4 p-4 lg:col-span-5">
      <div class="flex items-start justify-between gap-2">
        <div>
          <p class="etiqueta-hud text-[9px] text-riesgo-acento">Distribución GTC-45 · Matriz</p>
          <h3 class="mt-0.5 text-sm font-bold text-texto">Peligros por nivel de aceptabilidad</h3>
        </div>
        <span class="tabular rounded-md border border-white/12 bg-white/[0.04] px-2 py-0.5 font-mono text-[11px] font-semibold text-texto">
          {{ formatearEntero(datos.totalRiesgos) }} total
        </span>
      </div>

      <!-- Barra segmentada proporcional -->
      <div class="space-y-2">
        <div class="flex h-3 w-full overflow-hidden rounded-full border border-white/10 bg-[#050C08]/80 p-0.5 gap-0.5">
          <div
            v-for="bloque in bloquesBento"
            :key="`seg-${bloque.nivel}`"
            class="h-full rounded-full transition-all duration-300"
            :class="[bloque.bgClase, nivelActivo && nivelActivo !== bloque.nivel ? 'opacity-35' : 'opacity-100']"
            :style="{ width: `${bloque.ancho}%` }"
          />
        </div>

        <div class="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <button
            v-for="bloque in bloquesBento"
            :key="bloque.nivel"
            type="button"
            class="group flex flex-col justify-between rounded-xl border p-2.5 text-left transition-all duration-150"
            :class="
              nivelActivo === bloque.nivel
                ? 'border-white/30 bg-white/[0.08] shadow-[0_6px_18px_-8px_rgba(0,0,0,0.8)]'
                : 'border-white/10 bg-[#06110B]/70 hover:border-white/22 hover:bg-white/[0.05]'
            "
            @pointerenter="nivelActivo = bloque.nivel"
            @focus="nivelActivo = bloque.nivel"
            @click="nivelActivo = nivelActivo === bloque.nivel ? null : bloque.nivel"
          >
            <span class="flex items-center justify-between gap-1">
              <span class="font-mono text-[10px] font-bold" :style="{ color: bloque.colorHex }">
                Nv. {{ bloque.nivel }}
              </span>
              <span class="size-2 rounded-full" :style="{ backgroundColor: bloque.colorHex }" aria-hidden="true" />
            </span>
            <span class="tabular mt-2 text-lg font-extrabold leading-none text-texto">
              {{ formatearEntero(bloque.cantidad) }}
            </span>
            <span class="mt-1 truncate text-[10px] text-apagado">
              {{ bloque.porcentaje.toFixed(0) }} % · {{ bloque.nombre }}
            </span>
          </button>
        </div>
      </div>

      <p v-if="bloqueResaltado" class="border-t border-white/10 pt-2.5 text-[11px] text-tenue">
        <strong class="font-mono" :style="{ color: bloqueResaltado.colorHex }">Nivel {{ bloqueResaltado.nivel }}</strong>
        ({{ bloqueResaltado.nombre }}): {{ formatearEntero(bloqueResaltado.cantidad) }} peligros ·
        <span class="tabular font-mono">{{ bloqueResaltado.porcentaje.toFixed(1).replace('.', ',') }} %</span> de la matriz.
      </p>
    </article>

    <!-- Estilo 7: Glow Widget interactivo (Proyección PHVA con selector Hovira) -->
    <article
      class="kpi-glow flex flex-col justify-between gap-3.5 p-4 lg:col-span-4"
      style="--kpi-glow-color: rgba(163, 230, 53, 0.24); --kpi-border-color: rgba(163, 230, 53, 0.6);"
      @pointermove="alMoverGlare"
      @pointerleave="alSalirGlare"
    >
      <div class="relative z-10 flex items-start justify-between gap-2">
        <div>
          <p class="etiqueta-hud flex items-center gap-1 text-[9px] text-[#A3E635]">
            <Sparkles aria-hidden class="size-3" />
            Proyección · Simulador de cierre
          </p>
          <h3 class="mt-0.5 text-sm font-bold text-texto">Proyección {{ baseFase.etiqueta }}</h3>
        </div>
        <span class="rounded-md border border-white/14 bg-[#07150E]/85 px-2 py-0.5 font-mono text-[10px] font-semibold text-[#A3E635]">
          {{ semaforoProyectado.etiqueta }}
        </span>
      </div>

      <!-- Selector Hovira glass compacto de fase -->
      <div class="relative z-10 flex flex-wrap gap-1 rounded-xl border border-white/10 bg-[#050E09]/70 p-1 backdrop-blur-md">
        <button
          v-for="item in [
            { id: 'global', lbl: 'Global' },
            { id: 'planear', lbl: 'Planear' },
            { id: 'hacer', lbl: 'Hacer' },
            { id: 'verificar', lbl: 'Verificar' },
            { id: 'actuar', lbl: 'Actuar' },
          ] as const"
          :key="item.id"
          type="button"
          class="flex-1 rounded-lg px-2 py-1 text-[10px] font-semibold transition-all"
          :class="
            faseSeleccionada === item.id
              ? 'bg-[#A3E635]/18 text-[#A3E635] shadow-[inset_0_0_0_1px_rgba(163,230,53,0.42)]'
              : 'text-apagado hover:text-texto'
          "
          @click="faseSeleccionada = item.id"
        >
          {{ item.lbl }}
        </button>
      </div>

      <div class="relative z-10 flex items-baseline justify-between gap-3">
        <div>
          <p class="tabular text-3xl font-extrabold leading-none text-[#F4FFF8]">
            {{ formatearPorcentaje(puntajeProyectado) }}
          </p>
          <p class="mt-1 font-mono text-[10px] text-apagado">
            Base actual: {{ formatearPorcentaje(baseFase.puntajeBase) }}
          </p>
        </div>

        <svg viewBox="0 0 110 38" class="h-10 w-28 shrink-0" aria-hidden="true">
          <defs>
            <linearGradient id="glow-curva-phva" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stop-color="#2DD4BF" />
              <stop offset="100%" stop-color="#A3E635" />
            </linearGradient>
          </defs>
          <path
            :d="`M4 32 C 28 30, 52 ${Math.max(8, 30 - avanceSimulado * 0.16)}, 106 ${Math.max(5, 28 - avanceSimulado * 0.22)}`"
            fill="none"
            stroke="url(#glow-curva-phva)"
            stroke-width="2.4"
            stroke-linecap="round"
          />
        </svg>
      </div>

      <label class="relative z-10 block space-y-1.5">
        <span class="flex items-center justify-between text-[11px] text-tenue">
          <span class="inline-flex items-center gap-1.5">
            <SlidersHorizontal aria-hidden class="size-3 text-[#2DD4BF]" />
            Cierre de brechas simulado
          </span>
          <span class="tabular font-mono font-bold text-[#A3E635]">{{ avanceSimulado }} %</span>
        </span>
        <input
          v-model.number="avanceSimulado"
          type="range"
          min="0"
          max="100"
          step="5"
          aria-label="Porcentaje de cierre de brechas simulado"
          class="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-white/15 accent-[#A3E635]"
        />
      </label>
    </article>

    <!-- Estilo 8: Glare Card con barras verticales interactivas -->
    <article
      class="kpi-glow flex flex-col justify-between gap-3 p-4 lg:col-span-3"
      style="--kpi-glow-color: rgba(45, 212, 191, 0.24); --kpi-border-color: rgba(45, 212, 191, 0.62);"
      @pointermove="alMoverGlare"
      @pointerleave="alSalirGlare"
    >
      <div class="relative z-10 flex items-start justify-between gap-2">
        <div>
          <p class="etiqueta-hud flex items-center gap-1 text-[9px] text-[#2DD4BF]">
            <BarChart3 aria-hidden class="size-3" />
            Telemetría · Ciclos y riesgo
          </p>
          <p class="tabular mt-1 text-xl font-extrabold leading-none text-texto">
            {{ lecturaBarra.etiquetaValor }}
          </p>
          <p class="mt-0.5 truncate text-[10px] text-apagado">{{ lecturaBarra.nombre }}</p>
        </div>
      </div>

      <div class="relative z-10 grid h-24 grid-cols-8 items-end gap-1.5 pt-2" role="list" aria-label="Barras de telemetría PHVA y riesgo">
        <button
          v-for="(barra, idx) in barrasTelemetria"
          :key="barra.id"
          type="button"
          role="listitem"
          :aria-label="`${barra.nombre}: ${barra.etiquetaValor}`"
          class="group flex h-full flex-col items-center justify-end gap-1 focus:outline-none"
          @pointerenter="barraHover = idx"
          @focus="barraHover = idx"
        >
          <span
            class="w-full rounded-t-[4px] transition-all duration-200"
            :style="{
              height: `${Math.max(16, Math.min(100, barra.valor))}%`,
              backgroundColor: barra.color,
              opacity: barraHover === null || barraHover === idx ? 0.92 : 0.38,
              boxShadow: barraHover === idx ? `0 0 14px ${barra.color}` : 'none',
            }"
          />
          <span class="font-mono text-[8px] text-apagado group-hover:text-texto">
            {{ barra.corto }}
          </span>
        </button>
      </div>
    </article>
  </section>
</template>
