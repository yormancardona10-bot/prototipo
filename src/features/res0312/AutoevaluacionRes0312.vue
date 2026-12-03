<script setup lang="ts">
import { computed, ref, useId } from 'vue'
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  CheckCircle2,
  CircleSlash,
  Filter,
  Search,
  ShieldQuestion,
  XCircle,
} from '@lucide/vue'
import {
  FlexRender,
  columnFilteringFeature,
  createFilteredRowModel,
  createSortedRowModel,
  globalFilteringFeature,
  rowSortingFeature,
  tableFeatures,
  useTable,
  type ColumnFiltersState,
  type SortingState,
  type Updater,
} from '@tanstack/vue-table'
import { useSisgesstStore } from '@/stores/useSisgesstStore'
import Boton from '@/components/ui/Boton.vue'
import EstadoVacio from '@/components/ui/EstadoVacio.vue'
import FichaNormativaPopover from '@/components/ui/FichaNormativaPopover.vue'
import Insignia from '@/components/ui/Insignia.vue'
import Tarjeta from '@/components/ui/Tarjeta.vue'
import EncabezadoTarjeta from '@/components/ui/EncabezadoTarjeta.vue'
import type { EstadoEstandar, Estandar, EvaluacionEstandar } from '@/data/types'
import { normalizar } from '@/lib/formato'
import { FASES_PHVA } from '@/lib/normativa'
import type { Tono } from '@/lib/tonos'

const props = defineProps<{
  estado: {
    empresaActivaId: string
    estandares: Estandar[]
    evaluaciones: EvaluacionEstandar[]
  }
  permiteEditar: boolean
  motivoSoloLectura: string
}>()

const store = useSisgesstStore()
const busqueda = ref('')
const orden = ref<SortingState>([])
const filtros = ref<ColumnFiltersState>([])
const idBusqueda = useId()
const idFiltro = useId()
const idCaption = useId()

const ESTADOS: readonly { id: EstadoEstandar; etiqueta: string; icono: unknown }[] = [
  { id: 'cumple', etiqueta: 'Cumple', icono: CheckCircle2 },
  { id: 'no-cumple', etiqueta: 'No cumple', icono: XCircle },
  { id: 'no-aplica', etiqueta: 'No aplica', icono: CircleSlash },
]

const ESTILO_ESTADO: Record<EstadoEstandar, string> = {
  cumple: 'border-riesgo-seguro/60 bg-riesgo-seguro/15 text-riesgo-seguro',
  'no-cumple': 'border-riesgo-critico/60 bg-riesgo-critico/15 text-riesgo-critico',
  'no-aplica': 'border-xbox-borde-fuerte bg-xbox-abisal-2 text-tenue',
}

const TONO_FASE: Record<string, Tono> = { planear: 'info', hacer: 'acento', verificar: 'aviso', actuar: 'seguro' }
const ORDEN_FASE = new Map(FASES_PHVA.map((fase, indice) => [fase.id, indice]))

interface FilaEstandar {
  estandar: Estandar
  evaluacion?: EvaluacionEstandar
  estadoActual: EstadoEstandar
}

const datos = computed<FilaEstandar[]>(() =>
  props.estado.estandares.map((estandar) => {
    const evaluacion = props.estado.evaluaciones.find(
      (item) => item.empresaId === props.estado.empresaActivaId && item.estandarId === estandar.id,
    )
    return { estandar, evaluacion, estadoActual: evaluacion?.estado ?? 'no-aplica' }
  }),
)

const features = tableFeatures({
  rowSortingFeature,
  sortedRowModel: createSortedRowModel(),
  columnFilteringFeature,
  globalFilteringFeature,
  filteredRowModel: createFilteredRowModel(),
})

const columnas = [
  {
    id: 'codigo',
    header: 'Código',
    accessorFn: (fila: FilaEstandar) => fila.estandar.codigo,
  },
  {
    id: 'estandar',
    header: 'Estándar mínimo',
    accessorFn: (fila: FilaEstandar) => `${fila.estandar.nombre} ${fila.estandar.descripcion}`,
  },
  {
    id: 'fase',
    header: 'Fase',
    accessorFn: (fila: FilaEstandar) => ORDEN_FASE.get(fila.estandar.fase) ?? 99,
  },
  {
    id: 'peso',
    header: 'Peso',
    accessorFn: (fila: FilaEstandar) => fila.estandar.peso,
  },
  {
    id: 'estado',
    header: 'Evaluación',
    accessorFn: (fila: FilaEstandar) => fila.estadoActual,
    filterFn: (fila: { getValue: (id: string) => unknown }, id: string, valor: unknown) =>
      !valor || valor === 'todos' || fila.getValue(id) === valor,
  },
]

