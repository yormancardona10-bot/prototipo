// Persistencia local con versión de esquema, migración y modo degradado.
// Nunca lanza excepciones hacia la interfaz: si el almacenamiento falla,
// la aplicación sigue operando en memoria.

import type { EstadoSisgesst, Rol } from './types'
import { crearEstadoDemo } from './mockSisgesst'

export const CLAVE_ESTADO = 'sisgesst.estado.v1'
export const CLAVE_ROL = 'sisgesst.rol.v1'
export const VERSION_ESQUEMA = 1 as const

export interface Almacen {
  getItem(clave: string): string | null
  setItem(clave: string, valor: string): void
  removeItem(clave: string): void
}

export type ModoPersistencia = 'ok' | 'memoria' | 'recuperado'

export interface Diagnostico {
  modo: ModoPersistencia
  mensaje: string | null
}

const MENSAJE_MEMORIA =
  'El navegador bloqueó el almacenamiento local. Los cambios funcionan en memoria y no se conservarán al cerrar la pestaña.'
const MENSAJE_RECUPERADO =
  'Los datos guardados estaban incompletos o pertenecían a otra versión. Se restauró la información demo.'

/** Devuelve `localStorage` si está disponible; en caso contrario, `null`. */
export function almacenDelNavegador(): Almacen | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null
    const prueba = '__sisgesst_prueba__'
    window.localStorage.setItem(prueba, '1')
    window.localStorage.removeItem(prueba)
    return window.localStorage
  } catch {
    return null
  }
}

/** Almacén volátil para modo privado, bloqueos del navegador y pruebas. */
export function crearAlmacenMemoria(datosIniciales?: Record<string, string>): Almacen {
  const mapa = new Map<string, string>(Object.entries(datosIniciales ?? {}))
  return {
    getItem: (clave) => mapa.get(clave) ?? null,
    setItem: (clave, valor) => {
      mapa.set(clave, valor)
    },
    removeItem: (clave) => {
      mapa.delete(clave)
    },
  }
}

const COLECCIONES = [
  'empresas',
  'procesos',
  'actividades',
  'tareas',
  'peligros',
  'controles',
  'requisitos',
  'requisitosEmpresa',
  'estandares',
  'evaluaciones',
  'cronograma',
  'registrosMensuales',
  'catalogos',
] as const

const ROLES_VALIDOS: readonly Rol[] = ['coordinador', 'gerente', 'auditor']

function esObjeto(valor: unknown): valor is Record<string, unknown> {
  return typeof valor === 'object' && valor !== null
}

export function esEstadoValido(valor: unknown): valor is EstadoSisgesst {
  if (!esObjeto(valor)) return false
  if (valor.version !== VERSION_ESQUEMA) return false
  if (typeof valor.rol !== 'string' || !ROLES_VALIDOS.includes(valor.rol as Rol)) return false
  if (typeof valor.empresaActivaId !== 'string' || valor.empresaActivaId.length === 0) return false
  for (const coleccion of COLECCIONES) {
    if (!Array.isArray(valor[coleccion])) return false
  }
  return true
}

/**
 * Migra esquemas anteriores. La versión 0 no tenía catálogos ni empresa activa;
 * se completa con la semilla demo y se conservan las colecciones reconocidas.
 */
export function migrarEstado(valor: unknown): EstadoSisgesst | null {
  if (!esObjeto(valor)) return null
  const version = typeof valor.version === 'number' ? valor.version : 0
  if (version > VERSION_ESQUEMA) return null
  if (version === VERSION_ESQUEMA) return esEstadoValido(valor) ? valor : null

  const base = crearEstadoDemo()
  const candidato: Record<string, unknown> = { ...base }
  for (const clave of Object.keys(valor)) {
    if (clave === 'version') continue
    candidato[clave] = valor[clave]
  }
  candidato.version = VERSION_ESQUEMA
  if (!Array.isArray(candidato.catalogos)) candidato.catalogos = base.catalogos
  if (typeof candidato.empresaActivaId !== 'string') candidato.empresaActivaId = base.empresaActivaId
  if (!ROLES_VALIDOS.includes(candidato.rol as Rol)) candidato.rol = 'coordinador'
  return esEstadoValido(candidato) ? candidato : null
}

export interface CargaEstado {
  estado: EstadoSisgesst
  diagnostico: Diagnostico
}

/** Carga el estado guardado o devuelve una copia limpia de la semilla demo. */
export function cargarEstado(almacen: Almacen | null): CargaEstado {
  if (!almacen) {
    return { estado: crearEstadoDemo(), diagnostico: { modo: 'memoria', mensaje: MENSAJE_MEMORIA } }
  }
  let crudo: string | null
  try {
    crudo = almacen.getItem(CLAVE_ESTADO)
  } catch {
    return { estado: crearEstadoDemo(), diagnostico: { modo: 'memoria', mensaje: MENSAJE_MEMORIA } }
  }
  if (crudo === null) {
    return { estado: crearEstadoDemo(), diagnostico: { modo: 'ok', mensaje: null } }
  }
  try {
    const parseado: unknown = JSON.parse(crudo)
    if (esEstadoValido(parseado)) {
      return { estado: parseado, diagnostico: { modo: 'ok', mensaje: null } }
    }
    const migrado = migrarEstado(parseado)
    if (migrado) {
      return { estado: migrado, diagnostico: { modo: 'ok', mensaje: 'Los datos guardados se migraron a la versión actual.' } }
    }
    return { estado: crearEstadoDemo(), diagnostico: { modo: 'recuperado', mensaje: MENSAJE_RECUPERADO } }
  } catch {
    return { estado: crearEstadoDemo(), diagnostico: { modo: 'recuperado', mensaje: MENSAJE_RECUPERADO } }
  }
}

export function guardarEstado(almacen: Almacen, estado: EstadoSisgesst): boolean {
  try {
    almacen.setItem(CLAVE_ESTADO, JSON.stringify(estado))
    return true
  } catch {
    return false
  }
}

export function cargarRol(almacen: Almacen | null): Rol | null {
  if (!almacen) return null
  try {
    const valor = almacen.getItem(CLAVE_ROL)
    return valor !== null && ROLES_VALIDOS.includes(valor as Rol) ? (valor as Rol) : null
  } catch {
    return null
  }
}

export function guardarRol(almacen: Almacen, rol: Rol): boolean {
  try {
    almacen.setItem(CLAVE_ROL, rol)
    return true
  } catch {
    return false
  }
}

export const MENSAJES_PERSISTENCIA = {
  memoria: MENSAJE_MEMORIA,
  recuperado: MENSAJE_RECUPERADO,
}
