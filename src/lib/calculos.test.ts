import { describe, expect, it } from 'vitest'
import {
  calcularIndicadorPeriodo,
  calcularIndicadores,
  calcularNP,
  calcularNR,
  calcularPuntajePhva,
  calcularRiesgo,
  clasificarNivelRiesgo,
  clasificarProbabilidad,
  clasificarSemaforo,
  dividirSeguro,
  planControles,
  redondear,
  resumirCronograma,
  resumirRequisitos,
  siguienteEstadoCelda,
} from './calculos'
import type { Estandar, EvaluacionEstandar, FilaCronograma, Mes, RegistroMensual } from '@/data/types'

function estandar(id: string, fase: Estandar['fase'], peso: number): Estandar {
  return {
    id,
    fase,
    codigo: id.toUpperCase(),
    nombre: `Estándar ${id}`,
    descripcion: 'Estándar de prueba',
    peso,
    referencia: 'Resolución 0312 de 2019',
  }
}

function evaluacion(estandarId: string, estado: EvaluacionEstandar['estado']): EvaluacionEstandar {
  return { id: `eval-${estandarId}`, empresaId: 'demo', estandarId, estado }
}

function fila(id: string, meses: Partial<Record<Mes, FilaCronograma['meses'][Mes]>>): FilaCronograma {
  const base = Object.fromEntries(
    ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'].map((mes) => [mes, 'vacio']),
  ) as FilaCronograma['meses']
  return {
    id,
    empresaId: 'demo',
    procesoId: 'proceso',
    actividadId: 'actividad',
    nombre: `Fila ${id}`,
    meses: { ...base, ...meses },
  }
}

describe('GTC-45: fórmulas y clasificación', () => {
  it('calcula NP y NR con los valores normativos', () => {
    expect(calcularNP(6, 2)).toBe(12)
    expect(calcularNR(12, 25)).toBe(300)
  })

  it('clasifica los límites de probabilidad', () => {
    expect(clasificarProbabilidad(5.9)).toBe('bajo')
    expect(clasificarProbabilidad(6)).toBe('medio')
    expect(clasificarProbabilidad(11.9)).toBe('medio')
    expect(clasificarProbabilidad(12)).toBe('alto')
    expect(clasificarProbabilidad(23.9)).toBe('alto')
    expect(clasificarProbabilidad(24)).toBe('muy-alto')
  })

  it('clasifica los límites de los niveles de riesgo', () => {
    expect(clasificarNivelRiesgo(4000).id).toBe('I')
    expect(clasificarNivelRiesgo(600).id).toBe('I')
    expect(clasificarNivelRiesgo(599).id).toBe('II')
    expect(clasificarNivelRiesgo(150).id).toBe('II')
    expect(clasificarNivelRiesgo(149).id).toBe('III')
    expect(clasificarNivelRiesgo(40).id).toBe('III')
    expect(clasificarNivelRiesgo(39).id).toBe('IV')
    expect(clasificarNivelRiesgo(0).id).toBe('IV')
  })

  it('resuelve el escenario normativo ND 6, NE 2, NC 25', () => {
    const riesgo = calcularRiesgo(6, 2, 25)
    expect(riesgo.np).toBe(12)
    expect(riesgo.nr).toBe(300)
    expect(riesgo.probabilidad).toBe('alto')
    expect(riesgo.nivel.id).toBe('II')
    expect(riesgo.nivel.aceptabilidad).toBe('No aceptable')
  })

  it('ordena las recomendaciones según la jerarquía de controles', () => {
    const controles = planControles('I')
    expect(controles.map((control) => control.tipo)).toEqual([
      'eliminacion',
      'sustitucion',
      'ingenieria',
      'administrativo',
      'epp',
    ])
    expect(controles.slice(0, 3).every((control) => control.prioridad === 'alta')).toBe(true)
  })

  it('en el nivel IV sugiere mantener y verificar', () => {
    const controles = planControles('IV')
    expect(controles.some((control) => control.medida.includes('Mantener'))).toBe(true)
  })
})

describe('cumplimiento legal', () => {
  it('calcula 67 % con seis aplicables y cuatro cumplidos', () => {
    const resumen = resumirRequisitos([
      { estado: 'cumple' },
      { estado: 'cumple' },
      { estado: 'cumple' },
      { estado: 'cumple' },
      { estado: 'no-cumple' },
      { estado: 'no-cumple' },
      { estado: 'no-aplica' },
    ])
    expect(resumen.total).toBe(7)
    expect(resumen.aplicables).toBe(6)
    expect(resumen.porcentaje).toBe(67)
  })

  it('devuelve null cuando no hay requisitos aplicables', () => {
    const resumen = resumirRequisitos([{ estado: 'no-aplica' }, { estado: 'no-aplica' }])
    expect(resumen.aplicables).toBe(0)
    expect(resumen.porcentaje).toBeNull()
  })
})

