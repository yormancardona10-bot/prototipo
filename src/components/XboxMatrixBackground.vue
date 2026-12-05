<script setup lang="ts">
import { ref } from 'vue'
import { useMouseSpotlight } from '@/composables/useMouseSpotlight'
import Globe from '@/components/ui/Globe.vue'

withDefaults(
  defineProps<{
    /** Muestra el globo orbital atmosférico en /app sin competir con otras escenas 3D */
    conGlobo?: boolean
  }>(),
  {
    conGlobo: false,
  },
)

const spotlightRef = ref<HTMLElement | null>(null)
useMouseSpotlight(spotlightRef, 310)
</script>

<template>
  <div
    class="xbox-fondo-global pointer-events-none fixed inset-0 z-0 overflow-hidden"
    aria-hidden="true"
  >
    <!-- Capa base abisal -->
    <div class="absolute inset-0 bg-[#050C08]" />

    <!-- Degradado radial esmeralda/cian sutil (atmósfera verde profunda) -->
    <div
      class="absolute inset-0"
      style="background: radial-gradient(circle at 30% 20%, rgba(16, 52, 32, 0.62) 0%, rgba(7, 24, 15, 0.5) 48%, #040906 100%)"
    />

    <!-- Retícula técnica fija de 32px -->
    <div
      class="absolute inset-0 opacity-85"
      style="background-image:
        linear-gradient(to right, oklch(0.5 0.15 148 / 0.18) 1px, transparent 1px),
        linear-gradient(to bottom, oklch(0.5 0.15 148 / 0.18) 1px, transparent 1px);
        background-size: 32px 32px;"
    />

    <!-- Aurora sutil -->
    <div class="aurora-xbox absolute -inset-[20%] opacity-90" />

    <!-- Línea de escaneo -->
    <div class="linea-escaneo absolute inset-x-0 top-0 h-40" />

    <!-- Horizonte orbital del globo conservado para el dashboard -->
    <div
      v-if="conGlobo"
      class="pointer-events-none absolute inset-x-0 -bottom-[200px] flex select-none justify-center overflow-hidden sm:-bottom-[270px] lg:-bottom-[320px]"
    >
      <div
        class="h-[580px] w-[580px] opacity-45 [mask-image:radial-gradient(ellipse_at_center,black_32%,transparent_74%)] sm:h-[760px] sm:w-[760px] lg:h-[900px] lg:w-[900px]"
      >
        <Globe />
      </div>
    </div>

    <!-- Luz radial GPU que sigue el cursor sin repintado de pantalla completa -->
    <div
      ref="spotlightRef"
      class="pointer-events-none fixed left-0 top-0 h-[620px] w-[620px] opacity-0 transition-opacity duration-300 will-change-transform"
      style="
        background: radial-gradient(circle, rgba(45, 212, 191, 0.14) 0%, transparent 66%);
        mix-blend-mode: screen;
      "
    />

    <!-- Vigneta inferior -->
    <div class="absolute inset-x-0 bottom-0 h-48 bg-gradient-to-t from-[#050C08] to-transparent" />
  </div>
</template>
