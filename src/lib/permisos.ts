// Matriz de permisos de la demo. No hay autenticación: el rol activo decide
// qué secciones se ven y qué acciones de edición se habilitan.

import type { Rol } from '@/data/types'

export type SeccionId = 'panel' | 'gemelo' | 'procesos' | 'gtc45' | 'phva' | 'cronograma' | 'indicadores' | 'catalogos'

export interface Permisos {
  secciones: readonly SeccionId[]
  editarRequisitos: boolean
  editarEstandares: boolean
  editarCronograma: boolean
  editarCatalogos: boolean
}

export const PERMISOS: Record<Rol, Permisos> = {
  coordinador: {
    secciones: ['panel', 'gemelo', 'procesos', 'gtc45', 'phva', 'cronograma', 'indicadores', 'catalogos'],
    editarRequisitos: true,
    editarEstandares: true,
    editarCronograma: true,
    editarCatalogos: true,
  },
  gerente: {
    secciones: ['panel', 'gemelo', 'phva', 'cronograma', 'indicadores'],
    editarRequisitos: false,
    editarEstandares: false,
    editarCronograma: true,
    editarCatalogos: false,
  },
  auditor: {
    secciones: ['panel', 'gemelo', 'procesos', 'gtc45', 'phva', 'cronograma', 'indicadores'],
    editarRequisitos: false,
    editarEstandares: false,
    editarCronograma: false,
    editarCatalogos: false,
  },
}

export function permisosDe(rol: Rol): Permisos {
  return PERMISOS[rol]
}

export function puedeVer(rol: Rol, seccion: SeccionId): boolean {
  return PERMISOS[rol].secciones.includes(seccion)
}

export function esSoloLectura(rol: Rol): boolean {
  return rol === 'auditor'
}

export function motivoSoloLectura(rol: Rol, modulo: string): string {
  if (rol === 'auditor') return `El rol Auditor ARL consulta ${modulo} en modo solo lectura.`
  if (rol === 'gerente') return `El rol Gerente de Planta no edita ${modulo}; solo el cronograma anual.`
  return ''
}
