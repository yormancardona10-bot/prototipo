// Tour guiado por los pines de inspección 3D. Avanza cada tres segundos y
// notifica al visor para que enfoque el hallazgo correspondiente.

import { computed, onBeforeUnmount, ref, watch, type Ref } from 'vue'
import type { PinInspeccion3D } from '@/data/types'

const INTERVALO_TOUR_MS = 3000

interface OpcionesTourAuditoria {
  pines: Ref<PinInspeccion3D[]>
  onVisitarPin: (pin: PinInspeccion3D) => void
}

export function useTourAuditoria({ pines, onVisitarPin }: OpcionesTourAuditoria) {
  const activo = ref(false)
  const indiceActual = ref(0)
  let temporizador: number | null = null

  function limpiarTemporizador(): void {
    if (temporizador !== null) {
      window.clearInterval(temporizador)
      temporizador = null
    }
  }

  function visitar(indice: number): void {
    const pin = pines.value[indice]
    if (pin) onVisitarPin(pin)
  }

  function detenerTour(): void {
    activo.value = false
    limpiarTemporizador()
  }

  function iniciarTour(): void {
    if (pines.value.length === 0) return
    limpiarTemporizador()
    indiceActual.value = 0
    activo.value = true
    visitar(0)
    temporizador = window.setInterval(() => {
      const siguiente = indiceActual.value + 1
      if (siguiente >= pines.value.length) {
        detenerTour()
        return
      }
      indiceActual.value = siguiente
      visitar(siguiente)
    }, INTERVALO_TOUR_MS)
  }

  function siguientePin(): void {
    if (pines.value.length === 0) return
    indiceActual.value = (indiceActual.value + 1) % pines.value.length
    visitar(indiceActual.value)
  }

  const pinActual = computed(() => (activo.value ? (pines.value[indiceActual.value] ?? null) : null))

  watch(
    () => pines.value.length,
    (total) => {
      if (total === 0) detenerTour()
    },
  )

  onBeforeUnmount(limpiarTemporizador)

  return {
    activo,
    indiceActual,
    totalPines: computed(() => pines.value.length),
    pinActual,
    iniciarTour,
    detenerTour,
    siguientePin,
  }
}
