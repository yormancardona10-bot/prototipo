// Configuración global de Vitest: limpia el almacenamiento local entre pruebas.
import { afterEach } from 'vitest'

// jsdom no implementa matchMedia; se simula para los composables con movimiento reducido.
if (typeof window !== 'undefined' && typeof window.matchMedia !== 'function') {
  window.matchMedia = ((consulta: string) => ({
    matches: false,
    media: consulta,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  })) as unknown as typeof window.matchMedia
}

afterEach(() => {
  try {
    localStorage.clear()
    sessionStorage.clear()
  } catch {
    // Entornos sin Storage (por ejemplo, Node puro) no requieren limpieza.
  }
})

// jsdom no implementa ResizeObserver; Lenis lo usa para medir el documento.
if (typeof globalThis.ResizeObserver === 'undefined') {
  class ObservadorRedimension {
    observe(): void {}
    unobserve(): void {}
    disconnect(): void {}
  }
  globalThis.ResizeObserver = ObservadorRedimension as unknown as typeof ResizeObserver
}

// jsdom no implementa IntersectionObserver; los visores 3D lo usan para pausar fuera de pantalla.
if (typeof globalThis.IntersectionObserver === 'undefined') {
  class ObservadorInterseccion {
    observe(): void {}
    unobserve(): void {}
    disconnect(): void {}
    takeRecords(): IntersectionObserverEntry[] {
      return []
    }
  }
  globalThis.IntersectionObserver = ObservadorInterseccion as unknown as typeof IntersectionObserver
}
