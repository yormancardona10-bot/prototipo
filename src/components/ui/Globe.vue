<script setup lang="ts">
import createGlobe, { type COBEOptions, type Globe as CobeInstance } from 'cobe'
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'

export interface PropsGlobe {
  className?: string
  config?: Partial<COBEOptions>
  /** Habilita arrastre manual con puntero; desactivado por defecto cuando se usa como atmósfera de fondo */
  interactive?: boolean
  /** Velocidad angular de rotación orbital automática (radianes por fotograma) */
  autoRotateSpeed?: number
}

const props = withDefaults(defineProps<PropsGlobe>(), {
  className: '',
  config: () => ({}),
  interactive: false,
  autoRotateSpeed: 0.0022,
})

// Configuración predeterminada ajustada a la estética Cyber-Matrix de SISGESST y sedes industriales Colombia/LATAM
const CONFIG_BASE_SISGESST: COBEOptions = {
  width: 720,
  height: 720,
  devicePixelRatio: 1.25,
  phi: 1.15,
  theta: 0.24,
  dark: 1,
  diffuse: 1.25,
  mapSamples: 10500,
  mapBrightness: 2.6,
  mapBaseBrightness: 0.04,
  baseColor: [0.06, 0.26, 0.14],
  markerColor: [0.64, 0.90, 0.21], // #A3E635 verde lima táctico
  glowColor: [0.09, 0.42, 0.24],
  arcColor: [0.18, 0.83, 0.75], // #2DD4BF cian telemetría
  arcWidth: 0.55,
  arcHeight: 0.16,
  opacity: 0.88,
  markers: [
    { location: [4.711, -74.0721], size: 0.085 }, // Bogotá · Planta Principal
    { location: [6.2442, -75.5812], size: 0.075 }, // Medellín · Sector Industrial
    { location: [3.4516, -76.532], size: 0.065 }, // Cali · Valle del Cauca
    { location: [10.9685, -74.7813], size: 0.065 }, // Barranquilla · Caribe
    { location: [7.1193, -73.1227], size: 0.055 }, // Bucaramanga · Santander
    { location: [19.4326, -99.1332], size: 0.05 }, // Ciudad de México
    { location: [-23.5505, -46.6333], size: 0.05 }, // São Paulo
  ],
  arcs: [
    { from: [4.711, -74.0721], to: [6.2442, -75.5812] },
    { from: [4.711, -74.0721], to: [3.4516, -76.532] },
    { from: [4.711, -74.0721], to: [10.9685, -74.7813] },
    { from: [6.2442, -75.5812], to: [7.1193, -73.1227] },
  ],
}

const contenedorRef = ref<HTMLDivElement | null>(null)
const canvasRef = ref<HTMLCanvasElement | null>(null)
const listo = ref(false)
const arrastrando = ref(false)

const opcionesCombinadas = computed<COBEOptions>(() => {
  const dprNavegador =
    typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, 1.25) : 1
  return {
    ...CONFIG_BASE_SISGESST,
    devicePixelRatio: dprNavegador,
    ...props.config,
  }
})

let instanciaGlobo: CobeInstance | null = null
let rafId = 0
let resizeObserver: ResizeObserver | null = null
let intersectionObserver: IntersectionObserver | null = null
let mediaReduced: MediaQueryList | null = null

let phiActual = 1.15
let anchoLogico = 0
let desplazamientoR = 0
let punteroInicioX: number | null = null
let punteroDelta = 0
let visibleEnViewport = true
let movimientoReducido = false

function detenerBucle(): void {
  if (rafId) {
    window.cancelAnimationFrame(rafId)
    rafId = 0
  }
}

function estaAnimacionActiva(): boolean {
  if (typeof document === 'undefined') return false
  return visibleEnViewport && document.visibilityState !== 'hidden' && !movimientoReducido
}

function pasoAnimacion(): void {
  rafId = 0
  if (!instanciaGlobo) return

  if (!punteroInicioX && !movimientoReducido) {
    phiActual += props.autoRotateSpeed
  }

  instanciaGlobo.update({
    phi: phiActual + desplazamientoR,
    width: anchoLogico,
    height: anchoLogico,
  })

  if (estaAnimacionActiva()) {
    rafId = window.requestAnimationFrame(pasoAnimacion)
  }
}

function asegurarBucle(): void {
  if (!instanciaGlobo || rafId || !estaAnimacionActiva()) return
  rafId = window.requestAnimationFrame(pasoAnimacion)
}

