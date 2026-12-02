<script setup lang="ts">
import { ArrowLeft, Compass, MapPinOff } from '@lucide/vue'
import { useRoute } from 'vue-router'

const ruta = useRoute()
const rutaSolicitada = ruta.fullPath
</script>

<template>
  <div class="relative flex min-h-dvh items-center justify-center overflow-hidden px-5 py-10">
    <div aria-hidden class="fondo-tecnico pointer-events-none absolute inset-0" />
    <div
      aria-hidden
      class="pointer-events-none absolute -top-32 left-1/2 h-80 w-[38rem] -translate-x-1/2 rounded-full bg-riesgo-acento/10 blur-[110px]"
    />

    <div class="pod relative w-full max-w-lg overflow-hidden">
      <div class="flex items-center justify-between border-b border-xbox-borde px-4 py-2.5">
        <p class="font-mono text-[10px] uppercase tracking-[0.14em] text-apagado">sistema · ruta no encontrada</p>
        <span class="inline-flex items-center gap-1 text-[10px] font-semibold text-riesgo-critico">
          <span class="size-1.5 rounded-full bg-riesgo-critico" aria-hidden />
          Error 404
        </span>
      </div>
      <div class="p-6 sm:p-8">
        <div class="flex size-12 items-center justify-center rounded-full border border-riesgo-medio/40 bg-riesgo-medio/10 text-riesgo-medio">
          <MapPinOff aria-hidden class="size-5" />
        </div>
        <p class="mt-4 font-mono text-[11px] uppercase tracking-[0.16em] text-riesgo-acento">
          Coordenada fuera de la matriz
        </p>
        <h1 class="mt-2 text-2xl font-semibold tracking-tight text-texto">
          Esta ruta no existe en la demostración
        </h1>
        <p class="mt-2 text-sm leading-relaxed text-tenue">
          La dirección que abriste no corresponde a ninguno de los módulos de SISGESST. Puedes volver a la portada o
          entrar directamente al centro de mando.
        </p>
        <p class="mt-3 break-all rounded-[7px] border border-xbox-borde bg-xbox-abisal-2/70 px-2.5 py-1.5 font-mono text-[10px] text-apagado">
          {{ rutaSolicitada }}
        </p>
        <div class="mt-5 flex flex-wrap gap-2">
          <RouterLink
            to="/"
            class="inline-flex h-10 items-center gap-2 rounded-[8px] border border-xbox-borde-fuerte bg-xbox-abisal-2 px-4 text-sm font-semibold text-texto transition-colors hover:border-riesgo-acento/50"
          >
            <ArrowLeft aria-hidden class="size-4" />
            Volver a la portada
          </RouterLink>
          <RouterLink
            to="/app"
            class="inline-flex h-10 items-center gap-2 rounded-[8px] bg-riesgo-acento px-4 text-sm font-bold text-[#04241f] transition-colors hover:bg-[#5EEAD4]"
          >
            <Compass aria-hidden class="size-4" />
            Abrir el panel de mando
          </RouterLink>
        </div>
        <p class="mt-5 border-t border-xbox-borde pt-3 font-mono text-[10px] leading-relaxed text-apagado">
          Rutas válidas: /app · /app/procesos · /app/gtc45 · /app/autoevaluacion · /app/cronograma · /app/indicadores ·
          /app/catalogos
        </p>
      </div>
    </div>
  </div>
</template>
