<script setup lang="ts">
import { computed, ref } from 'vue'
import {
  CalendarRange,
  CheckCircle2,
  CircleSlash,
  Filter,
  LockKeyhole,
  RotateCcw,
  Save,
  Search,
  TriangleAlert,
  XCircle,
} from '@lucide/vue'
import { useSisgesstStore } from '@/stores/useSisgesstStore'
import EncabezadoPagina from '@/components/ui/EncabezadoPagina.vue'
import Tarjeta from '@/components/ui/Tarjeta.vue'
import EncabezadoTarjeta from '@/components/ui/EncabezadoTarjeta.vue'
import Aviso from '@/components/ui/Aviso.vue'
import EstadoVacio from '@/components/ui/EstadoVacio.vue'
import Boton from '@/components/ui/Boton.vue'
import Insignia from '@/components/ui/Insignia.vue'
import BarraProgreso from '@/components/ui/BarraProgreso.vue'
import { claseCampo, claseSelect } from '@/lib/estilos'
import { resumirCronograma, siguienteEstadoCelda } from '@/lib/calculos'
import { filasCronogramaDeEmpresa, procesosDeEmpresa } from '@/lib/consultas'
import { motivoSoloLectura } from '@/lib/permisos'
import { ETIQUETA_ESTADO_CELDA, MESES } from '@/lib/normativa'
import { formatearEntero, formatearPorcentaje, normalizar } from '@/lib/formato'
import type { EstadoCelda, FilaCronograma, Mes } from '@/data/types'
import type { Tono } from '@/lib/tonos'

const store = useSisgesstStore()
const estado = computed(() => store.estado)
const empresa = computed(() => store.empresa)
const permisos = computed(() => store.permisos)
const motivo = computed(() => motivoSoloLectura(estado.value.rol, 'el cronograma'))
const nombreRol = computed(() => store.nombreRol)

const SIMBOLO: Record<EstadoCelda, string> = { vacio: '·', planeado: 'P', ejecutado: '✓', atrasado: '!' }
const CLASE_CELDA: Record<EstadoCelda, string> = {
  vacio: 'celda-vacio',
  planeado: 'celda-planeado',
  ejecutado: 'celda-ejecutado',
  atrasado: 'celda-atrasado',
}

interface BorradorCronograma {
  empresaId: string
  filas: FilaCronograma[]
}

interface FiltroCronograma {
  empresaId: string
  busqueda: string
  procesoId: string
}

interface MensajeCronograma {
  empresaId: string
  tono: 'seguro' | 'aviso' | 'critico'
  texto: string
}

const borrador = ref<BorradorCronograma | null>(null)
const filtro = ref<FiltroCronograma>({
  empresaId: estado.value.empresaActivaId,
  busqueda: '',
  procesoId: 'todos',
})
const mensajeGuardado = ref<MensajeCronograma | null>(null)

const borradorActual = computed(() =>
  borrador.value?.empresaId === estado.value.empresaActivaId ? borrador.value.filas : null,
)
const filtroActual = computed<FiltroCronograma>(() =>
  filtro.value.empresaId === estado.value.empresaActivaId
    ? filtro.value
    : { empresaId: estado.value.empresaActivaId, busqueda: '', procesoId: 'todos' },
)
const mensaje = computed(() =>
  mensajeGuardado.value?.empresaId === estado.value.empresaActivaId ? mensajeGuardado.value : null,
)

const filasGuardadas = computed(() => (empresa.value ? filasCronogramaDeEmpresa(estado.value, empresa.value.id) : []))
const procesos = computed(() => (empresa.value ? procesosDeEmpresa(estado.value, empresa.value.id) : []))
const filas = computed(() => borradorActual.value ?? filasGuardadas.value)
const hayCambios = computed(() => borradorActual.value !== null && !sonIguales(borradorActual.value, filasGuardadas.value))

const filasFiltradas = computed(() => {
  const { busqueda, procesoId } = filtroActual.value
  const texto = normalizar(busqueda)
  return filas.value.filter((fila) => {
    if (procesoId !== 'todos' && fila.procesoId !== procesoId) return false
    if (!texto) return true
    return normalizar(fila.nombre).includes(texto)
  })
})

const resumen = computed(() => resumirCronograma(filasFiltradas.value))

