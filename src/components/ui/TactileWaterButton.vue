<script setup lang="ts">
import { RouterLink } from 'vue-router'

withDefaults(
  defineProps<{
    to?: string
    type?: 'button' | 'submit' | 'reset'
    disabled?: boolean
    tono?: 'esmeralda' | 'cian'
  }>(),
  { type: 'button', disabled: false, tono: 'esmeralda' },
)

defineEmits<{ click: [evento: MouseEvent] }>()
</script>

<template>
  <RouterLink
    v-if="to"
    :to="to"
    class="boton-agua group relative inline-flex items-center justify-center gap-2 overflow-hidden rounded-[8px] border px-4 py-2 font-semibold tracking-wide text-[#ECFDF5] transition-all duration-200 active:scale-[0.97]"
    :class="tono === 'cian' ? 'boton-agua-cian' : 'boton-agua-esmeralda'"
  >
    <span aria-hidden="true" class="boton-agua-olas">
      <svg viewBox="0 0 240 48" preserveAspectRatio="none" class="boton-agua-ola-a">
        <path d="M0,18 C30,8 60,28 90,18 C120,8 150,28 180,18 C210,8 225,22 240,18 L240,48 L0,48 Z" />
      </svg>
      <svg viewBox="0 0 240 48" preserveAspectRatio="none" class="boton-agua-ola-b">
        <path d="M0,22 C35,30 65,10 100,22 C135,32 165,12 200,22 C220,28 232,20 240,22 L240,48 L0,48 Z" />
      </svg>
    </span>
    <span aria-hidden="true" class="boton-agua-destello" />
    <span class="relative z-10 inline-flex items-center gap-2 drop-shadow-[0_1px_4px_rgba(0,0,0,0.85)]">
      <slot />
    </span>
  </RouterLink>

  <button
    v-else
    :type="type"
    :disabled="disabled"
    class="boton-agua group relative inline-flex cursor-pointer items-center justify-center gap-2 overflow-hidden rounded-[8px] border px-4 py-2 font-semibold tracking-wide text-[#ECFDF5] transition-all duration-200 active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-45"
    :class="tono === 'cian' ? 'boton-agua-cian' : 'boton-agua-esmeralda'"
    @click="$emit('click', $event)"
  >
    <span aria-hidden="true" class="boton-agua-olas">
      <svg viewBox="0 0 240 48" preserveAspectRatio="none" class="boton-agua-ola-a">
        <path d="M0,18 C30,8 60,28 90,18 C120,8 150,28 180,18 C210,8 225,22 240,18 L240,48 L0,48 Z" />
      </svg>
      <svg viewBox="0 0 240 48" preserveAspectRatio="none" class="boton-agua-ola-b">
        <path d="M0,22 C35,30 65,10 100,22 C135,32 165,12 200,22 C220,28 232,20 240,22 L240,48 L0,48 Z" />
      </svg>
    </span>
    <span aria-hidden="true" class="boton-agua-destello" />
    <span class="relative z-10 inline-flex items-center gap-2 drop-shadow-[0_1px_4px_rgba(0,0,0,0.85)]">
      <slot />
    </span>
  </button>
</template>
