import { describe, expect, it } from 'vitest'
import { CATALOGOS, catalogoMeta, contarReferencias, itemsDeCatalogo, validarCatalogo } from './catalogos'
import { datosDemo } from './mockSisgesst'

describe('catálogos maestros', () => {
  it('ofrece los doce catálogos de la especificación', () => {
    expect(CATALOGOS).toHaveLength(12)
    const ids = CATALOGOS.map((catalogo) => catalogo.id)
    expect(ids).toContain('estandares')
    expect(ids).toContain('requisitos-legales')
    expect(ids).toContain('tipos-indicador')
    expect(catalogoMeta('estandares').nombre).toBe('Estándares')
    expect(catalogoMeta('inexistente' as never).nombre).toBe('Estándares')
  })

  it('filtra los registros por catálogo', () => {
    const unidades = itemsDeCatalogo(datosDemo.catalogos, 'unidades')
    expect(unidades.length).toBeGreaterThan(0)
    expect(unidades.every((item) => item.catalogo === 'unidades')).toBe(true)
  })

  it('valida nombre único y campos obligatorios', () => {
    const existentes = itemsDeCatalogo(datosDemo.catalogos, 'unidades')

    const valido = validarCatalogo({ nombre: 'Kilogramos', descripcion: 'Masa transportada' }, existentes, 'unidades')
    expect(valido.nombre).toBeNull()
    expect(valido.descripcion).toBeNull()

    const duplicado = validarCatalogo({ nombre: 'porcentaje', descripcion: 'Valor sobre cien' }, existentes, 'unidades')
    expect(duplicado.nombre).toContain('Ya existe')

    const vacio = validarCatalogo({ nombre: ' ', descripcion: ' ' }, existentes, 'unidades')
    expect(vacio.nombre).toContain('al menos 3')
    expect(vacio.descripcion).toContain('al menos 5')

    const edicion = validarCatalogo(
      { nombre: 'Porcentaje', descripcion: 'Valor sobre cien editado' },
      existentes,
      'unidades',
      existentes[0]?.id,
    )
    expect(edicion.nombre).toBeNull()
  })

  it('cuenta referencias de un estándar en uso', () => {
    const item = datosDemo.catalogos.find(
      (registro) => registro.catalogo === 'estandares' && registro.nombre === 'Responsable del SG-SST',
    )
    expect(item).toBeDefined()
    if (!item) return
    expect(contarReferencias(item, datosDemo)).toBe(1)
  })

  it('cuenta referencias de resoluciones, categorías y frecuencias', () => {
    const resolucion = datosDemo.catalogos.find(
      (registro) => registro.catalogo === 'resoluciones' && registro.nombre === 'Resolución 0312 de 2019',
    )
    expect(resolucion).toBeDefined()
    if (resolucion) expect(contarReferencias(resolucion, datosDemo)).toBeGreaterThan(5)

    const categoria = datosDemo.catalogos.find(
      (registro) => registro.catalogo === 'categorias-peligro' && registro.nombre === 'Físico',
    )
    expect(categoria).toBeDefined()
    if (categoria) expect(contarReferencias(categoria, datosDemo)).toBeGreaterThan(0)

    const frecuencia = datosDemo.catalogos.find(
      (registro) => registro.catalogo === 'frecuencias' && registro.nombre === 'Diaria',
    )
    expect(frecuencia).toBeDefined()
    if (frecuencia) expect(contarReferencias(frecuencia, datosDemo)).toBeGreaterThan(0)
  })

  it('devuelve cero para un registro sin referencias', () => {
    const item = { id: 'x', catalogo: 'items' as const, nombre: 'Ítem huérfano', descripcion: 'Sin uso', activo: true }
    expect(contarReferencias(item, datosDemo)).toBe(0)
  })
})
