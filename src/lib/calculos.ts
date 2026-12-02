// Funciones puras de cálculo. No dependen de React ni del navegador,
// de modo que las fórmulas normativas se prueban de forma aislada.

import type {
  EstadoCelda,
  EstadoEstandar,
  EstadoRequisito,
  EvaluacionEstandar,
  Estandar,
  FasePhva,
  FilaCronograma,
  Mes,
  RegistroMensual,
  RequisitoEmpresa,
  TipoControl,
} from '@/data/types'
import {
  ESCALA_PROBABILIDAD,
  FACTOR_INDICADORES,
  FASES_PHVA,
  JERARQUIA_CONTROLES,
  MESES,
  NIVELES_CONSECUENCIA,
  NIVELES_DEFICIENCIA,
  NIVELES_EXPOSICION,
  NIVELES_RIESGO,
  UMBRAL_ACEPTABLE,
  UMBRAL_CRITICO,
  type NivelProbabilidad,
  type NivelRiesgo,
  type NivelRiesgoId,
} from '@/lib/normativa'

export function redondear(valor: number, decimales = 1): number {
  if (!Number.isFinite(valor)) return 0
  const factor = 10 ** decimales
  return Math.round((valor + Number.EPSILON) * factor) / factor
}

export function dividirSeguro(numerador: number, denominador: number): number | null {
  if (!Number.isFinite(numerador) || !Number.isFinite(denominador) || denominador === 0) return null
  return numerador / denominador
}

export function indiceMes(mes: Mes): number {
  return MESES.findIndex((m) => m.id === mes)
}

// ---------------------------------------------------------------------------
// GTC-45
// ---------------------------------------------------------------------------

export function calcularNP(nd: number, ne: number): number {
  return nd * ne
}

export function calcularNR(np: number, nc: number): number {
  return np * nc
}

export function clasificarProbabilidad(np: number): NivelProbabilidad {
  if (np < 6) return 'bajo'
  if (np < 12) return 'medio'
  if (np < 24) return 'alto'
  return 'muy-alto'
}

export function clasificarNivelRiesgo(nr: number): NivelRiesgo {
  const encontrado = NIVELES_RIESGO.find((nivel) => nr >= nivel.desde && nr <= nivel.hasta)
  if (encontrado) return encontrado
  // Fuera de los rangos previstos: se asume el escenario más severo.
  return NIVELES_RIESGO[0] ?? NIVELES_RIESGO[NIVELES_RIESGO.length - 1]!
}

export interface ResultadoRiesgo {
  nd: number
  ne: number
  nc: number
  np: number
  nr: number
  probabilidad: NivelProbabilidad
  probabilidadEtiqueta: string
  nivel: NivelRiesgo
}

export function calcularRiesgo(nd: number, ne: number, nc: number): ResultadoRiesgo {
  const np = calcularNP(nd, ne)
  const nr = calcularNR(np, nc)
  return {
    nd,
    ne,
    nc,
    np,
    nr,
    probabilidad: clasificarProbabilidad(np),
    probabilidadEtiqueta: ESCALA_PROBABILIDAD[clasificarProbabilidad(np)].etiqueta,
    nivel: clasificarNivelRiesgo(nr),
  }
}

export function valorNormalizado(opciones: readonly { valor: number }[], indice: number): number {
  const opcion = opciones[indice]
  if (opcion) return opcion.valor
  return opciones[0]?.valor ?? 0
}

export function indiceDeValor(opciones: readonly { valor: number }[], valor: number): number {
  const indice = opciones.findIndex((opcion) => opcion.valor === valor)
  return indice >= 0 ? indice : 0
}

export interface ControlRecomendado {
  tipo: TipoControl
  nombre: string
  medida: string
  prioridad: 'alta' | 'refuerzo' | 'seguimiento'
}

