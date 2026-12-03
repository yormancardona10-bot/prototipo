<script setup lang="ts">
import { computed, ref, useId } from 'vue'
import { ArrowDown, ArrowUp, ArrowUpDown, Filter, Search, ShieldQuestion } from '@lucide/vue'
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
import type { Peligro } from '@/data/types'
import type { PeligroValorado } from '@/lib/consultas'
import { NOMBRE_CATEGORIA_PELIGRO, type NivelRiesgoId } from '@/lib/normativa'
import { formatearEntero, normalizar } from '@/lib/formato'
import type { Tono } from '@/lib/tonos'
import Boton from '@/components/ui/Boton.vue'
import EstadoVacio from '@/components/ui/EstadoVacio.vue'
import Insignia from '@/components/ui/Insignia.vue'
import Tarjeta from '@/components/ui/Tarjeta.vue'
import EncabezadoTarjeta from '@/components/ui/EncabezadoTarjeta.vue'

const props = defineProps<{
  datos: PeligroValorado[]
  soloCriticos: boolean
  peligroCargadoId: string
}>()

const emit = defineEmits<{ alternarCriticos: []; cargar: [peligro: Peligro] }>()

const TONO_NIVEL: Record<NivelRiesgoId, Tono> = { I: 'critico', II: 'aviso', III: 'info', IV: 'seguro' }

const busqueda = ref('')
const orden = ref<SortingState>([{ id: 'nr', desc: true }])
const idBusqueda = useId()
const idCaption = useId()

const features = tableFeatures({
  rowSortingFeature,
  sortedRowModel: createSortedRowModel(),
  columnFilteringFeature,
  globalFilteringFeature,
  filteredRowModel: createFilteredRowModel(),
})

const columnas = [
  {
    id: 'peligro',
    header: 'Peligro y tarea',
    accessorFn: (fila: PeligroValorado) => `${fila.peligro.descripcion} ${fila.tarea?.nombre ?? ''}`,
  },
  {
    id: 'categoria',
    header: 'Categoría',
    accessorFn: (fila: PeligroValorado) => NOMBRE_CATEGORIA_PELIGRO[fila.categoria],
  },
  { id: 'nd', header: 'ND', accessorFn: (fila: PeligroValorado) => fila.peligro.nd },
  { id: 'ne', header: 'NE', accessorFn: (fila: PeligroValorado) => fila.peligro.ne },
  { id: 'np', header: 'NP', accessorFn: (fila: PeligroValorado) => fila.np },
  { id: 'nc', header: 'NC', accessorFn: (fila: PeligroValorado) => fila.peligro.nc },
  { id: 'nr', header: 'NR', accessorFn: (fila: PeligroValorado) => fila.nr },
  {
    id: 'nivel',
    header: 'Nivel',
    accessorFn: (fila: PeligroValorado) => fila.nivelId,
    filterFn: (fila: { getValue: (id: string) => unknown }, id: string, valor: unknown) =>
      !valor || fila.getValue(id) === valor,
  },
  { id: 'accion', header: 'Acción', enableSorting: false },
]

const filtrosColumna = computed<ColumnFiltersState>(() =>
  props.soloCriticos ? [{ id: 'nivel', value: 'I' }] : [],
)

const state = computed(() => ({
  sorting: orden.value,
  globalFilter: busqueda.value,
  columnFilters: filtrosColumna.value,
}))

const datos = computed(() => props.datos)

const tabla = useTable({
  features,
  columns: columnas,
  data: datos,
  state,
  getRowId: (fila: PeligroValorado) => fila.peligro.id,
  globalFilterFn: (fila, _columna, valor) => {
    const texto = normalizar(String(valor))
    if (!texto) return true
    const original = fila.original
    return normalizar(
      `${original.peligro.descripcion} ${original.tarea?.nombre ?? ''} ${NOMBRE_CATEGORIA_PELIGRO[original.categoria]} ${original.nivelId} ${original.nivelTexto}`,
    ).includes(texto)
  },
  onSortingChange: (siguiente: Updater<SortingState>) => {
    orden.value = typeof siguiente === 'function' ? siguiente(orden.value) : siguiente
  },
  onGlobalFilterChange: (siguiente: Updater<string>) => {
    busqueda.value = typeof siguiente === 'function' ? siguiente(busqueda.value) : siguiente
  },
})

