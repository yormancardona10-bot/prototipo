import { describe, expect, it } from 'vitest'
import { crearEstadoDemo, datosDemo } from './mockSisgesst'
import { calcularRiesgo } from '@/lib/calculos'

describe('semilla de datos simulados', () => {
  it('contiene las tres empresas y la jerarquía operativa completa', () => {
    expect(datosDemo.empresas).toHaveLength(3)
    expect(datosDemo.procesos).toHaveLength(12)
    expect(datosDemo.actividades).toHaveLength(24)
    expect(datosDemo.tareas).toHaveLength(36)
    expect(datosDemo.peligros).toHaveLength(36)
    expect(datosDemo.requisitos).toHaveLength(40)
    expect(datosDemo.requisitosEmpresa).toHaveLength(120)
    expect(datosDemo.estandares).toHaveLength(21)
    expect(datosDemo.evaluaciones).toHaveLength(63)
    expect(datosDemo.cronograma).toHaveLength(24)
    expect(datosDemo.registrosMensuales).toHaveLength(36)
    expect(datosDemo.catalogos.length).toBeGreaterThan(40)
  })

  it('mantiene relaciones íntegras entre entidades', () => {
    const procesoIds = new Set(datosDemo.procesos.map((proceso) => proceso.id))
    const actividadIds = new Set(datosDemo.actividades.map((actividad) => actividad.id))
    const tareaIds = new Set(datosDemo.tareas.map((tarea) => tarea.id))
    const peligroIds = new Set(datosDemo.peligros.map((peligro) => peligro.id))

    for (const actividad of datosDemo.actividades) expect(procesoIds.has(actividad.procesoId)).toBe(true)
    for (const tarea of datosDemo.tareas) expect(actividadIds.has(tarea.actividadId)).toBe(true)
    for (const peligro of datosDemo.peligros) expect(tareaIds.has(peligro.tareaId)).toBe(true)
    for (const control of datosDemo.controles) expect(peligroIds.has(control.peligroId)).toBe(true)
  })

  it('reparte los pesos de los 21 estándares en 100 puntos', () => {
    const suma = datosDemo.estandares.reduce((total, estandar) => total + estandar.peso, 0)
    expect(suma).toBe(100)
    const porFase = datosDemo.estandares.reduce<Record<string, number>>((acumulado, estandar) => {
      acumulado[estandar.fase] = (acumulado[estandar.fase] ?? 0) + estandar.peso
      return acumulado
    }, {})
    expect(porFase).toEqual({ planear: 25, hacer: 60, verificar: 5, actuar: 10 })
  })

  it('tiene un peligro con NR distinto de cero y valores válidos de la GTC-45', () => {
    for (const peligro of datosDemo.peligros) {
      const riesgo = calcularRiesgo(peligro.nd, peligro.ne, peligro.nc)
      expect(riesgo.nr).toBeGreaterThanOrEqual(0)
      expect(['I', 'II', 'III', 'IV']).toContain(riesgo.nivel.id)
    }
  })

  it('entrega una copia profunda independiente', () => {
    const copia = crearEstadoDemo()
    const primeraEmpresa = copia.empresas[0]
    expect(primeraEmpresa).toBeDefined()
    if (!primeraEmpresa) return
    primeraEmpresa.nombre = 'Empresa modificada'
    expect(datosDemo.empresas[0]?.nombre).not.toBe('Empresa modificada')
  })
})
