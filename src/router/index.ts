import { createRouter, createWebHashHistory } from 'vue-router'
import type { RouteRecordRaw } from 'vue-router'
import { useSisgesstStore } from '@/stores/useSisgesstStore'
import { puedeVer, type SeccionId } from '@/lib/permisos'
import { iniciarCarga } from '@/composables/useCargadorInteractivo'

declare module 'vue-router' {
  interface RouteMeta {
    seccion?: SeccionId
    titulo?: string
  }
}

const rutas: RouteRecordRaw[] = [
  {
    path: '/',
    name: 'inicio',
    component: () => import('@/views/LandingView.vue'),
    meta: { titulo: 'Centro de mando SST' },
  },
  {
    path: '/app',
    component: () => import('@/components/layout/AppShell.vue'),
    children: [
      {
        path: '',
        name: 'panel',
        component: () => import('@/views/PanelView.vue'),
        meta: { seccion: 'panel', titulo: 'Panel de mando' },
      },
      {
        path: 'gemelo',
        name: 'gemelo',
        component: () => import('@/views/GemeloView.vue'),
        meta: { seccion: 'gemelo', titulo: 'Gemelo Digital 3D' },
      },
      {
        path: 'procesos',
        name: 'procesos',
        component: () => import('@/views/ProcesosView.vue'),
        meta: { seccion: 'procesos', titulo: 'Procesos y matriz legal' },
      },
      {
        path: 'gtc45',
        name: 'gtc45',
        component: () => import('@/views/Gtc45View.vue'),
        meta: { seccion: 'gtc45', titulo: 'Laboratorio GTC-45' },
      },
      {
        path: 'autoevaluacion',
        name: 'autoevaluacion',
        component: () => import('@/views/PhvaView.vue'),
        meta: { seccion: 'phva', titulo: 'Autoevaluación 0312' },
      },
      {
        path: 'autoevaluacion/informe',
        name: 'informe',
        component: () => import('@/views/InformeView.vue'),
        meta: { seccion: 'phva', titulo: 'Informe ejecutivo' },
      },
      {
        path: 'informe',
        redirect: '/app/autoevaluacion/informe',
      },
      {
        path: 'cronograma',
        name: 'cronograma',
        component: () => import('@/views/CronogramaView.vue'),
        meta: { seccion: 'cronograma', titulo: 'Cronograma anual' },
      },
      {
        path: 'indicadores',
        name: 'indicadores',
        component: () => import('@/views/IndicadoresView.vue'),
        meta: { seccion: 'indicadores', titulo: 'Indicadores SST' },
      },
      {
        path: 'catalogos',
        name: 'catalogos',
        component: () => import('@/views/CatalogosView.vue'),
        meta: { seccion: 'catalogos', titulo: 'Catálogos maestros' },
      },
      {
        path: ':ruta(.*)*',
        name: 'no-encontrada-app',
        component: () => import('@/views/NoEncontradaView.vue'),
        meta: { titulo: 'Ruta no encontrada' },
      },
    ],
  },
  {
    path: '/:ruta(.*)*',
    name: 'no-encontrada',
    component: () => import('@/views/NoEncontradaView.vue'),
    meta: { titulo: 'Ruta no encontrada' },
  },
]

const router = createRouter({
  history: createWebHashHistory(),
  routes: rutas,
  scrollBehavior: () => ({ top: 0, behavior: 'auto' }),
})

router.beforeEach((destino, origen) => {
  const seccion = destino.meta.seccion
  if (seccion) {
    const store = useSisgesstStore()
    if (!puedeVer(store.estado.rol, seccion)) return { name: 'panel' }
  }

  const entraAlDashboard = destino.path.startsWith('/app') && !origen.path.startsWith('/app')
  const cambiaAEscena3DPesada =
    destino.path !== origen.path &&
    (destino.path === '/app/gemelo' || destino.path === '/app/gtc45') &&
    origen.matched.length > 0

  if (entraAlDashboard || cambiaAEscena3DPesada) {
    iniciarCarga(destino.path)
  }

  return true
})

router.afterEach((destino) => {
  const base = 'SISGESST · Centro de Mando SST'
  document.title = destino.meta.titulo ? `${destino.meta.titulo} · SISGESST` : base
})

export default router
