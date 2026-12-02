<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import {
  BookOpen,
  CheckCircle2,
  Database,
  Pencil,
  Plus,
  Search,
  ShieldAlert,
  Trash2,
  XCircle,
} from '@lucide/vue'
import { useSisgesstStore } from '@/stores/useSisgesstStore'
import EncabezadoPagina from '@/components/ui/EncabezadoPagina.vue'
import Tarjeta from '@/components/ui/Tarjeta.vue'
import EncabezadoTarjeta from '@/components/ui/EncabezadoTarjeta.vue'
import Insignia from '@/components/ui/Insignia.vue'
import Aviso from '@/components/ui/Aviso.vue'
import EstadoVacio from '@/components/ui/EstadoVacio.vue'
import Boton from '@/components/ui/Boton.vue'
import Dialogo from '@/components/ui/Dialogo.vue'
import DialogoConfirmacion from '@/components/ui/DialogoConfirmacion.vue'
import Campo from '@/components/ui/Campo.vue'
import { claseAreaTexto, claseCampo } from '@/lib/estilos'
import { CATALOGOS, catalogoMeta, contarReferencias, itemsDeCatalogo, validarCatalogo } from '@/data/catalogos'
import { motivoSoloLectura } from '@/lib/permisos'
import { formatearEntero, normalizar } from '@/lib/formato'
import type { CatalogoId, CatalogoItem } from '@/data/types'

interface Formulario {
  nombre: string
  descripcion: string
}

const FORMULARIO_VACIO: Formulario = { nombre: '', descripcion: '' }

const store = useSisgesstStore()
const estado = computed(() => store.estado)
const permisos = computed(() => store.permisos)
const motivo = computed(() => motivoSoloLectura(estado.value.rol, 'los catálogos maestros'))

const catalogoId = ref<CatalogoId>('estandares')
const busqueda = ref('')
const editando = ref<CatalogoItem | null>(null)
const dialogoAbierto = ref(false)
const formulario = ref<Formulario>({ ...FORMULARIO_VACIO })
const errores = ref<{ nombre: string | null; descripcion: string | null }>({ nombre: null, descripcion: null })
const eliminando = ref<CatalogoItem | null>(null)
const bloqueado = ref<{ item: CatalogoItem; referencias: number } | null>(null)
const mensaje = ref<string | null>(null)

let temporizador: ReturnType<typeof setTimeout> | null = null

watch(mensaje, (valor) => {
  if (temporizador) clearTimeout(temporizador)
  if (!valor) return
  temporizador = setTimeout(() => {
    mensaje.value = null
  }, 4000)
})

onBeforeUnmount(() => {
  if (temporizador) clearTimeout(temporizador)
})

const meta = computed(() => catalogoMeta(catalogoId.value))
const items = computed(() => itemsDeCatalogo(estado.value.catalogos, catalogoId.value))
const itemsFiltrados = computed(() => {
  const texto = normalizar(busqueda.value)
  if (!texto) return items.value
  return items.value.filter(
    (item) => normalizar(item.nombre).includes(texto) || normalizar(item.descripcion).includes(texto),
  )
})

function seleccionarCatalogo(id: CatalogoId): void {
  catalogoId.value = id
  busqueda.value = ''
  mensaje.value = null
}

function abrirCrear(): void {
  editando.value = null
  formulario.value = { ...FORMULARIO_VACIO }
  errores.value = { nombre: null, descripcion: null }
  dialogoAbierto.value = true
}

function abrirEditar(item: CatalogoItem): void {
  editando.value = item
  formulario.value = { nombre: item.nombre, descripcion: item.descripcion }
  errores.value = { nombre: null, descripcion: null }
  dialogoAbierto.value = true
}

function guardar(): void {
  const validacion = validarCatalogo(formulario.value, items.value, catalogoId.value, editando.value?.id)
  errores.value = validacion
  if (validacion.nombre || validacion.descripcion) return
  if (editando.value) {
    store.despachar({
      tipo: 'editarCatalogo',
      id: editando.value.id,
      nombre: formulario.value.nombre.trim(),
      descripcion: formulario.value.descripcion.trim(),
    })
    mensaje.value = `Registro «${formulario.value.nombre.trim()}» actualizado.`
  } else {
    store.despachar({
      tipo: 'crearCatalogo',
      item: {
        id: `cat-local-${Date.now()}`,
        catalogo: catalogoId.value,
        nombre: formulario.value.nombre.trim(),
        descripcion: formulario.value.descripcion.trim(),
        activo: true,
      },
    })
    mensaje.value = `Registro «${formulario.value.nombre.trim()}» creado en ${meta.value.nombre}.`
  }
  dialogoAbierto.value = false
}

