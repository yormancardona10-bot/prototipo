<script setup lang="ts">
defineProps<{ contexto?: string; titulo: string; descripcion?: string }>()
</script>

<template>
  <header class="flex flex-wrap items-start justify-between gap-4 border-b border-xbox-borde/60 pb-4">
    <div class="min-w-0 flex-1">
      <p v-if="contexto" class="etiqueta-seccion">
        <span aria-hidden class="punto-vivo" />
        {{ contexto }}
      </p>
      <h1 class="titulo-tactico mt-1.5 text-2xl leading-tight sm:text-3xl">{{ titulo }}</h1>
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
