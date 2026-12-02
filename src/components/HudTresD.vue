<script setup lang="ts">
// HUD táctico superpuesto al gemelo digital: modos de visualización, tour ARL,
// simulador What-If y línea de tiempo mensual.

import { computed } from 'vue'
import { Compass, Flame, Layers, Play, Scan, ShieldAlert, ShieldCheck, Square } from '@lucide/vue'
import type { PinInspeccion3D, TipoControl } from '@/data/types'
import { MESES } from '@/lib/normativa'
import Boton from '@/components/ui/Boton.vue'
import Insignia from '@/components/ui/Insignia.vue'

const props = defineProps<{
  modoTermico: boolean
  mostrarCapas: boolean
  tourActivo: boolean
  tourIndice: number
  tourTotal: number
  pinTourActual: PinInspeccion3D | null
  controlSimulado: TipoControl | null
  zonaNombre: string
  mesIndice: number
  factorMesTexto: string
}>()

const emit = defineEmits<{
  modoNormal: []
  alternarTermico: []
  alternarCapas: []
  alternarTour: []
  simularControl: [control: TipoControl]
  cambiarMes: [indice: number]
}>()

const OPCIONES_WHAT_IF: ReadonlyArray<{ tipo: TipoControl; etiqueta: string }> = [
  { tipo: 'eliminacion', etiqueta: 'Eliminación' },
  { tipo: 'ingenieria', etiqueta: 'Ingeniería' },
  { tipo: 'epp', etiqueta: 'EPP' },
]

const mesActual = computed(() => MESES[props.mesIndice] ?? { id: 'ene', nombre: 'Enero' })
const vistaNormal = computed(() => !props.modoTermico && !props.mostrarCapas && !props.tourActivo)

function alCambiarMes(evento: Event): void {
  emit('cambiarMes', Number((evento.target as HTMLInputElement).value))
}
</script>

<template>
  <div class="pointer-events-none absolute inset-x-3 top-3 z-10 flex flex-wrap items-start justify-between gap-2">
    <div
      class="pointer-events-auto flex flex-wrap items-center gap-1.5 rounded-xl border border-xbox-borde-fuerte bg-xbox-panel/85 p-2 shadow-2xl backdrop-blur-md"
    >
      <Boton variante="secundario" tamano="sm" :activo="vistaNormal" :aria-pressed="vistaNormal" @click="emit('modoNormal')">
        <Scan aria-hidden class="size-3.5" />
        Normal
      </Boton>
      <Boton
        :variante="modoTermico ? 'primario' : 'secundario'"
        tamano="sm"
        :aria-pressed="modoTermico"
        @click="emit('alternarTermico')"
      >
        <Flame aria-hidden class="size-3.5" />
        {{ modoTermico ? 'Térmico ON' : 'Modo Térmico' }}
      </Boton>
      <Boton
        :variante="mostrarCapas ? 'primario' : 'secundario'"
        tamano="sm"
        :aria-pressed="mostrarCapas"
        title="Alternar Matriz Volumétrica 3D"
        aria-label="Alternar Matriz Volumétrica 3D"
        @click="emit('alternarCapas')"
      >
        <Layers aria-hidden class="size-3.5" />
        Matriz 3D
      </Boton>
      <Boton
        :variante="tourActivo ? 'primario' : 'secundario'"
        tamano="sm"
        :disabled="tourTotal === 0"
        :aria-pressed="tourActivo"
        @click="emit('alternarTour')"
      >
        <Square v-if="tourActivo" aria-hidden class="size-3" />
        <Play v-else aria-hidden class="size-3" />
        {{ tourActivo ? `Detener (${tourIndice + 1}/${tourTotal})` : 'Iniciar Tour ARL' }}
      </Boton>
    </div>

    <div
      class="pointer-events-auto flex flex-wrap items-center gap-1.5 rounded-xl border border-xbox-borde-fuerte bg-xbox-panel/85 p-2 shadow-2xl backdrop-blur-md"
    >
      <span class="px-1.5 text-[10px] font-semibold uppercase tracking-[0.1em] text-tenue">
        What-If · {{ zonaNombre }}
      </span>
      <button
        v-for="opcion in OPCIONES_WHAT_IF"
        :key="opcion.tipo"
        type="button"
        :aria-pressed="controlSimulado === opcion.tipo"
        class="inline-flex items-center gap-1 rounded-[7px] border px-2 py-1 text-[11px] font-semibold transition-colors"
        :class="
          controlSimulado === opcion.tipo
            ? 'border-riesgo-seguro/60 bg-riesgo-seguro/20 text-riesgo-seguro'
            : 'border-xbox-borde bg-xbox-abisal-2/80 text-tenue hover:border-xbox-borde-fuerte hover:text-texto'
        "
        @click="emit('simularControl', opcion.tipo)"
      >
        <ShieldCheck v-if="controlSimulado === opcion.tipo" aria-hidden class="size-3" />
        <ShieldAlert v-else aria-hidden class="size-3" />
        {{ opcion.etiqueta }}
      </button>
    </div>
  </div>

  <div v-if="tourActivo && pinTourActual" class="pointer-events-none absolute inset-x-3 bottom-16 z-10 flex justify-center">
    <div
      class="pointer-events-auto flex max-w-md items-center gap-2.5 rounded-xl border border-riesgo-acento/50 bg-xbox-panel/90 px-3 py-2 text-xs shadow-2xl backdrop-blur-md"
    >
      <Compass aria-hidden class="size-4 shrink-0 text-riesgo-acento" />
      <div class="min-w-0">
        <p class="truncate font-semibold text-texto">
          Tour ARL ({{ tourIndice + 1 }}/{{ tourTotal }}): {{ pinTourActual.titulo }}
        </p>
        <p class="truncate text-[11px] text-tenue">{{ pinTourActual.observacion }}</p>
      </div>
      <Insignia
        :tono="
          pinTourActual.severidad === 'alta' ? 'critico' : pinTourActual.severidad === 'media' ? 'aviso' : 'seguro'
        "
      >
        {{ pinTourActual.severidad }}
      </Insignia>
    </div>
  </div>

  <div class="pointer-events-none absolute inset-x-3 bottom-3 z-10">
    <div
      class="pointer-events-auto flex flex-wrap items-center gap-3 rounded-xl border border-xbox-borde-fuerte bg-xbox-panel/85 px-3 py-2 shadow-2xl backdrop-blur-md"
    >
      <div class="flex items-center gap-2">
        <span class="text-[10px] font-semibold uppercase tracking-[0.12em] text-riesgo-acento">Proyección anual</span>
        <span class="tabular rounded border border-xbox-borde bg-xbox-abisal-2 px-2 py-0.5 text-xs font-semibold text-texto">
          {{ mesActual.nombre }}
        </span>
      </div>
      <input
        type="range"
        min="0"
        max="11"
        step="1"
        :value="mesIndice"
        aria-label="Time-Scrubber proyectivo de enero a diciembre"
        class="min-w-[140px] flex-1 accent-riesgo-acento"
        @input="alCambiarMes"
      />
      <span class="tabular text-[11px] text-tenue">{{ factorMesTexto }}</span>
    </div>
  </div>
</template>
