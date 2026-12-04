<script setup lang="ts">
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Menu, Sun, Volume2, VolumeX, Home } from '@lucide/vue'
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

const tituloCalculado = computed(() => {
  if (route.path.endsWith('/informe')) return 'Informe ejecutivo imprimible'
  return navegacionPorRuta(route.path)?.nombre ?? props.titulo
})
</script>

<template>
  <header class="no-imprimir sticky top-0 z-30 bg-transparent">
    <div class="flex h-16 items-center gap-2 px-4 sm:px-6">
      <Boton
        variante="fantasma"
        tamano="icono"
        class="lg:hidden"
        aria-label="Abrir menú de navegación"
        :aria-expanded="menuAbierto"
        aria-controls="navegacion-lateral"
        @click="emit('abrirMenu')"
      >
        <Menu aria-hidden class="size-4" />
      </Boton>

      <div class="flex min-w-0 flex-1 items-center gap-3">
        <div class="min-w-0 flex-1">
          <p class="etiqueta-seccion hidden truncate xl:block">Centro de mando táctico</p>
          <p class="truncate text-sm font-semibold text-texto">{{ tituloCalculado }}</p>
        </div>
        <!-- Botón Portada visible desde sm -->
        <Boton
          v-if="!menuAbierto"
          variante="fantasma"
          tamano="sm"
          class="hidden shrink-0 items-center gap-1.5 border border-[#22C55E]/40 bg-[#0F1E14]/70 text-[#E7EEF8] hover:border-[#A3E635] hover:bg-[#132A1C] sm:inline-flex"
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

      <div aria-hidden class="mx-1 hidden h-5 w-px md:block" />

      <div class="flex items-center gap-1.5">
        <CommandPalette />
        <Boton
          :variante="modoPlanta ? 'primario' : 'fantasma'"
          tamano="icono"
          :aria-pressed="modoPlanta"
          :aria-label="modoPlanta ? 'Desactivar modo Supervisión en Planta' : 'Activar modo Supervisión en Planta (alto contraste)'"
          title="Supervisión en Planta (alto contraste solar)"
          :class="!modoPlanta && 'border border-xbox-borde bg-[#0F1E14]/70 text-tenue hover:text-texto'"
          @click="emit('alternarModoPlanta')"
        >
          <Sun aria-hidden class="size-4" />
        </Boton>
        <Boton
          variante="fantasma"
          tamano="icono"
          :aria-pressed="!silenciado"
          :aria-label="silenciado ? 'Activar audio táctico' : 'Silenciar audio táctico'"
          :title="silenciado ? 'Audio táctico silenciado' : 'Audio táctico activo'"
          class="border border-xbox-borde bg-[#0F1E14]/70 text-tenue hover:text-texto"
          @click="alternar"
        >
          <VolumeX v-if="silenciado" aria-hidden class="size-4" />
          <Volume2 v-else aria-hidden class="size-4 text-riesgo-acento" />
        </Boton>
        <VozTactica />
        <ModalDescargaApk compacto />
        <BotonRestaurarDemo />
        <SddArchitectureDrawer />
      </div>
    </div>
    <div class="px-4 py-2 md:hidden">
      <SelectorEmpresa clase="w-full [&_select]:max-w-none" />
    </div>
  </header>
</template>
