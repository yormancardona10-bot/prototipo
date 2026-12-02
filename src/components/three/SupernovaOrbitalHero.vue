<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch, defineEmits } from 'vue'

const emit = defineEmits<{ (e: 'navegar', ruta: string): void }>()

// Referencia al contenedor Three.js
const contenedorRef = ref<HTMLElement | null>(null)

// Estado WebGL
const errorWebgl = ref(false)

function soportaWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas')
    return Boolean(window.WebGLRenderingContext && (canvas.getContext('webgl2') || canvas.getContext('webgl')))
  } catch {
    return false
  }
}

watch(
  () => soportaWebGL(),
  (soporte) => {
    if (!soporte) errorWebgl.value = true
  }
)

// 5 estrellas orbitando como botones
const estrellas = ref([
  { id: 1, ruta: '/app', color: '#A3E635', angulo: 0, congelada: false },
  { id: 2, ruta: '/app/gemelo', color: '#2DD4BF', angulo: Math.PI / 2, congelada: false },
  { id: 3, ruta: '/app/gtc45', color: '#F59E0B', angulo: Math.PI, congelada: false },
  { id: 4, ruta: '/app/autoevaluacion', color: '#22C55E', angulo: Math.PI * 3 / 2, congelada: false },
  { id: 5, ruta: '/app/informe', color: '#38BDF8', angulo: Math.PI * 2 * 0.7, congelada: false },
])

// Radio de órbita
const radioOrbita = ref(8)

// Pointer para inclinación suave
const puntero = { x: 0, y: 0 }

const onPointerMove = (evento: PointerEvent) => {
  const contenedor = contenedorRef.value
  if (!contenedor) return
  puntero.x = ((evento.clientX - contenedor.getBoundingClientRect().left) / contenedor.clientWidth) * 2 - 1
  puntero.y = -((evento.clientY - contenedor.getBoundingClientRect().top) / contenedor.clientHeight) * 2 + 1
}

const onPointerLeave = () => {
  puntero.x = 0
  puntero.y = 0
}

// Inicializar listeners al montar
onMounted(() => {
  const contenedor = contenedorRef.value
  if (!contenedor) return

  // listeners de puntero
  contenedor.addEventListener('pointermove', onPointerMove, { passive: true })
  contenedor.addEventListener('pointerleave', onPointerLeave)

  // IntersectionObserver para pause automático
  const observador = new IntersectionObserver(
    (entradas) => {
      if (entradas[0].isIntersecting) {
        // reanudar
      }
    },
    { threshold: 0.1 }
  )
  observador.observe(contenedor)

  // Visibility change
  const handleVisibility = () => {
    if (document.hidden) {
      // pause automática
    }
  }
  document.addEventListener('visibilitychange', handleVisibility)
})

onBeforeUnmount(() => {
  const contenedor = contenedorRef.value
  if (contenedor) {
    contenedor.removeEventListener('pointermove', onPointerMove)
    contenedor.removeEventListener('pointerleave', onPointerLeave)
  }
  document.removeEventListener('visibilitychange', () => {})
})
</script>

<template>
  <div ref="contenedorRef" class="relative w-full h-[500px] overflow-hidden">
    <p v-if="errorWebgl" class="absolute inset-0 flex items-center justify-center text-center text-sm text-[#9FB3C8]">
      Entorno 3D en modo de ahorro gráfico. Usa los módulos inferiores para navegar.
    </p>
    <div v-else class="absolute inset-0">
      <!-- Estrellas orbitantes como botones -->
      <div
        v-for="(estrella, index) in estrellas"
        :key="estrella.id"
        class="absolute flex size-12 items-center justify-center rounded-full border-2 border-opacity-50 border-[{estrella.color}] bg-[{estrella.color}] opacity-80 hover:opacity-100 hover:text-white transition-opacity duration-200 cursor-pointer"
        :style="{
          left: '50%',
          top: '50%',
          transform: 'translate(-50%, -50%) rotate(' + estrella.angulo + 'rad) translate(' + radioOrbita + 'px)'
        }"
        @click="navegarA(estrella.ruta)"
        :title="\"Ir a \" + estrella.ruta"
      >
        <span class="size-6 text-[{estrella.color}] font-bold">{{ estrella.id }}</span>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* Pausa automática con movimiento reducido */
@media (prefers-reduced-motion: reduce) {
  .supernova-estrella {
    transition: none !important;
  }
}
</style>