const MEDIDAS_POR_NIVEL: Record<NivelRiesgoId, Record<TipoControl, string>> = {
  I: {
    eliminacion: 'Suspender la actividad y eliminar la fuente del peligro antes de reanudar la operación.',
    sustitucion: 'Reemplazar el agente, la sustancia o el proceso por una alternativa de menor riesgo.',
    ingenieria: 'Aislar la operación, instalar guardas o confinar el agente con extracción localizada.',
    administrativo: 'Restringir el acceso, señalizar la zona y reforzar el procedimiento de trabajo seguro.',
    epp: 'Suministrar EPP con la mayor protección disponible y verificar su uso permanente.',
  },
  II: {
    eliminacion: 'Evaluar la supresión del paso o la fuente que origina el riesgo.',
    sustitucion: 'Sustituir insumos o equipos por versiones de menor peligrosidad.',
    ingenieria: 'Adoptar controles de ingeniería que reduzcan la exposición antes de continuar.',
    administrativo: 'Actualizar el procedimiento, capacitar y establecer controles de acceso.',
    epp: 'Verificar la selección, el ajuste y la reposición del EPP.',
  },
  III: {
    eliminacion: 'Mantener vigente la revisión de alternativas de eliminación del peligro.',
    sustitucion: 'Considerar la sustitución cuando exista una alternativa viable.',
    ingenieria: 'Mejorar la ventilación, el aislamiento o las guardas existentes.',
    administrativo: 'Reforzar la señalización, la capacitación y las pausas de exposición.',
    epp: 'Confirmar la idoneidad del EPP y la fecha de reposición.',
  },
  IV: {
    eliminacion: 'Mantener la fuente del peligro controlada y revisar su vigencia.',
    sustitucion: 'No se requieren cambios inmediatos en el proceso.',
    ingenieria: 'Verificar que los controles de ingeniería sigan operando.',
    administrativo: 'Mantener la información, capacitación y señalización; reforzar si cambia la tarea.',
    epp: 'Aplicar EPP de refuerzo mientras se mantiene la verificación periódica.',
  },
}

export function planControles(nivel: NivelRiesgoId): ControlRecomendado[] {
  return JERARQUIA_CONTROLES.map((control) => {
    let prioridad: ControlRecomendado['prioridad']
    if (nivel === 'I') {
      prioridad = control.tipo === 'eliminacion' || control.tipo === 'sustitucion' || control.tipo === 'ingenieria'
        ? 'alta'
        : 'seguimiento'
    } else if (nivel === 'II') {
      prioridad = control.tipo === 'ingenieria' || control.tipo === 'administrativo' ? 'alta' : 'seguimiento'
    } else if (nivel === 'III') {
      prioridad = control.tipo === 'administrativo' || control.tipo === 'epp' ? 'alta' : 'seguimiento'
    } else {
      prioridad = control.tipo === 'administrativo' || control.tipo === 'epp' ? 'refuerzo' : 'seguimiento'
    }
    return {
      tipo: control.tipo,
      nombre: control.nombre,
      medida: MEDIDAS_POR_NIVEL[nivel][control.tipo],
      prioridad,
    }
  })
}

export function notaDeNivel(nivel: NivelRiesgoId): string {
  if (nivel === 'I') return 'No iniciar la actividad hasta controlar el riesgo. Prioriza eliminación, sustitución e ingeniería.'
  if (nivel === 'II') return 'Corrección urgente: prioriza controles de ingeniería y administrativos antes de continuar.'
  if (nivel === 'III') return 'Riesgo aceptable con control específico: mejora el control y verifica su eficacia.'
  return 'Mantén los controles existentes, verifica su eficacia y aplica medidas administrativas o EPP de refuerzo.'
}

export const VALORES_ND = NIVELES_DEFICIENCIA.map((nivel) => nivel.valor)
export const VALORES_NE = NIVELES_EXPOSICION.map((nivel) => nivel.valor)
export const VALORES_NC = NIVELES_CONSECUENCIA.map((nivel) => nivel.valor)

// ---------------------------------------------------------------------------
// Cumplimiento legal
// ---------------------------------------------------------------------------

export interface ResumenRequisitos {
  total: number
  aplicables: number
  cumple: number
  noCumple: number
  noAplica: number
  porcentaje: number | null
}

export function resumirRequisitos(estados: readonly { estado: EstadoRequisito }[]): ResumenRequisitos {
  const resumen: ResumenRequisitos = {
    total: estados.length,
    aplicables: 0,
    cumple: 0,
    noCumple: 0,
    noAplica: 0,
    porcentaje: null,
  }
  for (const { estado } of estados) {
    if (estado === 'cumple') resumen.cumple += 1
    else if (estado === 'no-cumple') resumen.noCumple += 1
    else resumen.noAplica += 1
  }
  resumen.aplicables = resumen.total - resumen.noAplica
  resumen.porcentaje = resumen.aplicables === 0 ? null : Math.round((resumen.cumple / resumen.aplicables) * 100)
  return resumen
}

export function calcularCumplimientoLegal(estados: readonly { estado: EstadoRequisito }[]): number | null {
  return resumirRequisitos(estados).porcentaje
}

export function requisitosDeEmpresa(
  requisitosEmpresa: readonly RequisitoEmpresa[],
  empresaId: string,
): RequisitoEmpresa[] {
  return requisitosEmpresa.filter((item) => item.empresaId === empresaId)
}

