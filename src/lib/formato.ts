// Utilidades de formato para la interfaz en español de Colombia.
// Las cifras se presentan con separador de miles y coma decimal.

const formatos = new Map<number, Intl.NumberFormat>()

function obtenerFormato(decimales: number): Intl.NumberFormat {
  const existente = formatos.get(decimales)
  if (existente) return existente
  const formato = new Intl.NumberFormat('es-CO', {
    minimumFractionDigits: decimales,
    maximumFractionDigits: decimales,
  })
  formatos.set(decimales, formato)
  return formato
}

export function formatearNumero(valor: number | null | undefined, decimales = 1): string {
  if (valor === null || valor === undefined || !Number.isFinite(valor)) return '—'
  return obtenerFormato(decimales).format(valor)
}

export function formatearEntero(valor: number | null | undefined): string {
  return formatearNumero(valor, 0)
}

export function formatearPorcentaje(valor: number | null | undefined, decimales = 1): string {
  if (valor === null || valor === undefined || !Number.isFinite(valor)) return 'Sin datos'
  return `${formatearNumero(valor, decimales)} %`
}

export function formatearVariacion(valor: number | null | undefined, decimales = 1): string {
  if (valor === null || valor === undefined || !Number.isFinite(valor)) return 'Sin comparativo'
  const signo = valor > 0 ? '+' : ''
  return `${signo}${formatearNumero(valor, decimales)}`
}

export function formatearFecha(fecha: Date = new Date()): string {
  return fecha.toLocaleDateString('es-CO', { day: 'numeric', month: 'long', year: 'numeric' })
}

export function formatearFechaCorta(fecha: Date = new Date()): string {
  return fecha.toLocaleDateString('es-CO', { day: '2-digit', month: '2-digit', year: 'numeric' })
}

/** Normaliza tildes y mayúsculas para búsquedas tolerantes. */
export function normalizar(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim()
}

export function truncar(texto: string, maximo: number): string {
  if (texto.length <= maximo) return texto
  return `${texto.slice(0, maximo - 1).trimEnd()}…`
}
