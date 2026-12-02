<script setup lang="ts">
import { computed } from 'vue'
import { ClipboardCheck, Radar } from '@lucide/vue'
import { useSisgesstStore } from '@/stores/useSisgesstStore'
import EncabezadoPagina from '@/components/ui/EncabezadoPagina.vue'
import Tarjeta from '@/components/ui/Tarjeta.vue'
import EncabezadoTarjeta from '@/components/ui/EncabezadoTarjeta.vue'
import Insignia from '@/components/ui/Insignia.vue'
import Aviso from '@/components/ui/Aviso.vue'
import EstadoVacio from '@/components/ui/EstadoVacio.vue'
import BarraProgreso from '@/components/ui/BarraProgreso.vue'
import InsigniasEstado from '@/components/InsigniasEstado.vue'
import AutoevaluacionRes0312 from '@/features/res0312/AutoevaluacionRes0312.vue'
import RadarPhva from '@/components/ui/RadarPhva.vue'
import { calcularPuntajePhva, clasificarSemaforo, redondear } from '@/lib/calculos'
import { motivoSoloLectura } from '@/lib/permisos'
import { UMBRAL_ACEPTABLE, UMBRAL_CRITICO } from '@/lib/normativa'
import { formatearEntero, formatearPorcentaje } from '@/lib/formato'
import type { Tono } from '@/lib/tonos'

const store = useSisgesstStore()
const estado = computed(() => store.estado)
const empresa = computed(() => store.empresa)
const permisos = computed(() => store.permisos)
const motivo = computed(() => motivoSoloLectura(estado.value.rol, 'los estándares mínimos'))
const nombreRol = computed(() => store.nombreRol)

const phva = computed(() => calcularPuntajePhva(estado.value.evaluaciones, estado.value.estandares, estado.value.empresaActivaId))
const semaforo = computed(() => clasificarSemaforo(phva.value.puntaje))
const sumaPesos = computed(() => redondear(estado.value.estandares.reduce((total, estandar) => total + estandar.peso, 0), 2))
const sinAplicables = computed(() => phva.value.pesoAplicable === 0)

const TONO_FASE: Record<string, Tono> = { planear: 'info', hacer: 'acento', verificar: 'aviso', actuar: 'seguro' }
const PUNTO_FASE = ['bg-riesgo-info', 'bg-riesgo-acento', 'bg-riesgo-medio', 'bg-riesgo-seguro']

function tonoFase(puntaje: number | null): 'neutro' | 'seguro' | 'aviso' | 'critico' {
  if (puntaje === null) return 'neutro'
  return puntaje >= 85 ? 'seguro' : puntaje >= 60 ? 'aviso' : 'critico'
}
</script>

