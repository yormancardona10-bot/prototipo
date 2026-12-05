<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { ShieldCheck, X } from '@lucide/vue'
import { useSisgesstStore } from '@/stores/useSisgesstStore'
import { navegacionDe } from '@/lib/navegacion'
import { useNavegacionConTransicion } from '@/composables/useNavegacionConTransicion'

const props = defineProps<{ abierto: boolean }>()
const emit = defineEmits<{ cerrar: [] }>()

const store = useSisgesstStore()
const ruta = useRoute()
const items = computed(() => navegacionDe(store.permisos.secciones))
const navegar = useNavegacionConTransicion()

const CODIGO_MODULO: Record<string, string> = {
  panel: 'N-01',
  gemelo: 'N-02',
  procesos: 'N-03',
  gtc45: 'N-04',
  phva: 'N-05',
  cronograma: 'N-06',
  indicadores: 'N-07',
  catalogos: 'N-08',
}

function esActivo(destino: string): boolean {
  if (destino === '/app') return ruta.path === '/app'
  return ruta.path.startsWith(destino)
}

function alPulsarEscape(ev: KeyboardEvent): void {
  if (ev.key === 'Escape' && props.abierto) {
    emit('cerrar')
  }
}

onMounted(() => {
  document.addEventListener('keydown', alPulsarEscape)
})

onBeforeUnmount(() => {
  document.removeEventListener('keydown', alPulsarEscape)
})
</script>

<template>
  <button
    v-if="abierto"
    type="button"
    aria-label="Cerrar selector de módulos"
    class="no-imprimir fixed inset-0 z-40 bg-transparent"
    @click="emit('cerrar')"
  />

  <Transition
    enter-active-class="transition duration-200 ease-[cubic-bezier(0.16,1,0.3,1)]"
    enter-from-class="opacity-0 -translate-y-2 scale-[0.98]"
    enter-to-class="opacity-100 translate-y-0 scale-100"
    leave-active-class="transition duration-150 ease-in"
    leave-from-class="opacity-100 translate-y-0 scale-100"
    leave-to-class="opacity-0 -translate-y-2 scale-[0.98]"
  >
    <aside
      v-if="abierto"
      id="navegacion-lateral"
      aria-label="Selector desplegable de módulos"
      class="no-imprimir fixed left-4 top-[4.25rem] z-50 flex max-h-[calc(100dvh-5.25rem)] w-[min(22rem,calc(100vw-2rem))] flex-col overflow-hidden rounded-2xl border border-white/14 bg-emerald-950/15 p-3 shadow-[0_24px_64px_-18px_rgba(0,0,0,0.5)] backdrop-blur-2xl"
    >
      <div class="flex items-center justify-between gap-2 border-b border-white/10 px-2 pb-2.5">
        <RouterLink
          to="/"
          class="flex cursor-pointer items-center gap-2.5"
          title="Ir a Portada"
          @click.prevent="emit('cerrar'); navegar('/')"
        >
          <span class="flex size-8 items-center justify-center rounded-lg border border-riesgo-acento/40 bg-emerald-400/12 text-riesgo-acento">
            <ShieldCheck aria-hidden class="size-4" />
          </span>
          <span class="leading-tight">
            <span class="block text-sm font-bold tracking-[0.08em] text-texto">SISGESST</span>
            <span class="block text-[10px] uppercase tracking-[0.14em] text-apagado">Centro de mando</span>
          </span>
        </RouterLink>
        <button
          type="button"
          class="rounded-lg p-1.5 text-apagado transition-colors hover:bg-white/[0.08] hover:text-texto"
          aria-label="Cerrar menú"
          @click="emit('cerrar')"
        >
          <X aria-hidden class="size-4" />
        </button>
      </div>

      <div v-if="store.empresa" class="border-b border-white/10 px-2 py-2.5">
        <p class="truncate text-xs font-semibold text-texto">{{ store.empresa.nombre }}</p>
        <p class="mt-0.5 text-[11px] text-apagado">
          {{ store.empresa.ciudad }} · {{ store.empresa.trabajadores }} trabajadores
        </p>
      </div>

      <nav aria-label="Módulos del sistema" class="scroll-fino flex-1 overflow-y-auto py-2.5">
        <p class="etiqueta-seccion px-2 pb-2">Módulos disponibles</p>
        <ul class="space-y-1">
          <li v-for="item in items" :key="item.id">
            <RouterLink
              :to="item.ruta"
              :title="item.descripcion"
              class="group flex items-center gap-2.5 rounded-xl border px-2.5 py-2 text-xs font-medium text-tenue transition-colors hover:border-white/16 hover:bg-white/[0.07] hover:text-texto"
              :class="
                esActivo(item.ruta)
                  ? 'border-emerald-400/45 bg-emerald-400/12 !text-texto shadow-[0_0_18px_rgba(34,197,94,0.14)]'
                  : 'border-transparent bg-transparent'
              "
              @click="emit('cerrar')"
            >
              <component
                :is="item.icono"
                aria-hidden
                class="size-4 shrink-0 text-apagado transition-colors group-hover:text-riesgo-acento"
                :class="esActivo(item.ruta) && '!text-[#22C55E]'"
              />
              <span class="min-w-0 flex-1 truncate">{{ item.nombre }}</span>
              <span
                v-if="CODIGO_MODULO[item.id]"
                class="shrink-0 font-mono text-[9px] font-semibold"
                :class="esActivo(item.ruta) ? 'text-[#A3E635]' : 'text-apagado group-hover:text-[#2DD4BF]'"
              >
                {{ CODIGO_MODULO[item.id] }}
              </span>
            </RouterLink>
          </li>
        </ul>
      </nav>

      <div class="flex items-center justify-between gap-2 border-t border-white/10 px-2 pt-2.5">
        <span class="text-[10px] font-medium uppercase tracking-[0.12em] text-apagado">Rol activo</span>
        <span class="text-xs font-semibold text-texto">{{ store.nombreRol }}</span>
      </div>
    </aside>
  </Transition>
</template>
