<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import { useSisgesstStore } from '@/stores/useSisgesstStore'
import Sidebar from '@/components/layout/Sidebar.vue'
import BarraTactica from '@/components/layout/BarraTactica.vue'
import AvisoAlmacenamiento from '@/components/layout/AvisoAlmacenamiento.vue'

const store = useSisgesstStore()
const ruta = useRoute()
const menuAbierto = ref(false)
const modoPlanta = ref(false)

const titulo = computed(() => ruta.meta.titulo ?? 'Panel de mando')

function alternarModoPlanta(): void {
  modoPlanta.value = !modoPlanta.value
  if (modoPlanta.value) document.documentElement.setAttribute('data-plant-mode', 'high-contrast')
  else document.documentElement.removeAttribute('data-plant-mode')
}

function cerrarMenu(): void {
  menuAbierto.value = false
}

// El router usa hash: un href="#contenido" cambiaría la ruta. Se enfoca el main
// sin tocar la URL.
function saltarAlContenido(): void {
  const contenido = document.getElementById('contenido')
  contenido?.focus({ preventScroll: true })
  contenido?.scrollIntoView({ block: 'start' })
}

onMounted(() => {
  modoPlanta.value = document.documentElement.getAttribute('data-plant-mode') === 'high-contrast'
})

onBeforeUnmount(() => {
  document.documentElement.removeAttribute('data-plant-mode')
})
</script>

<template>
  <div class="relative z-10 min-h-dvh lg:grid lg:grid-cols-[272px_minmax(0,1fr)]">
    <a
      href="#contenido"
      class="no-imprimir sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[60] focus:rounded focus:bg-riesgo-acento focus:px-3 focus:py-2 focus:text-xs focus:font-bold focus:text-[#04241f]"
      @click.prevent="saltarAlContenido"
    >
      Saltar al contenido
    </a>

    <Sidebar :abierto="menuAbierto" @cerrar="cerrarMenu" />

    <div class="flex min-w-0 flex-col">
      <BarraTactica
        :titulo="titulo"
        :menu-abierto="menuAbierto"
        :modo-planta="modoPlanta"
        @abrir-menu="menuAbierto = true"
        @alternar-modo-planta="alternarModoPlanta"
      />

      <main id="contenido" tabindex="-1" class="min-w-0 flex-1 px-4 py-6 outline-none sm:px-6 lg:px-8 lg:py-8">
        <div class="mx-auto w-full max-w-[1440px] space-y-5">
          <AvisoAlmacenamiento v-if="store.diagnostico.mensaje" />
          <RouterView v-slot="{ Component, route }">
            <Transition name="pagina" mode="out-in">
              <component :is="Component" :key="route.path" />
            </Transition>
          </RouterView>
        </div>
      </main>

      <footer class="no-imprimir border-t border-xbox-borde/25 px-4 py-4 text-[10px] leading-relaxed text-apagado sm:px-6 lg:px-8">
        SISGESST · Prototipo frontend con datos simulados · Resolución 0312 de 2019 y GTC-45 · Los resultados no
        constituyen una autoevaluación oficial.
      </footer>
    </div>
  </div>
</template>
