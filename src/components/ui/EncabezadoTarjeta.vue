<script setup lang="ts">
defineProps<{ titulo: string; descripcion?: string }>()
</script>

<template>
  <header class="pod-cabecera">
    <div class="min-w-0">
      <h2 class="truncate text-xs font-bold tracking-wide text-texto">{{ titulo }}</h2>
      <p v-if="descripcion" class="mt-0.5 line-clamp-2 text-[10px] leading-snug text-apagado">{{ descripcion }}</p>
    </div>
    <div v-if="$slots.accion" class="flex shrink-0 items-center gap-2">
      <slot name="accion" />
    </div>
  </header>
</template>
