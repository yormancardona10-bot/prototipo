// Contrato de datos del repositorio local de SISGESST.
// Todas las entidades son serializables y viven exclusivamente en el navegador.

/** Roles de demostración. No existe autenticación ni sesión de servidor. */
export type Rol = 'coordinador' | 'gerente' | 'auditor'

/** Ciclo PHVA usado por la Resolución 0312 de 2019. */
export type FasePhva = 'planear' | 'hacer' | 'verificar' | 'actuar'

/** Estado de un requisito legal evaluado por la empresa. */
export type EstadoRequisito = 'cumple' | 'no-cumple' | 'no-aplica'

/** Estado de un estándar mínimo evaluado por la empresa. */
export type EstadoEstandar = 'cumple' | 'no-cumple' | 'no-aplica'

/** Estado de una celda del cronograma anual. */
export type EstadoCelda = 'vacio' | 'planeado' | 'ejecutado' | 'atrasado'

/** Meses del cronograma, en orden calendario. */
export type Mes =
  | 'ene'
  | 'feb'
  | 'mar'
  | 'abr'
  | 'may'
  | 'jun'
  | 'jul'
  | 'ago'
  | 'sep'
  | 'oct'
  | 'nov'
  | 'dic'

/** Jerarquía de controles de la GTC-45, de mayor a menor efectividad. */
export type TipoControl = 'eliminacion' | 'sustitucion' | 'ingenieria' | 'administrativo' | 'epp'

/** Categorías de peligro alineadas con la GTC-45. */
export type CategoriaPeligro =
  | 'fisico'
  | 'quimico'
  | 'biologico'
  | 'ergonomico'
  | 'psicosocial'
  | 'mecanico'
  | 'electrico'
  | 'locativo'
  | 'publico'
  | 'transito'

/** Tamaño de empresa según la clasificación colombiana de trabajo. */
export type TamanoEmpresa = 'micro' | 'pequena' | 'mediana' | 'grande'

/**
 * Identificadores de los catálogos maestros.
 * Siete catálogos alimentan la operación y cinco son taxonomías de referencia.
 */
export type CatalogoId =
  | 'estandares'
  | 'subestandares'
  | 'items'
  | 'ciclos'
  | 'resoluciones'
  | 'requisitos-legales'
  | 'categorias-peligro'
  | 'unidades'
  | 'peligros'
  | 'medidas'
  | 'frecuencias'
  | 'tipos-indicador'

export interface Empresa {
  id: string
  nombre: string
  nit: string
  ciudad: string
  sector: string
  tamano: TamanoEmpresa
  trabajadores: number
  actividadEconomica: string
  responsableSst: string
}

export interface Proceso {
  id: string
  empresaId: string
  nombre: string
  responsable: string
  tipo: 'estrategico' | 'misional' | 'apoyo'
}

export interface Actividad {
  id: string
  procesoId: string
  nombre: string
}

export interface Tarea {
  id: string
  actividadId: string
  nombre: string
  descripcion: string
  frecuencia: string
}

export interface Peligro {
  id: string
  tareaId: string
  categoria: CategoriaPeligro
  descripcion: string
  fuente: string
  efectos: string
  /** Nivel de deficiencia GTC-45. */
  nd: number
  /** Nivel de exposición GTC-45. */
  ne: number
  /** Nivel de consecuencia GTC-45. */
  nc: number
}

export interface Control {
  id: string
  peligroId: string
  tipo: TipoControl
  descripcion: string
}

export interface Requisito {
  id: string
  codigo: string
  norma: string
  articulo: string
  descripcion: string
  categoria: string
}

/** Pivote empresa ↔ requisito legal. */
export interface RequisitoEmpresa {
  id: string
  empresaId: string
  requisitoId: string
  estado: EstadoRequisito
}

export interface Estandar {
  id: string
  fase: FasePhva
  codigo: string
  nombre: string
  descripcion: string
  /** Peso en puntos sobre 100. La suma de los 21 estándares es 100. */
  peso: number
  referencia: string
}

/** Pivote empresa ↔ estándar mínimo. */
export interface EvaluacionEstandar {
  id: string
  empresaId: string
  estandarId: string
  estado: EstadoEstandar
}

export interface FilaCronograma {
  id: string
  empresaId: string
  procesoId: string
  actividadId: string
  nombre: string
  meses: Record<Mes, EstadoCelda>
}

export interface RegistroMensual {
  id: string
  empresaId: string
  anio: number
  mes: Mes
  accidentes: number
  diasPerdidos: number
  horasHombre: number
  diasAusencia: number
  diasProgramados: number
}

export interface CatalogoItem {
  id: string
  catalogo: CatalogoId
  nombre: string
  descripcion: string
  activo: boolean
}

export type SeveridadPin = 'alta' | 'media' | 'baja'

export type ZonaPlantaId = 'corte' | 'subestacion' | 'bodega'

/** Orígenes disponibles para la simulación volumétrica de peligro físico. */
export type OrigenRadioPeligroId = 'caldera' | 'subestacion'

export interface ConfiguracionRadioPeligro3D {
  origen: OrigenRadioPeligroId
  radio: number
}

export interface PinInspeccion3D {
  id: string
  empresaId: string
  zonaId: ZonaPlantaId
  titulo: string
  observacion: string
  severidad: SeveridadPin
  posicion: [number, number, number]
  autorRol: Rol
  fecha: string
}

/** Estado raíz persistido. La versión permite migrar o descartar datos. */
export interface EstadoSisgesst {
  version: 1
  rol: Rol
  empresaActivaId: string
  empresas: Empresa[]
  procesos: Proceso[]
  actividades: Actividad[]
  tareas: Tarea[]
  peligros: Peligro[]
  controles: Control[]
  requisitos: Requisito[]
  requisitosEmpresa: RequisitoEmpresa[]
  estandares: Estandar[]
  evaluaciones: EvaluacionEstandar[]
  cronograma: FilaCronograma[]
  registrosMensuales: RegistroMensual[]
  catalogos: CatalogoItem[]
  pines3d?: PinInspeccion3D[]
  simulaciones3d?: Record<string, TipoControl>
  simuladorRadio3d?: Record<string, ConfiguracionRadioPeligro3D>
}

/** Acciones admitidas por el store. */
export type Accion =
  | { tipo: 'cambiarRol'; rol: Rol }
  | { tipo: 'cambiarEmpresa'; empresaId: string }
  | { tipo: 'marcarRequisito'; requisitoEmpresaId: string; estado: EstadoRequisito }
  | { tipo: 'marcarEstandar'; evaluacionId: string; estado: EstadoEstandar }
  | { tipo: 'guardarCronograma'; filas: FilaCronograma[] }
  | { tipo: 'crearCatalogo'; item: CatalogoItem }
  | { tipo: 'editarCatalogo'; id: string; nombre: string; descripcion: string }
  | { tipo: 'eliminarCatalogo'; id: string }
  | { tipo: 'simularControl3d'; peligroId: string; control: TipoControl | null }
  | {
      tipo: 'configurarRadioPeligro3d'
      empresaId: string
      origen: OrigenRadioPeligroId
      radio: number
    }
  | { tipo: 'agregarPin3d'; pin: PinInspeccion3D }
  | { tipo: 'eliminarPin3d'; pinId: string }
  | { tipo: 'restaurarDemo' }
