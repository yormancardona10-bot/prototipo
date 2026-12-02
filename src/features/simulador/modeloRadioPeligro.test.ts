import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useSisgesstStore } from '@/stores/useSisgesstStore'
import { calcularAfectacion, PUESTOS_PLANTA, repartirDotacion } from './modeloRadioPeligro'

describe('Modelo geométrico de radio de peligro', () => {
  it('reparte la dotación sin perder ni crear trabajadores', () => {
    for (const total of [0, 1, 38, 137]) {
      const reparto = repartirDotacion(total)
      expect(reparto).toHaveLength(PUESTOS_PLANTA.length)
      expect(reparto.reduce((suma, valor) => suma + valor, 0)).toBe(total)
      expect(reparto.every((valor) => Number.isInteger(valor) && valor >= 0)).toBe(true)
    }
  })

  it('no marca afectación con un radio de cero metros', () => {
    const resultado = calcularAfectacion('caldera', 0, 38)
    expect(resultado.puestosAfectados).toBe(0)
    expect(resultado.trabajadoresAfectados).toBe(0)
    expect(resultado.trabajadoresTotales).toBe(38)
    expect(resultado.puestos.every((puesto) => !puesto.afectado)).toBe(true)
  })

  it('incluye toda la planta acotada con un radio de cincuenta metros', () => {
    const resultado = calcularAfectacion('subestacion', 50, 38)
    expect(resultado.puestosAfectados).toBe(resultado.puestosTotales)
    expect(resultado.trabajadoresAfectados).toBe(38)
    expect(resultado.puestos.every((puesto) => puesto.afectado)).toBe(true)
  })

  it('usa distancia euclídea desde el origen seleccionado', () => {
    const resultado = calcularAfectacion('caldera', 2, 38)
    expect(resultado.puestos.find((puesto) => puesto.id === 'caldera')?.afectado).toBe(true)
    expect(resultado.puestos.find((puesto) => puesto.id === 'prensas')?.afectado).toBe(false)
    expect(resultado.puestosAfectados).toBe(1)
  })
})

describe('Persistencia del simulador volumétrico', () => {
  beforeEach(() => {
    localStorage.clear()
    setActivePinia(createPinia())
  })

  it('guarda la configuración por empresa y la restaura con la demo', () => {
    const tienda = useSisgesstStore()
    tienda.despachar({
      tipo: 'configurarRadioPeligro3d',
      empresaId: 'metal',
      origen: 'subestacion',
      radio: 27,
    })
    expect(tienda.estado.simuladorRadio3d?.metal).toEqual({ origen: 'subestacion', radio: 27 })

    setActivePinia(createPinia())
    const recargada = useSisgesstStore()
    expect(recargada.estado.simuladorRadio3d?.metal).toEqual({ origen: 'subestacion', radio: 27 })

    recargada.despachar({ tipo: 'restaurarDemo' })
    expect(recargada.estado.simuladorRadio3d).toBeUndefined()
  })
})
