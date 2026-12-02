// Inventario de módulos de navegación y filtrado por permisos del rol activo.

import {
  Box,
  CalendarRange,
  ChartLine,
  Database,
  FlaskConical,
  LayoutDashboard,
  Network,
  Radar,
} from '@lucide/vue'
import type { SeccionId } from '@/lib/permisos'

export interface ItemNavegacion {
  id: SeccionId
  nombre: string
  ruta: string
  descripcion: string
  icono: unknown
}

export const NAVEGACION: readonly ItemNavegacion[] = [
  {
    id: 'panel',
    nombre: 'Panel de mando',
    ruta: '/app',
    descripcion: 'Indicadores, alertas y estado del SG-SST.',
    icono: LayoutDashboard,
  },
  {
    id: 'gemelo',
    nombre: 'Gemelo Digital 3D',
    ruta: '/app/gemelo',
    descripcion: 'Planta 3D, modo térmico, What-If y pines ARL.',
    icono: Box,
  },
  {
    id: 'procesos',
    nombre: 'Procesos y matriz legal',
    ruta: '/app/procesos',
    descripcion: 'Cascada proceso, actividad y tarea con requisitos legales.',
    icono: Network,
  },
  {
    id: 'gtc45',
    nombre: 'Laboratorio GTC-45',
    ruta: '/app/gtc45',
    descripcion: 'Simulación de probabilidad, riesgo y controles.',
    icono: FlaskConical,
  },
  {
    id: 'phva',
    nombre: 'Autoevaluación 0312',
    ruta: '/app/autoevaluacion',
    descripcion: 'Estándares mínimos por ciclo PHVA e informe ejecutivo.',
    icono: Radar,
  },
  {
    id: 'cronograma',
    nombre: 'Cronograma anual',
    ruta: '/app/cronograma',
    descripcion: 'Matriz de doce meses con borrador y guardado.',
    icono: CalendarRange,
  },
  {
    id: 'indicadores',
    nombre: 'Indicadores SST',
    ruta: '/app/indicadores',
    descripcion: 'Frecuencia, severidad, ausentismo y cumplimiento.',
    icono: ChartLine,
  },
  {
    id: 'catalogos',
    nombre: 'Catálogos maestros',
    ruta: '/app/catalogos',
    descripcion: 'Datos maestros con integridad referencial.',
    icono: Database,
  },
]

export function navegacionDe(secciones: readonly SeccionId[]): ItemNavegacion[] {
  return NAVEGACION.filter((item) => secciones.includes(item.id))
}

export function navegacionPorRuta(ruta: string): ItemNavegacion | undefined {
  return NAVEGACION.find((item) => item.ruta === ruta)
}