function actualizarMovimientoReducido(): void {
  movimientoReducido = Boolean(mediaReduced?.matches)
  if (movimientoReducido) {
    detenerBucle()
  } else {
    asegurarBucle()
  }
}

function alCambiarVisibilidadDocumento(): void {
  if (estaAnimacionActiva()) {
    asegurarBucle()
  } else {
    detenerBucle()
  }
}

function iniciarInteraccion(clientX: number | null): void {
  if (!props.interactive) return
  punteroInicioX = clientX !== null ? clientX - punteroDelta : null
  arrastrando.value = clientX !== null
}

function alMoverPuntero(clientX: number): void {
  if (!props.interactive || punteroInicioX === null) return
  const delta = clientX - punteroInicioX
  punteroDelta = delta
  desplazamientoR = delta / 200
  if (movimientoReducido && instanciaGlobo) {
    instanciaGlobo.update({ phi: phiActual + desplazamientoR })
  }
}

function alRedimensionar(): void {
  const el = contenedorRef.value
  if (!el) return
  const nuevoAncho = Math.max(240, Math.round(el.offsetWidth || 0))
  if (nuevoAncho === anchoLogico) return
  anchoLogico = nuevoAncho
  instanciaGlobo?.update({ width: anchoLogico, height: anchoLogico })
}

onMounted(() => {
  const canvas = canvasRef.value
  const contenedor = contenedorRef.value
  if (!canvas || !contenedor) return

  mediaReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)') ?? null
  movimientoReducido = Boolean(mediaReduced?.matches)
  mediaReduced?.addEventListener?.('change', actualizarMovimientoReducido)

  anchoLogico = Math.max(240, Math.round(contenedor.offsetWidth || 720))
  const cfg = opcionesCombinadas.value
  phiActual = cfg.phi ?? 1.15

  try {
    instanciaGlobo = createGlobe(canvas, {
      ...cfg,
      width: anchoLogico,
      height: anchoLogico,
      phi: phiActual,
    })
  } catch {
    instanciaGlobo = null
    listo.value = false
    return
  }

  // En entornos sin WebGL (como jsdom o GPU bloqueada), cobe retorna sin asignar tamaño al canvas
  if (canvas.width <= 0 || canvas.height <= 0) {
    instanciaGlobo.destroy()
    instanciaGlobo = null
    listo.value = false
    return
  }

  listo.value = true

  if (typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver(alRedimensionar)
    resizeObserver.observe(contenedor)
  }

  if (typeof IntersectionObserver !== 'undefined') {
    intersectionObserver = new IntersectionObserver(
      (entradas) => {
        visibleEnViewport = entradas.some((entrada) => entrada.isIntersecting)
        if (estaAnimacionActiva()) {
          asegurarBucle()
        } else {
          detenerBucle()
        }
      },
      { threshold: 0.02 },
    )
    intersectionObserver.observe(contenedor)
  }

  document.addEventListener('visibilitychange', alCambiarVisibilidadDocumento)

  if (estaAnimacionActiva()) {
    asegurarBucle()
  }
})

onBeforeUnmount(() => {
  detenerBucle()
  resizeObserver?.disconnect()
  resizeObserver = null
  intersectionObserver?.disconnect()
  intersectionObserver = null
  mediaReduced?.removeEventListener?.('change', actualizarMovimientoReducido)
  document.removeEventListener('visibilitychange', alCambiarVisibilidadDocumento)
  instanciaGlobo?.destroy()
  instanciaGlobo = null
})
</script>

<template>
  <div
    ref="contenedorRef"
    :class="[
      'relative mx-auto aspect-square w-full select-none',
      interactive ? 'pointer-events-auto' : 'pointer-events-none',
      className,
    ]"
    :aria-hidden="!interactive"
  >
    <canvas
      ref="canvasRef"
      :class="[
        'size-full transition-opacity duration-700 [contain:layout_paint_size]',
        listo ? 'opacity-100' : 'opacity-0',
        interactive ? (arrastrando ? 'cursor-grabbing' : 'cursor-grab') : 'pointer-events-none',
      ]"
      @pointerdown="iniciarInteraccion($event.clientX)"
      @pointerup="iniciarInteraccion(null)"
      @pointerout="iniciarInteraccion(null)"
      @mousemove="alMoverPuntero($event.clientX)"
      @touchmove="($event.touches[0] && alMoverPuntero($event.touches[0].clientX))"
    />
  </div>
</template>