describe('puntaje PHVA y semáforo', () => {
  const estandares = [
    estandar('p1', 'planear', 25),
    estandar('h1', 'hacer', 60),
    estandar('v1', 'verificar', 5),
    estandar('a1', 'actuar', 10),
  ]

  it('suma los pesos cumplidos sobre los aplicables', () => {
    const resumen = calcularPuntajePhva(
      [
        evaluacion('p1', 'cumple'),
        evaluacion('h1', 'cumple'),
        evaluacion('v1', 'no-cumple'),
        evaluacion('a1', 'cumple'),
      ],
      estandares,
      'demo',
    )
    expect(resumen.pesoCumple).toBe(95)
    expect(resumen.pesoAplicable).toBe(100)
    expect(resumen.puntaje).toBe(95)
    expect(resumen.porFase).toHaveLength(4)
  })

  it('excluye los no aplicables del numerador y del denominador', () => {
    const resumen = calcularPuntajePhva(
      [
        evaluacion('p1', 'cumple'),
        evaluacion('h1', 'no-aplica'),
        evaluacion('v1', 'no-aplica'),
        evaluacion('a1', 'no-aplica'),
      ],
      estandares,
      'demo',
    )
    expect(resumen.pesoAplicable).toBe(25)
    expect(resumen.pesoCumple).toBe(25)
    expect(resumen.puntaje).toBe(100)
    expect(resumen.noAplica).toBe(3)
  })

  it('devuelve no evaluable cuando todo es no aplica', () => {
    const resumen = calcularPuntajePhva(
      estandares.map((item) => evaluacion(item.id, 'no-aplica')),
      estandares,
      'demo',
    )
    expect(resumen.pesoAplicable).toBe(0)
    expect(resumen.puntaje).toBeNull()
    expect(resumen.porFase.every((fase) => fase.puntaje === null)).toBe(true)
  })

  it('respeta los límites 59,9 / 60 / 85 / 85,1', () => {
    expect(clasificarSemaforo(59.9).id).toBe('critico')
    expect(clasificarSemaforo(60).id).toBe('moderado')
    expect(clasificarSemaforo(60).etiqueta).toBe('Moderadamente aceptable')
    expect(clasificarSemaforo(85).id).toBe('moderado')
    expect(clasificarSemaforo(85.1).id).toBe('aceptable')
    expect(clasificarSemaforo(null).id).toBe('sin-datos')
  })
})

describe('indicadores SST', () => {
  const registro = (mes: Mes, datos: Partial<RegistroMensual> = {}): RegistroMensual => ({
    id: `registro-${mes}`,
    empresaId: 'demo',
    anio: 2026,
    mes,
    accidentes: 2,
    diasPerdidos: 30,
    horasHombre: 480_000,
    diasAusencia: 15,
    diasProgramados: 300,
    ...datos,
  })

  it('calcula IF 1,0; IS 15,0 y ausentismo 5,0 %', () => {
    const indicador = calcularIndicadorPeriodo([registro('ene')])
    expect(indicador.frecuencia).toBe(1)
    expect(indicador.severidad).toBe(15)
    expect(indicador.ausentismo).toBe(5)
  })

  it('devuelve null en lugar de dividir por cero', () => {
    const indicador = calcularIndicadorPeriodo([
      registro('ene', { horasHombre: 0, diasProgramados: 0 }),
    ])
    expect(indicador.frecuencia).toBeNull()
    expect(indicador.severidad).toBeNull()
    expect(indicador.ausentismo).toBeNull()
    expect(dividirSeguro(10, 0)).toBeNull()
    expect(dividirSeguro(Number.NaN, 2)).toBeNull()
  })

  it('ordena la serie y calcula la variación entre los dos últimos meses', () => {
    const resumen = calcularIndicadores([
      registro('feb', { accidentes: 1, diasPerdidos: 15, diasAusencia: 30 }),
      registro('ene'),
    ])
    expect(resumen.serie.map((punto) => punto.mes)).toEqual(['ene', 'feb'])
    expect(resumen.variacion.frecuencia).toBe(-0.5)
    expect(resumen.variacion.severidad).toBe(-7.5)
    expect(resumen.variacion.ausentismo).toBe(5)
    expect(resumen.acumulado.accidentes).toBe(3)
  })
})

describe('cronograma', () => {
  it('recorre Vacío → Planeado → Ejecutado → Atrasado → Vacío', () => {
    expect(siguienteEstadoCelda('vacio')).toBe('planeado')
    expect(siguienteEstadoCelda('planeado')).toBe('ejecutado')
    expect(siguienteEstadoCelda('ejecutado')).toBe('atrasado')
    expect(siguienteEstadoCelda('atrasado')).toBe('vacio')
  })

  it('resume conteos y porcentajes sobre lo programado', () => {
    const resumen = resumirCronograma([
      fila('f1', { ene: 'ejecutado', feb: 'planeado', mar: 'atrasado', abr: 'vacio' }),
    ])
    expect(resumen.total).toBe(12)
    expect(resumen.porEstado.ejecutado).toBe(1)
    expect(resumen.porEstado.planeado).toBe(1)
    expect(resumen.porEstado.atrasado).toBe(1)
    expect(resumen.programadas).toBe(3)
    expect(resumen.porcentajeEjecucion).toBe(33.3)
    expect(resumen.porcentajeAtraso).toBe(33.3)
  })

  it('devuelve null cuando no hay celdas programadas', () => {
    const resumen = resumirCronograma([fila('f2', {})])
    expect(resumen.programadas).toBe(0)
    expect(resumen.porcentajeEjecucion).toBeNull()
  })
})

describe('utilidades numéricas', () => {
  it('redondea con un decimal y evita valores no finitos', () => {
    expect(redondear(59.94, 1)).toBe(59.9)
    expect(redondear(59.95, 1)).toBe(60)
    expect(redondear(Number.NaN, 1)).toBe(0)
  })
})
