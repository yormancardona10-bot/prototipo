// Contratos compartidos por el gemelo digital y su HUD.

import type { TipoControl, ZonaPlantaId } from '@/data/types'
import type { NivelRiesgoId } from '@/lib/normativa'

export interface EstadoZona3D {
  id: ZonaPlantaId
  nombre: string
  subtitulo: string
  nivelRiesgo: NivelRiesgoId
  nr: number
  controlSimulado: TipoControl | null
}