const state = computed(() => ({
  sorting: orden.value,
  globalFilter: busqueda.value,
  columnFilters: filtros.value,
}))

const tabla = useTable({
  features,
  columns: columnas,
  data: datos,
  state,
  getRowId: (fila: FilaEstandar) => fila.estandar.id,
  globalFilterFn: (fila, _columna, valor) => {
    const texto = normalizar(String(valor))
    if (!texto) return true
    const { estandar } = fila.original
    const fase = FASES_PHVA.find((item) => item.id === estandar.fase)?.nombre ?? ''
    return normalizar(`${estandar.codigo} ${estandar.nombre} ${estandar.descripcion} ${fase}`).includes(texto)
  },
  onSortingChange: (siguiente: Updater<SortingState>) => {
    orden.value = typeof siguiente === 'function' ? siguiente(orden.value) : siguiente
  },
  onGlobalFilterChange: (siguiente: Updater<string>) => {
    busqueda.value = typeof siguiente === 'function' ? siguiente(busqueda.value) : siguiente
  },
  onColumnFiltersChange: (siguiente: Updater<ColumnFiltersState>) => {
    filtros.value = typeof siguiente === 'function' ? siguiente(filtros.value) : siguiente
  },
})

const filas = computed(() => tabla.getRowModel().rows)
const filtroEstado = computed(() => String(filtros.value.find((filtro) => filtro.id === 'estado')?.value ?? 'todos'))

function cambiarFiltroEstado(evento: Event): void {
  const valor = (evento.target as HTMLSelectElement).value
  filtros.value = valor === 'todos' ? [] : [{ id: 'estado', value: valor }]
}

function limpiar(): void {
  busqueda.value = ''
  filtros.value = []
}

function marcar(_estandar: Estandar, evaluacion: EvaluacionEstandar | undefined, estadoNuevo: EstadoEstandar): void {
  if (!evaluacion) return
  store.despachar({ tipo: 'marcarEstandar', evaluacionId: evaluacion.id, estado: estadoNuevo })
}

function nombreFase(fase: Estandar['fase']): string {
  return FASES_PHVA.find((item) => item.id === fase)?.nombre ?? fase
}
</script>

