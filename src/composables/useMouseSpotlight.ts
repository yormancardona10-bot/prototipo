// Seguimiento GPU del spotlight radial usando transform translate3d directo
// sobre un elemento dedicado, sin mutar variables globales en :root ni
// provocar recálculos de estilos o repintados de pantalla completa.
import { onBeforeUnmount, onMounted, type Ref } from 'vue'

export function useMouseSpotlight(elementoRef?: Ref<HTMLElement | null>, radioPx = 310): void {
  let raf = 0
  let x = 0
  let y = 0
  let objetivoX = 0
  let objetivoY = 0
  let ultimoMs = 0
  let iniciado = false

  function aplicarTransform(): void {
    const el = elementoRef?.value
    if (!el) return
    el.style.transform = `translate3d(${(x - radioPx).toFixed(1)}px, ${(y - radioPx).toFixed(1)}px, 0)`
  }

  function animar(ahoraMs: number): void {
    const dt = ultimoMs ? Math.min(0.05, Math.max(0.001, (ahoraMs - ultimoMs) / 1000)) : 0.016
    ultimoMs = ahoraMs
    const k = 1 - Math.exp(-14 * dt)

    x += (objetivoX - x) * k
    y += (objetivoY - y) * k

    aplicarTransform()

    if (Math.abs(objetivoX - x) > 0.35 || Math.abs(objetivoY - y) > 0.35) {
      raf = requestAnimationFrame(animar)
    } else {
      x = objetivoX
      y = objetivoY
      aplicarTransform()
      raf = 0
      ultimoMs = 0
    }
  }

  function alMover(evento: PointerEvent): void {
    if (evento.pointerType === 'touch') return
    objetivoX = evento.clientX
    objetivoY = evento.clientY
    if (!iniciado) {
      x = objetivoX
      y = objetivoY
      iniciado = true
      const el = elementoRef?.value
      if (el) el.style.opacity = '1'
      aplicarTransform()
      return
    }
    if (!raf) {
      ultimoMs = performance.now()
      raf = requestAnimationFrame(animar)
    }
  }

  onMounted(() => {
    if (typeof window === 'undefined') return
    x = window.innerWidth * 0.5
    y = window.innerHeight * 0.5
    objetivoX = x
    objetivoY = y
    aplicarTransform()
    window.addEventListener('pointermove', alMover, { passive: true })
  })

  onBeforeUnmount(() => {
    if (raf) {
      cancelAnimationFrame(raf)
      raf = 0
    }
    if (typeof window !== 'undefined') {
      window.removeEventListener('pointermove', alMover)
    }
  })
}
