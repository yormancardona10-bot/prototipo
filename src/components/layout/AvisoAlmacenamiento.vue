<script setup lang="ts">
import { computed } from 'vue'
import { useSisgesstStore } from '@/stores/useSisgesstStore'
import Aviso from '@/components/ui/Aviso.vue'

const store = useSisgesstStore()

const tono = computed(() => (store.diagnostico.modo === 'memoria' ? 'critico' : 'aviso'))
const titulo = computed(() =>
  store.diagnostico.modo === 'memoria' ? 'Persistencia no disponible' : 'Datos locales restablecidos',
)
</script>

<template>
  <Aviso
    v-if="store.diagnostico.mensaje"
    :tono="tono"
    :titulo="titulo"
    :descartable="store.diagnostico.modo !== 'memoria'"
    class="no-imprimir"
  >
    {{ store.diagnostico.mensaje }}
  </Aviso>
</template>
