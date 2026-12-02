import type { OrigenRadioPeligroId } from '@/data/types'

export interface OrigenPeligro {
  id: OrigenRadioPeligroId
  nombre: string
  descripcion: string
  coordenadas: readonly [number, number]
}

export interface PuestoPlanta {
  id: string
  nombre: string
  coordenadas: readonly [number, number]
  puestos: number
  pesoDotacion: number
}

export interface PuestoEvaluado extends PuestoPlanta {
  trabajadores: number
  distancia: number
  afectado: boolean
}

export interface ResultadoAfectacion {
  puestos: PuestoEvaluado[]
  puestosAfectados: number
  trabajadoresAfectados: number
  puestosTotales: number
  trabajadoresTotales: number
}

/** Coordenadas demostrativas en metros sobre el plano de planta. */
export const ORIGENES_PELIGRO: Record<OrigenRadioPeligroId, OrigenPeligro> = {
  caldera: {
    id: 'caldera',
    nombre: 'Caldera Principal',
    descripcion: 'Escenario de sobrepresión y onda térmica.',
    coordenadas: [-8, -5],
  },
  subestacion: {
    id: 'subestacion',
    nombre: 'Subestación Eléctrica',
    descripcion: 'Escenario de arco eléctrico y peligro físico.',
    coordenadas: [4, -6],
  },
}

/**
 * Planta demo acotada. Los pesos reparten la dotación real de la empresa sin
 * crear registros personales ni depender de un servicio externo.
 */
export const PUESTOS_PLANTA: readonly PuestoPlanta[] = [
  { id: 'corte', nombre: 'Corte en guillotina', coordenadas: [-12, 4], puestos: 2, pesoDotacion: 0.18 },
  { id: 'soldadura', nombre: 'Soldadura MIG', coordenadas: [-5, 7], puestos: 2, pesoDotacion: 0.16 },
  { id: 'montacargas', nombre: 'Operación de montacargas', coordenadas: [11, 5], puestos: 1, pesoDotacion: 0.12 },
  { id: 'pintura', nombre: 'Aplicación de pintura', coordenadas: [4, 11], puestos: 1, pesoDotacion: 0.1 },
  { id: 'prensas', nombre: 'Prensas hidráulicas', coordenadas: [-13, -8], puestos: 2, pesoDotacion: 0.14 },
  { id: 'tableros', nombre: 'Tableros de media tensión', coordenadas: [5, -5], puestos: 1, pesoDotacion: 0.12 },
  { id: 'caldera', nombre: 'Operación de caldera', coordenadas: [-7, -4], puestos: 1, pesoDotacion: 0.12 },
  { id: 'bodega', nombre: 'Bodega y despacho', coordenadas: [13, -5], puestos: 2, pesoDotacion: 0.06 },
] as const

/** Reparte enteros por mayor resto y conserva exactamente la dotación total. */
export function repartirDotacion(trabajadoresTotales: number): number[] {
  const total = Math.max(0, Math.floor(trabajadoresTotales))
  const brutos = PUESTOS_PLANTA.map((puesto) => total * puesto.pesoDotacion)
  const reparto = brutos.map(Math.floor)
  let restante = total - reparto.reduce((suma, valor) => suma + valor, 0)
  const prioridad = brutos
    .map((valor, indice) => ({ indice, resto: valor - Math.floor(valor) }))
    .sort((a, b) => b.resto - a.resto || a.indice - b.indice)

  for (const item of prioridad) {
    if (restante === 0) break
    reparto[item.indice] = (reparto[item.indice] ?? 0) + 1
    restante -= 1
  }
  return reparto
}

/** Calcula distancia euclídea en planta y exposición dentro del radio indicado. */
export function calcularAfectacion(
  origenId: OrigenRadioPeligroId,
  radio: number,
  trabajadoresTotales: number,
): ResultadoAfectacion {
  const origen = ORIGENES_PELIGRO[origenId]
  const radioAcotado = Math.min(50, Math.max(0, radio))
  const dotacion = repartirDotacion(trabajadoresTotales)

  const puestos = PUESTOS_PLANTA.map((puesto, indice): PuestoEvaluado => {
    const distancia = Math.hypot(
      puesto.coordenadas[0] - origen.coordenadas[0],
      puesto.coordenadas[1] - origen.coordenadas[1],
    )
    return {
      ...puesto,
      trabajadores: dotacion[indice] ?? 0,
      distancia,
      afectado: radioAcotado > 0 && distancia <= radioAcotado + Number.EPSILON,
    }
  })

  return {
    puestos,
    puestosAfectados: puestos.reduce((suma, puesto) => suma + (puesto.afectado ? puesto.puestos : 0), 0),
    trabajadoresAfectados: puestos.reduce(
      (suma, puesto) => suma + (puesto.afectado ? puesto.trabajadores : 0),
      0,
    ),
    puestosTotales: puestos.reduce((suma, puesto) => suma + puesto.puestos, 0),
    trabajadoresTotales: puestos.reduce((suma, puesto) => suma + puesto.trabajadores, 0),
  }
}
