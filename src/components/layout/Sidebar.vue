<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { Radio, ShieldCheck, X } from '@lucide/vue'
import { useSisgesstStore } from '@/stores/useSisgesstStore'
import { navegacionDe } from '@/lib/navegacion'
import { useNavegacionConTransicion } from '@/composables/useNavegacionConTransicion'

defineProps<{ abierto: boolean }>()
const emit = defineEmits<{ cerrar: [] }>()

const store = useSisgesstStore()
const ruta = useRoute()
const items = computed(() => navegacionDe(store.permisos.secciones))
const navegar = useNavegacionConTransicion()

function esActivo(destino: string): boolean {
  if (destino === '/app') return ruta.path === '/app'
  return ruta.path.startsWith(destino)
}
</script>

<template>
  <Transition name="fundido">
    <button
      v-if="abierto"
      type="button"
      aria-label="Cerrar menú de navegación"
      class="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm lg:hidden"
      @click="emit('cerrar')"
    />
  </Transition>

  <aside
    id="navegacion-lateral"
    class="no-imprimir fixed inset-y-0 left-0 z-50 flex w-[272px] flex-col border-r border-xbox-borde bg-[#09150E]/92 transition-transform duration-200 ease-out lg:sticky lg:top-0 lg:z-20 lg:h-dvh lg:translate-x-0"
    :class="abierto ? 'translate-x-0' : '-translate-x-full'"
  >
    <div class="flex h-16 items-center justify-between gap-2 border-b border-xbox-borde px-4">
      <RouterLink to="/" class="flex items-center gap-2.5 cursor-pointer" title="Ir a Portada" @click="navegar('/')">
        <span class="relative flex size-9 items-center justify-center rounded-[9px] border border-riesgo-acento/35 bg-riesgo-acento/10 text-riesgo-acento">
          <ShieldCheck aria-hidden class="size-5" />
          <span class="absolute -right-0.5 -top-0.5 size-2 rounded-full border border-[#050B07] bg-riesgo-seguro" />
        </span>
        <span class="leading-tight">
          <span class="block text-sm font-bold tracking-[0.08em] text-texto">SISGESST</span>
          <span class="block text-[10px] uppercase tracking-[0.14em] text-apagado">Centro de mando SST</span>
        </span>
      </RouterLink>
      <button
        type="button"
        class="rounded p-1.5 text-apagado transition-colors hover:text-texto lg:hidden"
        aria-label="Cerrar menú"
        @click="emit('cerrar')"
      >
        <X aria-hidden class="size-4" />
      </button>
    </div>

    <div class="border-b border-xbox-borde px-4 py-3.5">
      <div class="flex items-center gap-2 rounded-[8px] border border-riesgo-seguro/25 bg-riesgo-seguro/8 px-2.5 py-1.5">
        <span class="punto-vivo" aria-hidden />
        <p class="text-[10px] font-semibold uppercase tracking-[0.12em] text-riesgo-seguro">Modo demo · sin red</p>
      </div>
      <div v-if="store.empresa" class="mt-3">
        <p class="text-xs font-semibold leading-snug text-texto">{{ store.empresa.nombre }}</p>
        <p class="mt-0.5 font-mono text-[10px] text-apagado">NIT {{ store.empresa.nit }}</p>
        <p class="mt-1 text-[11px] text-tenue">{{ store.empresa.ciudad }} · {{ store.empresa.trabajadores }} trabajadores</p>
      </div>
    </div>

    <nav aria-label="Módulos del sistema" class="scroll-fino flex-1 overflow-y-auto px-3 py-3">
      <p class="etiqueta-seccion px-2 pb-2">Operación</p>
      <ul class="space-y-0.5">
        <li v-for="item in items" :key="item.id">
          <RouterLink
            :to="item.ruta"
            class="group flex items-start gap-2.5 rounded-[8px] border-l-[3px] border-transparent px-2.5 py-2 text-xs font-medium text-tenue transition-colors hover:bg-[#16241C]/70 hover:text-texto"
            :class="esActivo(item.ruta) && '!border-riesgo-acento bg-[#16241C] pl-3 !text-texto'"
            @click="emit('cerrar')"
          >
            <component
              :is="item.icono"
              aria-hidden
              class="mt-0.5 size-4 shrink-0 text-apagado transition-colors group-hover:text-riesgo-acento"
              :class="esActivo(item.ruta) && '!text-riesgo-acento'"
            />
            <span class="min-w-0">
              <span class="block leading-tight">{{ item.nombre }}</span>
              <span class="mt-0.5 hidden text-[10px] font-normal leading-snug text-apagado xl:block">{{ item.descripcion }}</span>
            </span>
          </RouterLink>
        </li>
      </ul>

      <div class="mt-4 rounded-[8px] border border-xbox-borde bg-[#0C1811]/70 px-3 py-2.5">
        <p class="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-tenue">
          <Radio aria-hidden class="size-3 text-riesgo-acento" />
          Rol activo
        </p>
        <p class="mt-1 text-xs font-semibold text-texto">{{ store.nombreRol }}</p>
        <p class="mt-1 text-[10px] leading-relaxed text-apagado">{{ store.rolInfo?.descripcion }}</p>
      </div>
    </nav>

    <div class="border-t border-xbox-borde px-4 py-3">
      <p class="text-[10px] leading-relaxed text-apagado">
        Demostración con datos simulados. No hay backend, autenticación ni envío de información.
      </p>
    </div>
  </aside>
</template>