const TONO_ESTADO: Record<EstadoCelda, Tono> = { vacio: 'neutro', planeado: 'info', ejecutado: 'seguro', atrasado: 'critico' }
const ICONO_ESTADO: Record<EstadoCelda, unknown> = {
  vacio: CircleSlash,
  planeado: CalendarRange,
  ejecutado: CheckCircle2,
  atrasado: TriangleAlert,
}
const TARJETAS_ESTADO: { id: EstadoCelda; etiqueta: string }[] = [
  { id: 'vacio', etiqueta: 'Vacío' },
  { id: 'planeado', etiqueta: 'Planeado' },
  { id: 'ejecutado', etiqueta: 'Ejecutado' },
  { id: 'atrasado', etiqueta: 'Atrasado' },
]

function sonIguales(a: readonly FilaCronograma[], b: readonly FilaCronograma[]): boolean {
  if (a.length !== b.length) return false
  const porId = new Map(b.map((fila) => [fila.id, fila]))
  for (const fila of a) {
    const otra = porId.get(fila.id)
    if (!otra) return false
    for (const mes of MESES) {
      if (fila.meses[mes.id] !== otra.meses[mes.id]) return false
    }
  }
  return true
}

function cambiarCelda(filaId: string, mes: Mes): void {
  if (!permisos.value.editarCronograma) {
    mensajeGuardado.value = {
      empresaId: estado.value.empresaActivaId,
      tono: 'critico',
      texto: `${motivo.value} La celda no cambió.`,
    }
    return
  }
  const base = borradorActual.value ?? filasGuardadas.value
  const siguiente = base.map((fila) => {
    if (fila.id !== filaId) return fila
    const nuevoEstado = siguienteEstadoCelda(fila.meses[mes])
    return { ...fila, meses: { ...fila.meses, [mes]: nuevoEstado } }
  })
  borrador.value = { empresaId: estado.value.empresaActivaId, filas: siguiente }
  mensajeGuardado.value = null
}

function guardar(): void {
  if (!borradorActual.value || !hayCambios.value) return
  store.despachar({ tipo: 'guardarCronograma', filas: borradorActual.value })
  borrador.value = null
  mensajeGuardado.value = {
    empresaId: estado.value.empresaActivaId,
    tono: 'seguro',
    texto: 'Cambios guardados en el almacenamiento local.',
  }
}

function descartar(): void {
  borrador.value = null
  mensajeGuardado.value = {
    empresaId: estado.value.empresaActivaId,
    tono: 'aviso',
    texto: 'Borrador descartado: las celdas volvieron al último estado guardado.',
  }
}

function actualizarBusqueda(evento: Event): void {
  filtro.value = { ...filtroActual.value, busqueda: (evento.target as HTMLInputElement).value }
}

function actualizarProceso(evento: Event): void {
  filtro.value = { ...filtroActual.value, procesoId: (evento.target as HTMLSelectElement).value }
}

function limpiarFiltros(): void {
  filtro.value = { ...filtroActual.value, busqueda: '', procesoId: 'todos' }
}

function porcentajeEstado(cantidad: number): number | null {
  return resumen.value.total === 0 ? null : (cantidad / resumen.value.total) * 100
}

function ejecutadosDe(fila: FilaCronograma): number {
  return MESES.filter((mes) => fila.meses[mes.id] === 'ejecutado').length
}

function programadosDe(fila: FilaCronograma): number {
  return MESES.filter((mes) => fila.meses[mes.id] !== 'vacio').length
}
</script>

