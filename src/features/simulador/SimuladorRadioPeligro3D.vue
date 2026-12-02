<script setup lang="ts">
import { computed } from 'vue'
import { Crosshair, Flame, RadioTower, RotateCcw, Users, Zap } from '@lucide/vue'
import { useSisgesstStore } from '@/stores/useSisgesstStore'
import { formatearEntero } from '@/lib/formato'
import Tarjeta from '@/components/ui/Tarjeta.vue'
import EncabezadoTarjeta from '@/components/ui/EncabezadoTarjeta.vue'
import Insignia from '@/components/ui/Insignia.vue'
import Boton from '@/components/ui/Boton.vue'
import VisorRadioPeligro from './VisorRadioPeligro.vue'
import { calcularAfectacion, ORIGENES_PELIGRO } from './modeloRadioPeligro'
import type { OrigenRadioPeligroId } from '@/data/types'

const props = defineProps<{ empresaId: string; trabajadores: number }>()
const store = useSisgesstStore()

const RADIO_INICIAL = 12
const configuracion = computed(() => store.estado.simuladorRadio3d?.[props.empresaId])
const origenId = computed<OrigenRadioPeligroId>(() => configuracion.value?.origen ?? 'caldera')
const radio = computed(() => configuracion.value?.radio ?? RADIO_INICIAL)
const origen = computed(() => ORIGENES_PELIGRO[origenId.value])
const resultado = computed(() => calcularAfectacion(origenId.value, radio.value, props.trabajadores))

function actualizar(nuevoOrigen: OrigenRadioPeligroId, nuevoRadio: number): void {
  store.despachar({
    tipo: 'configurarRadioPeligro3d',
    empresaId: props.empresaId,
    origen: nuevoOrigen,
    radio: nuevoRadio,
  })
}

function cambiarOrigen(evento: Event): void {
  actualizar((evento.target as HTMLSelectElement).value as OrigenRadioPeligroId, radio.value)
}

function cambiarRadio(evento: Event): void {
  actualizar(origenId.value, Number((evento.target as HTMLInputElement).value))
}
</script>

