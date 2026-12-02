// Seguimiento del puntero sin re-renders de Vue.
// Actualiza --mx / --my (porcentajes) en document.documentElement mediante
// requestAnimationFrame; las lecturas CSS no provocan renderizados de componentes.
import { onBeforeUnmount, onMounted } from 'vue'

export function useMouseSpotlight(): void {
  let raf = 0
  let x = 50
  let y = 50
  let objetivoX = 50
  let objetivoY = 50

  function lerp(a: number, b: number, t: number): number {
    return a + (b - a) * t
  }

  function animar(): void {
    x = lerp(x, objetivoX, 0.12)
    y = lerp(y, objetivoY, 0.12)
    if (typeof document !== 'undefined') {
      document.documentElement.style.setProperty('--mx', `${x}%`)
      document.documentElement.style.setProperty('--my', `${y}%`)
    }
    raf = requestAnimationFrame(animar)
  }

  function alMover(evento: MouseEvent): void {
    objetivoX = (evento.clientX / window.innerWidth) * 100
    objetivoY = (evento.clientY / window.innerHeight) * 100
  }

  onMounted(() => {
    if (typeof window === 'undefined') return
    window.addEventListener('mousemove', alMover, { passive: true })
    raf = requestAnimationFrame(animar)
  })

  onBeforeUnmount(() => {
    cancelAnimationFrame(raf)
    window.removeEventListener('mousemove', alMover)
  })
}
