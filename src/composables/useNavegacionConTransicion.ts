// Navegación con transición de vista nativa. Si el navegador no la soporta
// o el usuario prefiere movimiento reducido, se navega de inmediato.

import { useRouter } from 'vue-router'

type DocumentoConTransiciones = Document & {
  startViewTransition?: (callback: () => void | Promise<void>) => { finished: Promise<void> }
}

export function useNavegacionConTransicion() {
  const router = useRouter()

  return async (destino: string): Promise<void> => {
    const documento = document as DocumentoConTransiciones
    const reducido =
      typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (typeof documento.startViewTransition === 'function' && !reducido) {
      await documento.startViewTransition(async () => {
        await router.push(destino)
      }).finished
      return
    }
    await router.push(destino)
  }
}
