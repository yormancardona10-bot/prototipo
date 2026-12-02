import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import router from './router'
import './assets/css/main.css'
import 'vue-sonner/style.css'
import 'lenis/dist/lenis.css'
import { instalarGuardadoDeEmergencia } from './stores/useSisgesstStore'

const app = createApp(App)

app.use(createPinia())
app.use(router)
app.mount('#app')

// El guardado de emergencia necesita la instancia de Pinia ya instalada.
instalarGuardadoDeEmergencia()