// ---------------------------------------------------------------------------
// Resolución 0312: puntaje PHVA
// ---------------------------------------------------------------------------

export interface ResumenFase {
  fase: FasePhva
  nombre: string
  pesoReferencia: number
  pesoAplicable: number
  pesoCumple: number
  estandares: number
  cumplidos: number
  noAplica: number
  puntaje: number | null
}

export interface ResumenPhva {
  puntaje: number | null
  pesoAplicable: number
  pesoCumple: number
  evaluados: number
  cumple: number
  noCumple: number
  noAplica: number
  porFase: ResumenFase[]
}

export function calcularPuntajePhva(
  evaluaciones: readonly EvaluacionEstandar[],
  estandares: readonly Estandar[],
  empresaId: string,
): ResumenPhva {
  const evaluacionesEmpresa = new Map(
    evaluaciones.filter((evaluacion) => evaluacion.empresaId === empresaId).map((evaluacion) => [evaluacion.estandarId, evaluacion]),
  )

  const resumen: ResumenPhva = {
    puntaje: null,
    pesoAplicable: 0,
    pesoCumple: 0,
    evaluados: 0,
    cumple: 0,
    noCumple: 0,
    noAplica: 0,
    porFase: FASES_PHVA.map((fase) => ({
      fase: fase.id,
      nombre: fase.nombre,
      pesoReferencia: fase.peso,
      pesoAplicable: 0,
      pesoCumple: 0,
      estandares: 0,
      cumplidos: 0,
      noAplica: 0,
      puntaje: null,
    })),
  }

  for (const estandar of estandares) {
    const evaluacion = evaluacionesEmpresa.get(estandar.id)
    const estado: EstadoEstandar = evaluacion?.estado ?? 'no-aplica'
    const fase = resumen.porFase.find((item) => item.fase === estandar.fase)
    if (!fase) continue
    fase.estandares += 1
    resumen.evaluados += 1
    if (estado === 'no-aplica') {
      fase.noAplica += 1
      resumen.noAplica += 1
      continue
    }
    fase.pesoAplicable += estandar.peso
    resumen.pesoAplicable += estandar.peso
    if (estado === 'cumple') {
      fase.pesoCumple += estandar.peso
      resumen.pesoCumple += estandar.peso
      fase.cumplidos += 1
      resumen.cumple += 1
    } else {
      resumen.noCumple += 1
    }
  }

  for (const fase of resumen.porFase) {
    fase.puntaje = fase.pesoAplicable === 0 ? null : redondear((fase.pesoCumple / fase.pesoAplicable) * 100, 1)
  }
  resumen.puntaje =
    resumen.pesoAplicable === 0 ? null : redondear((resumen.pesoCumple / resumen.pesoAplicable) * 100, 1)
  return resumen
}

export type SemaforoId = 'sin-datos' | 'critico' | 'moderado' | 'aceptable'

export interface Semaforo {
  id: SemaforoId
  etiqueta: string
  descripcion: string
}

export function clasificarSemaforo(puntaje: number | null): Semaforo {
  if (puntaje === null) {
    return {
      id: 'sin-datos',
      etiqueta: 'No evaluable',
      descripcion: 'No hay estándares aplicables: todos están marcados como «No aplica».',
    }
  }
  const valor = redondear(puntaje, 1)
  if (valor < UMBRAL_CRITICO) {
    return {
      id: 'critico',
      etiqueta: 'Crítico',
      descripcion: 'El SG-SST no alcanza el mínimo normativo. Requiere plan de choque inmediato.',
    }
  }
  if (valor <= UMBRAL_ACEPTABLE) {
    return {
      id: 'moderado',
      etiqueta: 'Moderadamente aceptable',
      descripcion: 'Cumple parcialmente. Debe cerrar brechas antes de la próxima auditoría.',
    }
  }
  return {
    id: 'aceptable',
    etiqueta: 'Aceptable',
    descripcion: 'El SG-SST supera el umbral de aceptabilidad. Mantén la mejora continua.',
  }
}

// ---------------------------------------------------------------------------
// Indicadores SST
// ---------------------------------------------------------------------------

export interface IndicadorPeriodo {
  frecuencia: number | null
  severidad: number | null
  ausentismo: number | null
  accidentes: number
  diasPerdidos: number
  horasHombre: number
  diasAusencia: number
  diasProgramados: number
}

export interface IndicadorMensual extends IndicadorPeriodo {
  mes: Mes
  etiqueta: string
}

export interface VariacionIndicadores {
  frecuencia: number | null
  severidad: number | null
  ausentismo: number | null
}