<template>
  <Tarjeta elevada class="simulador-radio overflow-hidden">
    <EncabezadoTarjeta
      titulo="Radio de explosión y peligro físico"
      descripcion="Semiesfera volumétrica y distancia euclídea sobre una planta demostrativa acotada."
    >
      <template #accion>
        <Insignia :tono="resultado.trabajadoresAfectados > 0 ? 'critico' : 'seguro'">
          {{ formatearEntero(resultado.trabajadoresAfectados) }} expuestos
        </Insignia>
      </template>
    </EncabezadoTarjeta>

    <div class="grid min-w-0 xl:grid-cols-[minmax(18rem,0.72fr)_minmax(0,1.5fr)]">
      <div class="space-y-4 border-b border-xbox-borde p-4 xl:border-b-0 xl:border-r">
        <div>
          <label for="origen-peligro" class="text-xs font-semibold text-texto">Punto de origen</label>
          <select id="origen-peligro" :value="origenId" class="select-tactico mt-2 text-xs" @change="cambiarOrigen">
            <option v-for="item in Object.values(ORIGENES_PELIGRO)" :key="item.id" :value="item.id">
              {{ item.nombre }}
            </option>
          </select>
          <p class="mt-1.5 flex items-start gap-1.5 text-[11px] leading-relaxed text-apagado">
            <Flame v-if="origenId === 'caldera'" aria-hidden class="mt-0.5 size-3.5 shrink-0 text-riesgo-critico" />
            <Zap v-else aria-hidden class="mt-0.5 size-3.5 shrink-0 text-riesgo-medio" />
            {{ origen.descripcion }}
          </p>
        </div>

        <div class="rounded-[10px] border border-riesgo-critico/25 bg-riesgo-critico/6 p-3">
          <div class="flex items-center justify-between gap-3">
            <label for="radio-afectacion" class="text-xs font-semibold text-texto">Radio de afectación</label>
            <output for="radio-afectacion" class="tabular text-lg font-bold text-riesgo-critico">{{ radio }} m</output>
          </div>
          <input
            id="radio-afectacion"
            type="range"
            min="0"
            max="50"
            step="1"
            :value="radio"
            :aria-valuetext="`${radio} metros`"
            aria-describedby="ayuda-radio"
            class="mt-2 w-full accent-[#ef4444]"
            @input="cambiarRadio"
          />
          <div aria-hidden class="flex justify-between font-mono text-[9px] text-apagado">
            <span>0 m</span><span>25 m</span><span>50 m</span>
          </div>
          <p id="ayuda-radio" class="mt-2 text-[10px] leading-relaxed text-apagado">
            Usa las flechas del teclado para ajustar un metro por paso.
          </p>
        </div>

        <dl class="grid grid-cols-2 gap-2">
          <div class="rounded-[9px] border border-xbox-borde bg-[#0C1811]/70 p-3">
            <dt class="flex items-center gap-1.5 text-[10px] text-apagado">
              <Crosshair aria-hidden class="size-3.5 text-riesgo-critico" /> Puestos dentro
            </dt>
            <dd class="tabular mt-1.5 text-2xl font-semibold text-texto">
              {{ formatearEntero(resultado.puestosAfectados) }}
              <span class="ml-1 text-xs font-normal text-apagado">/ {{ resultado.puestosTotales }}</span>
            </dd>
          </div>
          <div class="rounded-[9px] border border-xbox-borde bg-[#0C1811]/70 p-3">
            <dt class="flex items-center gap-1.5 text-[10px] text-apagado">
              <Users aria-hidden class="size-3.5 text-riesgo-critico" /> Dotación dentro
            </dt>
            <dd class="tabular mt-1.5 text-2xl font-semibold text-texto">
              {{ formatearEntero(resultado.trabajadoresAfectados) }}
              <span class="ml-1 text-xs font-normal text-apagado">/ {{ resultado.trabajadoresTotales }}</span>
            </dd>
          </div>
        </dl>

        <Boton
          variante="secundario"
          tamano="sm"
          :disabled="origenId === 'caldera' && radio === RADIO_INICIAL"
          @click="actualizar('caldera', RADIO_INICIAL)"
        >
          <RotateCcw aria-hidden class="size-3.5" />
          Reiniciar escenario
        </Boton>
        <p class="text-[10px] leading-relaxed text-apagado">
          Modelo geométrico demostrativo, no un cálculo normativo de explosión. La dotación se reparte localmente por
          pesos de estación; no representa ubicaciones personales en tiempo real.
        </p>
      </div>

      <figure class="min-w-0 bg-[#050B07]/45">
        <VisorRadioPeligro :origen="origen" :radio="radio" :puestos="resultado.puestos" />
        <figcaption class="flex flex-wrap items-center justify-between gap-2 border-t border-xbox-borde px-4 py-2.5 text-[10px] text-apagado">
          <span class="inline-flex items-center gap-1.5">
            <RadioTower aria-hidden class="size-3.5 text-riesgo-acento" />
            Arrastra para orbitar · rueda para acercar
          </span>
          <span class="inline-flex items-center gap-2">
            <span class="inline-flex items-center gap-1"><i aria-hidden class="size-2 rounded-full bg-riesgo-critico" /> Dentro</span>
            <span class="inline-flex items-center gap-1"><i aria-hidden class="size-2 rounded-full bg-riesgo-info" /> Fuera</span>
          </span>
        </figcaption>
      </figure>
    </div>

    <div class="border-t border-xbox-borde p-4">
      <p class="sr-only" role="status" aria-live="polite">
        Radio {{ radio }} metros desde {{ origen.nombre }}: {{ resultado.puestosAfectados }} puestos y
        {{ resultado.trabajadoresAfectados }} trabajadores dentro del área.
      </p>
      <ul class="grid gap-2 sm:grid-cols-2 2xl:grid-cols-4" aria-label="Estaciones y distancia al origen">
        <li
          v-for="puesto in resultado.puestos"
          :key="puesto.id"
          class="rounded-[8px] border px-3 py-2 text-xs"
          :class="puesto.afectado ? 'border-riesgo-critico/45 bg-riesgo-critico/8' : 'border-xbox-borde bg-[#0C1811]/55'"
        >
          <div class="flex items-start justify-between gap-2">
            <p class="font-semibold text-texto">{{ puesto.nombre }}</p>
            <span class="shrink-0 text-[9px] font-bold uppercase" :class="puesto.afectado ? 'text-riesgo-critico' : 'text-riesgo-seguro'">
              {{ puesto.afectado ? 'Dentro' : 'Fuera' }}
            </span>
          </div>
          <p class="tabular mt-1 text-[10px] text-tenue">
            {{ puesto.distancia.toFixed(1).replace('.', ',') }} m · {{ puesto.puestos }} puestos · {{ puesto.trabajadores }} personas
          </p>
        </li>
      </ul>
    </div>
  </Tarjeta>
</template>
