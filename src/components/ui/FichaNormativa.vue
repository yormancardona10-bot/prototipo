<script setup lang="ts">
import { BookOpen } from '@lucide/vue'

defineProps<{ titulo: string; fuente: string }>()
</script>

<template>
  <details class="group rounded-[6px] border border-xbox-borde/70 bg-xbox-abisal-2/60">
    <summary class="flex cursor-pointer list-none items-center gap-1.5 px-2.5 py-1.5 text-[10px] font-semibold text-riesgo-acento transition-colors hover:text-[#9FFCF1]">
      <BookOpen aria-hidden class="size-3" />
      {{ titulo }}
      <span aria-hidden class="ml-auto text-[9px] text-apagado transition-transform group-open:rotate-90">›</span>
    </summary>
    <div class="space-y-1.5 border-t border-xbox-borde/60 px-2.5 py-2 text-[10px] leading-relaxed text-tenue">
      <slot />
      <p class="font-mono text-[9px] uppercase tracking-wide text-apagado">{{ fuente }}</p>
    </div>
  </details>
</template>
