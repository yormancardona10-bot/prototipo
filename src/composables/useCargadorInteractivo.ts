import { computed, ref } from 'vue'

interface InfoModuloCarga {
  titulo: string
  subtitulo: string
}

const MODULOS_CARGA: Record<string, InfoModuloCarga> = {
  '/app': {
    titulo: 'Panel de mando SST',
    subtitulo: 'Sincronizando indicadores normativos, alertas y prioridades GTC-45',
  },
  '/app/gemelo': {
    titulo: 'Gemelo Digital 3D',
    subtitulo: 'Inicializando geometrías de planta, mapas térmicos y pines ARL',
  },
  '/app/gtc45': {
    titulo: 'Laboratorio GTC-45',
    subtitulo: 'Calculando matriz de exposición y terreno tridimensional de riesgos',
  },
  '/app/autoevaluacion': {
    titulo: 'Autoevaluación Res. 0312',
    subtitulo: 'Cargando ponderación PHVA y estándares mínimos aplicables',
  },
  '/app/autoevaluacion/informe': {
    titulo: 'Informe ejecutivo',
    subtitulo: 'Preparando consolidado normativo y vista previa de impresión',
  },
  '/app/procesos': {
    titulo: 'Procesos y matriz legal',
    subtitulo: 'Estructurando mapa operativo de cargos, peligros y normativa',
  },
  '/app/cronograma': {
    titulo: 'Cronograma anual SG-SST',
    subtitulo: 'Ordenando actividades preventivas y trazabilidad mensual',
  },
  '/app/indicadores': {
    titulo: 'Indicadores SST',
    subtitulo: 'Compilando métricas de accidentalidad, ausentismo y cobertura',
  },
  '/app/catalogos': {
    titulo: 'Catálogos maestros',
    subtitulo: 'Cargando tablas locales de empresas, estándares y controles',
  },
}

const activo = ref(false)
const destinoRuta = ref('/app')
const progreso = ref(0)
const usuarioInteractuo = ref(false)

let rafId = 0
let timerCierre = 0
let inicioMs = 0
let ultimoToqueMs = 0
let duracionObjetivoMs = 1750

function limpiarTemporizadores(): void {
  if (typeof window === 'undefined') return
  if (rafId) {
    window.cancelAnimationFrame(rafId)
    rafId = 0
  }
  if (timerCierre) {
    window.clearTimeout(timerCierre)
    timerCierre = 0
  }
}

function resolverInfoRuta(ruta: string): InfoModuloCarga {
  const rutaLimpia = ruta.split('?')[0] || '/app'
  return (
    MODULOS_CARGA[rutaLimpia] ?? {
      titulo: 'Centro de mando SISGESST',
      subtitulo: 'Preparando módulo operativo local sin conexión',
    }
  )
}

export function finalizarCarga(): void {
  limpiarTemporizadores()
  activo.value = false
  progreso.value = 100
  usuarioInteractuo.value = false
}

export function notificarInteraccionCarga(): void {
  if (!activo.value) return
  usuarioInteractuo.value = true
  ultimoToqueMs = performance.now()
  if (typeof window === 'undefined') return
  if (timerCierre) {
    window.clearTimeout(timerCierre)
    timerCierre = window.setTimeout(() => {
      finalizarCarga()
    }, 2600)
  }
}

export function iniciarCarga(ruta: string, opciones?: { forzar?: boolean }): void {
  if (typeof window === 'undefined') return
  const esTest = Boolean(import.meta.env.VITEST)
  const reducirMovimiento = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
  if ((esTest || reducirMovimiento) && !opciones?.forzar) return

  limpiarTemporizadores()
  destinoRuta.value = ruta
  activo.value = true
  progreso.value = 10
  usuarioInteractuo.value = false
  inicioMs = performance.now()
  ultimoToqueMs = 0
  duracionObjetivoMs = ruta.includes('/gemelo') || ruta.includes('/gtc45') ? 1950 : 1650

  if (esTest) {
    progreso.value = 64
    return
  }

  const avanzar = (ahoraMs: number) => {
    if (!activo.value) return
    const transcurrido = ahoraMs - inicioMs
    const ratio = Math.min(1, transcurrido / duracionObjetivoMs)
    const eased = 1 - Math.pow(1 - ratio, 2.2)
    progreso.value = Math.min(100, Math.round(10 + eased * 90))

    if (ratio < 1) {
      rafId = window.requestAnimationFrame(avanzar)
    } else {
      rafId = 0
      const desdeToque = ultimoToqueMs > 0 ? ahoraMs - ultimoToqueMs : Infinity
      const esperaCierre = usuarioInteractuo.value
        ? Math.max(800, 2600 - desdeToque)
        : 320
      timerCierre = window.setTimeout(() => {
        finalizarCarga()
      }, esperaCierre)
    }
  }

  rafId = window.requestAnimationFrame(avanzar)
}

export function useCargadorInteractivo() {
  const infoModulo = computed(() => resolverInfoRuta(destinoRuta.value))
  const tituloModulo = computed(() => infoModulo.value.titulo)
  const subtituloModulo = computed(() => infoModulo.value.subtitulo)
  const cargaLista = computed(() => progreso.value >= 100)

  return {
    activo,
    destinoRuta,
    progreso,
    cargaLista,
    usuarioInteractuo,
    tituloModulo,
    subtituloModulo,
    iniciarCarga,
    finalizarCarga,
    notificarInteraccion: notificarInteraccionCarga,
  }
}
