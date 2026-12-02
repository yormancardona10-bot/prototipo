<script setup lang="ts">
import { computed, ref } from 'vue'
import {
  ArrowRight,
  CheckCircle2,
  ChevronRight,
  CircleSlash,
  ClipboardList,
  Filter,
  Layers,
  Network,
  Search,
  ShieldAlert,
  ShieldCheck,
  TriangleAlert,
  Wrench,
  XCircle,
} from '@lucide/vue'
import { useSisgesstStore } from '@/stores/useSisgesstStore'
import EncabezadoPagina from '@/components/ui/EncabezadoPagina.vue'
import Tarjeta from '@/components/ui/Tarjeta.vue'
import EncabezadoTarjeta from '@/components/ui/EncabezadoTarjeta.vue'
import Insignia from '@/components/ui/Insignia.vue'
import Aviso from '@/components/ui/Aviso.vue'
import EstadoVacio from '@/components/ui/EstadoVacio.vue'
import FichaNormativa from '@/components/ui/FichaNormativa.vue'
import InsigniasEstado from '@/components/InsigniasEstado.vue'
import Boton from '@/components/ui/Boton.vue'
import {
  actividadesDeProceso,
  controlesDePeligro,
  peligrosDeEmpresa,
  peligrosDeTarea,
  procesosDeEmpresa,
  requisitosDeEmpresaDetalle,
  tareasDeActividad,
} from '@/lib/consultas'
import { calcularRiesgo, resumirRequisitos } from '@/lib/calculos'
import { motivoSoloLectura } from '@/lib/permisos'
import { NOMBRE_CATEGORIA_PELIGRO, NOMBRE_TIPO_CONTROL, NIVELES_RIESGO } from '@/lib/normativa'
import { formatearEntero, formatearPorcentaje, normalizar } from '@/lib/formato'
import { claseCampo, claseSelect } from '@/lib/estilos'
import type { EstadoRequisito } from '@/data/types'
import type { Tono } from '@/lib/tonos'

const store = useSisgesstStore()
const estado = computed(() => store.estado)
const empresa = computed(() => store.empresa)
const permisos = computed(() => store.permisos)
const motivo = computed(() => motivoSoloLectura(estado.value.rol, 'la matriz legal'))
const nombreRol = computed(() => store.nombreRol)

const empresaId = computed(() => estado.value.empresaActivaId)
const procesoId = ref<string | null>(null)
const actividadId = ref<string | null>(null)
const tareaId = ref<string | null>(null)
const empresaSeleccion = ref(empresaId.value)

const busquedaLegal = ref('')
const filtroEstado = ref<'todos' | EstadoRequisito>('todos')

const seleccionValida = computed(() => empresaSeleccion.value === empresaId.value)

const procesoActivo = computed(() => (seleccionValida.value ? procesoId.value : null))
const actividadActiva = computed(() => (seleccionValida.value ? actividadId.value : null))
const tareaActiva = computed(() => (seleccionValida.value ? tareaId.value : null))

const procesos = computed(() => procesosDeEmpresa(estado.value, empresaId.value))
const actividades = computed(() =>
  procesoActivo.value ? actividadesDeProceso(estado.value, procesoActivo.value) : [],
)
const tareas = computed(() => (actividadActiva.value ? tareasDeActividad(estado.value, actividadActiva.value) : []))
const tarea = computed(() => tareas.value.find((item) => item.id === tareaActiva.value))
const peligrosTarea = computed(() => (tarea.value ? peligrosDeTarea(estado.value, tarea.value.id) : []))
const requisitos = computed(() => requisitosDeEmpresaDetalle(estado.value, empresaId.value))
const resumenLegal = computed(() => resumirRequisitos(requisitos.value.map((item) => item.pivote)))
const peligrosEmpresa = computed(() => peligrosDeEmpresa(estado.value, empresaId.value))
const proceso = computed(() => procesos.value.find((item) => item.id === procesoActivo.value))
const actividad = computed(() => actividades.value.find((item) => item.id === actividadActiva.value))

const requisitosFiltrados = computed(() => {
  const texto = normalizar(busquedaLegal.value)
  return requisitos.value.filter(({ pivote, requisito }) => {
    if (filtroEstado.value !== 'todos' && pivote.estado !== filtroEstado.value) return false
    if (!texto) return true
    return (
      normalizar(requisito.codigo).includes(texto) ||
      normalizar(requisito.norma).includes(texto) ||
      normalizar(requisito.descripcion).includes(texto) ||
      normalizar(requisito.articulo).includes(texto)
    )
  })
})