export interface ResumenIndicadores {
  actual: IndicadorPeriodo
  anterior: IndicadorPeriodo
  acumulado: IndicadorPeriodo
  variacion: VariacionIndicadores
  serie: IndicadorMensual[]
}

const PERIODO_VACIO: IndicadorPeriodo = {
  frecuencia: null,
  severidad: null,
  ausentismo: null,
  accidentes: 0,
  diasPerdidos: 0,
  horasHombre: 0,
  diasAusencia: 0,
  diasProgramados: 0,
}

export function calcularIndicadorPeriodo(registros: readonly RegistroMensual[]): IndicadorPeriodo {
  const total = registros.reduce(
    (acumulado, registro) => ({
      accidentes: acumulado.accidentes + registro.accidentes,
      diasPerdidos: acumulado.diasPerdidos + registro.diasPerdidos,
      horasHombre: acumulado.horasHombre + registro.horasHombre,
      diasAusencia: acumulado.diasAusencia + registro.diasAusencia,
      diasProgramados: acumulado.diasProgramados + registro.diasProgramados,
    }),
    { accidentes: 0, diasPerdidos: 0, horasHombre: 0, diasAusencia: 0, diasProgramados: 0 },
  )
  const frecuencia = dividirSeguro(total.accidentes * FACTOR_INDICADORES, total.horasHombre)
  const severidad = dividirSeguro(total.diasPerdidos * FACTOR_INDICADORES, total.horasHombre)
  const ausentismo = dividirSeguro(total.diasAusencia * 100, total.diasProgramados)
  return {
    ...total,
    frecuencia: frecuencia === null ? null : redondear(frecuencia, 2),
    severidad: severidad === null ? null : redondear(severidad, 2),
    ausentismo: ausentismo === null ? null : redondear(ausentismo, 2),
  }
}

export function calcularIndicadores(registros: readonly RegistroMensual[]): ResumenIndicadores {
  const ordenados = [...registros].sort((a, b) => indiceMes(a.mes) - indiceMes(b.mes))
  const serie: IndicadorMensual[] = ordenados.map((registro) => {
    const indicador = calcularIndicadorPeriodo([registro])
    const mesInfo = MESES.find((mes) => mes.id === registro.mes)
    return { ...indicador, mes: registro.mes, etiqueta: mesInfo?.corto ?? registro.mes }
  })
  const actual = ordenados.length > 0 ? calcularIndicadorPeriodo([ordenados[ordenados.length - 1]!]) : PERIODO_VACIO
  const anterior =
    ordenados.length > 1 ? calcularIndicadorPeriodo([ordenados[ordenados.length - 2]!]) : PERIODO_VACIO
  const acumulado = calcularIndicadorPeriodo(ordenados)
  return {
    actual,
    anterior,
    acumulado,
    variacion: {
      frecuencia:
        actual.frecuencia === null || anterior.frecuencia === null
          ? null
          : redondear(actual.frecuencia - anterior.frecuencia, 2),
      severidad:
        actual.severidad === null || anterior.severidad === null
          ? null
          : redondear(actual.severidad - anterior.severidad, 2),
      ausentismo:
        actual.ausentismo === null || anterior.ausentismo === null
          ? null
          : redondear(actual.ausentismo - anterior.ausentismo, 2),
    },
    serie,
  }
}

// ---------------------------------------------------------------------------
// Cronograma anual
// ---------------------------------------------------------------------------

export interface ResumenCronograma {
  total: number
  programadas: number
  porEstado: Record<EstadoCelda, number>
  porcentajeEjecucion: number | null
  porcentajeAtraso: number | null
}

export function resumirCronograma(filas: readonly FilaCronograma[]): ResumenCronograma {
  const porEstado: Record<EstadoCelda, number> = { vacio: 0, planeado: 0, ejecutado: 0, atrasado: 0 }
  let total = 0
  for (const fila of filas) {
    for (const estado of Object.values(fila.meses)) {
      porEstado[estado] += 1
      total += 1
    }
  }
  const programadas = porEstado.planeado + porEstado.ejecutado + porEstado.atrasado
  return {
    total,
    programadas,
    porEstado,
    porcentajeEjecucion: programadas === 0 ? null : redondear((porEstado.ejecutado / programadas) * 100, 1),
    porcentajeAtraso: programadas === 0 ? null : redondear((porEstado.atrasado / programadas) * 100, 1),
  }
}

export function siguienteEstadoCelda(estado: EstadoCelda): EstadoCelda {
  const ciclo: EstadoCelda[] = ['vacio', 'planeado', 'ejecutado', 'atrasado']
  const indice = ciclo.indexOf(estado)
  return ciclo[(indice + 1) % ciclo.length] ?? 'vacio'
}
