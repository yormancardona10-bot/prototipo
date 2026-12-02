// Celebración breve con canvas-confetti, cargada solo cuando se usa.
// Se dispara una única vez por sesión de navegador para no resultar molesta
// y se desactiva automáticamente con `prefers-reduced-motion`.
let celebrado = false

export function useConfettiTactico() {
  async function celebrar(): Promise<void> {
    if (celebrado) return
    celebrado = true
    try {
      const { default: confetti } = await import('canvas-confetti')
      confetti({
        particleCount: 70,
        spread: 70,
        startVelocity: 36,
        gravity: 0.9,
        ticks: 80,
        scalar: 0.9,
        origin: { x: 0.5, y: 0.42 },
        colors: ['#22C55E', '#2DD4BF', '#38BDF8', '#E8FFF1'],
        disableForReducedMotion: true,
      })
    } catch {
      // Si el navegador bloquea el canvas, la navegación continúa sin celebración.
    }
  }

  return { celebrar }
}
