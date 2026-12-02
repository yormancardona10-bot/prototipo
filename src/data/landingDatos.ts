export interface WarpCardDetail {
  'slider' | 'ring' | 'wave' | 'cross' | 'none'
}

export interface WarpCard {
  id?: string
  title: string
  value: string
  unit?: string
  footer?: string
  description?: string
  route?: string
  cta?: string
  rol?: 'coordinador' | 'gerente' | 'auditor'
  mesh?: string[]
  numeral?: [string, string]
  glow?: string
  detail?: WarpCardDetail
  accent?: string
  labels?: string[]
}

export const TARJETAS_MODULOS: WarpCard[] = [
  {
    id: '1',
    title: 'CENTRO DE MANDO',
    value: '01',
    unit: 'HUB',
    footer: 'KPIs por rol, alertas y radio de peligro 3D',
    route: '/app',
    cta: 'ENTRAR ↗',
    accent: '#A3E635',
    glow: '#65A30D',
    detail: 'slider',
    labels: ['Operativo', 'Crítico']
  },
  {
    id: '2',
    title: 'GEMELO DIGITAL 3D',
    value: '3D',
    unit: 'LIVE',
    footer: 'Planta procedural, modo térmico y pines ARL',
    route: '/app/gemelo',
    cta: 'EXPLORAR ↗',
    accent: '#2DD4BF',
    glow: '#14B8A6',
    detail: 'ring',
    labels: ['Tecnología', 'Visualización']
  },
  {
    id: '3',
    title: 'MATRIZ GTC-45',
    value: '36',
    unit: 'RIESGOS',
    footer: 'Cálculo ND·NE·NC y topografía 3D',
    route: '/app/gtc45',
    cta: 'SIMULAR ↗',
    accent: '#F59E0B',
    glow: '#D97706',
    detail: 'wave',
    labels: ['Análisis', 'Topografía']
  },
  {
    id: '4',
    title: 'RESOLUCIÓN 0312',
    value: '21',
    unit: 'EST.',
    footer: 'Ciclo PHVA (25/60/5/10%) e informe imprimible',
    route: '/app/autoevaluacion',
    cta: 'EVALUAR ↗',
    accent: '#22C55E',
    glow: '#059669',
    detail: 'cross',
    labels: ['PHVA', '100%', 'ARL']
  },
  {
    id: '5',
    title: 'CUMPLIMIENTO PHVA',
    value: '65.9',
    unit: '%',
    footer: 'Autoevaluación normativa y acta ejecutiva PDF',
    route: '/app/informe',
    cta: 'VER ACTA ↗',
    accent: '#2DD4BF',
    glow: '#14B8A6',
    detail: 'slider',
    labels: ['Base', 'Meta']
  },
  {
    id: '6',
    title: 'ARQUITECTURA LOCAL',
    value: '0',
    unit: 'HTTP',
    footer: '100 % Frontend · Persistencia en LocalStorage',
    route: '/app',
    cta: 'INICIAR ↗',
    accent: '#A3E635',
    glow: '#65A30D',
    detail: 'ring',
    labels: ['Local', 'Seguro']
  }
];

export const TARJETAS_ROLES: WarpCard[] = [
  {
    id: 'coordinador',
    title: 'COORDINADOR SST',
    value: '36',
    unit: 'PELIGROS',
    footer: 'Gestión integral GTC-45, estándares 0312 y simulaciones',
    route: '/app',
    cta: 'ACTIVAR ROL ↗',
    accent: '#A3E635',
    glow: '#65A30D',
    detail: 'slider',
    rol: 'coordinador'
  },
  {
    id: 'gerente',
    title: 'GERENTE DE PLANTA',
    value: '65.9',
    unit: '%',
    footer: 'Tablero ejecutivo PHVA, presupuesto y exposición crítica',
    route: '/app',
    cta: 'ACTIVAR ROL ↗',
    accent: '#2DD4BF',
    glow: '#14B8A6',
    detail: 'ring',
    rol: 'gerente'
  },
  {
    id: 'auditor',
    title: 'AUDITOR ARL',
    value: '21',
    unit: 'EST.',
    footer: 'Verificación normativa, trazabilidad y acta ejecutiva',
    route: '/app',
    cta: 'ACTIVAR ROL ↗',
    accent: '#22C55E',
    glow: '#059669',
    detail: 'cross',
    rol: 'auditor'
  }
]