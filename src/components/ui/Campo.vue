<script setup lang="ts">
defineProps<{
  etiqueta: string
  htmlFor: string
  error?: string | null
  requerido?: boolean
}>()
</script>

<template>
  <div>
    <label :for="htmlFor" class="mb-1.5 flex items-baseline gap-1 text-[11px] font-semibold text-texto">
      {{ etiqueta }}
      <span v-if="requerido" class="text-riesgo-critico" aria-hidden>*</span>
    </label>
    <slot />
    <p v-if="error" :id="`${htmlFor}-error`" class="mt-1 flex items-center gap-1 text-[10px] text-riesgo-critico" role="alert">
      {{ error }}
    </p>
  </div>
</template>
