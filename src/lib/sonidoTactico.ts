// Síntesis sonora procedural con Web Audio API nativa (sin archivos externos).

import type { NivelRiesgoId } from '@/lib/normativa'

const CLAVE_MUTE = 'sisgesst.audio.mute.v1'

let audioCtx: AudioContext | null = null
let silenciadoCache: boolean | null = null
const oyentes = new Set<() => void>()

function leerMuteInicial(): boolean {
  if (silenciadoCache !== null) return silenciadoCache
  try {
    silenciadoCache = typeof window !== 'undefined' && window.localStorage.getItem(CLAVE_MUTE) === '1'
  } catch {
    silenciadoCache = false
  }
  return silenciadoCache
}

export function obtenerAudioSilenciado(): boolean {
  return leerMuteInicial()
}

export function establecerAudioSilenciado(silenciado: boolean): void {
  silenciadoCache = silenciado
  try {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(CLAVE_MUTE, silenciado ? '1' : '0')
    }
  } catch {
    // Ignorar si localStorage está bloqueado
  }
  for (const oyente of oyentes) oyente()
}

export function suscribirAudio(oyente: () => void): () => void {
  oyentes.add(oyente)
  return () => {
    oyentes.delete(oyente)
  }
}

function obtenerContextoAudio(): AudioContext | null {
  if (typeof window === 'undefined') return null
  const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!Ctx) return null
  if (!audioCtx) {
    try {
      audioCtx = new Ctx()
    } catch {
      return null
    }
  }
  if (audioCtx.state === 'suspended') {
    void audioCtx.resume().catch(() => {})
  }
  return audioCtx
}

function tocarTono(ctx: AudioContext, frecuencia: number, inicioOffsetSec: number, duracionSec: number, ganancia: number) {
  const ahora = ctx.currentTime + inicioOffsetSec
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()

  osc.type = 'sine'
  osc.frequency.setValueAtTime(frecuencia, ahora)

  gain.gain.setValueAtTime(0.0001, ahora)
  gain.gain.exponentialRampToValueAtTime(ganancia, ahora + 0.012)
  gain.gain.exponentialRampToValueAtTime(0.0001, ahora + duracionSec)

  osc.connect(gain)
  gain.connect(ctx.destination)

  osc.start(ahora)
  osc.stop(ahora + duracionSec + 0.01)
}

/**
 * Emite una ráfaga sutil de dos tonos sintéticos (440 Hz y 660 Hz de 100 ms con ganancia 0.05)
 * cuando la valoración GTC-45 alcanza Nivel I (No aceptable).
 */
export function reproducirAlertaRiesgo(nivel: NivelRiesgoId): void {
  if (leerMuteInicial()) return
  if (nivel !== 'I') return

  const ctx = obtenerContextoAudio()
  if (!ctx) return

  tocarTono(ctx, 440, 0, 0.1, 0.05)
  tocarTono(ctx, 660, 0.11, 0.1, 0.05)
}

/** Confirmación procedural breve para escucha, comando ejecutado o error. */
export function reproducirRespuestaVoz(respuesta: 'inicio' | 'exito' | 'error'): void {
  if (leerMuteInicial()) return
  const ctx = obtenerContextoAudio()
  if (!ctx) return

  if (respuesta === 'inicio') {
    tocarTono(ctx, 440, 0, 0.07, 0.035)
    return
  }
  if (respuesta === 'exito') {
    tocarTono(ctx, 440, 0, 0.08, 0.04)
    tocarTono(ctx, 660, 0.09, 0.11, 0.045)
    return
  }
  tocarTono(ctx, 240, 0, 0.11, 0.035)
  tocarTono(ctx, 190, 0.12, 0.14, 0.03)
}
