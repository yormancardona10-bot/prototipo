// Inclinación espacial del HUD: sigue el puntero con interpolación suave y
// respeta la preferencia de movimiento reducido. Sin dependencias externas.

import { computed, onBeforeUnmount, onMounted, ref, type Ref } from 'vue'

export interface OpcionesRig {
  /** Grados máximos de inclinación. */
  intensidad?: number
  /** Factor de seguimiento por fotograma (0–1). */
  suavizado?: number
}

export interface SpatialRig {
  contenedor: Ref<HTMLElement | null>
  inclinacionX: Ref<number>
  inclinacionY: Ref<number>
  reducido: Ref<boolean>
  estilo: Ref<Record<string, string>>
}

export function useSpatialRig(opciones: OpcionesRig = {}): SpatialRig {
  const intensidad = opciones.intensidad ?? 7
  const suavizado = opciones.suavizado ?? 0.075
  const contenedor = ref<HTMLElement | null>(null)
  const inclinacionX = ref(0)
  const inclinacionY = ref(0)
  const reducido = ref(false)

  let objetivoX = 0
  let objetivoY = 0
  let fotograma = 0
  let bucleActivo = false
  let consulta: MediaQueryList | null = null

  const estilo = computed(() => ({
    transform: `perspective(1200px) rotateX(${inclinacionX.value.toFixed(2)}deg) rotateY(${inclinacionY.value.toFixed(2)}deg)`,
    transition: 'transform 120ms linear',
    willChange: 'transform',
  }))

  function animar(): void {
    inclinacionX.value += (objetivoX - inclinacionX.value) * suavizado
    inclinacionY.value += (objetivoY - inclinacionY.value) * suavizado
    if (!bucleActivo) return
    fotograma = requestAnimationFrame(animar)
  }

  function iniciarBucle(): void {
    if (bucleActivo) return
    bucleActivo = true
    fotograma = requestAnimationFrame(animar)
  }

  function detenerBucle(): void {
    bucleActivo = false
    cancelAnimationFrame(fotograma)
  }

  function alMover(evento: PointerEvent): void {
    if (reducido.value) return
    const nodo = contenedor.value
    if (!nodo) return
    const caja = nodo.getBoundingClientRect()
    if (caja.width === 0 || caja.height === 0) return
    const x = (evento.clientX - caja.left) / caja.width - 0.5
    const y = (evento.clientY - caja.top) / caja.height - 0.5
    objetivoY = x * intensidad * 2
    objetivoX = -y * intensidad * 2
  }

  function alSalir(): void {
    objetivoX = 0
    objetivoY = 0
  }

  function alCambiarMovimiento(evento: MediaQueryListEvent): void {
    reducido.value = evento.matches
    if (evento.matches) {
      detenerBucle()
      objetivoX = 0
      objetivoY = 0
      inclinacionX.value = 0
      inclinacionY.value = 0
    } else {
      iniciarBucle()
    }
  }

  onMounted(() => {
    consulta = window.matchMedia('(prefers-reduced-motion: reduce)')
    reducido.value = consulta.matches
    consulta.addEventListener('change', alCambiarMovimiento)
    window.addEventListener('pointermove', alMover, { passive: true })
    window.addEventListener('pointerleave', alSalir)
    if (!reducido.value) iniciarBucle()
  })

  onBeforeUnmount(() => {
    detenerBucle()
    consulta?.removeEventListener('change', alCambiarMovimiento)
    window.removeEventListener('pointermove', alMover)
    window.removeEventListener('pointerleave', alSalir)
  })

  return { contenedor, inclinacionX, inclinacionY, reducido, estilo }
}
