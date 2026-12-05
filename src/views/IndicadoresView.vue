<script setup lang="ts">
import { computed, ref } from 'vue'
import {
  Activity,
  ArrowRight,
  CalendarRange,
  ChartLine,
  ClipboardCheck,
  Gauge,
  Info,
  TrendingDown,
  Users,
} from '@lucide/vue'
import { useSisgesstStore } from '@/stores/useSisgesstStore'
import EncabezadoPagina from '@/components/ui/EncabezadoPagina.vue'
import Tarjeta from '@/components/ui/Tarjeta.vue'
import EncabezadoTarjeta from '@/components/ui/EncabezadoTarjeta.vue'
import TarjetaKpiTactico from '@/components/ui/TarjetaKpiTactico.vue'
import Insignia from '@/components/ui/Insignia.vue'
import Aviso from '@/components/ui/Aviso.vue'
import EstadoVacio from '@/components/ui/EstadoVacio.vue'
import TactileWaterButton from '@/components/ui/TactileWaterButton.vue'
import BentoTelemetriaSst from '@/components/dashboard/BentoTelemetriaSst.vue'
import GraficasIndicadores from '@/features/indicadores/GraficasIndicadores.vue'
import { calcularIndicadores, calcularPuntajePhva, clasificarSemaforo } from '@/lib/calculos'
import { registrosDeEmpresa } from '@/lib/consultas'
import { FACTOR_INDICADORES } from '@/lib/normativa'
import { formatearEntero, formatearNumero, formatearPorcentaje } from '@/lib/formato'

type Periodo = '12' | '6' | 'anual'

const PERIODOS: readonly { id: Periodo; etiqueta: string }[] = [
  { id: '12', etiqueta: 'Últimos 12 meses' },
  { id: '6', etiqueta: 'Últimos 6 meses' },
  { id: 'anual', etiqueta: 'Año actual' },
]

const store = useSisgesstStore()
const estado = computed(() => store.estado)
const empresa = computed(() => store.empresa)
const periodo = ref<Periodo>('12')

const registros = computed(() => (empresa.value ? registrosDeEmpresa(estado.value, empresa.value.id) : []))

const datos = computed(() => {
  const completo = calcularIndicadores(registros.value)
  const anioActual = new Date().getFullYear()
  const registrosPeriodo = (() => {
    if (periodo.value === '6') {
      const meses = new Set(completo.serie.slice(-6).map((punto) => punto.mes))
      return registros.value.filter((registro) => meses.has(registro.mes))
    }
    if (periodo.value === 'anual') {
      const delAnio = registros.value.filter((registro) => registro.anio === anioActual)
      return delAnio.length > 0 ? delAnio : registros.value
    }
    return registros.value
  })()
  const resumen = calcularIndicadores(registrosPeriodo)
  const phva = calcularPuntajePhva(estado.value.evaluaciones, estado.value.estandares, estado.value.empresaActivaId)
  return { completo, resumen, phva, semaforo: clasificarSemaforo(phva.puntaje) }
})

const resumen = computed(() => datos.value.resumen)
const phva = computed(() => datos.value.phva)
const semaforo = computed(() => datos.value.semaforo)
const mesesVisibles = computed(() => resumen.value.serie.length)
const anio = computed(() => registros.value[0]?.anio ?? '—')
const tonoSemaforo = computed(() =>
  semaforo.value.id === 'aceptable' ? 'seguro' : semaforo.value.id === 'moderado' ? 'aviso' : 'critico',
)
</script>

