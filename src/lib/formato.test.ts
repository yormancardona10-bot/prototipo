import { describe, expect, it } from 'vitest'
import {
  formatearEntero,
  formatearNumero,
  formatearPorcentaje,
  formatearVariacion,
  normalizar,
  truncar,
} from './formato'

describe('formato numérico es-CO', () => {
  it('usa punto de miles y coma decimal', () => {
    expect(formatearNumero(1234.56, 1)).toBe('1.234,6')
    expect(formatearEntero(240_000)).toBe('240.000')
    expect(formatearNumero(1, 2)).toBe('1,00')
  })

  it('maneja valores ausentes o no finitos', () => {
    expect(formatearNumero(null)).toBe('—')
    expect(formatearNumero(Number.NaN)).toBe('—')
    expect(formatearPorcentaje(undefined)).toBe('Sin datos')
    expect(formatearVariacion(Number.POSITIVE_INFINITY)).toBe('Sin comparativo')
  })

  it('formatea porcentajes y variaciones', () => {
    expect(formatearPorcentaje(85.1)).toBe('85,1 %')
    expect(formatearPorcentaje(85.1, 2)).toBe('85,10 %')
    expect(formatearVariacion(2.5)).toBe('+2,5')
    expect(formatearVariacion(-1.25, 2)).toBe('-1,25')
    expect(formatearVariacion(0)).toBe('0,0')
  })
})

describe('utilidades de texto', () => {
  it('normaliza tildes, mayúsculas y espacios', () => {
    expect(normalizar('  Órdenes  ÁGILES  ')).toBe('ordenes agiles')
    expect(normalizar('Seguridad y Salud')).toBe('seguridad y salud')
  })

  it('trunca sin cortar palabras a mitad', () => {
    expect(truncar('Texto corto', 20)).toBe('Texto corto')
    expect(truncar('Texto suficientemente largo', 12)).toBe('Texto sufic…')
  })
})
