<script setup lang="ts">
withDefaults(defineProps<{ elevada?: boolean }>(), { elevada: false })
</script>

<template>
  <section class="pod min-w-0" :class="elevada && 'pod-elevado'">
    <slot />
  </section>
</template>
