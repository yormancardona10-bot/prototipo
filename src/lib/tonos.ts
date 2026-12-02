// Tonos semánticos compartidos por insignias, avisos y KPIs.

export type Tono = 'neutro' | 'acento' | 'info' | 'seguro' | 'aviso' | 'critico' | 'naranja'

export const ESTILO_TONO: Record<Tono, string> = {
  neutro: 'border-xbox-borde-fuerte bg-[#101C16]/80 text-tenue',
  acento: 'border-riesgo-acento/40 bg-riesgo-acento/10 text-riesgo-acento',
  info: 'border-riesgo-info/40 bg-riesgo-info/10 text-[#8ED4FF]',
  seguro: 'border-riesgo-seguro/45 bg-riesgo-seguro/12 text-[#7DF5B0]',
  aviso: 'border-riesgo-medio/45 bg-riesgo-medio/12 text-riesgo-medio',
  critico: 'border-riesgo-critico/50 bg-riesgo-critico/14 text-[#FF9B94]',
  naranja: 'border-riesgo-naranja/50 bg-riesgo-naranja/14 text-riesgo-naranja',
}

export const PUNTO_TONO: Record<Tono, string> = {
  neutro: 'bg-apagado',
  acento: 'bg-riesgo-acento',
  info: 'bg-riesgo-info',
  seguro: 'bg-riesgo-seguro',
  aviso: 'bg-riesgo-medio',
  critico: 'bg-riesgo-critico',
  naranja: 'bg-riesgo-naranja',
}
