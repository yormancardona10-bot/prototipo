<script setup lang="ts">
import { TriangleAlert } from '@lucide/vue'
import Dialogo from './Dialogo.vue'
import Boton from './Boton.vue'

withDefaults(
  defineProps<{
    abierto: boolean
    titulo: string
    mensaje: string
    textoConfirmar?: string
    textoCancelar?: string
    tono?: 'peligro' | 'aviso'
  }>(),
  { textoConfirmar: 'Confirmar', textoCancelar: 'Cancelar', tono: 'peligro' },
)

const emit = defineEmits<{ confirmar: []; cancelar: []; 'update:abierto': [valor: boolean] }>()
</script>

<template>
  <Dialogo
    :abierto="abierto"
    :titulo="titulo"
    ancho="sm"
    @update:abierto="emit('update:abierto', $event)"
  >
    <div class="flex items-start gap-2.5">
      <span
        class="flex size-8 shrink-0 items-center justify-center rounded-full border"
        :class="tono === 'peligro' ? 'border-riesgo-critico/45 bg-riesgo-critico/12 text-riesgo-critico' : 'border-riesgo-medio/45 bg-riesgo-medio/12 text-riesgo-medio'"
      >
        <TriangleAlert aria-hidden class="size-4" />
      </span>
      <p class="text-xs leading-relaxed text-tenue">{{ mensaje }}</p>
    </div>
    <template #pie>
      <Boton variante="secundario" tamano="sm" @click="emit('cancelar')">{{ textoCancelar }}</Boton>
      <Boton :variante="tono === 'peligro' ? 'peligro' : 'aviso'" tamano="sm" @click="emit('confirmar')">
        {{ textoConfirmar }}
      </Boton>
    </template>
  </Dialogo>
</template>
