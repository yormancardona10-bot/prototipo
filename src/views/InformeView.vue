<script setup lang="ts">
import { computed } from 'vue'
import { ArrowLeft, CalendarDays, ClipboardCheck, Printer, ShieldCheck } from '@lucide/vue'
import { useSisgesstStore } from '@/stores/useSisgesstStore'
import Boton from '@/components/ui/Boton.vue'
import EncabezadoPagina from '@/components/ui/EncabezadoPagina.vue'
import Insignia from '@/components/ui/Insignia.vue'
import InsigniasEstado from '@/components/InsigniasEstado.vue'
import { calcularPuntajePhva, clasificarSemaforo } from '@/lib/calculos'
import { FASES_PHVA } from '@/lib/normativa'
import { formatearEntero, formatearFecha, formatearPorcentaje } from '@/lib/formato'
import type { Estandar, EstadoEstandar } from '@/data/types'

const store = useSisgesstStore()
const estado = computed(() => store.estado)
const empresa = computed(() => store.empresa)
const phva = computed(() => calcularPuntajePhva(estado.value.evaluaciones, estado.value.estandares, estado.value.empresaActivaId))
const semaforo = computed(() => clasificarSemaforo(phva.value.puntaje))
const rolInfo = computed(() => store.rolInfo)
const fecha = formatearFecha()

const detalle = computed(() => {
  const porEstandar = new Map(
    estado.value.evaluaciones
      .filter((evaluacion) => evaluacion.empresaId === estado.value.empresaActivaId)
      .map((evaluacion) => [evaluacion.estandarId, evaluacion.estado]),
  )
  const agrupados: Record<EstadoEstandar, Estandar[]> = { cumple: [], 'no-cumple': [], 'no-aplica': [] }
  for (const estandar of estado.value.estandares) {
    const valor = porEstandar.get(estandar.id) ?? 'no-aplica'
    agrupados[valor].push(estandar)
  }
  return agrupados
})

function imprimir(): void {
  window.print()
}
</script>

