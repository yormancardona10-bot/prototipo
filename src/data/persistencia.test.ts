import { describe, expect, it, vi } from 'vitest'
import {
  CLAVE_ESTADO,
  CLAVE_ROL,
  almacenDelNavegador,
  cargarEstado,
  cargarRol,
  crearAlmacenMemoria,
  esEstadoValido,
  guardarEstado,
  guardarRol,
  migrarEstado,
} from './persistencia'
import { crearEstadoDemo } from './mockSisgesst'
import type { EstadoSisgesst } from './types'

describe('almacén de persistencia', () => {
  it('crea un almacén en memoria con datos iniciales', () => {
    const almacen = crearAlmacenMemoria({ a: '1' })
    expect(almacen.getItem('a')).toBe('1')
    almacen.setItem('b', '2')
    expect(almacen.getItem('b')).toBe('2')
    almacen.removeItem('a')
    expect(almacen.getItem('a')).toBeNull()
  })

  it('usa localStorage cuando el navegador lo permite', () => {
    const almacen = almacenDelNavegador()
    expect(almacen).not.toBeNull()
  })
})

describe('carga y guardado del estado', () => {
  it('devuelve la semilla demo cuando no hay datos guardados', () => {
    const { estado, diagnostico } = cargarEstado(crearAlmacenMemoria())
    expect(estado.empresas).toHaveLength(3)
    expect(diagnostico.modo).toBe('ok')
    expect(diagnostico.mensaje).toBeNull()
  })

  it('guarda y recupera el estado completo', () => {
    const almacen = crearAlmacenMemoria()
    const estado = crearEstadoDemo()
    estado.rol = 'auditor'
    expect(guardarEstado(almacen, estado)).toBe(true)
    const carga = cargarEstado(almacen)
    expect(carga.estado.rol).toBe('auditor')
    expect(carga.diagnostico.modo).toBe('ok')
  })

  it('recupera la semilla ante un JSON corrupto', () => {
    const almacen = crearAlmacenMemoria({ [CLAVE_ESTADO]: '{ texto inválido' })
    const carga = cargarEstado(almacen)
    expect(carga.diagnostico.modo).toBe('recuperado')
    expect(carga.estado.empresas).toHaveLength(3)
  })

  it('descarta una versión futura y restaura la semilla', () => {
    const almacen = crearAlmacenMemoria()
    const estado = { ...crearEstadoDemo(), version: 99 }
    almacen.setItem(CLAVE_ESTADO, JSON.stringify(estado))
    const carga = cargarEstado(almacen)
    expect(carga.diagnostico.modo).toBe('recuperado')
    expect(carga.estado.version).toBe(1)
  })

  it('migra un esquema versión 0 conservando el rol', () => {
    const almacen = crearAlmacenMemoria()
    almacen.setItem(CLAVE_ESTADO, JSON.stringify({ version: 0, rol: 'auditor', empresaActivaId: 'metal' }))
    const carga = cargarEstado(almacen)
    expect(carga.diagnostico.modo).toBe('ok')
    expect(carga.estado.version).toBe(1)
    expect(carga.estado.rol).toBe('auditor')
    expect(carga.estado.empresas).toHaveLength(3)
    expect(carga.estado.catalogos.length).toBeGreaterThan(0)
  })

  it('valida la forma mínima del estado', () => {
    const demo = crearEstadoDemo()
    expect(esEstadoValido(demo)).toBe(true)
    expect(esEstadoValido({ ...demo, version: 2 })).toBe(false)
    expect(esEstadoValido({ ...demo, empresas: null })).toBe(false)
    expect(esEstadoValido({ ...demo, rol: 'superusuario' })).toBe(false)
    expect(esEstadoValido(null)).toBe(false)
  })

  it('migrarEstado rechaza versiones futuras y valores no objeto', () => {
    expect(migrarEstado(null)).toBeNull()
    expect(migrarEstado({ version: 9 })).toBeNull()
  })

  it('opera en memoria cuando el almacenamiento no está disponible', () => {
    const carga = cargarEstado(null)
    expect(carga.diagnostico.modo).toBe('memoria')
    expect(carga.diagnostico.mensaje).toContain('almacenamiento local')
    expect(carga.estado.empresas).toHaveLength(3)
  })

  it('devuelve false cuando la escritura falla por cuota o bloqueo', () => {
    const almacen = {
      getItem: () => null,
      setItem: vi.fn(() => {
        throw new Error('QuotaExceededError')
      }),
      removeItem: () => undefined,
    }
    const estado = crearEstadoDemo() as EstadoSisgesst
    expect(guardarEstado(almacen, estado)).toBe(false)
  })
})

describe('persistencia del rol', () => {
  it('guarda y recupera el rol válido', () => {
    const almacen = crearAlmacenMemoria()
    expect(guardarRol(almacen, 'gerente')).toBe(true)
    expect(almacen.getItem(CLAVE_ROL)).toBe('gerente')
    expect(cargarRol(almacen)).toBe('gerente')
  })

  it('descarta roles desconocidos o almacenes bloqueados', () => {
    const almacen = crearAlmacenMemoria({ [CLAVE_ROL]: 'hacker' })
    expect(cargarRol(almacen)).toBeNull()
    expect(cargarRol(null)).toBeNull()
    expect(cargarRol({
      getItem: () => {
        throw new Error('bloqueado')
      },
      setItem: () => undefined,
      removeItem: () => undefined,
    })).toBeNull()
  })
})