const ESTADOS_REQUISITO: readonly { id: EstadoRequisito; etiqueta: string; icono: unknown }[] = [
  { id: 'cumple', etiqueta: 'Cumple', icono: CheckCircle2 },
  { id: 'no-cumple', etiqueta: 'No cumple', icono: XCircle },
  { id: 'no-aplica', etiqueta: 'No aplica', icono: CircleSlash },
]

const ESTILO_ESTADO: Record<EstadoRequisito, string> = {
  cumple: 'border-riesgo-seguro/60 bg-riesgo-seguro/15 text-riesgo-seguro',
  'no-cumple': 'border-riesgo-critico/60 bg-riesgo-critico/15 text-riesgo-critico',
  'no-aplica': 'border-xbox-borde-fuerte bg-xbox-abisal-2 text-tenue',
}

function tonoNivel(id: string): Tono {
  return id === 'I' ? 'critico' : id === 'II' ? 'aviso' : id === 'III' ? 'info' : 'seguro'
}

function elegirProceso(id: string): void {
  procesoId.value = id
  actividadId.value = null
  tareaId.value = null
  empresaSeleccion.value = empresaId.value
}

function elegirActividad(id: string): void {
  actividadId.value = id
  tareaId.value = null
  empresaSeleccion.value = empresaId.value
}

function elegirTarea(id: string): void {
  tareaId.value = id
  empresaSeleccion.value = empresaId.value
}

function limpiarFiltros(): void {
  busquedaLegal.value = ''
  filtroEstado.value = 'todos'
}

function marcarRequisito(requisitoEmpresaId: string, estadoNuevo: EstadoRequisito): void {
  store.despachar({ tipo: 'marcarRequisito', requisitoEmpresaId, estado: estadoNuevo })
}
</script>

