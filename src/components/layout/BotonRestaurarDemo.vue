<script setup lang="ts">
import { onBeforeUnmount, ref } from 'vue'
import { RotateCcw } from '@lucide/vue'
import { useSisgesstStore } from '@/stores/useSisgesstStore'
import Boton from '@/components/ui/Boton.vue'
import DialogoConfirmacion from '@/components/ui/DialogoConfirmacion.vue'

withDefaults(defineProps<{ compacto?: boolean }>(), { compacto: false })

const store = useSisgesstStore()
const abierto = ref(false)
const restaurado = ref(false)
let temporizador: number | null = null

function confirmar(): void {
  store.restaurarDemo()
  abierto.value = false
  restaurado.value = true
  if (temporizador !== null) window.clearTimeout(temporizador)
  temporizador = window.setTimeout(() => {
    restaurado.value = false
  }, 4000)
}

onBeforeUnmount(() => {
  if (temporizador !== null) window.clearTimeout(temporizador)
})
</script>

<template>
  <Boton
    variante="secundario"
    tamano="sm"
    aria-label="Restaurar datos demo"
    @click="abierto = true"
  >
    <RotateCcw aria-hidden class="size-3.5" />
    <span v-if="!compacto" class="hidden xl:inline">Restaurar demo</span>
  </Boton>

  <DialogoConfirmacion
    :abierto="abierto"
    titulo="Restaurar datos demo"
    mensaje="Se descartarán todos los cambios locales y se recuperará la información original de las tres empresas. El rol activo volverá a Coordinador SST."
    texto-confirmar="Sí, restaurar todo"
    texto-cancelar="Cancelar"
    @confirmar="confirmar"
    @cancelar="abierto = false"
    @update:abierto="abierto = $event"
  >
    <ul class="mt-3 space-y-1.5 text-xs text-tenue">
      <li>· Requisitos legales, estándares y cronograma vuelven a la semilla.</li>
      <li>· Los registros creados en catálogos desaparecen.</li>
      <li>· La restauración es inmediata y no se puede deshacer.</li>
    </ul>
  </DialogoConfirmacion>

  <div role="status" aria-live="polite" class="pointer-events-none fixed bottom-4 right-4 z-50">
    <div
      v-if="restaurado"
      class="rounded-[10px] border border-riesgo-seguro/40 bg-[#0F1E14] px-4 py-3 text-xs font-semibold text-riesgo-seguro shadow-xl"
    >
      Datos demo restaurados. Rol activo: Coordinador SST.
    </div>
  </div>
</template>
