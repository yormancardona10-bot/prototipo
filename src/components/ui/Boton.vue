<script setup lang="ts">
import { computed } from 'vue'
import { cn } from '@/lib/cn'

type Variante = 'primario' | 'secundario' | 'ciber' | 'aviso' | 'peligro' | 'fantasma'
type Tamano = 'sm' | 'md' | 'lg' | 'icono'

const props = withDefaults(
  defineProps<{
    variante?: Variante
    tamano?: Tamano
    type?: 'button' | 'submit' | 'reset'
    disabled?: boolean
    activo?: boolean
  }>(),
  { variante: 'secundario', tamano: 'md', type: 'button', disabled: false, activo: false },
)

defineEmits<{ click: [evento: MouseEvent] }>()

const clases = computed(() =>
  cn(
    'boton-base boton-brillo group',
    `boton-${props.variante}`,
    props.tamano === 'sm' && 'h-8 px-3 text-[11px]',
    props.tamano === 'md' && 'h-10 px-4 text-xs',
    props.tamano === 'lg' && 'h-12 px-6 text-sm',
    props.tamano === 'icono' && 'size-9 p-0 text-xs',
    props.activo && 'ring-1 ring-riesgo-acento/75 shadow-[0_0_20px_rgba(45,212,191,0.3)]',
  ),
)
</script>

<template>
  <button :type="type" :disabled="disabled" :class="clases" @click="$emit('click', $event)">
    <span class="relative z-10 inline-flex items-center gap-2">
      <slot />
    </span>
  </button>
</template>