<template>
  <div class="space-y-5">
    <EstadoVacio
      v-if="!empresa"
      titulo="No hay empresa activa"
      descripcion="Restaura los datos demo para recuperar el cronograma de la demostración."
    >
      <template #icono><CalendarRange aria-hidden class="size-5" /></template>
    </EstadoVacio>

    <template v-else>
      <EncabezadoPagina
        contexto="Cronograma anual · doce meses"
        titulo="Plan de trabajo del SG-SST"
        descripcion="Programa, ejecuta y detecta atrasos mes a mes. Los cambios se acumulan como borrador hasta que pulses «Guardar cambios»."
      >
        <template #insignias>
          <Insignia tono="neutro">{{ formatearEntero(filas.length) }} actividades</Insignia>
          <Insignia :tono="hayCambios ? 'aviso' : 'seguro'">
            {{ hayCambios ? 'Cambios sin guardar' : 'Sin cambios pendientes' }}
          </Insignia>
          <Insignia tono="acento">{{ nombreRol }}</Insignia>
        </template>
        <template #acciones>
          <Boton variante="secundario" tamano="sm" :disabled="!hayCambios" @click="descartar">
            <RotateCcw aria-hidden class="size-3.5" />
            Descartar
          </Boton>
          <Boton
            variante="primario"
            tamano="sm"
            :disabled="!hayCambios || !permisos.editarCronograma"
            :title="!permisos.editarCronograma ? motivo : undefined"
            @click="guardar"
          >
            <Save aria-hidden class="size-3.5" />
            Guardar cambios
          </Boton>
        </template>
      </EncabezadoPagina>

      <Aviso v-if="!permisos.editarCronograma" tono="aviso" titulo="Cronograma en solo lectura">
        {{ motivo }} Puedes consultar la matriz y su resumen, pero las celdas no cambian al pulsarlas.
      </Aviso>

      <div v-if="mensaje" role="status" aria-live="polite">
        <Aviso
          :tono="mensaje.tono"
          :titulo="mensaje.tono === 'seguro' ? 'Operación completada' : mensaje.tono === 'critico' ? 'Acción no permitida' : 'Borrador descartado'"
          :descartable="false"
        >
          {{ mensaje.texto }}
        </Aviso>
      </div>

      <div class="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        <Tarjeta v-for="item in TARJETAS_ESTADO" :key="item.id" class="px-3.5 py-3">
          <div class="flex items-center justify-between gap-2">
            <p class="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.1em] text-apagado">
              <component :is="ICONO_ESTADO[item.id]" aria-hidden class="size-3.5" />
              {{ item.etiqueta }}
            </p>
            <Insignia :tono="TONO_ESTADO[item.id]">{{ formatearPorcentaje(porcentajeEstado(resumen.porEstado[item.id])) }}</Insignia>
          </div>
          <p class="tabular mt-1.5 text-2xl font-semibold text-texto">{{ formatearEntero(resumen.porEstado[item.id]) }}</p>
          <p class="mt-0.5 text-[10px] text-apagado">celdas del borrador visible</p>
        </Tarjeta>

        <Tarjeta class="px-3.5 py-3 sm:col-span-2 xl:col-span-1">
          <p class="text-[10px] font-semibold uppercase tracking-[0.1em] text-apagado">Ejecución</p>
          <p class="tabular mt-1.5 text-2xl font-semibold text-texto">{{ formatearPorcentaje(resumen.porcentajeEjecucion) }}</p>
          <BarraProgreso
            class="mt-1.5"
            etiqueta="Avance sobre lo programado"
            :valor="resumen.porcentajeEjecucion"
            tono="acento"
            :mostrar-valor="false"
          />
          <p class="mt-0.5 text-[10px] text-apagado">
            Atraso: {{ formatearPorcentaje(resumen.porcentajeAtraso) }} de {{ formatearEntero(resumen.programadas) }} programadas
          </p>
        </Tarjeta>
      </div>

      <Tarjeta elevada>
        <EncabezadoTarjeta
          titulo="Matriz de programación"
          descripcion="Pulsa una celda para recorrer Vacío → Planeado → Ejecutado → Atrasado → Vacío."
        >
          <template #accion>
            <div class="flex items-center gap-2 text-[10px] text-apagado">
              <LockKeyhole aria-hidden class="size-3" />
              {{ permisos.editarCronograma ? 'Edición habilitada' : 'Solo lectura' }}
            </div>
          </template>
        </EncabezadoTarjeta>

        <div class="flex flex-wrap items-end gap-3 border-b border-xbox-borde px-4 py-3">
          <div class="min-w-[13rem] flex-1">
            <label for="buscar-cronograma" class="mb-1 block text-[10px] font-semibold uppercase tracking-wide text-apagado">
              Buscar actividad
            </label>
            <div class="relative">
              <Search aria-hidden class="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-apagado" />
              <input
                id="buscar-cronograma"
                type="search"
                :value="filtroActual.busqueda"
                placeholder="Proceso o actividad"
                :class="`${claseCampo} h-9 pl-8 text-xs`"
                @input="actualizarBusqueda"
              />
            </div>
          </div>
          <div class="w-56">
            <label for="filtro-proceso" class="mb-1 block text-[10px] font-semibold uppercase tracking-wide text-apagado">
              Proceso
            </label>
            <select
              id="filtro-proceso"
              :value="filtroActual.procesoId"
              :class="`${claseSelect} h-9 text-xs`"
              @change="actualizarProceso"
            >
              <option value="todos">Todos los procesos</option>
              <option v-for="proceso in procesos" :key="proceso.id" :value="proceso.id">{{ proceso.nombre }}</option>
            </select>
          </div>
          <Boton variante="fantasma" tamano="sm" @click="limpiarFiltros">
            <Filter aria-hidden class="size-3.5" />
            Limpiar
          </Boton>
          <p class="pb-2 text-[10px] text-apagado">{{ filasFiltradas.length }} de {{ filas.length }} filas</p>
        </div>

        <div v-if="filasFiltradas.length === 0" class="p-4">
          <EstadoVacio
            titulo="Sin actividades que coincidan"
            descripcion="Ajusta la búsqueda o el proceso seleccionado. Los estados guardados no se pierden al filtrar."
          >
            <template #icono><XCircle aria-hidden class="size-5" /></template>
            <template #accion>
              <Boton variante="secundario" tamano="sm" @click="limpiarFiltros">Ver todas las actividades</Boton>
            </template>
          </EstadoVacio>
        </div>

        <div v-else class="overflow-x-auto">
          <table class="tabla-tactica min-w-[54rem] border-collapse">
            <caption class="sr-only">
              Cronograma anual de {{ empresa.nombre }}: actividades y estados por mes
            </caption>
            <thead>
              <tr>
                <th scope="col" class="sticky left-0 z-10 min-w-[16rem] bg-xbox-pod text-left">Actividad</th>
                <th v-for="mes in MESES" :key="mes.id" scope="col" class="px-1 text-center">
                  <span class="hidden sm:inline">{{ mes.corto }}</span>
                  <span class="sm:hidden">{{ mes.corto.slice(0, 1) }}</span>
                </th>
                <th scope="col" class="px-3 text-right">Ejec.</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="fila in filasFiltradas" :key="fila.id">
                <th scope="row" class="sticky left-0 z-10 bg-xbox-pod text-left font-medium text-texto">
                  <span class="block max-w-[16rem] truncate" :title="fila.nombre">{{ fila.nombre }}</span>
                  <span class="mt-0.5 block max-w-[16rem] truncate font-mono text-[9px] font-normal text-apagado">
                    {{ fila.actividadId }}
                  </span>
                </th>
                <td v-for="mes in MESES" :key="mes.id" class="px-1 py-1.5 text-center">
                  <button
                    type="button"
                    :aria-label="`${fila.nombre}, ${mes.nombre}: ${ETIQUETA_ESTADO_CELDA[fila.meses[mes.id]]}. Pulsa para cambiar a ${ETIQUETA_ESTADO_CELDA[siguienteEstadoCelda(fila.meses[mes.id])]}.`"
                    :title="`${mes.nombre} · ${ETIQUETA_ESTADO_CELDA[fila.meses[mes.id]]}`"
                    class="celda-cronograma"
                    :class="[CLASE_CELDA[fila.meses[mes.id]], permisos.editarCronograma ? 'cursor-pointer' : 'cursor-not-allowed']"
                    @click="cambiarCelda(fila.id, mes.id)"
                  >
                    <span aria-hidden>{{ SIMBOLO[fila.meses[mes.id]] }}</span>
                  </button>
                </td>
                <td class="px-3 py-2 text-right">
                  <span class="tabular text-[11px] font-semibold text-texto">
                    {{ ejecutadosDe(fila) }}/{{ programadosDe(fila) }}
                  </span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <div class="flex flex-wrap items-center justify-between gap-3 border-t border-xbox-borde px-4 py-2.5">
          <div class="flex flex-wrap items-center gap-3 text-[10px] text-apagado">
            <span v-for="idEstado in (['vacio', 'planeado', 'ejecutado', 'atrasado'] as const)" :key="idEstado" class="inline-flex items-center gap-1.5">
              <span
                aria-hidden
                class="inline-flex size-5 items-center justify-center rounded-[4px] border text-[10px] font-bold"
                :class="CLASE_CELDA[idEstado]"
              >
                {{ SIMBOLO[idEstado] }}
              </span>
              {{ ETIQUETA_ESTADO_CELDA[idEstado] }}
            </span>
          </div>
          <p class="text-[10px] text-apagado">
            {{ hayCambios ? 'Hay cambios sin guardar en el borrador.' : 'El borrador coincide con lo guardado.' }}
          </p>
        </div>
      </Tarjeta>
    </template>
  </div>
</template>
