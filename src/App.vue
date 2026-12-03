<script setup lang="ts">
import { computed, defineAsyncComponent } from 'vue'
import { useRoute } from 'vue-router'
import { Toaster } from 'vue-sonner'

const ruta = useRoute()
const enDashboard = computed(() => ruta.path.startsWith('/app'))
const conGloboDashboard = computed(() => enDashboard.value)

// El fondo Cyber-Matrix + Globo se aplica a todas las vistas del dashboard (/app/*)
const XboxMatrixBackground = defineAsyncComponent(() => import('@/components/XboxMatrixBackground.vue'))
</script>

<template>
  <XboxMatrixBackground v-if="enDashboard" :con-globo="conGloboDashboard" />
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
