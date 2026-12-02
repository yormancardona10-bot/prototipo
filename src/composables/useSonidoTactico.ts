// Sonido táctico reactivo para componentes Vue. Envuelve la síntesis Web Audio
// existente y comparte el estado de silencio entre todas las instancias.

import { onBeforeUnmount, ref } from 'vue'
import {
  establecerAudioSilenciado,
  obtenerAudioSilenciado,
  reproducirAlertaRiesgo,
  reproducirRespuestaVoz,
  suscribirAudio,
} from '@/lib/sonidoTactico'
import type { NivelRiesgoId } from '@/lib/normativa'

export function useSonidoTactico() {
  const silenciado = ref(obtenerAudioSilenciado())

  const desuscribir = suscribirAudio(() => {
    silenciado.value = obtenerAudioSilenciado()
  })

  onBeforeUnmount(desuscribir)

  function alternar(): void {
    establecerAudioSilenciado(!silenciado.value)
  }

  function alerta(nivel: NivelRiesgoId): void {
    reproducirAlertaRiesgo(nivel)
  }

  function respuesta(tipo: 'inicio' | 'exito' | 'error'): void {
    reproducirRespuestaVoz(tipo)
  }

  return { silenciado, alternar, alerta, respuesta }
}