<template>
  <div class="space-y-5">
    <EstadoVacio
      v-if="!empresa"
      titulo="No hay empresa activa"
      descripcion="Restaura los datos demo para recuperar los indicadores de la demostración."
    >
      <template #icono><ChartLine aria-hidden class="size-5" /></template>
    </EstadoVacio>

    <div v-else-if="registros.length === 0" class="space-y-5">
      <EncabezadoPagina
        contexto="Indicadores SST · evidencia"
        titulo="Panel de indicadores"
        descripcion="Frecuencia, severidad, ausentismo y cumplimiento PHVA de la empresa activa."
      />
      <EstadoVacio
        titulo="Sin registros mensuales"
        descripcion="La empresa activa no tiene registros de accidentalidad ni ausentismo. No se muestran valores NaN ni divisiones inválidas."
      >
        <template #icono><CalendarRange aria-hidden class="size-5" /></template>
      </EstadoVacio>
    </div>

    <template v-else>
      <EncabezadoPagina
        contexto="Indicadores SST · evidencia"
        titulo="Panel de indicadores"
        :descripcion="`Serie mensual de ${empresa.nombre}. Los índices usan un factor de ${formatearEntero(FACTOR_INDICADORES)} horas-hombre y los periodos sin denominador muestran «Sin datos».`"
      >
        <template #insignias>
          <Insignia tono="acento">{{ mesesVisibles }} meses visibles</Insignia>
          <Insignia :tono="tonoSemaforo">
            Cumplimiento PHVA: {{ phva.puntaje === null ? 'No evaluable' : formatearPorcentaje(phva.puntaje) }}
          </Insignia>
          <Insignia tono="neutro">Año {{ anio }}</Insignia>
        </template>
        <template #acciones>
          <TactileWaterButton
            to="/app/autoevaluacion"
            tono="esmeralda"
            class="h-9 px-3.5 text-xs"
          >
            <ClipboardCheck aria-hidden class="size-3.5" />
            Autoevaluación PHVA
          </TactileWaterButton>
        </template>
      </EncabezadoPagina>

      <div class="flex flex-wrap items-center justify-between gap-3">
        <div
          role="group"
          aria-label="Periodo de análisis"
          class="flex flex-wrap gap-1 rounded-xl border border-white/12 bg-emerald-950/25 p-1 backdrop-blur-md"
        >
          <button
            v-for="opcion in PERIODOS"
            :key="opcion.id"
            type="button"
            :aria-pressed="periodo === opcion.id"
            class="rounded-[7px] px-3 py-1.5 text-[11px] font-semibold transition-colors"
            :class="
              periodo === opcion.id
                ? 'bg-riesgo-acento/14 text-riesgo-acento shadow-[inset_0_0_0_1px_rgba(45,212,191,0.35)]'
                : 'text-tenue hover:bg-xbox-panel hover:text-texto'
            "
            @click="periodo = opcion.id"
          >
            {{ opcion.etiqueta }}
          </button>
        </div>
        <p class="flex items-center gap-1.5 text-[10px] text-apagado">
          <Info aria-hidden class="size-3" />
          Los comparativos usan el mes anterior del mismo rango.
        </p>
      </div>

      <section aria-label="Indicadores principales" class="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <TarjetaKpiTactico
          etiqueta="Índice de frecuencia"
          :valor="resumen.actual.frecuencia === null ? 'Sin datos' : formatearNumero(resumen.actual.frecuencia, 2)"
          :unidad="`por ${formatearEntero(FACTOR_INDICADORES)} h`"
          tono="acento"
          :variacion="resumen.variacion.frecuencia"
          :mejor-si-sube="false"
          :nota="`${formatearEntero(resumen.actual.accidentes)} accidentes · ${formatearEntero(resumen.actual.horasHombre)} horas-hombre`"
        >
          <template #icono><Activity aria-hidden class="size-4" /></template>
        </TarjetaKpiTactico>
        <TarjetaKpiTactico
          etiqueta="Índice de severidad"
          :valor="resumen.actual.severidad === null ? 'Sin datos' : formatearNumero(resumen.actual.severidad, 2)"
          unidad="días perdidos"
          tono="aviso"
          :variacion="resumen.variacion.severidad"
          :mejor-si-sube="false"
          :nota="`${formatearEntero(resumen.actual.diasPerdidos)} días perdidos en el periodo`"
        >
          <template #icono><TrendingDown aria-hidden class="size-4" /></template>
        </TarjetaKpiTactico>
        <TarjetaKpiTactico
          etiqueta="Ausentismo"
          :valor="formatearPorcentaje(resumen.actual.ausentismo)"
          tono="info"
          :variacion="resumen.variacion.ausentismo"
          :mejor-si-sube="false"
          :nota="`${formatearEntero(resumen.actual.diasAusencia)} días de ausencia de ${formatearEntero(resumen.actual.diasProgramados)} programados`"
        >
          <template #icono><Users aria-hidden class="size-4" /></template>
        </TarjetaKpiTactico>
        <TarjetaKpiTactico
          etiqueta="Cumplimiento PHVA"
          :valor="phva.puntaje === null ? 'No evaluable' : formatearPorcentaje(phva.puntaje)"
          :tono="tonoSemaforo"
          :nota="`${semaforo.etiqueta} · ${phva.cumple} de ${phva.evaluados} estándares`"
        >
          <template #icono><Gauge aria-hidden class="size-4" /></template>
        </TarjetaKpiTactico>
      </section>

      <BentoTelemetriaSst />

      <Tarjeta elevada>
        <EncabezadoTarjeta
          titulo="Evolución mensual"
          descripcion="Gráficas SVG nativas con los mismos datos de la tabla equivalente."
        >
          <template #accion>
            <RouterLink
              to="/app/autoevaluacion"
              class="inline-flex items-center gap-1.5 rounded-[6px] px-2 py-1 text-[11px] font-semibold text-riesgo-acento transition-colors hover:bg-riesgo-acento/10"
            >
              Ir a la autoevaluación
              <ArrowRight aria-hidden class="size-3" />
            </RouterLink>
          </template>
        </EncabezadoTarjeta>
        <div class="p-4">
          <GraficasIndicadores :serie="resumen.serie" :maximo="mesesVisibles" />
        </div>

        <div class="border-t border-xbox-borde">
          <div class="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5">
            <p class="text-[10px] font-semibold uppercase tracking-[0.12em] text-apagado">
              Tabla resumen del periodo visible
            </p>
            <p class="text-[10px] text-apagado">
              Acumulado: IF
              {{ resumen.acumulado.frecuencia === null ? 'Sin datos' : formatearNumero(resumen.acumulado.frecuencia, 2) }} ·
              IS
              {{ resumen.acumulado.severidad === null ? 'Sin datos' : formatearNumero(resumen.acumulado.severidad, 2) }} ·
              Ausentismo {{ formatearPorcentaje(resumen.acumulado.ausentismo) }}
            </p>
          </div>
          <div class="overflow-x-auto">
            <table class="tabla-tactica min-w-[34rem]">
              <caption class="sr-only">
                Valores mensuales de frecuencia, severidad y ausentismo de {{ empresa.nombre }}
              </caption>
              <thead>
                <tr class="text-[10px] uppercase tracking-[0.12em] text-apagado">
                  <th scope="col">Mes</th>
                  <th scope="col" class="text-right">IF</th>
                  <th scope="col" class="text-right">IS</th>
                  <th scope="col" class="text-right">Ausentismo</th>
                  <th scope="col" class="text-right">Accidentes</th>
                  <th scope="col" class="text-right">Días perdidos</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="punto in resumen.serie" :key="punto.mes">
                  <th scope="row" class="text-left font-medium text-texto">{{ punto.etiqueta }}</th>
                  <td class="tabular text-right text-tenue">
                    {{ punto.frecuencia === null ? 'Sin datos' : formatearNumero(punto.frecuencia, 2) }}
                  </td>
                  <td class="tabular text-right text-tenue">
                    {{ punto.severidad === null ? 'Sin datos' : formatearNumero(punto.severidad, 2) }}
                  </td>
                  <td class="tabular text-right text-tenue">{{ formatearPorcentaje(punto.ausentismo) }}</td>
                  <td class="tabular text-right text-tenue">{{ formatearEntero(punto.accidentes) }}</td>
                  <td class="tabular text-right text-tenue">{{ formatearEntero(punto.diasPerdidos) }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </Tarjeta>

      <div class="grid gap-4 lg:grid-cols-2">
        <Tarjeta>
          <EncabezadoTarjeta titulo="Fórmulas y fuentes" />
          <dl class="space-y-2.5 p-4 text-[11px] leading-relaxed">
            <div>
              <dt class="font-semibold text-texto">Índice de frecuencia</dt>
              <dd class="mt-0.5 font-mono text-[10px] text-tenue">IF = (accidentes × 240 000) / horas-hombre</dd>
            </div>
            <div>
              <dt class="font-semibold text-texto">Índice de severidad</dt>
              <dd class="mt-0.5 font-mono text-[10px] text-tenue">IS = (días perdidos × 240 000) / horas-hombre</dd>
            </div>
            <div>
              <dt class="font-semibold text-texto">Ausentismo</dt>
              <dd class="mt-0.5 font-mono text-[10px] text-tenue">A = (días de ausencia / días programados) × 100</dd>
            </div>
            <div>
              <dt class="font-semibold text-texto">Cumplimiento PHVA</dt>
              <dd class="mt-0.5 text-tenue">
                Puntaje ponderado vigente de la autoevaluación de la Resolución 0312. Se actualiza al cambiar cualquier
                estándar.
              </dd>
            </div>
          </dl>
        </Tarjeta>

        <Tarjeta>
          <EncabezadoTarjeta titulo="Lectura del periodo" />
          <div class="space-y-2 p-4 text-[11px] leading-relaxed text-tenue">
            <p>
              El rango visible abarca <strong class="text-texto">{{ mesesVisibles }} meses</strong>. El acumulado suma
              los registros del rango y se usa para los comparativos de tendencia.
            </p>
            <Aviso v-if="resumen.variacion.frecuencia === null" tono="info" titulo="Comparativo no disponible">
              El periodo seleccionado no tiene dos meses con horas-hombre registradas. Los comparativos permanecen
              desactivados.
            </Aviso>
            <p v-else>
              La frecuencia varió {{ formatearNumero(resumen.variacion.frecuencia, 2) }} puntos y la severidad
              {{
                resumen.variacion.severidad === null
                  ? 'no tiene comparativo'
                  : `${formatearNumero(resumen.variacion.severidad, 2)} puntos`
              }}
              frente al mes anterior del rango.
            </p>
            <p class="rounded-[8px] border border-xbox-borde bg-xbox-abisal-2/60 px-3 py-2 text-[10px] text-apagado">
              Los valores se calculan en el navegador. Si las horas-hombre o los días programados son cero, el indicador
              muestra «Sin datos» en lugar de una división inválida.
            </p>
          </div>
        </Tarjeta>
      </div>
    </template>
  </div>
</template>
