<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ChevronDown, Home, LayoutGrid, SlidersHorizontal, Sun, Volume2, VolumeX } from '@lucide/vue'
import { navegacionPorRuta } from '@/lib/navegacion'
import { useSonidoTactico } from '@/composables/useSonidoTactico'
import { reproducirRespuestaVoz } from '@/lib/sonidoTactico'
import Boton from '@/components/ui/Boton.vue'
import CommandPalette from './CommandPalette.vue'
import BotonRestaurarDemo from './BotonRestaurarDemo.vue'
import SddArchitectureDrawer from './SddArchitectureDrawer.vue'
import SelectorEmpresa from './SelectorEmpresa.vue'
import SelectorRol from './SelectorRol.vue'
import VozTactica from './VozTactica.vue'
import ModalDescargaApk from './ModalDescargaApk.vue'

const props = defineProps<{ titulo: string; menuAbierto: boolean; modoPlanta: boolean }>()
const emit = defineEmits<{ abrirMenu: []; alternarModoPlanta: [] }>()

const route = useRoute()
const router = useRouter()
const { silenciado, alternar } = useSonidoTactico()

const herramientasAbiertas = ref(false)
const herramientasRef = ref<HTMLElement | null>(null)

const tituloCalculado = computed(() => {
  if (route.path.endsWith('/informe')) return 'Informe ejecutivo imprimible'
  return navegacionPorRuta(route.path)?.nombre ?? props.titulo
})

function alternarHerramientas(): void {
  herramientasAbiertas.value = !herramientasAbiertas.value
}

function alHacerClicFuera(ev: MouseEvent): void {
  if (!herramientasAbiertas.value) return
  const objetivo = ev.target as HTMLElement | null
  if (!objetivo) return
  if (herramientasRef.value?.contains(objetivo)) return
  if (objetivo.closest('[role="dialog"]')) return
  herramientasAbiertas.value = false
}

function alPulsarEscape(ev: KeyboardEvent): void {
  if (ev.key === 'Escape' && herramientasAbiertas.value) {
    herramientasAbiertas.value = false
  }
}

onMounted(() => {
  document.addEventListener('pointerdown', alHacerClicFuera)
  document.addEventListener('keydown', alPulsarEscape)
})

onBeforeUnmount(() => {
  document.removeEventListener('pointerdown', alHacerClicFuera)
  document.removeEventListener('keydown', alPulsarEscape)
})
</script>

