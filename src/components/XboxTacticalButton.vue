<script setup lang="ts">
import { motion } from 'motion-v'

withDefaults(
  defineProps<{
    type?: 'button' | 'submit' | 'reset'
    disabled?: boolean
    variante?: 'primario' | 'secundario'
  }>(),
  { type: 'button', disabled: false, variante: 'primario' },
)

defineEmits<{ click: [evento: MouseEvent] }>()
</script>

<template>
  <motion.button
    :type="type"
    :disabled="disabled"
    class="boton-base group relative isolate overflow-hidden"
    :class="variante === 'primario' ? 'boton-primario' : 'boton-secundario'"
    :while-hover="disabled ? undefined : { scale: 1.025 }"
    :while-tap="disabled ? undefined : { scale: 0.975 }"
    :transition="{ type: 'spring', stiffness: 380, damping: 22, mass: 0.6 }"
    @click="$emit('click', $event)"
  >
    <span
      aria-hidden
      class="pointer-events-none absolute inset-0 -translate-x-[140%] skew-x-[-20deg] bg-gradient-to-r from-transparent via-white/30 to-transparent transition-transform duration-700 group-hover:translate-x-[240%]"
    />
    <span
      aria-hidden
      class="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
      style="box-shadow: inset 0 0 24px rgba(34, 197, 94, 0.35)"
    />
    <span class="relative z-10 inline-flex items-center gap-2">
      <slot />
    </span>
  </motion.button>
</template>