<template>
  <div class="space-y-5">
    <EstadoVacio
      v-if="!empresa"
      titulo="No hay empresa activa"
      descripcion="Restaura los datos demo para recuperar las empresas de la demostración."
    >
      <template #icono><Network aria-hidden class="size-5" /></template>
    </EstadoVacio>

    <template v-else>
      <EncabezadoPagina
        contexto="Operación · jerarquía y matriz legal"
        titulo="Explorador de procesos"
        descripcion="Desciende de la operación al puesto de trabajo: proceso, actividad y tarea. En el mismo flujo consulta peligros, controles y el estado de los requisitos legales."
      >
        <template #insignias>
          <Insignia tono="acento">{{ formatearEntero(procesos.length) }} procesos</Insignia>
          <Insignia tono="info">{{ formatearEntero(peligrosEmpresa.length) }} peligros registrados</Insignia>
          <Insignia tono="neutro">{{ nombreRol }}</Insignia>
        </template>
      </EncabezadoPagina>

      <Aviso v-if="!permisos.editarRequisitos" tono="aviso" titulo="Matriz legal en solo lectura">
        {{ motivo }} Cambia el rol en la barra superior para habilitar la edición.
      </Aviso>

      <div class="grid gap-4 xl:grid-cols-[minmax(0,0.85fr)_minmax(0,0.9fr)_minmax(0,1.25fr)]">
        <Tarjeta elevada class="flex min-h-0 flex-col">
          <EncabezadoTarjeta titulo="1 · Proceso" descripcion="Selecciona el proceso de la empresa activa." />
          <div v-if="procesos.length === 0" class="p-4">
            <EstadoVacio
              titulo="Sin procesos"
              descripcion="La empresa activa no tiene procesos registrados en los datos demo."
            >
              <template #icono><Layers aria-hidden class="size-5" /></template>
            </EstadoVacio>
          </div>
          <ul v-else class="scroll-fino max-h-[24rem] space-y-1 overflow-y-auto p-2" aria-label="Procesos de la empresa">
            <li v-for="item in procesos" :key="item.id">
              <button
                type="button"
                :aria-pressed="item.id === procesoActivo"
                class="flex w-full items-start justify-between gap-2 rounded-[8px] border px-3 py-2.5 text-left transition-colors"
                :class="
                  item.id === procesoActivo
                    ? 'border-riesgo-acento/45 bg-riesgo-acento/10'
                    : 'border-transparent hover:border-xbox-borde-fuerte hover:bg-[#16241C]/70'
                "
                @click="elegirProceso(item.id)"
              >
                <span class="min-w-0">
                  <span class="block text-xs font-semibold" :class="item.id === procesoActivo ? 'text-riesgo-acento' : 'text-texto'">
                    {{ item.nombre }}
                  </span>
                  <span class="mt-0.5 block text-[10px] text-apagado">{{ item.tipo }} · {{ item.responsable }}</span>
                </span>
                <ChevronRight
                  aria-hidden
                  class="mt-0.5 size-3.5 shrink-0"
                  :class="item.id === procesoActivo ? 'text-riesgo-acento' : 'text-apagado'"
                />
              </button>
            </li>
          </ul>
          <p class="border-t border-xbox-borde px-4 py-2.5 text-[10px] leading-relaxed text-apagado">
            Al cambiar de empresa la selección se reinicia para evitar rutas inconsistentes.
          </p>
        </Tarjeta>

        <Tarjeta elevada class="flex min-h-0 flex-col">
          <EncabezadoTarjeta
            titulo="2 · Actividad y tarea"
            :descripcion="proceso ? `Actividades de ${proceso.nombre}.` : 'Elige un proceso para continuar.'"
          />
          <div v-if="!proceso" class="p-4">
            <EstadoVacio
              titulo="Sin proceso seleccionado"
              descripcion="Selecciona un proceso en la columna anterior para desplegar sus actividades."
            >
              <template #icono><ChevronRight aria-hidden class="size-5" /></template>
            </EstadoVacio>
          </div>
          <div v-else-if="actividades.length === 0" class="p-4">
            <EstadoVacio
              titulo="Proceso sin actividades"
              descripcion="Este proceso no tiene actividades asociadas en los datos demo."
            >
              <template #icono><ClipboardList aria-hidden class="size-5" /></template>
            </EstadoVacio>
          </div>
          <div v-else class="scroll-fino max-h-[26rem] overflow-y-auto p-2">
            <ul class="space-y-1" aria-label="Actividades del proceso">
              <li v-for="item in actividades" :key="item.id">
                <button
                  type="button"
                  :aria-pressed="item.id === actividadActiva"
                  class="flex w-full items-center justify-between gap-2 rounded-[8px] border px-3 py-2 text-left text-xs font-medium transition-colors"
                  :class="
                    item.id === actividadActiva
                      ? 'border-riesgo-info/45 bg-riesgo-info/10 text-riesgo-info'
                      : 'border-transparent text-tenue hover:border-xbox-borde-fuerte hover:bg-[#16241C]/70 hover:text-texto'
                  "
                  @click="elegirActividad(item.id)"
                >
                  <span class="min-w-0 truncate">{{ item.nombre }}</span>
                  <Insignia :tono="item.id === actividadActiva ? 'info' : 'neutro'">
                    {{ formatearEntero(tareasDeActividad(estado, item.id).length) }} tareas
                  </Insignia>
                </button>
              </li>
            </ul>

            <div v-if="actividad" class="mt-3 border-t border-xbox-borde pt-3">
              <p class="etiqueta-seccion px-1">Tareas de {{ actividad.nombre }}</p>
              <div v-if="tareas.length === 0" class="mt-2">
                <EstadoVacio
                  titulo="Actividad sin tareas"
                  descripcion="Selecciona otra actividad: esta no tiene tareas asociadas en la semilla demo."
                >
                  <template #icono><ClipboardList aria-hidden class="size-5" /></template>
                </EstadoVacio>
              </div>
              <ul v-else class="mt-2 space-y-1" aria-label="Tareas de la actividad">
                <li v-for="item in tareas" :key="item.id">
                  <button
                    type="button"
                    :aria-pressed="item.id === tareaActiva"
                    class="w-full rounded-[8px] border px-3 py-2 text-left transition-colors"
                    :class="
                      item.id === tareaActiva
                        ? 'border-riesgo-acento/45 bg-riesgo-acento/10'
                        : 'border-transparent hover:border-xbox-borde-fuerte hover:bg-[#16241C]/70'
                    "
                    @click="elegirTarea(item.id)"
                  >
                    <span class="block text-xs font-semibold" :class="item.id === tareaActiva ? 'text-riesgo-acento' : 'text-texto'">
                      {{ item.nombre }}
                    </span>
                    <span class="mt-0.5 block text-[10px] text-apagado">Frecuencia: {{ item.frecuencia }}</span>
                  </button>
                </li>
              </ul>
            </div>
          </div>
        </Tarjeta>

        <Tarjeta elevada>
          <EncabezadoTarjeta
            titulo="3 · Detalle de la tarea"
            descripcion="Peligros, fuentes, efectos y controles existentes."
          >
            <template v-if="tarea" #accion>
              <RouterLink
                to="/app/gtc45"
                class="inline-flex items-center gap-1.5 rounded-[6px] px-2 py-1 text-[11px] font-semibold text-riesgo-acento transition-colors hover:bg-riesgo-acento/10"
              >
                Simular en GTC-45
                <ArrowRight aria-hidden class="size-3" />
              </RouterLink>
            </template>
          </EncabezadoTarjeta>

          <div v-if="!tarea" class="p-4">
            <EstadoVacio
              titulo="Sin tarea seleccionada"
              descripcion="Elige una tarea para ver su descripción, los peligros identificados y los controles registrados."
            >
              <template #icono><Search aria-hidden class="size-5" /></template>
            </EstadoVacio>
          </div>
          <div v-else class="space-y-4 p-4">
            <div>
              <div class="flex flex-wrap items-center gap-2">
                <Insignia tono="acento">Frecuencia {{ tarea.frecuencia }}</Insignia>
                <Insignia v-if="proceso" tono="neutro">{{ proceso.nombre }}</Insignia>
                <Insignia v-if="actividad" tono="info">{{ actividad.nombre }}</Insignia>
              </div>
              <h2 class="mt-2 text-base font-semibold text-texto">{{ tarea.nombre }}</h2>
              <p class="mt-1 text-xs leading-relaxed text-tenue">{{ tarea.descripcion }}</p>
            </div>

            <EstadoVacio
              v-if="peligrosTarea.length === 0"
              titulo="Sin peligros identificados"
              descripcion="Esta tarea no tiene peligros asociados. Conviene evaluarla en el laboratorio GTC-45 para confirmar la valoración."
            >
              <template #icono><ShieldCheck aria-hidden class="size-5" /></template>
              <template #accion>
                <RouterLink
                  to="/app/gtc45"
                  class="inline-flex h-8 items-center gap-1.5 rounded-[6px] border border-xbox-borde-fuerte px-2.5 text-[11px] font-semibold text-texto transition-colors hover:border-riesgo-acento/50"
                >
                  Abrir laboratorio
                  <ArrowRight aria-hidden class="size-3" />
                </RouterLink>
              </template>
            </EstadoVacio>

            <ul v-else class="space-y-3">
              <li v-for="peligro in peligrosTarea" :key="peligro.id" class="rounded-[10px] border border-xbox-borde bg-xbox-abisal-2/60 p-3">
                <div class="flex flex-wrap items-start justify-between gap-2">
                  <div class="min-w-0">
                    <p class="flex items-center gap-1.5 text-xs font-semibold text-texto">
                      <TriangleAlert aria-hidden class="size-3.5 text-riesgo-medio" />
                      {{ peligro.descripcion }}
                    </p>
                    <p class="mt-0.5 text-[10px] uppercase tracking-wide text-apagado">
                      {{ NOMBRE_CATEGORIA_PELIGRO[peligro.categoria] }}
                    </p>
                  </div>
                  <div class="flex shrink-0 items-center gap-1.5">
                    <Insignia :tono="tonoNivel(calcularRiesgo(peligro.nd, peligro.ne, peligro.nc).nivel.id)">
                      Nivel {{ calcularRiesgo(peligro.nd, peligro.ne, peligro.nc).nivel.id }}
                    </Insignia>
                    <Insignia tono="neutro">NR {{ calcularRiesgo(peligro.nd, peligro.ne, peligro.nc).nr }}</Insignia>
                  </div>
                </div>

                <dl class="mt-2 grid gap-2 text-[11px] sm:grid-cols-2">
                  <div>
                    <dt class="font-semibold text-apagado">Fuente</dt>
                    <dd class="mt-0.5 leading-relaxed text-tenue">{{ peligro.fuente }}</dd>
                  </div>
                  <div>
                    <dt class="font-semibold text-apagado">Efectos</dt>
                    <dd class="mt-0.5 leading-relaxed text-tenue">{{ peligro.efectos }}</dd>
                  </div>
                </dl>

                <div class="mt-2 flex flex-wrap items-center gap-2">
                  <FichaNormativa
                    :titulo="`Criterio GTC-45 · ${calcularRiesgo(peligro.nd, peligro.ne, peligro.nc).nivel.calificacion}`"
                    fuente="GTC-45 · Guía técnica colombiana"
                  >
                    <p>
                      <strong class="text-texto">NP = ND × NE</strong> = {{ peligro.nd }} × {{ peligro.ne }} =
                      {{ calcularRiesgo(peligro.nd, peligro.ne, peligro.nc).np }}.
                      <strong class="text-texto">NR = NP × NC</strong> = {{ calcularRiesgo(peligro.nd, peligro.ne, peligro.nc).np }} ×
                      {{ peligro.nc }} = {{ calcularRiesgo(peligro.nd, peligro.ne, peligro.nc).nr }}.
                    </p>
                    <p>{{ calcularRiesgo(peligro.nd, peligro.ne, peligro.nc).nivel.accion }}</p>
                    <p class="text-apagado">Plazo sugerido: {{ calcularRiesgo(peligro.nd, peligro.ne, peligro.nc).nivel.plazo }}.</p>
                  </FichaNormativa>
                  <span class="text-[10px] text-apagado">ND {{ peligro.nd }} · NE {{ peligro.ne }} · NC {{ peligro.nc }}</span>
                </div>

                <div class="mt-2 border-t border-xbox-borde/70 pt-2">
                  <p class="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wide text-apagado">
                    <Wrench aria-hidden class="size-3" />
                    Controles existentes
                  </p>
                  <p v-if="controlesDePeligro(estado, peligro.id).length === 0" class="mt-1 text-[11px] text-riesgo-medio">
                    Sin controles registrados para este peligro.
                  </p>
                  <ul v-else class="mt-1 space-y-1">
                    <li
                      v-for="control in controlesDePeligro(estado, peligro.id)"
                      :key="control.id"
                      class="flex items-start gap-1.5 text-[11px] leading-relaxed text-tenue"
                    >
                      <ShieldAlert aria-hidden class="mt-0.5 size-3 shrink-0 text-riesgo-info" />
                      <span>
                        <strong class="font-semibold text-texto">{{ NOMBRE_TIPO_CONTROL[control.tipo] }}:</strong>
                        {{ control.descripcion }}
                      </span>
                    </li>
                  </ul>
                </div>
              </li>
            </ul>
          </div>
        </Tarjeta>
      </div>

      <Tarjeta elevada>
        <EncabezadoTarjeta
          titulo="Matriz legal de la empresa"
          descripcion="Marca cada requisito como cumple, no cumple o no aplica. Los excluidos no cuentan en el denominador."
        >
          <template #accion>
            <div class="flex items-baseline gap-2 rounded-[8px] border border-xbox-borde bg-xbox-abisal-2 px-3 py-1.5">
              <span class="text-[10px] uppercase tracking-wide text-apagado">Cumplimiento</span>
              <span class="tabular text-sm font-semibold text-texto">
                {{ resumenLegal.aplicables === 0 ? 'Sin requisitos aplicables' : formatearPorcentaje(resumenLegal.porcentaje) }}
              </span>
            </div>
          </template>
        </EncabezadoTarjeta>

        <div class="flex flex-wrap items-end gap-3 border-b border-xbox-borde px-4 py-3">
          <div class="min-w-[12rem] flex-1">
            <label for="buscar-requisito" class="mb-1 block text-[10px] font-semibold uppercase tracking-wide text-apagado">
              Buscar requisito
            </label>
            <div class="relative">
              <Search aria-hidden class="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-apagado" />
              <input
                id="buscar-requisito"
                v-model="busquedaLegal"
                type="search"
                placeholder="Código, norma o descripción"
                :class="`${claseCampo} h-9 pl-8 text-xs`"
              />
            </div>
          </div>
          <div class="w-40">
            <label for="filtro-requisito" class="mb-1 block text-[10px] font-semibold uppercase tracking-wide text-apagado">
              Estado
            </label>
            <select id="filtro-requisito" v-model="filtroEstado" :class="`${claseSelect} h-9 text-xs`">
              <option value="todos">Todos</option>
              <option value="cumple">Cumple</option>
              <option value="no-cumple">No cumple</option>
              <option value="no-aplica">No aplica</option>
            </select>
          </div>
          <Boton variante="fantasma" tamano="sm" @click="limpiarFiltros">
            <Filter aria-hidden class="size-3.5" />
            Limpiar filtros
          </Boton>
        </div>

        <div v-if="requisitos.length === 0" class="p-4">
          <EstadoVacio
            titulo="Sin requisitos legales"
            descripcion="La empresa activa no tiene requisitos asociados en los datos demo."
          >
            <template #icono><ClipboardList aria-hidden class="size-5" /></template>
          </EstadoVacio>
        </div>
        <div v-else-if="requisitosFiltrados.length === 0" class="p-4">
          <EstadoVacio
            titulo="Sin coincidencias"
            descripcion="Ningún requisito coincide con el texto o el estado seleccionado. Limpia los filtros para ver todos."
          >
            <template #icono><Search aria-hidden class="size-5" /></template>
            <template #accion>
              <Boton variante="secundario" tamano="sm" @click="limpiarFiltros">Limpiar filtros</Boton>
            </template>
          </EstadoVacio>
        </div>
        <div v-else class="overflow-x-auto">
          <table class="tabla-tactica min-w-[52rem]">
            <caption class="sr-only">
              Requisitos legales de {{ empresa.nombre }} y su estado de cumplimiento
            </caption>
            <thead>
              <tr>
                <th scope="col">Requisito</th>
                <th scope="col">Norma y artículo</th>
                <th scope="col">Estado</th>
                <th scope="col" class="text-right">Marcar como</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="{ pivote, requisito } in requisitosFiltrados" :key="pivote.id" :class="pivote.estado === 'no-aplica' && 'opacity-70'">
                <td class="max-w-[24rem]">
                  <p class="font-semibold text-texto">{{ requisito.codigo }}</p>
                  <p class="mt-0.5 leading-relaxed text-tenue">{{ requisito.descripcion }}</p>
                </td>
                <td>
                  <p class="text-tenue">{{ requisito.norma }}</p>
                  <p class="mt-0.5 font-mono text-[10px] text-apagado">{{ requisito.articulo }}</p>
                </td>
                <td><InsigniasEstado tipo="requisito" :estado="pivote.estado" /></td>
                <td>
                  <div class="flex flex-wrap justify-end gap-1" role="group" :aria-label="`Estado de ${requisito.codigo}`">
                    <button
                      v-for="opcion in ESTADOS_REQUISITO"
                      :key="opcion.id"
                      type="button"
                      :disabled="!permisos.editarRequisitos"
                      :aria-pressed="pivote.estado === opcion.id"
                      :title="!permisos.editarRequisitos ? motivo : `Marcar ${requisito.codigo} como ${opcion.etiqueta}`"
                      class="inline-flex h-7 items-center gap-1 rounded-[6px] border px-2 text-[10px] font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-45"
                      :class="
                        pivote.estado === opcion.id
                          ? ESTILO_ESTADO[opcion.id]
                          : 'border-xbox-borde bg-xbox-abisal-2 text-apagado hover:border-xbox-borde-fuerte hover:text-tenue'
                      "
                      @click="marcarRequisito(pivote.id, opcion.id)"
                    >
                      <component :is="opcion.icono" aria-hidden class="size-3" />
                      {{ opcion.etiqueta }}
                    </button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <div class="flex flex-wrap items-center justify-between gap-2 border-t border-xbox-borde px-4 py-2.5">
          <p class="text-[10px] text-apagado">
            {{ requisitosFiltrados.length }} de {{ requisitos.length }} requisitos visibles · {{ nombreRol }}
          </p>
          <div class="flex flex-wrap gap-3 text-[10px] text-apagado">
            <span v-for="nivel in NIVELES_RIESGO" :key="nivel.id">
              Nivel {{ nivel.id }}: {{ nivel.desde }}–{{ nivel.hasta }}
            </span>
          </div>
        </div>
      </Tarjeta>
    </template>
  </div>
</template>