<template>
  <Tarjeta elevada class="min-w-0">
    <EncabezadoTarjeta
      titulo="Autoevaluación Resolución 0312 · tabla densa"
      descripcion="Busca, filtra y ordena los 21 estándares. Cada cambio se guarda en Pinia y recalcula el puntaje."
    >
      <template #accion>
        <Boton variante="fantasma" tamano="sm" @click="limpiar">
          <Filter aria-hidden class="size-3.5" />
          Limpiar filtros
        </Boton>
      </template>
    </EncabezadoTarjeta>

    <div class="flex flex-wrap items-end gap-3 border-b border-xbox-borde px-4 py-3">
      <div class="min-w-[14rem] flex-1">
        <label :for="idBusqueda" class="mb-1 block text-[10px] font-semibold uppercase tracking-wide text-apagado">
          Buscar estándar
        </label>
        <div class="relative">
          <Search aria-hidden class="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-apagado" />
          <input
            :id="idBusqueda"
            v-model="busqueda"
            type="search"
            placeholder="Código, nombre, descripción o fase"
            class="input-tactico h-9 pl-8 text-xs"
          />
        </div>
      </div>
      <div class="w-44">
        <label :for="idFiltro" class="mb-1 block text-[10px] font-semibold uppercase tracking-wide text-apagado">
          Estado
        </label>
        <select :id="idFiltro" :value="filtroEstado" class="select-tactico h-9 text-xs" @change="cambiarFiltroEstado">
          <option value="todos">Todos</option>
          <option value="cumple">Cumple</option>
          <option value="no-cumple">No cumple</option>
          <option value="no-aplica">No aplica</option>
        </select>
      </div>
      <p class="tabular pb-2 text-[10px] text-apagado">{{ filas.length }} de {{ datos.length }} estándares</p>
    </div>

    <div v-if="filas.length === 0" class="p-4">
      <EstadoVacio
        titulo="Sin estándares coincidentes"
        descripcion="Ajusta el texto o el filtro de estado para volver a ver la autoevaluación."
      >
        <template #icono><ShieldQuestion aria-hidden class="size-5" /></template>
        <template #accion>
          <Boton variante="secundario" tamano="sm" @click="limpiar">Limpiar filtros</Boton>
        </template>
      </EstadoVacio>
    </div>

    <div v-else role="region" :aria-labelledby="idCaption" tabindex="0" class="overflow-x-auto">
      <table class="tabla-tactica min-w-[68rem]">
        <caption :id="idCaption" class="sr-only">
          Estándares mínimos Resolución 0312 con filtros y orden por columnas
        </caption>
        <thead>
          <tr v-for="grupo in tabla.getHeaderGroups()" :key="grupo.id">
            <th
              v-for="header in grupo.headers"
              :key="header.id"
              scope="col"
              :aria-sort="
                header.column.getIsSorted() === 'asc'
                  ? 'ascending'
                  : header.column.getIsSorted() === 'desc'
                    ? 'descending'
                    : undefined
              "
            >
              <button
                v-if="header.column.getCanSort()"
                type="button"
                class="inline-flex min-h-6 items-center gap-1 rounded px-1 text-left uppercase tracking-[0.1em] hover:text-riesgo-acento"
                @click="header.column.getToggleSortingHandler()?.($event)"
              >
                <FlexRender :header="header" />
                <ArrowUp v-if="header.column.getIsSorted() === 'asc'" aria-hidden class="size-3 text-riesgo-acento" />
                <ArrowDown v-else-if="header.column.getIsSorted() === 'desc'" aria-hidden class="size-3 text-riesgo-acento" />
                <ArrowUpDown v-else aria-hidden class="size-3 opacity-55" />
              </button>
              <FlexRender v-else :header="header" />
            </th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="fila in filas"
            :key="fila.id"
            :class="fila.original.estadoActual === 'no-aplica' && 'opacity-75'"
          >
            <td class="align-top text-tenue">
              <span class="tabular font-mono text-[10px] text-riesgo-acento">
                {{ fila.original.estandar.codigo }}
              </span>
            </td>
            <td class="align-top text-tenue">
              <div class="max-w-[30rem]">
                <p class="font-semibold text-texto">{{ fila.original.estandar.nombre }}</p>
                <p class="mt-0.5 text-[10px] leading-relaxed text-tenue">{{ fila.original.estandar.descripcion }}</p>
                <div class="mt-1">
                  <FichaNormativaPopover
                    etiqueta-boton="Referencia normativa"
                    :titulo="`${fila.original.estandar.codigo} · ${fila.original.estandar.nombre}`"
                    :fuente="fila.original.estandar.referencia"
                  >
                    <p>{{ fila.original.estandar.descripcion }}</p>
                    <p class="text-apagado">
                      Estado actual: {{ fila.original.estadoActual }}. Peso de {{ fila.original.estandar.peso }} puntos.
                    </p>
                  </FichaNormativaPopover>
                </div>
              </div>
            </td>
            <td class="align-top text-tenue">
              <Insignia :tono="TONO_FASE[fila.original.estandar.fase]">
                {{ nombreFase(fila.original.estandar.fase) }}
              </Insignia>
            </td>
            <td class="align-top text-tenue">
              <span class="tabular font-semibold text-texto">{{ fila.original.estandar.peso }} pts</span>
            </td>
            <td class="align-top text-tenue">
              <div
                class="flex min-w-[15rem] flex-wrap gap-1"
                role="group"
                :aria-label="`Estado de ${fila.original.estandar.nombre}`"
              >
                <button
                  v-for="opcion in ESTADOS"
                  :key="opcion.id"
                  type="button"
                  :disabled="!permiteEditar || !fila.original.evaluacion"
                  :aria-pressed="fila.original.estadoActual === opcion.id"
                  :title="!permiteEditar ? motivoSoloLectura : `Marcar ${fila.original.estandar.nombre} como ${opcion.etiqueta}`"
                  class="inline-flex h-7 items-center gap-1 rounded-[6px] border px-2 text-[10px] font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-45"
                  :class="
                    fila.original.estadoActual === opcion.id
                      ? ESTILO_ESTADO[opcion.id]
                      : 'border-xbox-borde bg-xbox-abisal text-apagado hover:border-xbox-borde-fuerte hover:text-tenue'
                  "
                  @click="marcar(fila.original.estandar, fila.original.evaluacion, opcion.id)"
                >
                  <component :is="opcion.icono" aria-hidden class="size-3" />
                  {{ opcion.etiqueta }}
                </button>
                <span v-if="!fila.original.evaluacion" class="text-[10px] text-riesgo-medio">Sin evaluación registrada.</span>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </Tarjeta>
</template>
