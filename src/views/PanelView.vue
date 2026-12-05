<script setup lang="ts">
import { computed, ref } from 'vue'
import {
  Activity,
  ArrowRight,
  Box,
  CalendarRange,
  ChartLine,
  CheckCircle2,
  ClipboardCheck,
  Database,
  FileWarning,
  FlaskConical,
  LayoutGrid,
  Network,
  Radar,
  Scale,
  ShieldAlert,
  Siren,
  Users,
} from '@lucide/vue'
import { useSisgesstStore } from '@/stores/useSisgesstStore'
import EncabezadoPagina from '@/components/ui/EncabezadoPagina.vue'
import TactileWaterButton from '@/components/ui/TactileWaterButton.vue'
import TarjetaKpiTactico from '@/components/ui/TarjetaKpiTactico.vue'
import Tarjeta from '@/components/ui/Tarjeta.vue'
import EncabezadoTarjeta from '@/components/ui/EncabezadoTarjeta.vue'
import BarraProgreso from '@/components/ui/BarraProgreso.vue'
import Insignia from '@/components/ui/Insignia.vue'
import Aviso from '@/components/ui/Aviso.vue'
import EstadoVacio from '@/components/ui/EstadoVacio.vue'
import RadarPhva from '@/components/ui/RadarPhva.vue'
import InsigniasEstado from '@/components/InsigniasEstado.vue'
import BentoTelemetriaSst from '@/components/dashboard/BentoTelemetriaSst.vue'
import SimuladorRadioPeligro3D from '@/features/simulador/SimuladorRadioPeligro3D.vue'
import {
  calcularIndicadores,
  calcularPuntajePhva,
  clasificarSemaforo,
  resumirCronograma,
  resumirRequisitos,
} from '@/lib/calculos'
import {
  contarRiesgosPorNivel,
  filasCronogramaDeEmpresa,
  peligrosDeEmpresa,
  registrosDeEmpresa,
  requisitosDeEmpresaDetalle,
  valorarPeligros,
} from '@/lib/consultas'
import { NOMBRE_CATEGORIA_PELIGRO } from '@/lib/normativa'
import { formatearEntero, formatearPorcentaje } from '@/lib/formato'
import type { NivelRiesgoId } from '@/lib/normativa'
import type { Tono } from '@/lib/tonos'

type VistaPanel = 'resumen' | 'simulador' | 'cumplimiento'

const store = useSisgesstStore()
const estado = computed(() => store.estado)
const empresa = computed(() => store.empresa)
const permisos = computed(() => store.permisos)
const nombreRol = computed(() => store.nombreRol)
const vistaActiva = ref<VistaPanel>('resumen')

const TONO_NIVEL: Record<NivelRiesgoId, Tono> = { I: 'critico', II: 'aviso', III: 'info', IV: 'seguro' }
const PUNTO_NIVEL: Record<NivelRiesgoId, string> = {
  I: 'bg-riesgo-critico',
  II: 'bg-riesgo-medio',
  III: 'bg-riesgo-info',
  IV: 'bg-riesgo-seguro',
}

const ICONO_ROL = { coordinador: Users, gerente: Scale, auditor: ClipboardCheck } as const

const datos = computed(() => {
  const actual = estado.value
  const empresaId = actual.empresaActivaId
  const requisitos = requisitosDeEmpresaDetalle(actual, empresaId)
  const resumenLegal = resumirRequisitos(requisitos.map((item) => item.pivote))
  const phva = calcularPuntajePhva(actual.evaluaciones, actual.estandares, empresaId)
  const semaforo = clasificarSemaforo(phva.puntaje)
  const peligros = peligrosDeEmpresa(actual, empresaId)
  const riesgos = contarRiesgosPorNivel(peligros)
  const valorados = valorarPeligros(actual, peligros)
    .sort((a, b) => b.nr - a.nr)
    .slice(0, 6)
  const cronograma = resumirCronograma(filasCronogramaDeEmpresa(actual, empresaId))
  const indicadores = calcularIndicadores(registrosDeEmpresa(actual, empresaId))
  return { requisitos, resumenLegal, phva, semaforo, peligros, riesgos, valorados, cronograma, indicadores }
})

const sinRutas = computed(() => estado.value.rol === 'auditor')
const comparativo = computed(() => estado.value.rol === 'gerente')

