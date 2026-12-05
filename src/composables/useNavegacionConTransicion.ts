// Navegación con pantalla de carga 3D interactiva al entrar al dashboard o módulos 3D,
// y transición de vista nativa en navegaciones ligeras.

import { useRoute, useRouter } from 'vue-router'
import { iniciarCarga } from '@/composables/useCargadorInteractivo'

type DocumentoConTransiciones = Document & {
  startViewTransition?: (callback: () => void | Promise<void>) => { finished: Promise<void> }
}

export function useNavegacionConTransicion() {
  const router = useRouter()
  const rutaActual = useRoute()

  return async (destino: string): Promise<void> => {
    const esCargaInteractiva =
      (destino.startsWith('/app') && !rutaActual.path.startsWith('/app')) ||
      destino.startsWith('/app/gemelo') ||
      destino.startsWith('/app/gtc45')

    if (esCargaInteractiva) {
      iniciarCarga(destino)
      await router.push(destino)
      return
    }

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