function solicitarEliminar(item: CatalogoItem): void {
  const referencias = contarReferencias(item, estado.value)
  if (referencias > 0) {
    bloqueado.value = { item, referencias }
    return
  }
  eliminando.value = item
}

function confirmarEliminar(): void {
  if (!eliminando.value) return
  store.despachar({ tipo: 'eliminarCatalogo', id: eliminando.value.id })
  mensaje.value = `Registro «${eliminando.value.nombre}» eliminado.`
  eliminando.value = null
}
</script>

<template>
  <div class="space-y-5">
    <EncabezadoPagina
      contexto="Datos maestros · integridad referencial"
      titulo="Catálogos del sistema"
      descripcion="Los catálogos alimentan los selectores de los demás módulos. Un registro en uso no se puede eliminar y la validación de nombre es por catálogo."
    >
      <template #insignias>
        <Insignia tono="acento">{{ CATALOGOS.length }} catálogos</Insignia>
        <Insignia tono="neutro">{{ formatearEntero(estado.catalogos.length) }} registros</Insignia>
        <Insignia :tono="permisos.editarCatalogos ? 'seguro' : 'aviso'">
          {{ permisos.editarCatalogos ? 'Edición habilitada' : 'Solo lectura' }}
        </Insignia>
      </template>
      <template #acciones>
        <Boton
          variante="primario"
          tamano="sm"
          :disabled="!permisos.editarCatalogos"
          :title="!permisos.editarCatalogos ? motivo : undefined"
          @click="abrirCrear"
        >
          <Plus aria-hidden class="size-3.5" />
          Nuevo registro
        </Boton>
      </template>
    </EncabezadoPagina>

    <Aviso v-if="!permisos.editarCatalogos" tono="aviso" titulo="Catálogos en solo lectura">
      {{ motivo }} Cambia a Coordinador SST para crear, editar o eliminar registros.
    </Aviso>

    <Aviso v-if="mensaje" tono="seguro" titulo="Cambios guardados" :descartable="false">
      {{ mensaje }}
    </Aviso>

    <div class="grid gap-4 xl:grid-cols-[minmax(0,0.7fr)_minmax(0,1.6fr)]">
      <Tarjeta elevada>
        <EncabezadoTarjeta titulo="Catálogos" descripcion="Elige un catálogo para gestionar sus registros.">
          <template #accion><Insignia tono="neutro">{{ CATALOGOS.length }}</Insignia></template>
        </EncabezadoTarjeta>
        <nav aria-label="Catálogos maestros" class="max-h-[32rem] overflow-y-auto p-2">
          <ul class="space-y-0.5">
            <li v-for="catalogo in CATALOGOS" :key="catalogo.id">
              <button
                type="button"
                :aria-current="catalogo.id === catalogoId ? 'true' : undefined"
                class="flex w-full items-start justify-between gap-2 rounded-[8px] border px-3 py-2 text-left transition-colors"
                :class="
                  catalogo.id === catalogoId
                    ? 'border-riesgo-acento/45 bg-riesgo-acento/10'
                    : 'border-transparent hover:border-xbox-borde-fuerte hover:bg-xbox-abisal-2/70'
                "
                @click="seleccionarCatalogo(catalogo.id)"
              >
                <span class="min-w-0">
                  <span
                    class="block text-xs font-semibold"
                    :class="catalogo.id === catalogoId ? 'text-riesgo-acento' : 'text-texto'"
                  >
                    {{ catalogo.nombre }}
                  </span>
                  <span class="mt-0.5 block text-[10px] leading-snug text-apagado">{{ catalogo.descripcion }}</span>
                </span>
                <span
                  class="tabular shrink-0 rounded-full border border-xbox-borde bg-xbox-abisal px-1.5 py-0.5 text-[10px] text-tenue"
                >
                  {{ itemsDeCatalogo(estado.catalogos, catalogo.id).length }}
                </span>
              </button>
            </li>
          </ul>
        </nav>
        <p class="border-t border-xbox-borde px-4 py-2.5 text-[10px] leading-relaxed text-apagado">
          Los registros creados aquí viven solo en este navegador y desaparecen con «Restaurar datos demo».
        </p>
      </Tarjeta>

      <Tarjeta elevada>
        <EncabezadoTarjeta :titulo="meta.nombre" :descripcion="meta.descripcion">
          <template #accion>
            <div class="flex items-center gap-2">
              <Insignia tono="acento">{{ formatearEntero(items.length) }} registros</Insignia>
              <Insignia :tono="permisos.editarCatalogos ? 'seguro' : 'neutro'">
                {{ permisos.editarCatalogos ? 'Editable' : 'Lectura' }}
              </Insignia>
            </div>
          </template>
        </EncabezadoTarjeta>

        <div class="border-b border-xbox-borde px-4 py-3">
          <label
            for="buscar-catalogo"
            class="mb-1 block text-[10px] font-semibold uppercase tracking-wide text-apagado"
          >
            Buscar en {{ meta.nombre.toLowerCase() }}
          </label>
          <div class="relative">
            <Search aria-hidden class="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-apagado" />
            <input
              id="buscar-catalogo"
              v-model="busqueda"
              type="search"
              :placeholder="`Nombre o descripción del ${meta.singular}`"
              :class="`${claseCampo} h-9 pl-8 text-xs`"
            />
          </div>
        </div>

        <div v-if="items.length === 0" class="p-4">
          <EstadoVacio
            :titulo="`Sin registros en ${meta.nombre.toLowerCase()}`"
            descripcion="Crea el primer registro para que quede disponible en los selectores del sistema."
          >
            <template #icono><Database aria-hidden class="size-5" /></template>
            <template #accion>
              <Boton variante="secundario" tamano="sm" :disabled="!permisos.editarCatalogos" @click="abrirCrear">
                Crear {{ meta.singular }}
              </Boton>
            </template>
          </EstadoVacio>
        </div>

        <div v-else-if="itemsFiltrados.length === 0" class="p-4">
          <EstadoVacio
            titulo="Sin coincidencias"
            :descripcion="`Ningún registro coincide con «${busqueda}». El resto permanece intacto al limpiar el filtro.`"
          >
            <template #icono><Search aria-hidden class="size-5" /></template>
            <template #accion>
              <Boton variante="secundario" tamano="sm" @click="busqueda = ''">Limpiar búsqueda</Boton>
            </template>
          </EstadoVacio>
        </div>

        <div v-else class="overflow-x-auto">
          <table class="tabla-tactica min-w-[38rem]">
            <caption class="sr-only">Registros del catálogo {{ meta.nombre }}</caption>
            <thead>
              <tr>
                <th scope="col">Nombre</th>
                <th scope="col">Descripción</th>
                <th scope="col">Uso</th>
                <th scope="col" class="text-right">Acciones</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="item in itemsFiltrados" :key="item.id">
                <td class="max-w-[13rem]">
                  <p class="font-semibold text-texto">{{ item.nombre }}</p>
                  <p class="mt-0.5 font-mono text-[9px] text-apagado">{{ item.id }}</p>
                </td>
                <td class="max-w-[16rem]">
                  <p class="line-clamp-2 leading-relaxed text-tenue">{{ item.descripcion }}</p>
                </td>
                <td>
                  <Insignia v-if="contarReferencias(item, estado) > 0" tono="info">
                    {{ contarReferencias(item, estado) }} referencia{{ contarReferencias(item, estado) === 1 ? '' : 's' }}
                  </Insignia>
                  <Insignia v-else tono="neutro">Sin uso</Insignia>
                </td>
                <td>
                  <div class="flex justify-end gap-1">
                    <Boton
                      variante="fantasma"
                      tamano="icono"
                      class="size-8"
                      :disabled="!permisos.editarCatalogos"
                      :title="!permisos.editarCatalogos ? motivo : `Editar ${item.nombre}`"
                      :aria-label="`Editar ${item.nombre}`"
                      @click="abrirEditar(item)"
                    >
                      <Pencil aria-hidden class="size-3.5" />
                    </Boton>
                    <Boton
                      variante="fantasma"
                      tamano="icono"
                      class="size-8 hover:bg-riesgo-critico/10 hover:text-riesgo-critico"
                      :disabled="!permisos.editarCatalogos"
                      :title="!permisos.editarCatalogos ? motivo : `Eliminar ${item.nombre}`"
                      :aria-label="`Eliminar ${item.nombre}`"
                      @click="solicitarEliminar(item)"
                    >
                      <Trash2 aria-hidden class="size-3.5" />
                    </Boton>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <div class="flex flex-wrap items-center justify-between gap-2 border-t border-xbox-borde px-4 py-2.5">
          <p class="text-[10px] text-apagado">{{ itemsFiltrados.length }} de {{ items.length }} registros visibles</p>
          <p class="text-[10px] text-apagado">
            Unicidad por catálogo · nombre mínimo de 3 caracteres · descripción mínima de 5
          </p>
        </div>
      </Tarjeta>
    </div>

    <Dialogo
      v-model:abierto="dialogoAbierto"
      :titulo="editando ? `Editar ${meta.singular}` : `Nuevo ${meta.singular}`"
      :descripcion="`Los cambios se aplican a ${meta.nombre.toLowerCase()} y se guardan en este navegador.`"
    >
      <form class="space-y-4" @submit.prevent="guardar">
        <Campo etiqueta="Nombre" html-for="catalogo-nombre" :error="errores.nombre" requerido>
          <input
            id="catalogo-nombre"
            v-model="formulario.nombre"
            :class="claseCampo"
            autocomplete="off"
            :aria-invalid="Boolean(errores.nombre)"
            :aria-describedby="errores.nombre ? 'catalogo-nombre-error' : undefined"
          />
        </Campo>
        <Campo etiqueta="Descripción" html-for="catalogo-descripcion" :error="errores.descripcion" requerido>
          <textarea
            id="catalogo-descripcion"
            v-model="formulario.descripcion"
            :class="claseAreaTexto"
            :aria-invalid="Boolean(errores.descripcion)"
          />
        </Campo>
        <p class="text-[10px] leading-relaxed text-apagado">
          El nombre debe ser único dentro de {{ meta.nombre.toLowerCase() }}. La descripción no puede repetirse vacía.
        </p>
      </form>

      <template #pie>
        <Boton variante="secundario" @click="dialogoAbierto = false">Cancelar</Boton>
        <Boton variante="primario" @click="guardar">
          <CheckCircle2 aria-hidden class="size-4" />
          {{ editando ? 'Guardar cambios' : 'Crear registro' }}
        </Boton>
      </template>
    </Dialogo>

    <DialogoConfirmacion
      :abierto="eliminando !== null"
      titulo="Eliminar registro"
      :mensaje="`Se eliminará «${eliminando?.nombre ?? ''}» del catálogo ${meta.nombre.toLowerCase()}. Esta acción no se puede deshacer.`"
      texto-confirmar="Eliminar"
      @confirmar="confirmarEliminar"
      @cancelar="eliminando = null"
      @update:abierto="eliminando = null"
    />

    <Dialogo
      :abierto="bloqueado !== null"
      titulo="Eliminación bloqueada por integridad referencial"
      :descripcion="`«${bloqueado?.item.nombre ?? ''}» está en uso y no se puede eliminar.`"
      @update:abierto="bloqueado = null"
    >
      <div class="space-y-3 text-sm text-tenue">
        <div class="flex items-start gap-2 rounded-[8px] border border-riesgo-medio/35 bg-riesgo-medio/10 px-3 py-2.5">
          <ShieldAlert aria-hidden class="mt-0.5 size-4 shrink-0 text-riesgo-medio" />
          <p class="text-xs leading-relaxed text-riesgo-medio">
            Se detectaron <strong class="tabular">{{ bloqueado?.referencias ?? 0 }}</strong> referencias activas en otras
            entidades del sistema.
          </p>
        </div>
        <p class="text-xs leading-relaxed">
          Elimina primero las referencias o conserva el registro. La integridad referencial protege los datos de la
          autoevaluación, el cronograma y el explorador de procesos.
        </p>
        <p class="flex items-center gap-1.5 text-[10px] text-apagado">
          <BookOpen aria-hidden class="size-3" />
          También puedes restaurar los datos demo para volver al estado original.
        </p>
      </div>

      <template #pie>
        <Boton variante="secundario" @click="bloqueado = null">Entendido</Boton>
      </template>
    </Dialogo>

    <p v-if="!permisos.editarCatalogos" class="flex items-center gap-1.5 text-[10px] text-apagado">
      <XCircle aria-hidden class="size-3" />
      Las acciones de creación, edición y eliminación están deshabilitadas para el rol activo.
    </p>
  </div>
</template>
