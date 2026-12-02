// Reconocimiento de voz local (Web Speech API) con comandos tácticos.
// Si el navegador no lo soporta, el componente se muestra deshabilitado.

import { computed, onBeforeUnmount, ref } from 'vue'
import { reproducirRespuestaVoz } from '@/lib/sonidoTactico'

export type ComandoVozSST =
  | 'modo-termico'
  | 'modo-normal'
  | 'activar-tour'
  | 'filtrar-critico'
  | 'ver-resolucion'

export interface ResultadoComandoVoz {
  mensaje: string
  ejecutado: boolean
}

interface AlternativaVoz {
  transcript: string
}

interface ResultadoParcialVoz {
  isFinal: boolean
  0: AlternativaVoz
}

interface EventoResultadoVoz {
  resultIndex: number
  results: {
    length: number
    [indice: number]: ResultadoParcialVoz
  }
}

interface EventoErrorVoz {
  error: string
}

interface ReconocimientoVoz {
  lang: string
  continuous: boolean
  interimResults: boolean
  maxAlternatives: number
  processLocally: boolean
  onstart: (() => void) | null
  onend: (() => void) | null
  onresult: ((evento: EventoResultadoVoz) => void) | null
  onerror: ((evento: EventoErrorVoz) => void) | null
  start: () => void
  stop: () => void
  abort: () => void
}

type ConstructorReconocimiento = new () => ReconocimientoVoz

interface OpcionesVozTactica {
  onComando: (comando: ComandoVozSST, transcripcion: string) => ResultadoComandoVoz
}

const PATRONES: ReadonlyArray<{ comando: ComandoVozSST; claves: readonly string[] }> = [
  { comando: 'modo-termico', claves: ['modo termico', 'modo térmico', 'termico', 'térmico', 'termografia'] },
  { comando: 'modo-normal', claves: ['modo normal', 'vista normal', 'normal'] },
  { comando: 'activar-tour', claves: ['tour', 'recorrido', 'auditoria', 'auditoría'] },
  { comando: 'filtrar-critico', claves: ['critico', 'crítico', 'nivel uno', 'nivel i', 'filtrar'] },
  { comando: 'ver-resolucion', claves: ['resolucion', 'resolución', 'informe', '0312'] },
]

function normalizarComando(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
}

function obtenerConstructor(): ConstructorReconocimiento | null {
  if (typeof window === 'undefined') return null
  const ventana = window as unknown as {
    SpeechRecognition?: ConstructorReconocimiento
    webkitSpeechRecognition?: ConstructorReconocimiento
  }
  return ventana.SpeechRecognition ?? ventana.webkitSpeechRecognition ?? null
}

export function useVozTacticaSST({ onComando }: OpcionesVozTactica) {
  const Constructor = obtenerConstructor()
  const soportado = computed(() => Constructor !== null)
  const escuchando = ref(false)
  const procesando = ref(false)
  const transcripcion = ref('')
  const mensaje = ref('')
  const error = ref<string | null>(null)
  let reconocimiento: ReconocimientoVoz | null = null
  let detenerPorFalta = false

  function interpretar(texto: string): void {
    const limpio = normalizarComando(texto)
    if (!limpio) return
    const patron = PATRONES.find((item) => item.claves.some((clave) => limpio.includes(normalizarComando(clave))))
    if (!patron) {
      mensaje.value = `No reconocí «${texto}». Prueba: modo térmico, tour, crítico o informe.`
      reproducirRespuestaVoz('error')
      return
    }
    const resultado = onComando(patron.comando, texto)
    mensaje.value = resultado.mensaje
    reproducirRespuestaVoz(resultado.ejecutado ? 'exito' : 'error')
  }

  function crearReconocimiento(): ReconocimientoVoz | null {
    if (!Constructor) return null
    const instancia = new Constructor()
    instancia.lang = 'es-CO'
    instancia.continuous = false
    instancia.interimResults = false
    instancia.maxAlternatives = 1
    instancia.processLocally = true
    instancia.onstart = () => {
      escuchando.value = true
      error.value = null
      mensaje.value = 'Escuchando… di un comando.'
      procesando.value = false
    }
    instancia.onend = () => {
      escuchando.value = false
      if (!detenerPorFalta && transcripcion.value) {
        procesando.value = true
        window.setTimeout(() => {
          interpretar(transcripcion.value)
          procesando.value = false
        }, 120)
      }
    }
    instancia.onresult = (evento) => {
      let texto = ''
      for (let i = evento.resultIndex; i < evento.results.length; i += 1) {
        const parcial = evento.results[i]
        if (parcial?.[0]) texto += parcial[0].transcript
      }
      transcripcion.value = texto.trim()
    }
    instancia.onerror = (evento) => {
      escuchando.value = false
      if (evento.error === 'not-allowed' || evento.error === 'service-not-allowed') {
        error.value = 'El navegador bloqueó el micrófono. Revisa los permisos del sitio.'
      } else if (evento.error === 'no-speech') {
        error.value = 'No se detectó voz. Intenta de nuevo más cerca del micrófono.'
      } else if (evento.error !== 'aborted') {
        error.value = `No se pudo escuchar (${evento.error}).`
      }
      reproducirRespuestaVoz('error')
    }
    return instancia
  }

  function iniciar(): void {
    if (!soportado.value || escuchando.value) return
    detenerPorFalta = false
    transcripcion.value = ''
    mensaje.value = ''
    error.value = null
    reconocimiento = crearReconocimiento()
    if (!reconocimiento) return
    reproducirRespuestaVoz('inicio')
    try {
      reconocimiento.start()
    } catch {
      error.value = 'El micrófono ya está en uso por otra aplicación.'
    }
  }

  function detener(): void {
    detenerPorFalta = true
    reconocimiento?.stop()
    escuchando.value = false
  }

  function alternar(): void {
    if (escuchando.value) detener()
    else iniciar()
  }

  function limpiar(): void {
    detener()
    mensaje.value = ''
    error.value = null
    transcripcion.value = ''
    procesando.value = false
  }

  onBeforeUnmount(() => {
    detenerPorFalta = true
    reconocimiento?.abort()
  })

  return { soportado, escuchando, procesando, transcripcion, mensaje, error, iniciar, detener, alternar, limpiar }
}
