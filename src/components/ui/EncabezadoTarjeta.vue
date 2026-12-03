<script setup lang="ts">
import HyperText from '@/components/ui/HyperText.vue'

defineProps<{ titulo: string; descripcion?: string }>()
</script>

<template>
  <header class="pod-cabecera flex-col items-stretch gap-2 pb-0">
    <div class="flex items-center justify-between gap-3">
      <div class="flex min-w-0 items-start gap-2.5">
        <span
          aria-hidden="true"
          class="mt-0.5 h-3.5 w-1 shrink-0 rounded-full bg-gradient-to-b from-riesgo-acento to-riesgo-seguro shadow-[0_0_8px_rgba(45,212,191,0.55)]"
        />
        <div class="min-w-0">
          <HyperText
            as="h2"
            :text="titulo"
            :duration="460"
            :uppercase="false"
            :animate-on-load="false"
            :animate-on-view="false"
            wrapper-class="block max-w-full"
            class-name="font-sans text-xs font-bold tracking-wide text-texto"
          />
          <p v-if="descripcion" class="mt-0.5 line-clamp-2 text-[10px] leading-snug text-apagado">{{ descripcion }}</p>
        </div>
      </div>
      <div v-if="$slots.accion" class="flex shrink-0 items-center gap-2">
        <slot name="accion" />
      </div>
    </div>
    <div aria-hidden="true" class="linea-hud opacity-70" />
  </header>
</template>
