<script setup lang="ts">
defineProps<{ titulo: string; descripcion?: string }>()
</script>

<template>
  <div class="flex flex-col items-center justify-center gap-2.5 px-4 py-8 text-center">
    <div v-if="$slots.icono" class="flex size-10 items-center justify-center rounded-[8px] border border-xbox-borde bg-xbox-abisal-2 text-apagado">
      <slot name="icono" />
    </div>
    <p class="text-xs font-semibold text-texto">{{ titulo }}</p>
    <p v-if="descripcion" class="max-w-sm text-[11px] leading-relaxed text-apagado">{{ descripcion }}</p>
    <div v-if="$slots.accion" class="mt-1">
      <slot name="accion" />
    </div>
  </div>
</template>
