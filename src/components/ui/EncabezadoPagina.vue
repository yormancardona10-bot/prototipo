<script setup lang="ts">
import HyperText from '@/components/ui/HyperText.vue'

defineProps<{ contexto?: string; titulo: string; descripcion?: string }>()
</script>

<template>
  <header class="flex flex-wrap items-start justify-between gap-4 border-0 pb-2 drop-shadow-[0_2px_10px_rgba(0,0,0,0.85)]">
    <div class="min-w-0 flex-1">
      <p v-if="contexto" class="etiqueta-seccion">
        <span aria-hidden class="punto-vivo" />
        <span class="texto-vivo font-semibold">{{ contexto }}</span>
      </p>
      <HyperText
        as="h1"
        :text="titulo"
        :duration="520"
        :uppercase="false"
        :animate-on-view="false"
        wrapper-class="mt-1.5 block"
        class-name="font-sans titulo-tactico text-2xl leading-tight sm:text-3xl"
      />
      <p v-if="descripcion" class="mt-1.5 max-w-3xl text-xs leading-relaxed text-tenue">{{ descripcion }}</p>
      <div v-if="$slots.insignias" class="mt-2.5 flex flex-wrap items-center gap-1.5">
        <slot name="insignias" />
      </div>
    </div>
    <div v-if="$slots.acciones" class="flex flex-wrap items-center gap-2 no-imprimir">
      <slot name="acciones" />
    </div>
  </header>
</template>