<template>
  <div class="space-y-5">
    <EstadoVacio
      v-if="!empresa"
      titulo="No hay empresa activa"
      descripcion="Restaura los datos demo para recuperar la autoevaluación de la demostración."
    >
      <template #icono><Radar aria-hidden class="size-5" /></template>
    </EstadoVacio>

    <template v-else>
      <EncabezadoPagina
        contexto="Autoevaluación · Resolución 0312 de 2019"
        titulo="Estándares mínimos por ciclo PHVA"
        :descripcion="`Evalúa los ${formatearEntero(estado.estandares.length)} estándares de la empresa de 11 a 50 trabajadores. El peso aplicable suma ${formatearEntero(sumaPesos)} puntos entre las cuatro fases.`"
      >
        <template #insignias>
          <InsigniasEstado tipo="semaforo" :estado="semaforo" />
          <Insignia tono="neutro">{{ nombreRol }}</Insignia>
          <Insignia tono="acento">Pesos 25 / 60 / 5 / 10</Insignia>
        </template>
        <template #acciones>
          <RouterLink
            to="/app/autoevaluacion/informe"
            class="inline-flex h-9 items-center gap-2 rounded-[8px] bg-riesgo-acento px-3 text-xs font-bold text-[#04241f] transition-colors hover:bg-[#5EEAD4]"
          >
            <ClipboardCheck aria-hidden class="size-3.5" />
            Vista previa del informe
          </RouterLink>
        </template>
      </EncabezadoPagina>

      <Aviso v-if="!permisos.editarEstandares" tono="aviso" titulo="Autoevaluación en solo lectura">
        {{ motivo }} Puedes consultar el puntaje y abrir el informe, pero no modificar los estados.
      </Aviso>

      <div class="grid gap-4 xl:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <Tarjeta elevada>
          <EncabezadoTarjeta
            titulo="Puntaje global ponderado"
            descripcion="Pesos de los estándares en «Cumple» sobre el peso de los estándares aplicables."
          >
            <template #accion><InsigniasEstado tipo="semaforo" :estado="semaforo" /></template>
          </EncabezadoTarjeta>
          <div class="space-y-4 p-4">
            <Aviso v-if="sinAplicables" tono="info" titulo="No evaluable">
              Todos los estándares están marcados como «No aplica». No hay peso aplicable para calcular un puntaje ni un
              semáforo; el informe indicará que no existen estándares aplicables.
            </Aviso>

            <template v-else>
              <div class="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <p class="text-[10px] uppercase tracking-[0.14em] text-apagado">Puntaje vigente</p>
                  <p class="tabular mt-1 text-4xl font-semibold leading-none text-texto">
                    {{ phva.puntaje === null ? 'No evaluable' : formatearPorcentaje(phva.puntaje) }}
                  </p>
                </div>
                <div class="text-right text-[11px] leading-relaxed text-tenue">
                  <p>
                    <strong class="tabular text-texto">{{ phva.cumple }}</strong> cumplidos ·
                    <strong class="tabular text-texto">{{ phva.noCumple }}</strong> no cumplidos
                  </p>
                  <p>
                    <strong class="tabular text-texto">{{ phva.noAplica }}</strong> no aplican · peso aplicable
                    <strong class="tabular text-texto">{{ formatearEntero(phva.pesoAplicable) }}</strong>
                  </p>
                </div>
              </div>
              <div class="h-2.5 overflow-hidden rounded-full border border-xbox-borde bg-xbox-abisal-2">
                <div
                  class="h-full rounded-full transition-[width] duration-300"
                  :class="
                    semaforo.id === 'aceptable'
                      ? 'bg-riesgo-seguro'
                      : semaforo.id === 'moderado'
                        ? 'bg-riesgo-medio'
                        : 'bg-riesgo-critico'
                  "
                  :style="{ width: `${phva.puntaje ?? 0}%` }"
                />
              </div>
              <p class="text-[10px] leading-relaxed text-apagado">
                Umbrales: crítico por debajo de {{ UMBRAL_CRITICO }} %; moderadamente aceptable de {{ UMBRAL_CRITICO }} % a
                {{ UMBRAL_ACEPTABLE }} % inclusive; aceptable por encima de {{ UMBRAL_ACEPTABLE }} %.
              </p>
            </template>

            <div class="grid gap-2 sm:grid-cols-2">
              <div
                v-for="(fase, indice) in phva.porFase"
                :key="fase.fase"
                class="rounded-[9px] border border-xbox-borde bg-xbox-abisal-2/60 px-3 py-2.5"
              >
                <div class="flex items-center justify-between gap-2">
                  <p class="flex items-center gap-1.5 text-xs font-semibold text-texto">
                    <span aria-hidden class="size-2 rounded-full" :class="PUNTO_FASE[indice]" />
                    {{ fase.nombre }}
                  </p>
                  <Insignia :tono="TONO_FASE[fase.fase]">{{ fase.pesoReferencia }} %</Insignia>
                </div>
                <BarraProgreso
                  class="mt-2"
                  :etiqueta="`Avance de ${fase.nombre}`"
                  :valor="fase.puntaje"
                  :tono="tonoFase(fase.puntaje)"
                />
                <p class="mt-1 text-[10px] text-apagado">
                  {{ fase.cumplidos }}/{{ fase.estandares }} cumplidos · peso aplicable {{ fase.pesoAplicable }}
                </p>
              </div>
            </div>
          </div>
        </Tarjeta>

        <Tarjeta elevada>
          <EncabezadoTarjeta titulo="Radar del ciclo PHVA" descripcion="Avance parcial de cada fase sobre su peso aplicable." />
          <div class="p-4">
            <RadarPhva :fases="phva.porFase" />
            <table class="mt-3 w-full text-left text-[11px]">
              <caption class="sr-only">Avance por fase del ciclo PHVA</caption>
              <thead>
                <tr class="border-b border-xbox-borde text-[9px] uppercase tracking-[0.12em] text-apagado">
                  <th scope="col" class="py-1.5 font-semibold">Fase</th>
                  <th scope="col" class="py-1.5 text-right font-semibold">Peso</th>
                  <th scope="col" class="py-1.5 text-right font-semibold">Puntaje</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="fase in phva.porFase" :key="fase.fase" class="border-b border-xbox-borde/50 last:border-0">
                  <td class="py-1.5 text-tenue">{{ fase.nombre }}</td>
                  <td class="tabular py-1.5 text-right text-tenue">{{ fase.pesoReferencia }} %</td>
                  <td class="tabular py-1.5 text-right font-semibold text-texto">
                    {{ fase.puntaje === null ? 'No evaluable' : formatearPorcentaje(fase.puntaje) }}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </Tarjeta>
      </div>

      <AutoevaluacionRes0312
        :estado="estado"
        :permite-editar="permisos.editarEstandares"
        :motivo-solo-lectura="motivo"
      />
    </template>
  </div>
</template>
