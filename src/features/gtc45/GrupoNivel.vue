<script setup lang="ts">
import type { OpcionNivel } from '@/lib/normativa'

defineProps<{
  id: string
  titulo: string
  descripcion: string
  opciones: readonly OpcionNivel[]
  valor: number
}>()

const emit = defineEmits<{ cambiar: [valor: number] }>()
</script>

<template>
  <fieldset>
    <legend class="text-xs font-semibold text-texto">{{ titulo }}</legend>
    <p class="mt-0.5 text-[11px] leading-relaxed text-apagado">{{ descripcion }}</p>
    <div role="radiogroup" :aria-label="titulo" class="mt-2 grid grid-cols-2 gap-1.5 sm:grid-cols-4">
      <button
        v-for="opcion in opciones"
        :key="`${id}-${opcion.valor}`"
        type="button"
        role="radio"
        :aria-checked="opcion.valor === valor"
        class="rounded-[8px] border px-2 py-2 text-left transition-colors"
        :class="
          opcion.valor === valor
            ? 'border-riesgo-acento/60 bg-riesgo-acento/12 shadow-[0_0_0_1px_rgba(45,212,191,0.25)]'
            : 'border-xbox-borde bg-xbox-abisal-2 hover:border-xbox-borde-fuerte hover:bg-[#16241C]'
        "
        @click="emit('cambiar', opcion.valor)"
      >
        <span class="flex items-baseline justify-between gap-1">
          <span class="text-[11px] font-semibold leading-tight" :class="opcion.valor === valor ? 'text-riesgo-acento' : 'text-texto'">
            {{ opcion.etiqueta }}
          </span>
          <span class="tabular text-xs font-bold" :class="opcion.valor === valor ? 'text-riesgo-acento' : 'text-tenue'">
            {{ opcion.valor }}
          </span>
        </span>
        <span class="mt-0.5 line-clamp-2 block text-[9px] leading-tight text-apagado">{{ opcion.descripcion }}</span>
      </button>
    </div>
  </fieldset>
</template>
