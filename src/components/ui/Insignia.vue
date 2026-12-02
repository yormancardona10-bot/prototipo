<script setup lang="ts">
import { computed } from 'vue'
import { cn } from '@/lib/cn'
import { ESTILO_TONO, PUNTO_TONO, type Tono } from '@/lib/tonos'

const props = withDefaults(
  defineProps<{
    tono?: Tono
    punto?: boolean
  }>(),
  { tono: 'neutro', punto: false },
)

const clases = computed(() =>
  cn(
    'inline-flex items-center gap-1.5 rounded-[4px] border px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.08em] whitespace-nowrap',
    ESTILO_TONO[props.tono],
  ),
)
</script>

<template>
  <span :class="clases">
    <span v-if="punto" aria-hidden :class="cn('size-1.5 rounded-full', PUNTO_TONO[tono])" />
    <slot />
  </span>
</template>
