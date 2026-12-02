// Consultas derivadas sobre el estado global. Son funciones puras y se usan
// tanto en las páginas como en las pruebas del dominio.

import type {
  Actividad,
  Control,
  Empresa,
  EstadoSisgesst,
  EvaluacionEstandar,
  FilaCronograma,
  Peligro,
  Proceso,
  RegistroMensual,
  Requisito,
  RequisitoEmpresa,
  Tarea,
} from '@/data/types'
import { calcularRiesgo } from '@/lib/calculos'
import type { NivelRiesgoId } from '@/lib/normativa'

export function empresaActiva(estado: EstadoSisgesst): Empresa | undefined {
  return estado.empresas.find((empresa) => empresa.id === estado.empresaActivaId)
}

export function procesosDeEmpresa(estado: EstadoSisgesst, empresaId: string): Proceso[] {
  return estado.procesos.filter((proceso) => proceso.empresaId === empresaId)
}

export function actividadesDeProceso(estado: EstadoSisgesst, procesoId: string): Actividad[] {
  return estado.actividades.filter((actividad) => actividad.procesoId === procesoId)
}

export function tareasDeActividad(estado: EstadoSisgesst, actividadId: string): Tarea[] {
  return estado.tareas.filter((tarea) => tarea.actividadId === actividadId)
}

export function peligrosDeTarea(estado: EstadoSisgesst, tareaId: string): Peligro[] {
  return estado.peligros.filter((peligro) => peligro.tareaId === tareaId)
}

export function controlesDePeligro(estado: EstadoSisgesst, peligroId: string): Control[] {
  return estado.controles.filter((control) => control.peligroId === peligroId)
}

/** Peligros de la empresa activa, recorriendo tarea → actividad → proceso. */
export function peligrosDeEmpresa(estado: EstadoSisgesst, empresaId: string): Peligro[] {
  const procesos = new Set(procesosDeEmpresa(estado, empresaId).map((proceso) => proceso.id))
  const actividades = new Set(
    estado.actividades.filter((actividad) => procesos.has(actividad.procesoId)).map((actividad) => actividad.id),
  )
  const tareas = new Set(estado.tareas.filter((tarea) => actividades.has(tarea.actividadId)).map((tarea) => tarea.id))
  return estado.peligros.filter((peligro) => tareas.has(peligro.tareaId))
}

export function requisitosDeEmpresaDetalle(
  estado: EstadoSisgesst,
  empresaId: string,
): Array<{ pivote: RequisitoEmpresa; requisito: Requisito }> {
  const requisitosPorId = new Map(estado.requisitos.map((requisito) => [requisito.id, requisito]))
  return estado.requisitosEmpresa
    .filter((pivote) => pivote.empresaId === empresaId)
    .flatMap((pivote) => {
      const requisito = requisitosPorId.get(pivote.requisitoId)
      return requisito ? [{ pivote, requisito }] : []
    })
}

export function filasCronogramaDeEmpresa(estado: EstadoSisgesst, empresaId: string): FilaCronograma[] {
  return estado.cronograma.filter((fila) => fila.empresaId === empresaId)
}

export function registrosDeEmpresa(estado: EstadoSisgesst, empresaId: string): RegistroMensual[] {
  return estado.registrosMensuales.filter((registro) => registro.empresaId === empresaId)
}

export function evaluacionesDeEmpresa(estado: EstadoSisgesst, empresaId: string): EvaluacionEstandar[] {
  return estado.evaluaciones.filter((evaluacion) => evaluacion.empresaId === empresaId)
}

export function evaluacionDeEstandar(
  estado: EstadoSisgesst,
  empresaId: string,
  estandarId: string,
): EvaluacionEstandar | undefined {
  return estado.evaluaciones.find(
    (evaluacion) => evaluacion.empresaId === empresaId && evaluacion.estandarId === estandarId,
  )
}

export interface PeligroValorado {
  peligro: Peligro
  tarea: Tarea | undefined
  np: number
  nr: number
  nivelId: NivelRiesgoId
  nivelTexto: string
  categoria: Peligro['categoria']
}

export function valorarPeligros(estado: EstadoSisgesst, peligros: readonly Peligro[]): PeligroValorado[] {
  const tareasPorId = new Map(estado.tareas.map((tarea) => [tarea.id, tarea]))
  return peligros.map((peligro) => {
    const riesgo = calcularRiesgo(peligro.nd, peligro.ne, peligro.nc)
    const tarea = tareasPorId.get(peligro.tareaId)
    return {
      peligro,
      tarea,
      np: riesgo.np,
      nr: riesgo.nr,
      nivelId: riesgo.nivel.id,
      nivelTexto: riesgo.nivel.calificacion,
      categoria: peligro.categoria,
    }
  })
}

export function contarRiesgosPorNivel(peligros: readonly Peligro[]): Record<NivelRiesgoId, number> {
  const conteo: Record<NivelRiesgoId, number> = { I: 0, II: 0, III: 0, IV: 0 }
  for (const peligro of peligros) {
    const { nivel } = calcularRiesgo(peligro.nd, peligro.ne, peligro.nc)
    conteo[nivel.id] += 1
  }
  return conteo
}

export function nombreDeProceso(estado: EstadoSisgesst, procesoId: string): string {
  return estado.procesos.find((proceso) => proceso.id === procesoId)?.nombre ?? 'Proceso sin nombre'
}

export function nombreDeActividad(estado: EstadoSisgesst, actividadId: string): string {
  return estado.actividades.find((actividad) => actividad.id === actividadId)?.nombre ?? 'Actividad sin nombre'
}