const filas = computed(() => tabla.getRowModel().rows)

function alternarCriticos(): void {
  busqueda.value = ''
  emit('alternarCriticos')
}

function limpiarFiltros(): void {
  busqueda.value = ''
  if (props.soloCriticos) emit('alternarCriticos')
}

function valorNumerico(celda: { getValue: () => unknown }): string {
  return formatearEntero(Number(celda.getValue()))
}
</script>

<template>
  <Tarjeta elevada class="min-w-0">
    <EncabezadoTarjeta
      titulo="Matriz operativa de riesgos GTC-45"
      descripcion="Filtra, ordena y carga cualquier peligro registrado. NR se ordena inicialmente de mayor a menor."
    >
      <template #accion><Insignia tono="acento">TanStack Table v9</Insignia></template>
    </EncabezadoTarjeta>

    <div class="flex flex-wrap items-end gap-3 border-b border-xbox-borde px-4 py-3">
      <div class="min-w-[14rem] flex-1">
        <label :for="idBusqueda" class="mb-1 block text-[10px] font-semibold uppercase tracking-wide text-apagado">
          Buscar en la matriz
        </label>
        <div class="relative">
          <Search aria-hidden class="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-apagado" />
          <input
            :id="idBusqueda"
            v-model="busqueda"
            type="search"
            placeholder="Peligro, tarea, categoría o nivel"
            class="input-tactico h-9 pl-8 text-xs"
          />
        </div>
      </div>
      <Boton
        :variante="soloCriticos ? 'primario' : 'secundario'"
        tamano="sm"
        :aria-pressed="soloCriticos"
        @click="alternarCriticos"
      >
        <Filter aria-hidden class="size-3.5" />
        {{ soloCriticos ? 'Mostrar todos' : 'Filtrar Nivel I' }}
      </Boton>
      <p class="tabular pb-2 text-[10px] text-apagado">{{ filas.length }} de {{ datos.length }} peligros</p>
    </div>

    <div v-if="filas.length === 0" class="p-4">
      <EstadoVacio
        titulo="Sin peligros coincidentes"
        descripcion="Cambia el texto de búsqueda o muestra todos los niveles para recuperar resultados."
      >
        <template #icono><ShieldQuestion aria-hidden class="size-5" /></template>
        <template #accion>
          <Boton variante="secundario" tamano="sm" @click="limpiarFiltros">Limpiar filtros</Boton>
        </template>
      </EstadoVacio>
    </div>

    <div v-else role="region" :aria-labelledby="idCaption" tabindex="0" class="overflow-x-auto">
      <table class="tabla-tactica min-w-[70rem]">
        <caption :id="idCaption" class="sr-only">
          Peligros GTC-45 con búsqueda, filtro y orden por columnas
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
          <tr v-for="fila in filas" :key="fila.id">
            <td v-for="celda in fila.getAllCells()" :key="celda.id" class="text-tenue">
              <div v-if="celda.column.id === 'peligro'" class="max-w-[24rem]">
                <p class="font-medium text-texto">{{ fila.original.peligro.descripcion }}</p>
                <p class="mt-0.5 text-[10px] text-apagado">{{ fila.original.tarea?.nombre ?? 'Tarea sin nombre' }}</p>
              </div>
              <Insignia v-else-if="celda.column.id === 'categoria'" tono="neutro">
                {{ celda.getValue() }}
              </Insignia>
              <span v-else-if="celda.column.id === 'nr'" class="tabular font-bold text-texto">
                {{ valorNumerico(celda) }}
              </span>
              <span v-else-if="['nd', 'ne', 'np', 'nc'].includes(celda.column.id)" class="tabular">
                {{ valorNumerico(celda) }}
              </span>
              <Insignia v-else-if="celda.column.id === 'nivel'" :tono="TONO_NIVEL[fila.original.nivelId]">
                Nivel {{ fila.original.nivelId }}
              </Insignia>
              <Boton
                v-else-if="celda.column.id === 'accion'"
                :variante="peligroCargadoId === fila.original.peligro.id ? 'primario' : 'secundario'"
                tamano="sm"
                @click="emit('cargar', fila.original.peligro)"
              >
                {{ peligroCargadoId === fila.original.peligro.id ? 'Cargado' : 'Cargar' }}
              </Boton>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </Tarjeta>
</template>
