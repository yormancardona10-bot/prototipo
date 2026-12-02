<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { Command, CornerDownLeft, Search } from '@lucide/vue'
import { DialogContent, DialogOverlay, DialogPortal, DialogRoot, DialogTitle } from 'reka-ui'
import { useSisgesstStore } from '@/stores/useSisgesstStore'
import { navegacionDe } from '@/lib/navegacion'
import { ROLES } from '@/lib/normativa'
import { cn } from '@/lib/cn'
import type { Rol } from '@/data/types'

interface AccionPaleta {
  id: string
  grupo: string
  titulo: string
  detalle?: string
  atajo?: string
  ejecutar: () => void
}

const store = useSisgesstStore()
const router = useRouter()
const abierto = ref(false)
const busqueda = ref('')
const entrada = ref<HTMLInputElement | null>(null)

const acciones = computed<AccionPaleta[]>(() => {
  const modulos = navegacionDe(store.permisos.secciones).map((item) => ({
    id: `modulo-${item.id}`,
    grupo: 'Módulos',
    titulo: item.nombre,
    detalle: item.descripcion,
    atajo: item.ruta,
    ejecutar: () => void router.push(item.ruta),
  }))
  const roles = ROLES.map((item) => ({
    id: `rol-${item.id}`,
    grupo: 'Roles',
    titulo: `Cambiar a ${item.nombre}`,
    detalle: item.descripcion,
    ejecutar: () => store.despachar({ tipo: 'cambiarRol', rol: item.id as Rol }),
  }))
  const tacticas: AccionPaleta[] = [
    {
      id: 'filtro-critico',
      grupo: 'Acciones tácticas',
      titulo: 'Filtrar peligros Nivel I',
      detalle: 'Abre el laboratorio GTC-45 con el filtro crítico activo.',
      atajo: 'Nivel I',
      ejecutar: () => void router.push('/app/gtc45?nivel=I'),
    },
    {
      id: 'modo-termico',
      grupo: 'Acciones tácticas',
      titulo: 'Abrir Gemelo con Modo Térmico',
      detalle: 'Activa la termografía industrial del visor 3D.',
      atajo: 'Térmico',
      ejecutar: () => void router.push(`/app/gemelo?termico=1&ejecucion=${Date.now()}`),
    },
    {
      id: 'modo-planta',
      grupo: 'Acciones tácticas',
      titulo: 'Alternar Supervisión en Planta',
      detalle: 'Activa el modo de alto contraste solar.',
      atajo: 'Sol',
      ejecutar: () => {
        const activo = document.documentElement.getAttribute('data-plant-mode') === 'high-contrast'
        if (activo) document.documentElement.removeAttribute('data-plant-mode')
        else document.documentElement.setAttribute('data-plant-mode', 'high-contrast')
      },
    },
  ]
  return [...tacticas, ...modulos, ...roles]
})

const filtradas = computed(() => {
  const texto = busqueda.value.trim().toLowerCase()
  if (!texto) return acciones.value
  return acciones.value.filter((accion) =>
    `${accion.titulo} ${accion.detalle ?? ''} ${accion.grupo}`.toLowerCase().includes(texto),
  )
})

function abrir(): void {
  abierto.value = true
  busqueda.value = ''
  void nextTick(() => entrada.value?.focus())
}

function ejecutar(accion: AccionPaleta): void {
  abierto.value = false
  accion.ejecutar()
}

function alTeclear(evento: KeyboardEvent): void {
  if ((evento.ctrlKey || evento.metaKey) && evento.key.toLowerCase() === 'k') {
    evento.preventDefault()
    if (abierto.value) abierto.value = false
    else abrir()
  }
}

watch(abierto, (valor) => {
  if (valor) void nextTick(() => entrada.value?.focus())
})

onMounted(() => window.addEventListener('keydown', alTeclear))
onBeforeUnmount(() => window.removeEventListener('keydown', alTeclear))
</script>

<template>
  <button
    type="button"
    class="inline-flex size-9 items-center justify-center rounded-[7px] border border-xbox-borde bg-[#0F1E14]/70 text-tenue transition-colors hover:border-riesgo-acento/40 hover:text-texto"
    aria-label="Abrir paleta de comandos rápida (Ctrl + K)"
    title="Paleta de comandos (Ctrl + K)"
    @click="abrir"
  >
    <Command aria-hidden class="size-4" />
  </button>

  <DialogRoot v-model:open="abierto">
    <DialogPortal>
      <DialogOverlay class="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm" />
      <DialogContent
        class="fixed left-1/2 top-[12vh] z-50 w-[calc(100vw-2rem)] max-w-xl -translate-x-1/2 overflow-hidden rounded-[10px] border border-riesgo-acento/35 bg-[#0B1710] shadow-[0_30px_90px_-20px_rgba(0,0,0,0.9)] focus:outline-none"
        aria-label="Paleta de comandos operativa"
      >
        <DialogTitle class="sr-only">Paleta de comandos operativa</DialogTitle>
        <div class="flex items-center gap-2.5 border-b border-xbox-borde px-4 py-3">
          <Search aria-hidden class="size-4 shrink-0 text-apagado" />
          <input
            ref="entrada"
            v-model="busqueda"
            type="search"
            placeholder="Buscar módulo, rol o acción táctica…"
            aria-label="Buscar comando operativo"
            class="min-w-0 flex-1 bg-transparent text-sm text-texto placeholder:text-apagado focus:outline-none"
          />
          <kbd class="rounded border border-xbox-borde bg-[#0F1E14] px-1.5 py-0.5 font-mono text-[9px] text-apagado">ESC</kbd>
        </div>

        <div class="scroll-fino max-h-[55vh] overflow-y-auto p-2">
          <p v-if="filtradas.length === 0" class="px-3 py-6 text-center text-xs text-apagado">
            No hay comandos que coincidan con «{{ busqueda }}».
          </p>
          <ul v-else class="space-y-0.5">
            <li v-for="accion in filtradas" :key="accion.id">
              <button
                type="button"
                class="flex w-full items-center justify-between gap-3 rounded-[9px] px-3 py-2 text-left transition-colors hover:bg-[#16241C] focus-visible:bg-[#16241C] focus-visible:outline-none"
                @click="ejecutar(accion)"
              >
                <span class="flex min-w-0 items-center gap-2.5">
                  <span class="flex size-7 shrink-0 items-center justify-center rounded-[7px] border border-xbox-borde bg-[#0C1811] text-riesgo-acento">
                    <CornerDownLeft aria-hidden class="size-3.5" />
                  </span>
                  <span class="min-w-0">
                    <span class="block text-xs font-semibold text-texto">{{ accion.titulo }}</span>
                    <span v-if="accion.detalle" class="mt-0.5 block truncate text-[10px] text-apagado">{{ accion.detalle }}</span>
                  </span>
                </span>
                <span class="shrink-0 font-mono text-[9px] uppercase tracking-wide text-apagado">{{ accion.atajo ?? accion.grupo }}</span>
              </button>
            </li>
          </ul>
        </div>

        <div class="flex items-center justify-between border-t border-xbox-borde px-4 py-2 text-[9px] text-apagado">
          <span>{{ filtradas.length }} comandos</span>
          <span :class="cn('rounded px-1.5 py-0.5', 'border border-xbox-borde')">Ctrl + K</span>
        </div>
      </DialogContent>
    </DialogPortal>
  </DialogRoot>
</template>