<template>
  <div class="space-y-4">
    <div class="no-imprimir">
      <EncabezadoPagina
        contexto="Informe ejecutivo · impresión"
        titulo="Vista previa del informe"
        descripcion="Documento generado en el navegador con los datos vigentes de la autoevaluación. Al imprimir se ocultan la navegación y los controles."
      >
        <template #insignias>
          <InsigniasEstado tipo="semaforo" :estado="semaforo" />
          <Insignia tono="neutro">{{ estado.rol }}</Insignia>
        </template>
        <template #acciones>
          <RouterLink
            to="/app/autoevaluacion"
            class="inline-flex h-9 items-center gap-2 rounded-[8px] border border-xbox-borde-fuerte bg-xbox-abisal-2 px-3 text-xs font-semibold text-texto transition-colors hover:border-riesgo-acento/50"
          >
            <ArrowLeft aria-hidden class="size-3.5" />
            Volver a la autoevaluación
          </RouterLink>
          <Boton variante="primario" tamano="md" @click="imprimir">
            <Printer aria-hidden class="size-4" />
            Imprimir informe
          </Boton>
        </template>
      </EncabezadoPagina>
    </div>

    <p v-if="!empresa" class="text-sm text-tenue">No hay empresa activa para generar el informe.</p>

    <article v-else class="informe pod mx-auto w-full max-w-[52rem] overflow-hidden">
      <header class="border-b-2 border-riesgo-acento/40 px-6 py-5 sm:px-8">
        <div class="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p class="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-riesgo-acento">
              <ShieldCheck aria-hidden class="size-4" />
              SISGESST · Sistema de Gestión de Seguridad y Salud en el Trabajo
            </p>
            <h1 class="mt-2 text-2xl font-semibold tracking-tight text-texto">Informe ejecutivo de autoevaluación</h1>
            <p class="mt-1 text-xs text-tenue">
              Estándares mínimos · Resolución 0312 de 2019 · Empresa de 11 a 50 trabajadores
            </p>
          </div>
          <div class="text-right text-[11px] leading-relaxed text-tenue">
            <p class="flex items-center justify-end gap-1.5">
              <CalendarDays aria-hidden class="size-3.5" />
              {{ fecha }}
            </p>
            <p class="mt-1 font-mono text-[10px] text-apagado">Documento de demostración</p>
          </div>
        </div>
      </header>

      <section class="grid gap-4 border-b border-xbox-borde px-6 py-5 sm:grid-cols-2 sm:px-8">
        <div>
          <h2 class="etiqueta-seccion">Empresa evaluada</h2>
          <p class="mt-1.5 text-sm font-semibold text-texto">{{ empresa.nombre }}</p>
          <dl class="mt-2 grid gap-1 text-[11px] leading-relaxed text-tenue sm:grid-cols-2">
            <div>
              <dt class="font-semibold text-apagado">NIT</dt>
              <dd>{{ empresa.nit }}</dd>
            </div>
            <div>
              <dt class="font-semibold text-apagado">Ciudad</dt>
              <dd>{{ empresa.ciudad }}</dd>
            </div>
            <div>
              <dt class="font-semibold text-apagado">Sector</dt>
              <dd>{{ empresa.sector }}</dd>
            </div>
            <div>
              <dt class="font-semibold text-apagado">Trabajadores</dt>
              <dd>{{ formatearEntero(empresa.trabajadores) }}</dd>
            </div>
            <div class="sm:col-span-2">
              <dt class="font-semibold text-apagado">Responsable del SG-SST</dt>
              <dd>{{ empresa.responsableSst }}</dd>
            </div>
          </dl>
        </div>
        <div class="rounded-[10px] border border-xbox-borde bg-xbox-abisal-2/60 p-4">
          <h2 class="etiqueta-seccion">Resultado global</h2>
          <p class="tabular mt-2 text-3xl font-semibold leading-none text-texto">
            {{ phva.puntaje === null ? 'No evaluable' : formatearPorcentaje(phva.puntaje) }}
          </p>
          <p class="mt-2 text-xs font-semibold text-tenue">{{ semaforo.etiqueta }}</p>
          <p class="mt-1 text-[10px] leading-relaxed text-apagado">{{ semaforo.descripcion }}</p>
          <dl class="mt-3 grid grid-cols-3 gap-2 text-center text-[10px]">
            <div class="rounded-[6px] border border-xbox-borde bg-xbox-pod px-1.5 py-1.5">
              <dt class="text-apagado">Cumple</dt>
              <dd class="tabular mt-0.5 text-sm font-semibold text-riesgo-seguro">{{ phva.cumple }}</dd>
            </div>
            <div class="rounded-[6px] border border-xbox-borde bg-xbox-pod px-1.5 py-1.5">
              <dt class="text-apagado">No cumple</dt>
              <dd class="tabular mt-0.5 text-sm font-semibold text-riesgo-critico">{{ phva.noCumple }}</dd>
            </div>
            <div class="rounded-[6px] border border-xbox-borde bg-xbox-pod px-1.5 py-1.5">
              <dt class="text-apagado">No aplica</dt>
              <dd class="tabular mt-0.5 text-sm font-semibold text-tenue">{{ phva.noAplica }}</dd>
            </div>
          </dl>
        </div>
      </section>

      <section class="border-b border-xbox-borde px-6 py-5 sm:px-8">
        <h2 class="text-sm font-semibold text-texto">Desglose por fase del ciclo PHVA</h2>
        <p class="mt-0.5 text-[10px] text-apagado">
          Peso aplicable total: {{ formatearEntero(phva.pesoAplicable) }} puntos. Peso cumplido:
          {{ formatearEntero(phva.pesoCumple) }} puntos.
        </p>
        <div class="mt-3 overflow-x-auto">
          <table class="tabla-tactica min-w-[30rem] text-[11px]">
            <caption class="sr-only">Puntaje del informe por fase PHVA</caption>
            <thead>
              <tr>
                <th scope="col">Fase</th>
                <th scope="col" class="text-right">Peso ref.</th>
                <th scope="col" class="text-right">Peso aplicable</th>
                <th scope="col" class="text-right">Cumplidos</th>
                <th scope="col" class="text-right">No aplican</th>
                <th scope="col" class="text-right">Avance</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="fase in phva.porFase" :key="fase.fase">
                <td class="font-medium text-texto">{{ fase.nombre }}</td>
                <td class="tabular text-right text-tenue">{{ fase.pesoReferencia }} %</td>
                <td class="tabular text-right text-tenue">{{ fase.pesoAplicable }}</td>
                <td class="tabular text-right text-tenue">{{ fase.cumplidos }}/{{ fase.estandares }}</td>
                <td class="tabular text-right text-tenue">{{ fase.noAplica }}</td>
                <td class="tabular text-right font-semibold text-texto">
                  {{ fase.puntaje === null ? 'No evaluable' : formatearPorcentaje(fase.puntaje) }}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section class="border-b border-xbox-borde px-6 py-5 sm:px-8">
        <h2 class="text-sm font-semibold text-texto">Estándares no cumplidos</h2>
        <p
          v-if="detalle['no-cumple'].length === 0"
          class="mt-2 rounded-[8px] border border-riesgo-seguro/35 bg-riesgo-seguro/8 px-3 py-2 text-[11px] text-riesgo-seguro"
        >
          No hay estándares aplicables en estado «No cumple». El sistema supera el mínimo normativo en todos los
          estándares evaluados.
        </p>
        <ul v-else class="mt-2 divide-y divide-xbox-borde/60">
          <li
            v-for="estandar in detalle['no-cumple']"
            :key="estandar.id"
            class="flex flex-wrap items-start justify-between gap-2 py-2"
          >
            <div class="min-w-0">
              <p class="text-[11px] font-semibold text-texto">
                <span class="tabular mr-1.5 font-mono text-[10px] text-apagado">{{ estandar.codigo }}</span>
                {{ estandar.nombre }}
              </p>
              <p class="mt-0.5 text-[10px] leading-relaxed text-tenue">{{ estandar.descripcion }}</p>
              <p class="mt-0.5 font-mono text-[9px] text-apagado">{{ estandar.referencia }}</p>
            </div>
            <div class="flex shrink-0 items-center gap-2">
              <Insignia tono="neutro">{{ estandar.peso }} pts</Insignia>
              <Insignia tono="critico">No cumple</Insignia>
            </div>
          </li>
        </ul>
      </section>

      <section class="border-b border-xbox-borde px-6 py-5 sm:px-8">
        <h2 class="text-sm font-semibold text-texto">Estándares no aplicables</h2>
        <p v-if="detalle['no-aplica'].length === 0" class="mt-1.5 text-[11px] text-tenue">
          Todos los estándares son aplicables a la empresa.
        </p>
        <p v-else class="mt-1.5 text-[11px] leading-relaxed text-tenue">
          {{ formatearEntero(detalle['no-aplica'].length) }} estándares se excluyeron del cálculo:
          {{ detalle['no-aplica'].map((estandar) => estandar.codigo).join(', ') }}. Sus pesos no suman al numerador ni al
          denominador.
        </p>
      </section>

      <section class="px-6 py-5 sm:px-8">
        <h2 class="text-sm font-semibold text-texto">Desglose del ciclo</h2>
        <p class="mt-1 text-[11px] leading-relaxed text-tenue">
          {{ FASES_PHVA.map((fase) => `${fase.nombre} ${fase.peso} %`).join(' · ') }}. El puntaje se calcula con la suma
          de los pesos de los estándares en «Cumple» dividida entre la suma de los pesos aplicables, multiplicada por
          cien y redondeada a un decimal.
        </p>
        <div class="mt-4 grid gap-3 sm:grid-cols-2">
          <div class="rounded-[8px] border border-xbox-borde px-3 py-3">
            <p class="text-[10px] font-semibold uppercase tracking-wide text-apagado">Elaborado por</p>
            <p class="mt-2 text-[11px] font-medium text-texto">{{ empresa.responsableSst }}</p>
            <p class="text-[10px] text-tenue">Responsable del SG-SST</p>
            <div class="mt-6 border-t border-xbox-borde pt-1 text-[9px] text-apagado">Firma</div>
          </div>
          <div class="rounded-[8px] border border-xbox-borde px-3 py-3">
            <p class="text-[10px] font-semibold uppercase tracking-wide text-apagado">Revisado por</p>
            <p class="mt-2 text-[11px] font-medium text-texto">Representante legal</p>
            <p class="text-[10px] text-tenue">{{ empresa.nombre }}</p>
            <div class="mt-6 border-t border-xbox-borde pt-1 text-[9px] text-apagado">Firma</div>
          </div>
        </div>
      </section>

      <footer class="border-t border-xbox-borde bg-xbox-abisal-2/60 px-6 py-4 text-[9px] leading-relaxed text-apagado sm:px-8">
        <p class="flex items-center gap-1.5">
          <ClipboardCheck aria-hidden class="size-3" />
          Rol activo al generar el documento: {{ rolInfo?.nombre ?? estado.rol }}. Este informe se genera con datos
          simulados y no constituye una autoevaluación oficial ni reemplaza la verificación de un auditor acreditado.
        </p>
        <p class="mt-1">
          SISGESST · Prototipo frontend sin backend · Resolución 0312 de 2019 y GTC-45 · Documento impreso el {{ fecha }}.
        </p>
      </footer>
    </article>
  </div>
</template>
