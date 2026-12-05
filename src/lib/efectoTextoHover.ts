const ALFABETO_MAYUS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'
const ALFABETO_MINUS = 'abcdefghijklmnopqrstuvwxyz0123456789'
const REG_CON_LETRAS = /[A-Za-zÁÉÍÓÚÜÑáéíóúüñ]{2,}/
const REG_OMITIR_CARACTER = /[\s.,:;·•|/\\()[\]{}%$€+\-–—_@#¿?¡!«»"'0-9]/
const ETIQUETAS_IGNORADAS = new Set([
  'INPUT',
  'TEXTAREA',
  'SELECT',
  'OPTION',
  'CODE',
  'PRE',
  'SVG',
  'PATH',
  'CIRCLE',
  'RECT',
  'LINE',
  'POLYGON',
  'CANVAS',
  'SCRIPT',
  'STYLE',
])

interface AnimacionActiva {
  intervaloId: number
  original: string
}

/**
 * Instala un observador ligero por delegación de puntero para que todos los
 * textos estáticos de la portada y del dashboard ejecuten el mismo efecto de
 * descifrado tipo matriz de HyperText al pasar el mouse.
 */
export function instalarEfectoHoverLetras(raiz?: HTMLElement | null): () => void {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return () => {}
  }

  const contenedor = raiz ?? document.body
  const mqlReducido = window.matchMedia?.('(prefers-reduced-motion: reduce)') ?? null
  let reducirMovimiento = Boolean(mqlReducido?.matches)
  const alCambiarReducido = (ev: MediaQueryListEvent): void => {
    reducirMovimiento = ev.matches
  }
  mqlReducido?.addEventListener?.('change', alCambiarReducido)

  const textosOriginales = new WeakMap<Text, string>()
  const ultimoEscrito = new WeakMap<Text, string>()
  const animacionesActivas = new Map<Text, AnimacionActiva>()
  const enfriamientoElemento = new WeakSet<HTMLElement>()

  const esElementoElegible = (el: HTMLElement): boolean => {
    if (ETIQUETAS_IGNORADAS.has(el.tagName)) return false
    if (el.closest('[data-hypertext], [data-sin-scramble], .sr-only, svg, canvas, code, pre')) {
      return false
    }
    return true
  }

  const caracterAleatorio = (orig: string): string => {
    if (orig === orig.toLowerCase() && orig !== orig.toUpperCase()) {
      return ALFABETO_MINUS[Math.floor(Math.random() * ALFABETO_MINUS.length)]
    }
    return ALFABETO_MAYUS[Math.floor(Math.random() * ALFABETO_MAYUS.length)]
  }

  const detenerAnimacion = (nodo: Text, restaurar = true): void => {
    const activa = animacionesActivas.get(nodo)
    if (!activa) return
    window.clearInterval(activa.intervaloId)
    animacionesActivas.delete(nodo)
    if (restaurar && nodo.isConnected) {
      nodo.nodeValue = activa.original
      ultimoEscrito.set(nodo, activa.original)
    }
  }

  const animarNodoTexto = (nodo: Text): void => {
    if (animacionesActivas.has(nodo)) return

    const valorActual = nodo.nodeValue ?? ''
    const previoEscrito = ultimoEscrito.get(nodo)
    // Si Vue actualizó el texto desde la última vez, adoptamos el nuevo valor real.
    const original =
      previoEscrito !== undefined && valorActual !== previoEscrito
        ? valorActual
        : (textosOriginales.get(nodo) ?? valorActual)

    if (!REG_CON_LETRAS.test(original)) return
    textosOriginales.set(nodo, original)

    const caracteres = Array.from(original)
    const duracionMs = Math.min(680, Math.max(320, caracteres.length * 16))
    const pasoMs = 28
    const incremento = (pasoMs / duracionMs) * caracteres.length
    let iteraciones = 0

    const intervaloId = window.setInterval(() => {
      if (!nodo.isConnected) {
        detenerAnimacion(nodo, false)
        return
      }

      const esperado = ultimoEscrito.get(nodo)
      if (esperado !== undefined && nodo.nodeValue !== esperado && iteraciones > 0) {
        // Otro proceso reactivo actualizó este texto en vivo; cedemos sin pisar.
        textosOriginales.set(nodo, nodo.nodeValue ?? original)
        detenerAnimacion(nodo, false)
        return
      }

      if (iteraciones < caracteres.length) {
        const mezclado = caracteres
          .map((ch, idx) => {
            if (idx <= iteraciones || REG_OMITIR_CARACTER.test(ch)) return ch
            return caracterAleatorio(ch)
          })
          .join('')
        nodo.nodeValue = mezclado
        ultimoEscrito.set(nodo, mezclado)
        iteraciones += incremento
      } else {
        detenerAnimacion(nodo, true)
      }
    }, pasoMs)

    animacionesActivas.set(nodo, { intervaloId, original })
  }

  const recolectarNodosTexto = (el: HTMLElement): Text[] => {
    const nodos: Text[] = []
    const esContenedorInteractivo =
      el.tagName === 'BUTTON' || el.tagName === 'A' || el.tagName === 'LABEL'

    const hijos = el.childNodes
    for (let i = 0; i < hijos.length; i++) {
      const hijo = hijos[i]
      if (hijo.nodeType === Node.TEXT_NODE) {
        nodos.push(hijo as Text)
      } else if (
        esContenedorInteractivo &&
        hijo instanceof HTMLElement &&
        esElementoElegible(hijo) &&
        (hijo.tagName === 'SPAN' || hijo.tagName === 'STRONG' || hijo.tagName === 'P')
      ) {
        const nietos = hijo.childNodes
        for (let j = 0; j < nietos.length; j++) {
          const nieto = nietos[j]
          if (nieto.nodeType === Node.TEXT_NODE) {
            nodos.push(nieto as Text)
          }
        }
      }
    }
    return nodos
  }

  const alPasarMouse = (evento: MouseEvent): void => {
    if (reducirMovimiento) return
    const objetivo = evento.target
    if (!(objetivo instanceof HTMLElement)) return
    if (!esElementoElegible(objetivo)) return
    if (enfriamientoElemento.has(objetivo)) return

    const nodos = recolectarNodosTexto(objetivo)
    if (nodos.length === 0) return

    enfriamientoElemento.add(objetivo)
    for (const nodo of nodos) {
      animarNodoTexto(nodo)
    }
  }

  const alSalirMouse = (evento: MouseEvent): void => {
    const objetivo = evento.target
    if (!(objetivo instanceof HTMLElement)) return
    const relacionado = evento.relatedTarget
    if (relacionado instanceof Node && objetivo.contains(relacionado)) return
    enfriamientoElemento.delete(objetivo)
  }

  contenedor.addEventListener('mouseover', alPasarMouse, { passive: true })
  contenedor.addEventListener('mouseout', alSalirMouse, { passive: true })

  return () => {
    mqlReducido?.removeEventListener?.('change', alCambiarReducido)
    contenedor.removeEventListener('mouseover', alPasarMouse)
    contenedor.removeEventListener('mouseout', alSalirMouse)
    for (const nodo of Array.from(animacionesActivas.keys())) {
      detenerAnimacion(nodo, true)
    }
  }
}
