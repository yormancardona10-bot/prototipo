<script setup lang="ts">
import { defineAsyncComponent } from 'vue'
import { Toaster } from 'vue-sonner'

// El fondo WebGL (Three.js) se descarga después del primer pintado:
// la interfaz es utilizable de inmediato y el canvas aparece con una transición.
const XboxMatrixBackground = defineAsyncComponent(() => import('@/components/XboxMatrixBackground.vue'))
</script>

<template>
  <XboxMatrixBackground />
  <RouterView v-slot="{ Component, route }">
    <Transition name="pagina" mode="out-in">
      <component :is="Component" :key="route.path" />
    </Transition>
  </RouterView>
  <Toaster
    position="bottom-right"
    theme="dark"
    :toast-options="{
      style: {
        background: '#0F1E14',
        border: '1px solid rgba(34,197,94,0.35)',
        color: '#E8FFF1',
        fontSize: '12px',
      },
    }"
  />
</template>
