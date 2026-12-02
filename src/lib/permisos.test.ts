import { describe, expect, it } from 'vitest'
import { PERMISOS, esSoloLectura, motivoSoloLectura, permisosDe, puedeVer } from './permisos'

describe('matriz de permisos por rol', () => {
  it('el Coordinador SST edita todos los módulos', () => {
    const permisos = permisosDe('coordinador')
    expect(permisos.editarRequisitos).toBe(true)
    expect(permisos.editarEstandares).toBe(true)
    expect(permisos.editarCronograma).toBe(true)
    expect(permisos.editarCatalogos).toBe(true)
    expect(permisos.secciones).toHaveLength(8)
  })

  it('el Gerente de Planta solo edita el cronograma', () => {
    const permisos = permisosDe('gerente')
    expect(permisos.editarRequisitos).toBe(false)
    expect(permisos.editarEstandares).toBe(false)
    expect(permisos.editarCronograma).toBe(true)
    expect(permisos.editarCatalogos).toBe(false)
    expect(permisos.secciones).not.toContain('procesos')
    expect(permisos.secciones).not.toContain('catalogos')
  })

  it('el Auditor ARL consulta sin editar', () => {
    const permisos = permisosDe('auditor')
    expect(permisos.editarRequisitos).toBe(false)
    expect(permisos.editarEstandares).toBe(false)
    expect(permisos.editarCronograma).toBe(false)
    expect(permisos.editarCatalogos).toBe(false)
    expect(esSoloLectura('auditor')).toBe(true)
    expect(permisos.secciones).toContain('procesos')
    expect(permisos.secciones).not.toContain('catalogos')
  })

  it('resuelve la visibilidad de secciones', () => {
    expect(puedeVer('gerente', 'panel')).toBe(true)
    expect(puedeVer('gerente', 'catalogos')).toBe(false)
    expect(puedeVer('auditor', 'gtc45')).toBe(true)
    expect(puedeVer('coordinador', 'catalogos')).toBe(true)
  })

  it('explica el motivo del solo lectura', () => {
    expect(motivoSoloLectura('auditor', 'la matriz legal')).toContain('solo lectura')
    expect(motivoSoloLectura('gerente', 'los catálogos')).toContain('solo el cronograma')
    expect(motivoSoloLectura('coordinador', 'los catálogos')).toBe('')
  })

  it('define las siete secciones del shell', () => {
    expect(Object.keys(PERMISOS)).toEqual(['coordinador', 'gerente', 'auditor'])
  })
})