<template>
  <header class="no-imprimir sticky top-0 z-30 border-b border-white/[0.08] bg-transparent backdrop-blur-md">
    <div class="flex h-15 items-center gap-2 px-4 sm:px-6">
      <Boton
        variante="fantasma"
        tamano="sm"
        class="shrink-0 gap-1.5 border backdrop-blur-md transition-colors"
        :class="
          menuAbierto
            ? 'border-riesgo-acento/55 bg-emerald-400/12 text-texto shadow-[0_0_20px_rgba(45,212,191,0.16)]'
            : 'border-white/14 bg-white/[0.04] text-tenue hover:border-riesgo-seguro/45 hover:bg-white/[0.08] hover:text-texto'
        "
        aria-label="Desplegar módulos del sistema"
        :aria-expanded="menuAbierto"
        aria-controls="navegacion-lateral"
        @click="emit('abrirMenu')"
      >
        <LayoutGrid aria-hidden class="size-3.5 text-riesgo-acento" />
        <span>Módulos</span>
        <ChevronDown
          aria-hidden
          class="size-3.5 transition-transform duration-200"
          :class="menuAbierto && 'rotate-180 text-riesgo-acento'"
        />
      </Boton>

      <div class="flex min-w-0 flex-1 items-center gap-3">
        <div class="min-w-0 flex-1">
          <p class="etiqueta-seccion hidden truncate xl:block">Centro de mando táctico</p>
          <p class="truncate text-sm font-semibold text-texto">{{ tituloCalculado }}</p>
        </div>

        <Boton
          variante="fantasma"
          tamano="sm"
          class="hidden shrink-0 items-center gap-1.5 border border-white/14 bg-white/[0.04] text-[#E7EEF8] backdrop-blur-md hover:border-[#A3E635]/60 hover:bg-white/[0.08] sm:inline-flex"
          aria-label="Portada"
          title="Volver a la portada"
          @click="router.push('/'); reproducirRespuestaVoz('inicio')"
        >
          <Home aria-hidden class="size-3.5" />
          <span>Portada</span>
        </Boton>
      </div>

      <div class="hidden items-center gap-2 md:flex">
        <SelectorEmpresa />
        <SelectorRol />
      </div>

      <div aria-hidden class="mx-1 hidden h-5 w-px bg-xbox-borde/40 md:block" />

      <div class="flex items-center gap-1.5">
        <CommandPalette />
        <ModalDescargaApk compacto />

        <div ref="herramientasRef" class="relative">
          <Boton
            variante="fantasma"
            tamano="sm"
            :aria-expanded="herramientasAbiertas"
            aria-controls="menu-herramientas-barra"
            aria-label="Herramientas tácticas del centro de mando"
            class="border border-white/14 bg-white/[0.04] text-tenue backdrop-blur-md hover:border-riesgo-acento/60 hover:bg-white/[0.08] hover:text-texto"
            @click="alternarHerramientas"
          >
            <SlidersHorizontal aria-hidden class="size-3.5 text-riesgo-acento" />
            <span class="hidden sm:inline">Herramientas</span>
            <ChevronDown
              aria-hidden
              class="size-3.5 transition-transform duration-200"
              :class="herramientasAbiertas && 'rotate-180'"
            />
          </Boton>

          <div
            v-show="herramientasAbiertas"
            id="menu-herramientas-barra"
            role="region"
            aria-label="Opciones y utilidades del tablero"
            class="absolute right-0 top-[calc(100%+0.5rem)] z-40 w-72 rounded-2xl border border-white/15 bg-emerald-950/20 p-3 shadow-[0_24px_50px_-16px_rgba(0,0,0,0.6)] backdrop-blur-2xl"
          >
            <p class="mb-2 px-1 font-mono text-[10px] uppercase tracking-[0.14em] text-apagado">
              Utilidades del centro de mando
            </p>

            <div class="space-y-1.5">
              <div class="flex items-center justify-between gap-2 rounded-lg border border-white/8 bg-[#0C1912]/80 px-2.5 py-2">
                <div class="min-w-0">
                  <p class="text-xs font-medium text-texto">Modo Planta</p>
                  <p class="text-[10px] text-apagado">Alto contraste solar</p>
                </div>
                <Boton
                  :variante="modoPlanta ? 'primario' : 'fantasma'"
                  tamano="icono"
                  :aria-pressed="modoPlanta"
                  :aria-label="modoPlanta ? 'Desactivar modo Supervisión en Planta' : 'Activar modo Supervisión en Planta (alto contraste)'"
                  :class="!modoPlanta && 'border border-xbox-borde bg-[#0F1E14]/70 text-tenue hover:text-texto'"
                  @click="emit('alternarModoPlanta')"
                >
                  <Sun aria-hidden class="size-4" />
                </Boton>
              </div>

              <div class="flex items-center justify-between gap-2 rounded-lg border border-white/8 bg-[#0C1912]/80 px-2.5 py-2">
                <div class="min-w-0">
                  <p class="text-xs font-medium text-texto">Audio táctico</p>
                  <p class="text-[10px] text-apagado">{{ silenciado ? 'Silenciado' : 'Retroalimentación activa' }}</p>
                </div>
                <Boton
                  variante="fantasma"
                  tamano="icono"
                  :aria-pressed="!silenciado"
                  :aria-label="silenciado ? 'Activar audio táctico' : 'Silenciar audio táctico'"
                  class="border border-xbox-borde bg-[#0F1E14]/70 text-tenue hover:text-texto"
                  @click="alternar"
                >
                  <VolumeX v-if="silenciado" aria-hidden class="size-4" />
                  <Volume2 v-else aria-hidden class="size-4 text-riesgo-acento" />
                </Boton>
              </div>

              <div class="flex items-center justify-between gap-2 rounded-lg border border-white/8 bg-[#0C1912]/80 px-2.5 py-2">
                <div class="min-w-0">
                  <p class="text-xs font-medium text-texto">Comandos de voz</p>
                  <p class="text-[10px] text-apagado">Control local es-CO</p>
                </div>
                <VozTactica />
              </div>

              <div class="flex items-center justify-between gap-2 rounded-lg border border-white/8 bg-[#0C1912]/80 px-2.5 py-2">
                <div class="min-w-0">
                  <p class="text-xs font-medium text-texto">Arquitectura SDD</p>
                  <p class="text-[10px] text-apagado">Telemetría y diseño local</p>
                </div>
                <SddArchitectureDrawer />
              </div>

              <div class="flex items-center justify-between gap-2 rounded-lg border border-white/8 bg-[#0C1912]/80 px-2.5 py-2">
                <div class="min-w-0">
                  <p class="text-xs font-medium text-texto">Reiniciar demo</p>
                  <p class="text-[10px] text-apagado">Restaurar datos iniciales</p>
                </div>
                <BotonRestaurarDemo compacto />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <div class="border-t border-xbox-borde/20 px-4 py-2 md:hidden">
      <SelectorEmpresa clase="w-full [&_select]:max-w-none" />
    </div>
  </header>
</template>

