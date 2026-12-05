<script setup lang="ts">
import { onBeforeUnmount, onMounted } from 'vue'
import { ArrowRight, Sparkles, X } from '@lucide/vue'
import { useCargadorInteractivo } from '@/composables/useCargadorInteractivo'
import CoinFlipEsculturaHero from '@/components/three/CoinFlipEsculturaHero.vue'

const cargador = useCargadorInteractivo()

function alPulsarTecla(ev: KeyboardEvent): void {
  if (ev.key === 'Escape' && cargador.activo.value) {
    cargador.finalizarCarga()
  }
}

onMounted(() => {
  window.addEventListener('keydown', alPulsarTecla)
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', alPulsarTecla)
})
</script>

<template>
  <Transition
    enter-active-class="transition duration-300 ease-out"
    enter-from-class="opacity-0 scale-[1.01]"
    leave-active-class="transition duration-250 ease-in"
    leave-to-class="opacity-0"
  >
    <div
      v-if="cargador.activo.value"
      id="pantalla-carga-interactiva"
      role="dialog"
      aria-modal="true"
      aria-label="Pantalla de carga interactiva del módulo"
      class="no-imprimir fixed inset-0 z-[80] flex flex-col justify-between overflow-y-auto bg-[#030705]/96 px-4 py-5 backdrop-blur-xl sm:px-8 sm:py-7"
    >
      <!-- Aura sutil de profundidad sin saturación -->
      <div
        aria-hidden="true"
        class="pointer-events-none fixed inset-0"
        style="
          background:
            radial-gradient(circle at 50% 42%, rgba(45, 212, 191, 0.12) 0%, rgba(34, 197, 94, 0.05) 34%, transparent 68%);
        "
      />

      <!-- Cabecera minimalista -->
      <div class="relative z-10 mx-auto flex w-full max-w-5xl items-center justify-between gap-4">
        <div class="flex items-center gap-2.5">
          <span class="flex size-8 items-center justify-center rounded-lg border border-[#2DD4BF]/40 bg-[#0A1811] text-[#2DD4BF]">
            <Sparkles aria-hidden="true" class="size-4" />
          </span>
          <div>
            <p class="font-mono text-[10px] uppercase tracking-[0.18em] text-[#2DD4BF]">
              SISGESST · Carga interactiva 3D
            </p>
            <p class="text-xs font-medium text-[#9FB3C8]">
              Explora o gira el medallón mientras sincronizamos el entorno
            </p>
          </div>
        </div>

        <button
          type="button"
          class="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#08130D]/90 px-3 py-1.5 text-xs font-semibold text-[#D6E8DC] transition hover:border-[#2DD4BF]/60 hover:text-white"
          @click="cargador.finalizarCarga()"
        >
          <span>Saltar</span>
          <X aria-hidden="true" class="size-3.5" />
        </button>
      </div>

      <!-- Escenario central 3D interactivo (CoinFlip 5 fases) -->
      <div
        class="relative z-10 mx-auto my-2 flex w-full max-w-4xl flex-1 flex-col items-center justify-center"
        @pointerdown="cargador.notificarInteraccion()"
        @click="cargador.notificarInteraccion()"
      >
        <CoinFlipEsculturaHero />
      </div>

      <!-- Barra de progreso y entrada rápida -->
      <div class="relative z-10 mx-auto w-full max-w-2xl rounded-2xl border border-[#2DD4BF]/25 bg-[#07120C]/88 p-4 shadow-[0_24px_60px_-24px_rgba(0,0,0,0.9)] backdrop-blur-md">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div class="min-w-0 flex-1">
            <p class="truncate text-sm font-bold text-[#F0FDF4]">
              {{ cargador.tituloModulo.value }}
            </p>
            <p class="mt-0.5 truncate text-xs text-[#9FB3C8]">
              {{ cargador.subtituloModulo.value }}
            </p>
          </div>

          <div class="flex items-center gap-3">
            <span class="tabular font-mono text-xs font-bold text-[#A3E635]">
              {{ cargador.progreso.value }} %
            </span>
            <button
              type="button"
              class="inline-flex items-center gap-1.5 rounded-lg bg-[#22C55E] px-3.5 py-1.5 text-xs font-bold text-[#04170B] shadow-[0_0_20px_rgba(34,197,94,0.35)] transition hover:bg-[#4ADE80]"
              @click="cargador.finalizarCarga()"
            >
              <span>Entrar al módulo</span>
              <ArrowRight aria-hidden="true" class="size-3.5" />
            </button>
          </div>
        </div>

        <div class="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
          <div
            class="h-full rounded-full bg-gradient-to-r from-[#22C55E] via-[#2DD4BF] to-[#A3E635] transition-[width] duration-150 ease-out"
            :style="{ width: `${cargador.progreso.value}%` }"
          />
        </div>
      </div>
    </div>
  </Transition>
</template>