const accesos = computed(() => [
  { ruta: '/app/procesos', nombre: 'Explorador de procesos', icono: Network, habilitado: permisos.value.secciones.includes('procesos') },
  { ruta: '/app/gtc45', nombre: 'Laboratorio GTC-45', icono: FlaskConical, habilitado: permisos.value.secciones.includes('gtc45') },
  { ruta: '/app/indicadores', nombre: 'Indicadores SST', icono: ChartLine, habilitado: permisos.value.secciones.includes('indicadores') },
  { ruta: '/app/catalogos', nombre: 'Catálogos maestros', icono: Database, habilitado: permisos.value.secciones.includes('catalogos') },
])

function tonoSemaforo(): Tono {
  const id = datos.value.semaforo.id
  return id === 'aceptable' ? 'seguro' : id === 'moderado' ? 'aviso' : id === 'critico' ? 'critico' : 'neutro'
}

function tonoFase(puntaje: number | null): 'neutro' | 'seguro' | 'aviso' | 'critico' {
  if (puntaje === null) return 'neutro'
  return puntaje >= 85 ? 'seguro' : puntaje >= 60 ? 'aviso' : 'critico'
}
</script>

<template>
  <div class="space-y-6">
    <EstadoVacio
      v-if="!empresa"
      titulo="No hay empresa activa"
      descripcion="Los datos demo no incluyen empresas. Restaura los datos demo desde la barra superior."
    >
      <template #icono><Database aria-hidden class="size-5" /></template>
    </EstadoVacio>

    <template v-else>
      <EncabezadoPagina
        contexto="Panel de mando"
        :titulo="empresa.nombre"
        :descripcion="`${empresa.sector} · ${empresa.ciudad} · ${formatearEntero(empresa.trabajadores)} trabajadores`"
      >
        <template #insignias>
          <InsigniasEstado tipo="semaforo" :estado="datos.semaforo" />
          <Insignia tono="acento">
            <component :is="ICONO_ROL[estado.rol]" aria-hidden class="size-3" />
            {{ nombreRol }}
          </Insignia>
        </template>
        <template #acciones>
          <RouterLink to="/app/gemelo" class="boton-base boton-secundario boton-brillo h-9 px-3 text-xs">
            <Box aria-hidden class="size-3.5 text-riesgo-acento" />
            Gemelo Digital 3D
          </RouterLink>
          <RouterLink to="/app/autoevaluacion/informe" class="boton-base boton-secundario boton-brillo h-9 px-3 text-xs">
            <ClipboardCheck aria-hidden class="size-3.5 text-riesgo-seguro" />
            Ver informe
          </RouterLink>
          <TactileWaterButton
            v-if="permisos.editarCronograma"
            to="/app/cronograma"
            tono="esmeralda"
            class="h-9 px-3.5 text-xs"
          >
            <CalendarRange aria-hidden class="size-3.5" />
            Abrir cronograma
          </TactileWaterButton>
        </template>
      </EncabezadoPagina>

      <section aria-label="Indicadores principales" class="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <template v-if="estado.rol === 'gerente'">
          <TarjetaKpiTactico
            etiqueta="Cumplimiento PHVA"
            :valor="datos.phva.puntaje === null ? 'No evaluable' : formatearPorcentaje(datos.phva.puntaje)"
            :tono="tonoSemaforo()"
            :nota="`${datos.semaforo.etiqueta} · ${datos.phva.cumple} de ${datos.phva.evaluados} estándares`"
          >
            <template #icono><Radar aria-hidden class="size-4" /></template>
          </TarjetaKpiTactico>
          <TarjetaKpiTactico
            etiqueta="Ausentismo del mes"
            :valor="formatearPorcentaje(datos.indicadores.actual.ausentismo)"
            tono="info"
            :variacion="datos.indicadores.variacion.ausentismo"
            :mejor-si-sube="false"
            :nota="`${formatearEntero(datos.indicadores.actual.diasAusencia)} días de ausencia`"
          >
            <template #icono><Users aria-hidden class="size-4" /></template>
          </TarjetaKpiTactico>
          <TarjetaKpiTactico
            etiqueta="Índice de severidad"
            :valor="datos.indicadores.actual.severidad === null ? 'Sin datos' : datos.indicadores.actual.severidad.toFixed(2).replace('.', ',')"
            unidad="días / 240 000 h"
            tono="aviso"
            :variacion="datos.indicadores.variacion.severidad"
            :mejor-si-sube="false"
            :nota="`Acumulado: ${datos.indicadores.acumulado.severidad === null ? 'Sin datos' : datos.indicadores.acumulado.severidad.toFixed(2).replace('.', ',')}`"
          >
            <template #icono><Activity aria-hidden class="size-4" /></template>
          </TarjetaKpiTactico>
          <TarjetaKpiTactico
            etiqueta="Ejecución del cronograma"
            :valor="formatearPorcentaje(datos.cronograma.porcentajeEjecucion)"
            tono="acento"
            :nota="`${formatearEntero(datos.cronograma.porEstado.ejecutado)} de ${formatearEntero(datos.cronograma.programadas)} ejecutadas`"
          >
            <template #icono><CalendarRange aria-hidden class="size-4" /></template>
          </TarjetaKpiTactico>
        </template>

        <template v-else-if="estado.rol === 'auditor'">
          <TarjetaKpiTactico
            etiqueta="Cumplimiento legal"
            :valor="formatearPorcentaje(datos.resumenLegal.porcentaje)"
            tono="acento"
            :nota="`${datos.resumenLegal.cumple} de ${datos.resumenLegal.aplicables} aplicables`"
          >
            <template #icono><Scale aria-hidden class="size-4" /></template>
          </TarjetaKpiTactico>
          <TarjetaKpiTactico
            etiqueta="Requisitos no cumplidos"
            :valor="formatearEntero(datos.resumenLegal.noCumple)"
            unidad="requisitos"
            tono="critico"
            :nota="`${datos.resumenLegal.noAplica} excluidos por «No aplica»`"
          >
            <template #icono><FileWarning aria-hidden class="size-4" /></template>
          </TarjetaKpiTactico>
          <TarjetaKpiTactico
            etiqueta="Estándares con evidencia"
            :valor="`${datos.phva.cumple} / ${formatearEntero(datos.phva.evaluados)}`"
            tono="seguro"
            nota="Autoevaluación vigente"
          >
            <template #icono><CheckCircle2 aria-hidden class="size-4" /></template>
          </TarjetaKpiTactico>
          <TarjetaKpiTactico
            etiqueta="Estado del informe"
            :valor="datos.semaforo.etiqueta"
            :tono="tonoSemaforo()"
            nota="Listo para revisión e impresión"
          >
            <template #icono><ClipboardCheck aria-hidden class="size-4" /></template>
          </TarjetaKpiTactico>
        </template>

        <template v-else>
          <TarjetaKpiTactico
            etiqueta="Cumplimiento legal"
            :valor="formatearPorcentaje(datos.resumenLegal.porcentaje)"
            tono="acento"
            :nota="`${datos.resumenLegal.cumple} de ${datos.resumenLegal.aplicables} aplicables`"
          >
            <template #icono><Scale aria-hidden class="size-4" /></template>
          </TarjetaKpiTactico>
          <TarjetaKpiTactico
            etiqueta="Puntaje PHVA"
            :valor="datos.phva.puntaje === null ? 'No evaluable' : formatearPorcentaje(datos.phva.puntaje)"
            :tono="tonoSemaforo()"
            :nota="`${datos.semaforo.etiqueta} · pesos 25/60/5/10`"
          >
            <template #icono><Radar aria-hidden class="size-4" /></template>
          </TarjetaKpiTactico>
          <TarjetaKpiTactico
            etiqueta="Riesgos nivel I"
            :valor="formatearEntero(datos.riesgos.I)"
            unidad="peligros"
            tono="critico"
            :nota="`${formatearEntero(datos.riesgos.II)} en nivel II requieren corrección`"
          >
            <template #icono><Siren aria-hidden class="size-4" /></template>
          </TarjetaKpiTactico>
          <TarjetaKpiTactico
            etiqueta="Ejecución del cronograma"
            :valor="formatearPorcentaje(datos.cronograma.porcentajeEjecucion)"
            tono="info"
            :nota="`${formatearEntero(datos.cronograma.porEstado.atrasado)} celdas en atraso`"
          >
            <template #icono><CalendarRange aria-hidden class="size-4" /></template>
          </TarjetaKpiTactico>
        </template>
      </section>

      <!-- Navegación segmentada Hovira glass para evitar saturación visual -->
      <div class="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
        <div class="inline-flex flex-wrap items-center gap-1 rounded-xl border border-white/12 bg-emerald-950/25 p-1 backdrop-blur-md" role="tablist" aria-label="Vistas del panel de mando">
          <button
            type="button"
            role="tab"
            :aria-selected="vistaActiva === 'resumen'"
            class="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all"
            :class="
              vistaActiva === 'resumen'
                ? 'bg-[#102C1C] text-[#A3E635] shadow-[0_0_12px_rgba(163,230,53,0.18)]'
                : 'text-tenue hover:text-texto'
            "
            @click="vistaActiva = 'resumen'"
          >
            <LayoutGrid aria-hidden class="size-3.5" />
            Riesgos y PHVA
          </button>
          <button
            type="button"
            role="tab"
            :aria-selected="vistaActiva === 'simulador'"
            class="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all"
            :class="
              vistaActiva === 'simulador'
                ? 'bg-[#102C1C] text-[#2DD4BF] shadow-[0_0_12px_rgba(45,212,191,0.18)]'
                : 'text-tenue hover:text-texto'
            "
            @click="vistaActiva = 'simulador'"
          >
            <Siren aria-hidden class="size-3.5" />
            Simulador 3D de peligro
          </button>
          <button
            type="button"
            role="tab"
            :aria-selected="vistaActiva === 'cumplimiento'"
            class="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all"
            :class="
              vistaActiva === 'cumplimiento'
                ? 'bg-[#102C1C] text-[#F4FFF8] shadow-[0_0_12px_rgba(34,197,94,0.16)]'
                : 'text-tenue hover:text-texto'
            "
            @click="vistaActiva = 'cumplimiento'"
          >
            <ShieldAlert aria-hidden class="size-3.5" />
            Alertas y Matriz Legal
            <span
              v-if="datos.riesgos.I + datos.resumenLegal.noCumple > 0"
              class="rounded-full bg-riesgo-critico/20 px-1.5 py-0.5 font-mono text-[10px] text-riesgo-critico"
            >
              {{ datos.riesgos.I + datos.resumenLegal.noCumple }}
            </span>
          </button>
        </div>

        <p class="text-[11px] text-apagado">
          {{
            vistaActiva === 'resumen'
              ? 'Priorización GTC-45 y balance PHVA'
              : vistaActiva === 'simulador'
                ? 'Radio físico de afectación interactivo'
                : 'Alertas operativas, cumplimiento y accesos'
          }}
        </p>
      </div>

      <!-- Vista 1: Riesgos priorizados + Radar PHVA -->
      <div v-if="vistaActiva === 'resumen'" class="grid gap-4 xl:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
        <Tarjeta elevada class="flex min-w-0 flex-col">
          <EncabezadoTarjeta
            titulo="Riesgos priorizados de la empresa"
            descripcion="Ordenados por NR según la valoración GTC-45."
          >
            <template #accion>
              <RouterLink
                to="/app/gtc45"
                class="inline-flex items-center gap-1.5 rounded-[6px] px-2 py-1 text-[11px] font-semibold text-riesgo-acento transition-colors hover:bg-riesgo-acento/10"
              >
                <FlaskConical aria-hidden class="size-3.5" />
                Simular
              </RouterLink>
            </template>
          </EncabezadoTarjeta>

          <div v-if="datos.valorados.length === 0" class="p-4">
            <EstadoVacio
              titulo="Sin peligros identificados"
              descripcion="Esta empresa aún no tiene peligros valorados en la matriz GTC-45."
            >
              <template #icono><Siren aria-hidden class="size-5" /></template>
            </EstadoVacio>
          </div>
          <div v-else class="overflow-x-auto">
            <table class="tabla-tactica min-w-[42rem]">
              <caption class="sr-only">Peligros priorizados por nivel de riesgo</caption>
              <thead>
                <tr>
                  <th scope="col">Tarea</th>
                  <th scope="col">Peligro</th>
                  <th scope="col" class="text-right">NP</th>
                  <th scope="col" class="text-right">NR</th>
                  <th scope="col">Nivel</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="fila in datos.valorados" :key="fila.peligro.id">
                  <td class="max-w-[12rem] text-tenue">
                    <span class="line-clamp-2">{{ fila.tarea?.nombre ?? 'Tarea sin nombre' }}</span>
                  </td>
                  <td>
                    <p class="font-medium text-texto">{{ fila.peligro.descripcion }}</p>
                    <p class="mt-0.5 text-[10px] text-apagado">{{ NOMBRE_CATEGORIA_PELIGRO[fila.peligro.categoria] }}</p>
                  </td>
                  <td class="tabular text-right text-tenue">{{ fila.np }}</td>
                  <td class="tabular text-right font-semibold text-texto">{{ fila.nr }}</td>
                  <td><Insignia :tono="TONO_NIVEL[fila.nivelId]">Nivel {{ fila.nivelId }}</Insignia></td>
                </tr>
              </tbody>
            </table>
          </div>

          <div
            v-if="datos.valorados.length > 0"
            class="mt-auto flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-xbox-borde/25 px-4 py-2.5"
          >
            <p class="text-[10px] font-semibold uppercase tracking-[0.12em] text-apagado">Distribución</p>
            <span v-for="nivel in (['I', 'II', 'III', 'IV'] as const)" :key="nivel" class="flex items-center gap-1.5">
              <span aria-hidden class="size-1.5 rounded-full" :class="PUNTO_NIVEL[nivel]" />
              <span class="tabular text-[11px] font-semibold text-texto">{{ formatearEntero(datos.riesgos[nivel]) }}</span>
              <span class="text-[10px] text-apagado">Nivel {{ nivel }}</span>
            </span>
            <span class="ml-auto text-[10px] text-apagado">
              {{ formatearEntero(datos.peligros.length) }} peligros registrados
            </span>
          </div>
        </Tarjeta>

        <Tarjeta elevada>
          <EncabezadoTarjeta
            titulo="Radar del ciclo PHVA"
            descripcion="Avance ponderado por fase sobre estándares aplicables."
          >
            <template #accion><InsigniasEstado tipo="semaforo" :estado="datos.semaforo" /></template>
          </EncabezadoTarjeta>
          <div class="p-4">
            <div class="border-0 bg-transparent p-2">
              <RadarPhva :fases="datos.phva.porFase" />
            </div>
            <ul class="mt-4 grid grid-cols-2 gap-3">
              <li
                v-for="fase in datos.phva.porFase"
                :key="fase.fase"
                class="border-0 bg-transparent px-1 py-1.5"
              >
                <BarraProgreso :etiqueta="fase.nombre" :valor="fase.puntaje" :tono="tonoFase(fase.puntaje)" />
                <p class="mt-1 text-[9px] leading-relaxed text-apagado">
                  {{ fase.cumplidos }}/{{ fase.estandares }} · peso {{ fase.pesoReferencia }} %
                </p>
              </li>
            </ul>
            <RouterLink
              to="/app/autoevaluacion"
              class="mt-4 inline-flex items-center gap-1.5 rounded-[6px] px-1 py-1 text-[11px] font-semibold text-riesgo-acento transition-colors hover:text-[#9FFCF1]"
            >
              Editar autoevaluación
              <ArrowRight aria-hidden class="size-3" />
            </RouterLink>
          </div>
        </Tarjeta>

        <BentoTelemetriaSst class="xl:col-span-2" />
      </div>

      <!-- Vista 2: Simulador 3D de peligro físico -->
      <div v-else-if="vistaActiva === 'simulador'">
        <SimuladorRadioPeligro3D :empresa-id="empresa.id" :trabajadores="empresa.trabajadores" />
      </div>

      <!-- Vista 3: Alertas operativas, Matriz legal y Accesos rápidos -->
      <div v-else class="grid items-start gap-4 lg:grid-cols-3">
        <Tarjeta>
          <EncabezadoTarjeta titulo="Alertas operativas" />
          <div class="space-y-3 p-4">
            <Aviso v-if="datos.riesgos.I > 0" tono="critico" :titulo="`${datos.riesgos.I} peligros en nivel I`">
              No iniciar las actividades asociadas hasta controlar el riesgo.
            </Aviso>
            <Aviso v-else tono="seguro" titulo="Sin riesgos nivel I">
              Ningún peligro alcanza el umbral crítico.
            </Aviso>
            <Aviso
              v-if="datos.resumenLegal.noCumple > 0"
              tono="aviso"
              :titulo="`${datos.resumenLegal.noCumple} requisitos legales sin cumplir`"
            >
              Revisa la matriz legal en el explorador de procesos.
            </Aviso>
            <Aviso v-else tono="seguro" titulo="Matriz legal al día">
              No hay requisitos aplicables marcados como «No cumple».
            </Aviso>
            <Aviso
              v-if="datos.cronograma.porEstado.atrasado > 0"
              tono="aviso"
              :titulo="`${datos.cronograma.porEstado.atrasado} celdas del cronograma en atraso`"
            >
              Atraso del {{ formatearPorcentaje(datos.cronograma.porcentajeAtraso) }} sobre lo programado.
            </Aviso>
            <Aviso v-else tono="seguro" titulo="Cronograma sin atrasos">
              Todas las celdas programadas están ejecutadas o planeadas.
            </Aviso>
          </div>
        </Tarjeta>

        <Tarjeta>
          <EncabezadoTarjeta
            titulo="Matriz legal"
            :descripcion="`${datos.requisitos.length} requisitos asociados a la empresa.`"
          />
          <div class="space-y-3 p-4">
            <div class="flex items-baseline justify-between">
              <p class="text-xs text-tenue">Cumplimiento</p>
              <p class="tabular text-xl font-semibold text-texto">{{ formatearPorcentaje(datos.resumenLegal.porcentaje) }}</p>
            </div>
            <BarraProgreso
              etiqueta="Requisitos cumplidos"
              :valor="datos.resumenLegal.porcentaje"
              tono="acento"
              :mostrar-valor="false"
            />
            <dl class="grid grid-cols-3 gap-2 text-center">
              <div class="border-0 bg-transparent px-2 py-2">
                <dt class="text-[10px] uppercase tracking-wide text-apagado">Cumple</dt>
                <dd class="tabular mt-0.5 text-base font-semibold text-riesgo-seguro">{{ datos.resumenLegal.cumple }}</dd>
              </div>
              <div class="border-0 bg-transparent px-2 py-2">
                <dt class="text-[10px] uppercase tracking-wide text-apagado">No cumple</dt>
                <dd class="tabular mt-0.5 text-base font-semibold text-riesgo-critico">{{ datos.resumenLegal.noCumple }}</dd>
              </div>
              <div class="border-0 bg-transparent px-2 py-2">
                <dt class="text-[10px] uppercase tracking-wide text-apagado">No aplica</dt>
                <dd class="tabular mt-0.5 text-base font-semibold text-tenue">{{ datos.resumenLegal.noAplica }}</dd>
              </div>
            </dl>
            <RouterLink
              to="/app/procesos"
              class="inline-flex items-center gap-1.5 text-[11px] font-semibold text-riesgo-acento transition-colors hover:text-[#9FFCF1]"
            >
              Revisar requisitos
              <ArrowRight aria-hidden class="size-3" />
            </RouterLink>
          </div>
        </Tarjeta>

        <Tarjeta>
          <EncabezadoTarjeta titulo="Accesos rápidos" descripcion="Rutas habilitadas para el rol activo." />
          <ul class="divide-y divide-xbox-borde/25">
            <li v-for="item in accesos" :key="item.ruta">
              <RouterLink
                v-if="item.habilitado"
                :to="item.ruta"
                class="group flex items-center justify-between gap-2 px-4 py-2.5 text-xs text-tenue transition-colors hover:bg-[#16241C]/40 hover:text-texto"
              >
                <span class="flex items-center gap-2">
                  <component :is="item.icono" aria-hidden class="size-3.5 text-apagado transition-colors group-hover:text-riesgo-acento" />
                  {{ item.nombre }}
                </span>
                <ArrowRight aria-hidden class="size-3 transition-transform group-hover:translate-x-0.5" />
              </RouterLink>
              <span v-else class="flex items-center justify-between gap-2 px-4 py-2.5 text-xs text-apagado">
                <span class="flex items-center gap-2">
                  <component :is="item.icono" aria-hidden class="size-3.5" />
                  {{ item.nombre }}
                </span>
                <span class="text-[10px]">No disponible</span>
              </span>
            </li>
          </ul>
          <p v-if="sinRutas || comparativo" class="border-t border-xbox-borde/25 px-4 py-2.5 text-[10px] leading-relaxed text-apagado">
            {{
              comparativo
                ? 'El Gerente de Planta edita solo el cronograma anual.'
                : 'El Auditor ARL consulta en modo solo lectura.'
            }}
          </p>
        </Tarjeta>
      </div>
    </template>
  </div>
</template>
