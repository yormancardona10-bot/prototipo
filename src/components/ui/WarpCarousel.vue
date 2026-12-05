<script lang="ts">
// Warp Carousel (basado en la arquitectura WebGL2 + B-Spline de Louis Studios)
// Adaptación 1:1 a Vue 3 TypeScript con pausa interactiva al deslizar el cursor, información operativa integrada en tarjeta,
// carga segura Uint8Array anti-cuadro-negro y fallback Canvas 2D.

/** Gráfica vectorial secundaria debajo del numeral de cada tarjeta. */
export type WarpCardDetail = 'slider' | 'ring' | 'wave' | 'cross' | 'none'

/** Tarjeta individual sobre el anillo gran angular. */
export interface WarpCard {
  id?: string
  /** Título en dos líneas (usar "\n" para el salto de línea). */
  title: string
  /** Numeral principal en formato ligero, por ejemplo "65.9" o "36". */
  value: string
  /** Unidad en superíndice junto al numeral, por ejemplo "%". */
  unit?: string
  /** Etiqueta inferior izquierda de la tarjeta. */
  footer?: string
  /** Descripción operativa mostrada dentro de la propia tarjeta giratoria. */
  description?: string
  /** Llamado a la acción mostrado en la esquina inferior derecha de la tarjeta. */
  cta?: string
  /** Ruta destino en Vue Router al seleccionar la tarjeta. */
  route?: string
  /** Rol operativo asociado en el store Pinia. */
  rol?: 'coordinador' | 'gerente' | 'auditor'
  /** Gradiente de malla: 42 colores (grilla 6×7 de arriba a la izquierda) suavizados con B-spline cúbico. */
  mesh?: string[]
  /** Gradiente horizontal del numeral [izquierda, derecha]. */
  numeral?: [string, string]
  /** Color de resplandor que la tarjeta proyecta en las bandas superior e inferior. */
  glow?: string
  /** Gráfica de detalle debajo del numeral. */
  detail?: WarpCardDetail
  /** Color de acento del detalle (perilla del slider, pico de onda, marcas del anillo). */
  accent?: string
  /** Etiquetas del detalle: extremos del slider, o píldora + 2 insignias de la retícula. */
  labels?: string[]
}

export interface WarpCarouselProps {
  /** Tarjetas del anillo en orden. Cuatro es el conteo base; menos tarjetas se repiten para cerrar el anillo. */
  cards?: WarpCard[]
  /** Índice frontal controlado (usar con v-model:index). */
  index?: number
  /** Índice frontal inicial cuando no es controlado. */
  defaultIndex?: number
  /** Avance automático por temporizador. */
  autoplay?: boolean
  /** Pausa el giro automático al deslizar o situar el puntero sobre el carrusel. */
  pauseOnHover?: boolean
  /** Segundos entre giros automáticos. */
  interval?: number
  /** Tarjetas avanzadas por giro automático. */
  step?: number
  /** Color de fondo del escenario detrás del anillo. */
  background?: string
  /** Sobrescribe el color de resplandor de todas las tarjetas. */
  glow?: string
  /** Intensidad de la distorsión gran angular en los bordes laterales (0 a 1). */
  warp?: number
  /** Familia tipográfica para los textos pintados en la textura de cada tarjeta. */
  font?: string
  /** Congela la animación en un segundo específico (útil para capturas y pruebas). */
  seconds?: number
  /** Nombre accesible de la región del carrusel. */
  ariaLabel?: string
}

const DEFAULT_FONT =
  '"Inter", "SF Pro Display", "SF Pro Text", -apple-system, BlinkMacSystemFont, system-ui, "Helvetica Neue", Arial, sans-serif'

export const WARP_CAROUSEL_CARDS: WarpCard[] = [
  {
    title: 'Presupuesto\npor pantalla',
    value: '25',
    unit: '%',
    footer: 'Calibrado por módulo',
    description: 'Control fluido de cuadros y transiciones adaptativas en cada vista.',
    cta: 'ABRIR →',
    detail: 'slider',
    labels: ['Calma', 'Activo'],
    numeral: ['#3ad2ff', '#8cf6ff'],
    accent: '#7fe8ff',
    glow: '#12b0e8',
    mesh: [
      '#022852', '#031e3f', '#031934', '#021831', '#021b36', '#022246',
      '#022345', '#020e1e', '#01040f', '#000416', '#020b31', '#021c57',
      '#01172f', '#01010c', '#03001d', '#0a0f4c', '#112383', '#0b36af',
      '#021142', '#050b47', '#0c2e8f', '#165bd4', '#1675fd', '#167bff',
      '#03288e', '#0438af', '#0d66e7', '#107eec', '#30afff', '#71dcff',
      '#0356e8', '#0259ec', '#0945b0', '#001a49', '#3f7c9d', '#d4ffff',
      '#0365ff', '#0256ea', '#052a87', '#00001f', '#1f4c7b', '#9ee7ff',
    ],
  },
  {
    title: 'Duración\ndel ciclo',
    value: '20',
    unit: 's',
    footer: 'Continuidad sin cortes',
    description: 'Sincronización continua de ciclo operativo sin saltos entre tarjetas.',
    cta: 'ABRIR →',
    detail: 'cross',
    labels: ['Vista', 'in', 'out'],
    numeral: ['#e2a6ff', '#fff6ff'],
    accent: '#d9a8ff',
    glow: '#62bce8',
    mesh: [
      '#4c2d5f', '#3b2245', '#3e285b', '#33204f', '#381844', '#572571',
      '#644096', '#4f3688', '#8358f6', '#8d54f3', '#5e20ac', '#6e24b7',
      '#482e6d', '#261b48', '#825bf6', '#d48cff', '#d07bff', '#b359ff',
      '#2d1837', '#140a1b', '#2c1d66', '#3a2383', '#693bca', '#8b42ef',
      '#411c5b', '#300753', '#3b006e', '#500f79', '#7e31c1', '#9541f3',
      '#44245a', '#3f0c69', '#6f15b9', '#d17cff', '#e2a3ff', '#a668ff',
      '#4b2f60', '#4d2172', '#6819aa', '#9b48dc', '#965dc9', '#7745c4',
    ],
  },
  {
    title: 'Cadencia\nestable',
    value: '95',
    unit: 'fps',
    footer: 'Fluidez en cada vista',
    description: 'Aceleración WebGL2 procedural a 60 FPS sin descargas externas.',
    cta: 'ABRIR →',
    detail: 'ring',
    numeral: ['#f4eeb6', '#c4c688'],
    accent: '#f6efc0',
    glow: '#dacbe9',
    mesh: [
      '#ff623e', '#f57337', '#e49435', '#fba03f', '#ef6b36', '#f14c36',
      '#f29a3e', '#a0a92e', '#a2ba36', '#fffe65', '#ffd852', '#f2863b',
      '#a5b12e', '#46821d', '#6a6127', '#b88b44', '#b6bd41', '#c4b838',
      '#7e9f27', '#3b5a19', '#412c10', '#0d1700', '#255b0c', '#98ad28',
      '#a5b232', '#3e7c1e', '#002800', '#00300f', '#5b9745', '#c1b833',
      '#f3983b', '#b3b431', '#6fa31f', '#9bc976', '#edd896', '#fd8c3d',
      '#ff5f3b', '#ff7d47', '#ffa880', '#ffc1d8', '#ff8d99', '#ff5438',
    ],
  },
  {
    title: 'Módulos\nen el kit',
    value: '72',
    footer: 'Diseño procedural',
    description: 'Mallas B-spline en tiempo real y detalles vectoriales integrados.',
    cta: 'ABRIR →',
    detail: 'wave',
    numeral: ['#fffdf8', '#e8603f'],
    accent: '#ff6a3d',
    glow: '#6cc0ea',
    mesh: [
      '#48001c', '#400119', '#41011d', '#4b021e', '#47021a', '#480019',
      '#7e0036', '#8c0033', '#4b0120', '#10000c', '#1f010b', '#390116',
      '#e84396', '#ff568c', '#dc433c', '#0e0705', '#090004', '#2f0213',
      '#ff9fd9', '#ff6f90', '#a53625', '#190d05', '#050002', '#2f0110',
      '#ff67b5', '#b11348', '#000000', '#11000c', '#3e021b', '#8a0c31',
      '#e31771', '#5d0027', '#3a0021', '#620030', '#640627', '#dc184a',
      '#c10b5f', '#920245', '#ab054f', '#910041', '#650226', '#c01240',
    ],
  },
]
</script>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'

const props = withDefaults(defineProps<WarpCarouselProps>(), {
  cards: () => WARP_CAROUSEL_CARDS,
  defaultIndex: 0,
  autoplay: true,
  pauseOnHover: true,
  interval: 3.6667,
  step: 2,
  background: '#040906',
  warp: 1,
  font: DEFAULT_FONT,
  ariaLabel: 'Carrusel de tarjetas estadísticas',
})

const emit = defineEmits<{
  'update:index': [index: number]
  select: [card: WarpCard]
}>()

/* ------------------------------------------------------------------ */
/* Geometría: ajustada cuadro a cuadro al escenario de 720 unidades.   */
/* Una tarjeta mide 256 por 320 unidades con esquinas de radio 10.    */
/* ------------------------------------------------------------------ */

const CW = 256
const CH = 320
const CR = 10
const FOCAL = 734.103
const G = {
  qA: 0.46401,
  XLA: 165.774,
  zA: 35.354,
  psiA: 1.44638,
  a1: 1.31454,
  a2: 1.10948,
  qB: 0.74999,
  XB: 204.525,
  ZB: 355.405,
  bB: 0.69311,
  bE: 0.04614,
  vC: 203.134,
  aC: 229.26,
  kB: 0.01087,
  bP: 0.99129,
  qPR: 1.01828,
  bPL: 1.0092,
  qPL: 1.07139,
}

type Pose = [number, number, number]

function poseAt(q0: number): Pose {
  let q = q0
  if (Math.abs(q) < 1) q -= G.kB * Math.sin(Math.PI * q) ** 2
  const s = q < 0 ? -1 : 1
  const a = Math.abs(q)
  const half = CW / 2
  if (a <= G.qA) {
    const t = a / G.qA
    const xl = -half + (G.XLA + half) * Math.pow(t, G.a1)
    const zl = G.zA * t ** 4
    const psi = G.psiA * Math.pow(t, G.a2)
    return [s * (xl + half * Math.cos(psi)), zl + half * Math.sin(psi), s * psi]
  }
  const dXL = ((G.XLA + half) * G.a1) / G.qA
  const dZL = (G.zA * 4) / G.qA
  const dps = (G.psiA * G.a2) / G.qA
  let Hx: number
  let Hz: number
  if (a <= G.qB) {
    const L = G.qB - G.qA
    const t = (a - G.qA) / L
    const hx = G.XLA + CW * Math.cos(G.psiA)
    const hz = G.zA + CW * Math.sin(G.psiA)
    const dhx = dXL - CW * Math.sin(G.psiA) * dps
    const dhz = dZL + CW * Math.cos(G.psiA) * dps
    const h00 = 2 * t ** 3 - 3 * t ** 2 + 1
    const h10 = t ** 3 - 2 * t ** 2 + t
    const h01 = -2 * t ** 3 + 3 * t ** 2
    const h11 = t ** 3 - t ** 2
    Hx = h00 * hx + h10 * L * dhx * G.bB + h01 * G.XB + h11 * L * G.vC * G.bE
    Hz = h00 * hz + h10 * L * dhz * G.bB + h01 * G.ZB
  } else {
    const d = a - G.qB
    Hx = G.XB + G.vC * d + G.aC * d * d
    Hz = G.ZB
  }
  const qP = s < 0 ? G.qPL : G.qPR
  const bP = s < 0 ? G.bPL : G.bP
  const LP = qP - G.qA
  const tp = Math.min(1, (a - G.qA) / LP)
  const psi =
    (2 * tp ** 3 - 3 * tp ** 2 + 1) * G.psiA +
    (tp ** 3 - 2 * tp ** 2 + tp) * LP * dps * bP +
    (-2 * tp ** 3 + 3 * tp ** 2) * Math.PI
  return [s * (Hx - half * Math.cos(psi)), Hz - half * Math.sin(psi), s * psi]
}

/* Curva de giro en cuadros de referencia (30 fps). */
const TK = [0, 3, 6, 8, 10, 11, 12, 13, 14, 16, 18, 21, 25, 30, 36, 45, 55, 70, 88, 110]
const TB = [
  0, 0.02175, 0.12069, 0.22549, 0.35493, 0.43254, 0.51436, 0.5952, 0.6751, 0.83199, 0.9709, 1.12669, 1.27958,
  1.40975, 1.53561, 1.68385, 1.79183, 1.89191, 1.95233, 2,
]
const DRIFT = 0.06511
const REST_PHASE = 81.828
const STEP_FRAMES = 110

const SLOPES = (() => {
  const n = TK.length
  const h = TK.slice(1).map((x, i) => x - TK[i])
  const dl = h.map((hi, i) => (TB[i + 1] - TB[i]) / hi)
  const d = new Array<number>(n).fill(0)
  for (let k = 1; k < n - 1; k++) {
    if (dl[k - 1] * dl[k] <= 0) d[k] = 0
    else {
      const w1 = 2 * h[k] + h[k - 1]
      const w2 = h[k] + 2 * h[k - 1]
      d[k] = (w1 + w2) / (w1 / dl[k - 1] + w2 / dl[k])
    }
  }
  const v = (dl[0] + dl[n - 2]) / 2
  d[0] = v
  d[n - 1] = v
  return d
})()

function spin(frames: number): number {
  if (frames <= 0) return 0
  if (frames >= STEP_FRAMES) return 1
  let i = 0
  while (i < TK.length - 2 && frames > TK[i + 1]) i++
  const h = TK[i + 1] - TK[i]
  const t = (frames - TK[i]) / h
  const h00 = 2 * t ** 3 - 3 * t ** 2 + 1
  const h10 = t ** 3 - 2 * t ** 2 + t
  const h01 = -2 * t ** 3 + 3 * t ** 2
  const h11 = t ** 3 - t ** 2
  return (h00 * TB[i] + h10 * h * SLOPES[i] + h01 * TB[i + 1] + h11 * h * SLOPES[i + 1]) / 2
}

function spinN(frames: number, n: number): number {
  if (n <= STEP_FRAMES + 0.5) return spin((frames * STEP_FRAMES) / Math.max(1, n))
  const knee = 80
  if (frames <= knee) return spin(frames)
  return spin(knee + ((frames - knee) * (STEP_FRAMES - knee)) / (n - knee))
}

const LEAD = (STEP_FRAMES - REST_PHASE) / 30

function autoplayProgress(t: number, start: number, step: number, interval: number): number {
  if (t < LEAD) return start - step + DRIFT + step * spin(REST_PHASE + t * 30)
  const k = Math.floor((t - LEAD) / interval)
  const tau = (t - LEAD - k * interval) * 30
  return start + k * step + DRIFT + step * spinN(tau, interval * 30)
}

/* ------------------------------------------------------------------ */
/* Auxiliares de color y texto multilínea                             */
/* ------------------------------------------------------------------ */

function parseColor(c: string, fallback: [number, number, number] = [0, 0, 0]): [number, number, number] {
  const s = (c || '').trim()
  let m = /^#([0-9a-f]{3,8})$/i.exec(s)
  if (m) {
    let h = m[1]
    if (h.length <= 4) h = h.split('').map((x) => x + x).join('')
    const n = Number.parseInt(h.slice(0, 6), 16)
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
  }
  m = /^rgba?\(([^)]+)\)$/i.exec(s)
  if (m) {
    const p = m[1]
      .split(/[ ,/]+/)
      .filter(Boolean)
      .map((x) => Number.parseFloat(x))
    return [p[0] || 0, p[1] || 0, p[2] || 0]
  }
  if (typeof document !== 'undefined' && s) {
    const cv = document.createElement('canvas')
    cv.width = cv.height = 1
    const cx = cv.getContext('2d')
    if (cx) {
      cx.fillStyle = s
      cx.fillRect(0, 0, 1, 1)
      const d = cx.getImageData(0, 0, 1, 1).data
      return [d[0], d[1], d[2]]
    }
  }
  return fallback
}

function rgba(c: [number, number, number], a: number): string {
  return `rgba(${c[0]}, ${c[1]}, ${c[2]}, ${a})`
}

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, maxLines: number): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean)
  if (!words.length) return []
  const lines: string[] = []
  let line = ''
  for (let idx = 0; idx < words.length; idx++) {
    const word = words[idx]
    const test = line ? `${line} ${word}` : word
    if (ctx.measureText(test).width <= maxWidth) {
      line = test
    } else {
      if (line) lines.push(line)
      line = word
      if (lines.length === maxLines - 1) {
        const rest = words.slice(idx + 1).join(' ')
        let finalLine = rest ? `${line} ${rest}` : line
        while (ctx.measureText(finalLine).width > maxWidth && finalLine.length > 4) {
          finalLine = `${finalLine.slice(0, -2)}…`
        }
        lines.push(finalLine)
        return lines
      }
    }
  }
  if (line) lines.push(line)
  return lines.slice(0, maxLines)
}

/* ------------------------------------------------------------------ */
/* Pintor de tarjetas (B-spline 6×7 + info operativa integrada)       */
/* ------------------------------------------------------------------ */

function bspline(t: number, out: number[]) {
  const it = 1 - t
  out[0] = (it * it * it) / 6
  out[1] = (3 * t * t * t - 6 * t * t + 4) / 6
  out[2] = (-3 * t * t * t + 3 * t * t + 3 * t + 1) / 6
  out[3] = (t * t * t) / 6
}

function meshGrid(mesh: string[] | undefined): [number, number, number][] {
  const fallback = ['#1d1d3a', '#3b2f8f', '#2a6fd6', '#0d0d24']
  const src = mesh && mesh.length ? mesh : fallback
  const cols = src.map((c) => parseColor(c))
  const out: [number, number, number][] = []
  for (let j = 0; j < 7; j++) {
    for (let i = 0; i < 6; i++) {
      if (cols.length === 42) out.push(cols[j * 6 + i])
      else {
        const k = Math.min(cols.length - 1, Math.round(((j * 6 + i) / 41) * (cols.length - 1)))
        out.push(cols[k])
      }
    }
  }
  return out
}

function paintMesh(ctx: CanvasRenderingContext2D, w: number, h: number, mesh: string[] | undefined) {
  const grid = meshGrid(mesh)
  const img = ctx.createImageData(w, h)
  const d = img.data
  const wx = new Float32Array(w * 4)
  const ix = new Int32Array(w * 4)
  const tmp = [0, 0, 0, 0]
  for (let x = 0; x < w; x++) {
    const u = ((x + 0.5) / w) * 5
    const i = Math.floor(u)
    bspline(u - i, tmp)
    for (let k = 0; k < 4; k++) {
      wx[x * 4 + k] = tmp[k]
      ix[x * 4 + k] = Math.min(5, Math.max(0, i - 1 + k))
    }
  }
  const row = new Float32Array(6 * 3)
  let seed = 1234567
  for (let y = 0; y < h; y++) {
    const v = ((y + 0.5) / h) * 6
    const j = Math.floor(v)
    bspline(v - j, tmp)
    row.fill(0)
    for (let k = 0; k < 4; k++) {
      const jj = Math.min(6, Math.max(0, j - 1 + k))
      const wy = tmp[k]
      for (let i = 0; i < 6; i++) {
        const c = grid[jj * 6 + i]
        row[i * 3] += c[0] * wy
        row[i * 3 + 1] += c[1] * wy
        row[i * 3 + 2] += c[2] * wy
      }
    }
    for (let x = 0; x < w; x++) {
      let r = 0
      let g = 0
      let b = 0
      for (let k = 0; k < 4; k++) {
        const wgt = wx[x * 4 + k]
        const i3 = ix[x * 4 + k] * 3
        r += row[i3] * wgt
        g += row[i3 + 1] * wgt
        b += row[i3 + 2] * wgt
      }
      seed = (seed * 1103515245 + 12345) & 0x7fffffff
      const n = (seed / 0x7fffffff - 0.5) * 1.6
      const o = (y * w + x) * 4
      d[o] = r + n
      d[o + 1] = g + n
      d[o + 2] = b + n
      d[o + 3] = 255
    }
  }
  ctx.putImageData(img, 0, 0)
}

function fontStr(weight: number, px: number, family: string): string {
  return `${weight} ${px}px ${family}`
}

function sizeForCap(ctx: CanvasRenderingContext2D, weight: number, family: string, cap: number, sample = '0'): number {
  ctx.font = fontStr(weight, 100, family)
  const m = ctx.measureText(sample)
  const asc = m.actualBoundingBoxAscent || 71
  return (cap / asc) * 100
}

function paintCard(cv: HTMLCanvasElement, card: WarpCard, family: string) {
  const w = cv.width
  const h = cv.height
  const ctx = cv.getContext('2d')
  if (!ctx) return
  const k = w / CW
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  ctx.clearRect(0, 0, w, h)
  paintMesh(ctx, w, h, card.mesh)
  ctx.setTransform(k, 0, 0, k, 0, 0)
  ctx.textBaseline = 'alphabetic'
  const white: [number, number, number] = [255, 255, 255]
  const accent = parseColor(card.accent || '#ffffff')

  // Título superior izquierdo en dos líneas
  const titleFont = sizeForCap(ctx, 500, family, 8.2, 'H')
  ctx.font = fontStr(500, titleFont, family)
  ctx.fillStyle = rgba(white, 0.94)
  const lines = (card.title || '').split('\n')
  lines.slice(0, 2).forEach((ln, i) => ctx.fillText(ln, 17, 34 + i * 14))

  // Numeral principal (desplazado suavemente arriba para alojar ficha descriptiva inferior)
  const hasDesc = Boolean(card.description)
  const baseY = hasDesc ? 168 : 186
  const cyCenter = hasDesc ? 140 : 156
  const big = sizeForCap(ctx, 300, family, hasDesc ? 44 : 50)
  const unitPx = big * 0.31
  ctx.font = fontStr(300, big, family)
  const value = card.value || ''
  const vw = ctx.measureText(value).width
  ctx.font = fontStr(300, unitPx, family)
  const uw = card.unit ? ctx.measureText(card.unit).width + 4 : 0
  const detail = card.detail || 'none'
  const centre = detail === 'wave' ? 112 : detail === 'cross' ? 106 : 127
  const x0 = centre - (vw + uw) / 2 + (detail === 'cross' ? uw / 2 : 0)
  const n0 = parseColor((card.numeral && card.numeral[0]) || '#ffffff')
  const n1 = parseColor((card.numeral && card.numeral[1]) || '#ffffff')
  const grad = ctx.createLinearGradient(x0, 0, x0 + vw, 0)
  grad.addColorStop(0, rgba(n0, 1))
  grad.addColorStop(1, rgba(n1, 1))

  // Detalle vectorial debajo del numeral
  if (detail === 'ring') {
    const cx0 = 126
    const cy0 = cyCenter
    const r1 = hasDesc ? 56 : 68
    for (let i = 0; i < 132; i++) {
      const a = (i / 132) * Math.PI * 2 - Math.PI / 2
      const seedLen = 0.5 + 0.5 * Math.sin(i * 12.9898) * Math.sin(i * 4.1414 + 1.3)
      const top = 0.5 + 0.5 * Math.cos(a + Math.PI / 2)
      const len = (hasDesc ? 3.5 : 4) + 4.2 * Math.abs(seedLen) + 1.8 * top
      const fade = 0.24 + 0.52 * top * top
      ctx.strokeStyle = rgba(accent, fade)
      ctx.lineWidth = 1.0 + 0.7 * top
      ctx.beginPath()
      ctx.moveTo(cx0 + Math.cos(a) * r1, cy0 + Math.sin(a) * r1)
      ctx.lineTo(cx0 + Math.cos(a) * (r1 + len), cy0 + Math.sin(a) * (r1 + len))
      ctx.stroke()
    }
  } else if (detail === 'slider') {
    const pct = Math.max(0, Math.min(100, Number.parseFloat(value) || 0)) / 100
    const xa = 24
    const xb = 232
    const y = hasDesc ? 182.5 : 197.5
    const kx = xa + 4 + (xb - xa - 8) * pct * 0.86
    const lg = ctx.createLinearGradient(xa, 0, xb, 0)
    lg.addColorStop(0, rgba(accent, 0.15))
    lg.addColorStop(Math.max(0.01, (kx - xa) / (xb - xa)), rgba(accent, 0.85))
    lg.addColorStop(1, rgba(accent, 0.35))
    ctx.fillStyle = lg
    ctx.fillRect(xa, y - 0.6, xb - xa, 1.2)
    ctx.save()
    ctx.shadowColor = rgba(accent, 0.95)
    ctx.shadowBlur = 9 * k
    ctx.fillStyle = rgba(white, 1)
    ctx.beginPath()
    ctx.arc(kx, y, 4.6, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()
    const lab = card.labels || []
    const lpx = sizeForCap(ctx, 400, family, 5.2, 'H')
    ctx.font = fontStr(400, lpx, family)
    ctx.fillStyle = rgba(white, 0.65)
    if (lab[0]) ctx.fillText(lab[0], 17, y + 11)
    if (lab[1]) {
      ctx.textAlign = 'right'
      ctx.fillText(lab[1], 239, y + 11)
      ctx.textAlign = 'left'
    }
  } else if (detail === 'wave') {
    const wy = cyCenter + 2
    ctx.fillStyle = 'rgba(20, 0, 8, 0.32)'
    ctx.beginPath()
    ctx.arc(27, wy, 17, 0, Math.PI * 2)
    ctx.fill()
    ctx.strokeStyle = rgba(white, 0.75)
    ctx.lineWidth = 0.9
    const plus = (px: number, py: number, r: number) => {
      ctx.beginPath()
      ctx.moveTo(px - r, py)
      ctx.lineTo(px + r, py)
      ctx.moveTo(px, py - r)
      ctx.lineTo(px, py + r)
      ctx.stroke()
    }
    plus(27, wy, 3)
    plus(199, wy, 3)
    const barY = hasDesc ? 188 : 204
    for (let i = 0; i < 56; i++) {
      const x = 43 + i * 3
      const r1 = Math.abs(Math.sin(i * 1.7 + 0.4) * Math.cos(i * 0.53))
      const hh = 1.5 + 6.5 * r1
      const mark = i === 23
      ctx.fillStyle = mark ? rgba(accent, 0.95) : rgba(white, 0.34)
      ctx.fillRect(x, barY - (mark ? 8 : hh), mark ? 1.4 : 0.9, mark ? 16 : hh * 2)
    }
  } else if (detail === 'cross') {
    const axisTop = 62
    const axisH = hasDesc ? 148 : 182
    const crossY = hasDesc ? 140 : 156.5
    ctx.fillStyle = rgba(white, 0.28)
    ctx.fillRect(105.5, axisTop, 0.8, axisH)
    ctx.fillRect(12, crossY, 186, 0.8)
    const lab = card.labels || []
    ctx.font = fontStr(300, big * 0.72, family)
    ctx.fillStyle = rgba(white, 0.08)
    ctx.textAlign = 'center'
    ctx.fillText(String(Math.max(0, (Number.parseFloat(value) || 0) - 8)), 106, crossY - 30)
    ctx.textAlign = 'left'
    const badge = (x: number, y: number, t: string) => {
      ctx.fillStyle = 'rgba(10, 0, 30, 0.35)'
      ctx.beginPath()
      ctx.arc(x, y, 6.5, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = rgba(white, 0.75)
      ctx.font = fontStr(500, 4.2, family)
      ctx.textAlign = 'center'
      ctx.fillText(t, x, y + 1.5)
      ctx.textAlign = 'left'
    }
    if (lab[1]) badge(28, crossY - 19, lab[1])
    if (lab[2]) badge(181, crossY + 14, lab[2])
    if (lab[0]) {
      ctx.font = fontStr(500, 5.2, family)
      const tw = ctx.measureText(lab[0]).width
      const px = 239 - tw - 10
      ctx.fillStyle = rgba(white, 0.12)
      ctx.beginPath()
      if (typeof ctx.roundRect === 'function') {
        ctx.roundRect(px, 23, tw + 10, 12, 3)
      } else {
        ctx.rect(px, 23, tw + 10, 12)
      }
      ctx.fill()
      ctx.fillStyle = rgba(white, 0.7)
      ctx.fillText(lab[0], px + 5, 31)
    }
  }

  // Numeral con sombra y gradiente
  ctx.save()
  ctx.shadowColor = rgba(n1, 0.35)
  ctx.shadowBlur = 10 * k
  ctx.font = fontStr(300, big, family)
  ctx.fillStyle = grad
  ctx.fillText(value, x0, baseY)
  if (card.unit) {
    ctx.font = fontStr(400, unitPx, family)
    ctx.fillStyle = rgba(n1, 1)
    ctx.fillText(card.unit, x0 + vw + 4, baseY - (hasDesc ? 44 : 50) + unitPx * 0.72)
  }
  ctx.restore()

  // Ficha descriptiva operativa integrada dentro de la tarjeta
  if (hasDesc) {
    ctx.fillStyle = rgba(white, 0.16)
    ctx.fillRect(17, 217, CW - 34, 0.8)

    const descSize = sizeForCap(ctx, 400, family, 6.7, 'H')
    ctx.font = fontStr(400, descSize, family)
    ctx.fillStyle = rgba(white, 0.9)
    const descLines = wrapLines(ctx, card.description || '', CW - 34, 3)
    descLines.forEach((ln, idx) => {
      ctx.fillText(ln, 17, 234 + idx * 12.5)
    })
  }

  // Pie operativo inferior + acción de ingreso directo
  const footFont = sizeForCap(ctx, 500, family, 6.4, 'H')
  ctx.font = fontStr(500, footFont, family)
  if (card.footer) {
    ctx.fillStyle = rgba(white, 0.74)
    ctx.fillText(card.footer, 17, hasDesc ? 281 : 295)
  }

  if (card.cta || card.description) {
    const ctaText = (card.cta || 'ABRIR →').toUpperCase()
    const ctaFont = sizeForCap(ctx, 700, family, 6.4, 'H')
    ctx.font = fontStr(700, ctaFont, family)
    const cwCta = ctx.measureText(ctaText).width
    const pillW = cwCta + 12
    const pillX = CW - 17 - pillW
    const pillY = 289

    ctx.fillStyle = 'rgba(4, 9, 6, 0.48)'
    ctx.beginPath()
    if (typeof ctx.roundRect === 'function') {
      ctx.roundRect(pillX, pillY, pillW, 15, 4)
    } else {
      ctx.rect(pillX, pillY, pillW, 15)
    }
    ctx.fill()
    ctx.strokeStyle = rgba(accent, 0.72)
    ctx.lineWidth = 0.8
    ctx.stroke()

    ctx.fillStyle = rgba(accent, 1)
    ctx.textAlign = 'center'
    ctx.fillText(ctaText, pillX + pillW / 2, pillY + 10.5)
    ctx.textAlign = 'left'
  }
}

function glowShape(pose: Pose): [number, number, number] {
  const [px, pz, ps] = pose
  const c = Math.cos(ps)
  const sn = Math.sin(ps)
  if (c <= 0.02) return [0, 1, 0]
  const A = px
  const B = FOCAL + pz
  const tNear = B - 0.5 * CW * Math.abs(sn)
  let m = 0
  let mx = 0
  let mxx = 0
  for (let u = -360; u <= 360; u += 3) {
    const h = Math.exp(-((Math.abs(u - 9) / 138) ** 4))
    if (h < 0.003) continue
    const k = u / 1.8 / FOCAL
    const den = sn * k - c
    if (Math.abs(den) < 1e-4) continue
    const s = (A - B * k) / den
    const t = B + s * sn
    if (t < 4) continue
    if ((u / 1.8 / FOCAL) * t * sn - t * c >= 0) continue
    const dsdk = (B * c - A * sn) / (den * den)
    const soft = Math.min(Math.abs(dsdk / FOCAL) * 2.2, 40) + 0.5
    const cov = Math.max(0, Math.min(1, (CW * 0.5 - Math.abs(s)) / soft + 0.5))
    if (cov <= 0) continue
    const near = Math.min(1, FOCAL / t)
    const rel = Math.exp(-((Math.max(t - tNear, 0) / 36) ** 1.5))
    const w = cov * near * near * rel * c * h
    m += w
    mx += w * u
    mxx += w * u * u
  }
  if (m < 0.5) return [0, 1, 0]
  const mu = mx / m
  const sd = Math.sqrt(Math.max(1, mxx / m - mu * mu))
  const r = Math.max(6, sd / 0.581)
  return [mu, r, (m * 3) / (1.813 * r)]
}

/* ------------------------------------------------------------------ */
/* Renderizador WebGL2                                                */
/* ------------------------------------------------------------------ */

const VERT = `#version 300 es
in vec2 aPos;
void main(){ gl_Position = vec4(aPos, 0.0, 1.0); }`

const FRAG = `#version 300 es
precision highp float;
precision highp sampler2DArray;
uniform sampler2DArray uTex;
uniform vec2 uRes;
uniform float uUnit;
uniform vec4 uPose[8];
uniform vec3 uGlowCol[8];
uniform vec3 uGlowShape[8];
uniform vec3 uBg;
uniform float uTransparent;
uniform float uWarp;
uniform float uMix;
out vec4 outColor;

const float F = ${FOCAL.toFixed(2)};
const float CW = ${CW.toFixed(1)};
const float CH = ${CH.toFixed(1)};
const float CR = ${CR.toFixed(1)};

float lensH(float a){
  if (a <= 232.0) return a;
  float k[9] = float[9](232.0, 238.0, 245.0, 253.0, 262.0, 275.0, 295.0, 325.0, 360.0);
  float d[9] = float[9](1.1759, 1.0671, 1.0156, 1.0965, 0.6487, 0.2700, -0.1991, -0.4782, -0.0318);
  float s = 232.0;
  for (int i = 0; i < 8; i++){
    if (a <= k[i]) break;
    float x = min(a, k[i+1]);
    float t = (x - k[i]) / (k[i+1] - k[i]);
    s += (x - k[i]) * mix(1.0, mix(d[i], d[i+1], t * 0.5), uWarp);
  }
  if (a > 360.0) s += (a - 360.0) * mix(1.0, d[8], uWarp);
  return s;
}
float lensS(float a){
  float t = clamp((a - 262.0) / 93.0, 0.0, 2.0);
  return 1.0 + uWarp * (0.42 * pow(t, 1.5) + 0.045 * smoothstep(320.0, 360.0, a));
}

float sdRound(vec2 p, vec2 b, float r){
  vec2 q = abs(p) - b + r;
  return min(max(q.x, q.y), 0.0) + length(max(q, 0.0)) - r;
}

vec4 shadeCard(vec4 pose, vec2 ps, float fx, float fy, out float depth){
  depth = 1e9;
  if (pose.w < 0.0) return vec4(0.0);
  float k = ps.x / F;
  float c = cos(pose.z), sn = sin(pose.z);
  float den = sn * k - c;
  if (abs(den) < 1e-5) return vec4(0.0);
  float A = pose.x, B = F + pose.y;
  float s = (A - B * k) / den;
  float t = B + s * sn;
  if (t < 4.0) return vec4(0.0);
  float y = t * ps.y / F;
  float dsdk = (B * c - A * sn) / (den * den);
  float fs = min(abs(dsdk / F) * fx, 48.0);
  float fyc = min(t / F * fy, 48.0);
  vec2 p = vec2(s, y);
  float d = sdRound(p, vec2(CW, CH) * 0.5, CR);
  vec2 q = abs(p) - vec2(CW, CH) * 0.5 + CR;
  vec2 n = q.x > q.y ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
  if (q.x > 0.0 && q.y > 0.0) n = normalize(q);
  float fp = length(vec2(fs * n.x, fyc * n.y)) + 1e-4;
  if (d > fp) return vec4(0.0);
  float cov = clamp(0.5 - d / fp, 0.0, 1.0);
  if (cov <= 0.0) return vec4(0.0);
  vec2 uv = vec2(s / CW + 0.5, 0.5 - y / CH);
  vec4 tex = textureGrad(uTex, vec3(uv, pose.w), vec2(fs / CW, 0.0), vec2(0.0, fyc / CH));
  depth = t;
  return vec4(tex.rgb, 1.0) * cov;
}

vec4 scene(vec2 ps, float fx, float fy, int base){
  vec4 col[4];
  float dep[4];
  for (int i = 0; i < 4; i++) col[i] = shadeCard(uPose[base + i], ps, fx, fy, dep[i]);
  for (int i = 0; i < 3; i++)
    for (int j = 0; j < 3; j++)
      if (j < 3 - i && dep[j] > dep[j+1]) {
        float td = dep[j]; dep[j] = dep[j+1]; dep[j+1] = td;
        vec4 tc = col[j]; col[j] = col[j+1]; col[j+1] = tc;
      }
  vec4 acc = vec4(0.0);
  for (int i = 0; i < 4; i++) acc += (1.0 - acc.a) * col[i];
  return acc;
}

vec4 glowAt(vec2 pu, float halfH, int base){
  vec4 sum = vec4(0.0);
  float gH = min(halfH, 288.0);
  float dy = min(abs((gH - 11.0) - pu.y), abs(pu.y + (gH - 12.0)));
  if (dy > 40.0) return sum;
  for (int i = 0; i < 4; i++){
    vec3 sh = uGlowShape[base + i];
    if (sh.z <= 0.0) continue;
    float E = exp(-pow(abs(pu.x - sh.x) / sh.y, 4.0));
    if (E < 0.002) continue;
    float v = exp(-pow(dy / (18.5 * (0.45 + 0.55 * sqrt(E))), 3.0));
    float w = sh.z * E * v;
    sum += vec4(uGlowCol[base + i] * w, w);
  }
  return sum;
}

vec4 stage(vec2 pu, float halfH, int base){
  vec4 g = glowAt(pu, halfH, base);
  if (uTransparent > 0.5) {
    if (g.a <= 0.0) return vec4(0.0);
    float ga = clamp(g.a * 0.5, 0.0, 0.85);
    vec3 gCol = (g.rgb / g.a) * ga;
    return vec4(gCol, ga);
  }
  if (g.a <= 0.0) return vec4(uBg, 1.0);
  float I = clamp(g.a, 0.0, 1.0);
  vec3 drop = uBg - g.rgb / g.a;
  return vec4(uBg - drop * pow(vec3(I), vec3(0.8, 1.6, 1.0)), 1.0);
}

vec4 render(vec2 pu, float halfH, int base){
  float au = min(abs(pu.x), 360.0);
  float px = 1.0 / uUnit;
  vec4 bg = stage(pu, halfH, base);
  if (au < 236.0 || uWarp <= 0.0) {
    vec4 c = scene(pu, px, px, base);
    if (uTransparent > 0.5) {
      vec3 outRgb = c.rgb + (1.0 - c.a) * bg.rgb;
      float outA = clamp(c.a + (1.0 - c.a) * bg.a, 0.0, 1.0);
      return vec4(min(outRgb, vec3(outA)), outA);
    }
    return vec4(c.rgb + (1.0 - c.a) * bg.rgb, 1.0);
  }
  float e = 0.064 * uWarp * smoothstep(275.0, 360.0, au);
  float S0 = lensS(au);
  float sg = pu.x < 0.0 ? -1.0 : 1.0;
  float blur = 1.0 + 30.0 * pow(smoothstep(240.0, 340.0, au), 1.5) * uWarp;
  float fyb = 1.0 + 15.0 * smoothstep(280.0, 352.0, au) * uWarp;
  float gain = 1.0 + 0.17 * smoothstep(285.0, 350.0, au) * uWarp;
  vec3 acc = vec3(0.0);
  float accA = 0.0;
  for (int ch = 0; ch < 3; ch++){
    float off = uWarp * (ch == 0 ? -20.92 : (ch == 1 ? 0.0 : 11.91));
    float h = lensH(au) + off * smoothstep(289.8, 344.9, au);
    float h0 = lensH(au - 0.5) + off * smoothstep(289.8, 344.9, au - 0.5);
    float h1 = lensH(au + 0.5) + off * smoothstep(289.8, 344.9, au + 0.5);
    float fx = px * max(abs(h1 - h0), 0.02) * blur;
    float S = S0 * (ch == 0 ? 1.0 + e : (ch == 1 ? 1.0 : 1.0 - e));
    vec4 c = scene(vec2(sg * h, pu.y / S), fx, px / S * fyb, base);
    c.rgb = min(c.rgb * gain, vec3(c.a));
    acc[ch] = (c.rgb + (1.0 - c.a) * bg.rgb)[ch];
    accA += c.a * (1.0 / 3.0);
  }
  if (uTransparent > 0.5) {
    float outA = clamp(accA + (1.0 - accA) * bg.a, 0.0, 1.0);
    return vec4(min(acc, vec3(outA)), outA);
  }
  return vec4(acc, 1.0);
}

void main(){
  vec2 fc = gl_FragCoord.xy;
  vec2 pu = (fc - 0.5 * uRes) / uUnit;
  float halfH = 0.5 * uRes.y / uUnit;
  vec4 col = render(pu, halfH, 0);
  if (uMix > 0.0) col = mix(col, render(pu, halfH, 4), uMix);
  outColor = col;
}`

interface GLState {
  gl: WebGL2RenderingContext
  prog: WebGLProgram
  vao: WebGLVertexArrayObject | null
  buf: WebGLBuffer | null
  tex: WebGLTexture
  loc: Record<string, WebGLUniformLocation | null>
  aniso: { TEXTURE_MAX_ANISOTROPY_EXT: number; MAX_TEXTURE_MAX_ANISOTROPY_EXT: number } | null
  maxAniso: number
  layers: number
  texW: number
}

function disposeGL(st: GLState | null) {
  if (!st) return
  try {
    st.gl.deleteTexture(st.tex)
    if (st.buf) st.gl.deleteBuffer(st.buf)
    if (st.vao) st.gl.deleteVertexArray(st.vao)
    st.gl.deleteProgram(st.prog)
  } catch {
    // El contexto puede haberse perdido antes de desmontar
  }
}

function createGL(canvas: HTMLCanvasElement, transparent: boolean): GLState | null {
  const gl = canvas.getContext('webgl2', {
    antialias: false,
    alpha: transparent,
    premultipliedAlpha: transparent,
    preserveDrawingBuffer: false,
  })
  if (!gl) return null

  const sh = (type: number, src: string) => {
    const s = gl.createShader(type)
    if (!s) return null
    gl.shaderSource(s, src)
    gl.compileShader(s)
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
      gl.deleteShader(s)
      return null
    }
    return s
  }
  const vs = sh(gl.VERTEX_SHADER, VERT)
  const fs = sh(gl.FRAGMENT_SHADER, FRAG)
  if (!vs || !fs) {
    if (vs) gl.deleteShader(vs)
    if (fs) gl.deleteShader(fs)
    return null
  }
  const prog = gl.createProgram()
  if (!prog) {
    gl.deleteShader(vs)
    gl.deleteShader(fs)
    return null
  }
  gl.attachShader(prog, vs)
  gl.attachShader(prog, fs)
  gl.bindAttribLocation(prog, 0, 'aPos')
  gl.linkProgram(prog)
  gl.deleteShader(vs)
  gl.deleteShader(fs)
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    gl.deleteProgram(prog)
    return null
  }

  const vao = gl.createVertexArray()
  if (vao) gl.bindVertexArray(vao)
  const buf = gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER, buf)
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  gl.enableVertexAttribArray(0)
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)

  const tex = gl.createTexture()
  if (!tex) {
    if (buf) gl.deleteBuffer(buf)
    if (vao) gl.deleteVertexArray(vao)
    gl.deleteProgram(prog)
    return null
  }

  const loc: Record<string, WebGLUniformLocation | null> = {}
  for (const n of ['uTex', 'uRes', 'uUnit', 'uPose', 'uGlowCol', 'uGlowShape', 'uBg', 'uTransparent', 'uWarp', 'uMix']) {
    loc[n] = gl.getUniformLocation(prog, n)
  }

  const aniso = gl.getExtension('EXT_texture_filter_anisotropic') as {
    TEXTURE_MAX_ANISOTROPY_EXT: number
    MAX_TEXTURE_MAX_ANISOTROPY_EXT: number
  } | null
  let maxAniso = 1
  if (aniso) {
    const rawMax = Number(gl.getParameter(aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT)) || 1
    maxAniso = Math.min(8, Math.max(1, rawMax))
  }

  return { gl, prog, vao, buf, tex, loc, aniso, maxAniso, layers: 0, texW: 0 }
}

function uploadCards(st: GLState, canvases: HTMLCanvasElement[]): boolean {
  if (!canvases.length) return false
  const { gl, tex, aniso, maxAniso } = st
  const w = canvases[0].width
  const h = canvases[0].height
  if (w <= 0 || h <= 0) return false

  while (gl.getError() !== gl.NO_ERROR) {
    // Limpiar errores previos en la cola GL
  }

  gl.bindTexture(gl.TEXTURE_2D_ARRAY, tex)
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1)
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, 0)
  gl.texImage3D(gl.TEXTURE_2D_ARRAY, 0, gl.RGBA8, w, h, canvases.length, 0, gl.RGBA, gl.UNSIGNED_BYTE, null)

  for (let i = 0; i < canvases.length; i++) {
    const cv = canvases[i]
    const cx = cv.getContext('2d')
    if (!cx) return false
    const imgData = cx.getImageData(0, 0, w, h).data
    const bytes = new Uint8Array(imgData.buffer, imgData.byteOffset, imgData.byteLength)
    gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, i, w, h, 1, gl.RGBA, gl.UNSIGNED_BYTE, bytes)
  }

  gl.generateMipmap(gl.TEXTURE_2D_ARRAY)
  gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
  gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
  if (aniso) gl.texParameterf(gl.TEXTURE_2D_ARRAY, aniso.TEXTURE_MAX_ANISOTROPY_EXT, maxAniso)

  if (gl.getError() !== gl.NO_ERROR) return false

  st.layers = canvases.length
  st.texW = w
  return true
}

/* ------------------------------------------------------------------ */
/* Fallback Canvas 2D: aproximación afín por franjas y halos suaves.   */
/* ------------------------------------------------------------------ */

function drawFallback(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  unit: number,
  poses: { pose: Pose; layer: number }[],
  canvases: HTMLCanvasElement[],
  bg: string,
  glows: [number, number, number][],
) {
  if (w <= 0 || h <= 0 || unit <= 0) return
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  if (bg === 'transparent') {
    ctx.clearRect(0, 0, w, h)
  } else {
    ctx.fillStyle = bg
    ctx.fillRect(0, 0, w, h)
  }

  const gH = Math.min(h / 2 / unit, 288)
  for (const p of poses) {
    if (p.layer < 0) continue
    const [mu, r, amp] = glowShape(p.pose)
    const a = Math.min(1, amp) * 0.9
    if (a < 0.01) continue
    const rx = r * 1.35 * unit
    if (rx <= 0.5) continue
    const col = glows[p.layer] || [127, 208, 240]
    const rgb = `${col[0]}, ${col[1]}, ${col[2]}`
    for (const yy of [h / 2 - (gH - 11) * unit, h / 2 + (gH - 12) * unit]) {
      ctx.save()
      ctx.translate(w / 2 + mu * unit, yy)
      ctx.scale(1, (20 * unit) / rx)
      const rg = ctx.createRadialGradient(0, 0, 0, 0, 0, rx)
      rg.addColorStop(0, `rgba(${rgb}, ${a})`)
      rg.addColorStop(0.55, `rgba(${rgb}, ${a * 0.55})`)
      rg.addColorStop(1, `rgba(${rgb}, 0)`)
      ctx.fillStyle = rg
      ctx.fillRect(-rx, -rx, rx * 2, rx * 2)
      ctx.restore()
    }
  }

  const proj = (X: number, Zb: number, Y: number) => {
    const D = FOCAL + Zb
    return [w / 2 + ((X * FOCAL) / D) * unit, h / 2 - ((Y * FOCAL) / D) * unit]
  }
  const items = poses
    .filter((p) => p.layer >= 0)
    .map((p) => ({ ...p, depth: p.pose[1] }))
    .sort((a, b) => b.depth - a.depth)
  const strips = 32
  const eps = 1.5 / Math.max(unit, 0.25)
  const half = CW / 2
  const edgeY = (sv: number) => {
    const dx = Math.abs(sv) - (half - CR)
    if (dx <= 0) return CH / 2
    return CH / 2 - CR + Math.sqrt(Math.max(0, CR * CR - Math.min(dx, CR) ** 2))
  }

  for (const it of items) {
    const [cx, zb, psi] = it.pose
    const cv = canvases[it.layer]
    if (!cv || cv.width <= 0 || cv.height <= 0) continue
    const tpu = cv.width / CW
    const cs = Math.cos(psi)
    const sn = Math.sin(psi)
    const at = (sv: number, y: number) => proj(cx + sv * cs, zb + sv * sn, y)
    for (let i = 0; i < strips; i++) {
      const s0 = -half + (CW * i) / strips - (i > 0 ? eps : 0)
      const s1 = -half + (CW * (i + 1)) / strips + (i < strips - 1 ? eps : 0)
      if (FOCAL + zb + s0 * sn < 10 || FOCAL + zb + s1 * sn < 10) continue
      const n = Math.abs(s0) > half - CR - 1 || Math.abs(s1) > half - CR - 1 ? 6 : 1
      ctx.save()
      ctx.beginPath()
      for (let k = 0; k <= n; k++) {
        const sv = Math.max(-half, Math.min(half, s0 + ((s1 - s0) * k) / n))
        const pt = at(sv, edgeY(sv))
        if (k === 0) ctx.moveTo(pt[0], pt[1])
        else ctx.lineTo(pt[0], pt[1])
      }
      for (let k = n; k >= 0; k--) {
        const sv = Math.max(-half, Math.min(half, s0 + ((s1 - s0) * k) / n))
        const pt = at(sv, -edgeY(sv))
        ctx.lineTo(pt[0], pt[1])
      }
      ctx.closePath()
      ctx.clip()

      const sm = (s0 + s1) / 2
      const tl = at(s0, CH / 2)
      const tr = at(s1, CH / 2)
      const mt = at(sm, CH / 2)
      const mb = at(sm, -CH / 2)
      const sx0 = (s0 + half) * tpu
      const sw = (s1 - s0) * tpu
      const ov = 1.025
      const a = (tr[0] - tl[0]) / sw
      const b = (tr[1] - tl[1]) / sw
      const c = ((mb[0] - mt[0]) / cv.height) * ov
      const d = ((mb[1] - mt[1]) / cv.height) * ov
      const smx = (sm + half) * tpu
      const ox = (mt[0] + mb[0]) / 2 - a * smx - c * (cv.height / 2)
      const oy = (mt[1] + mb[1]) / 2 - b * smx - d * (cv.height / 2)
      ctx.setTransform(a, b, c, d, ox, oy)
      const x0 = Math.max(0, sx0 - 1)
      const x1 = Math.min(cv.width, sx0 + sw + 1)
      if (x1 - x0 > 0) {
        ctx.drawImage(cv, x0, 0, x1 - x0, cv.height, x0, 0, x1 - x0, cv.height)
      }
      ctx.restore()
    }
  }
}

/* ------------------------------------------------------------------ */
/* Estado del componente Vue 3                                        */
/* ------------------------------------------------------------------ */

const mod = (a: number, n: number) => (n <= 0 ? 0 : ((a % n) + n) % n)

interface Live {
  P: number
  from: number
  to: number
  t0: number
  n: number
  v: number
  mode: 'rest' | 'spin' | 'drag' | 'spring' | 'fade'
  nextAuto: number
  autoPending: boolean
  fadeFrom: number
  fadeT0: number
  dragX: number
  dragP: number
  downX: number
  moved: boolean
  lastT: number
  visible: boolean
  hiddenAt: number
}

const wrapRef = ref<HTMLDivElement | null>(null)
const canvasRef = ref<HTMLCanvasElement | null>(null)
const canvasKey = ref(0)
const reduced = ref(false)
const hovering = ref(false)
const hoveredZone = ref<'center' | 'side'>('center')

const list = computed(() => {
  const src = props.cards && props.cards.length ? props.cards : WARP_CAROUSEL_CARDS
  const out: WarpCard[] = []
  while (out.length < 4) out.push(...src)
  return out
})
const realCount = computed(() => (props.cards && props.cards.length ? props.cards.length : WARP_CAROUSEL_CARDS.length))
const N = computed(() => list.value.length)
const stepN = computed(() => Math.max(1, Math.round(props.step)))
const gap = computed(() => Math.max(0.5, props.interval))

const controlled = computed(() => props.index !== undefined)
const inner = ref(props.defaultIndex)
const current = computed(() => (controlled.value ? (props.index as number) : inner.value))
const startIdx = current.value

const live: Live = {
  P: current.value,
  from: current.value,
  to: current.value,
  t0: 0,
  n: STEP_FRAMES,
  v: 0,
  mode: 'rest',
  nextAuto: Infinity,
  autoPending: false,
  fadeFrom: current.value,
  fadeT0: 0,
  dragX: 0,
  dragP: 0,
  downX: 0,
  moved: false,
  lastT: 0,
  visible: true,
  hiddenAt: 0,
}

let lastIndex = current.value
let handles = { kick: () => {}, draw: () => {} }
let cleanupEngine: (() => void) | null = null
let mqReduced: MediaQueryList | null = null
let onMqChange: (() => void) | null = null

function request(next: number) {
  emit('update:index', mod(next, realCount.value))
  if (!controlled.value) inner.value = next
}

const cursorClase = computed(() => {
  if (hoveredZone.value === 'center' || hoveredZone.value === 'side') {
    return 'cursor-pointer active:cursor-grabbing'
  }
  return 'cursor-grab active:cursor-grabbing'
})

watch(
  [current, realCount],
  ([cur, rCount]) => {
    const prev = lastIndex
    lastIndex = cur
    if (live.mode === 'drag') return
    const targetMod = mod(cur, rCount)
    const now = performance.now() / 1000
    const fromAuto = live.autoPending
    live.autoPending = false

    const toModActual = mod(Math.round(live.to - DRIFT), rCount)
    if (live.mode === 'spring' && toModActual === targetMod) {
      if (!fromAuto) live.nextAuto = now + gap.value
      handles.kick()
      return
    }
    if (prev === cur && toModActual === targetMod && live.mode !== 'rest') return
    if (prev === cur && mod(Math.round(live.P - DRIFT), rCount) === targetMod && live.mode === 'rest') return

    const anchor =
      live.mode === 'spin' || live.mode === 'spring'
        ? Math.round(live.to - DRIFT)
        : Math.round(live.P - DRIFT)
    const anchorMod = mod(anchor, rCount)
    let delta = targetMod - anchorMod
    if (Math.abs(delta) > rCount / 2) {
      delta -= Math.sign(delta) * rCount
    }
    let targetInt = anchor + delta
    const ajuste = mod(targetMod - targetInt, rCount)
    targetInt += ajuste > rCount / 2 ? ajuste - rCount : ajuste

    if (reduced.value) {
      live.fadeFrom = live.P
      live.P = targetInt
      live.to = targetInt + DRIFT
      live.mode = 'fade'
      live.fadeT0 = now
    } else {
      live.from = live.P
      live.to = targetInt + DRIFT
      live.t0 = now
      live.n = fromAuto ? Math.min(STEP_FRAMES, Math.max(54, Math.round(gap.value * 20))) : STEP_FRAMES
      live.mode = 'spin'
    }
    if (!fromAuto) live.nextAuto = now + gap.value
    handles.kick()
  },
  { flush: 'post' },
)

function setupEngine() {
  cleanupEngine?.()
  cleanupEngine = null

  const wrap = wrapRef.value
  const canvas = canvasRef.value
  if (!wrap || !canvas) return

  const isTransparent = props.background.trim().toLowerCase() === 'transparent'
  let force2D = false
  let gls: GLState | null = createGL(canvas, isTransparent)
  let ctx2d: CanvasRenderingContext2D | null = gls ? null : canvas.getContext('2d')
  let cardCanvases: HTMLCanvasElement[] = []
  let texW = 0
  let raf = 0
  let disposed = false
  let drawChecked = false

  const bg = parseColor(props.background, [4, 9, 6])
  const glowOverride = props.glow ? parseColor(props.glow) : null
  const glowCols = list.value.map((c) => (glowOverride ? glowOverride : parseColor(c.glow || '#7fd0f0')))

  let W = 2
  let H = 2
  let unit = 1

  const switchToFresh2DCanvas = async () => {
    if (disposed || force2D) return
    force2D = true
    disposeGL(gls)
    gls = null
    canvasKey.value += 1
    await nextTick()
    if (disposed) return
    const freshCanvas = canvasRef.value
    if (!freshCanvas) return
    if (freshCanvas.width !== W) freshCanvas.width = W
    if (freshCanvas.height !== H) freshCanvas.height = H
    ctx2d = freshCanvas.getContext('2d')
    handles.draw()
  }

  const paintAll = (w: number) => {
    cardCanvases = list.value.map((card) => {
      const cv = document.createElement('canvas')
      cv.width = w
      cv.height = Math.round((w * CH) / CW)
      paintCard(cv, card, props.font)
      return cv
    })
    texW = w
    if (gls) {
      const ok = uploadCards(gls, cardCanvases)
      if (!ok) {
        void switchToFresh2DCanvas()
      }
    }
  }

  const resize = () => {
    const r = wrap.getBoundingClientRect()
    rectWrapCache = r
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5)
    W = Math.max(2, Math.round(r.width * dpr))
    H = Math.max(2, Math.round(r.height * dpr))
    const activeCanvas = canvasRef.value
    if (activeCanvas) {
      if (activeCanvas.width !== W) activeCanvas.width = W
      if (activeCanvas.height !== H) activeCanvas.height = H
    }
    unit = Math.max(0.1, Math.min(W / 720, H / 440))
    const want = Math.min(768, Math.max(256, Math.round(CW * unit * 1.15)))
    if (want !== texW) paintAll(want)
  }

  const poseSet = (P: number) => {
    const nCards = N.value
    const ids = Array.from({ length: nCards }, (_, c) => ({ c, q: mod(c - P + nCards / 2, nCards) - nCards / 2 }))
      .sort((a, b) => Math.abs(a.q) - Math.abs(b.q))
      .slice(0, 4)
    return ids.map(({ c, q }) => (Math.abs(q) > 2.05 ? { pose: [0, 0, 0] as Pose, layer: -1 } : { pose: poseAt(q), layer: c }))
  }

  const progressAt = (now: number) => {
    if (props.seconds !== undefined) {
      if (reduced.value) {
        const k = props.seconds < LEAD ? 0 : Math.floor((props.seconds - LEAD) / gap.value) + 1
        return { P: startIdx + k * stepN.value, Pb: 0, mix: 0 }
      }
      return { P: autoplayProgress(props.seconds, startIdx, stepN.value, gap.value), Pb: 0, mix: 0 }
    }
    if (live.mode === 'spin') {
      const f = (now - live.t0) * 30
      live.P = live.from + (live.to - live.from) * spinN(f, live.n)
      if (f >= live.n) live.mode = 'rest'
    } else if (live.mode === 'spring') {
      const dt = Math.min(0.034, Math.max(0, now - live.lastT))
      live.lastT = now
      const sub = 4
      for (let i = 0; i < sub; i++) {
        const acc = -60 * (live.P - live.to) - 13 * live.v
        live.v += (acc * dt) / sub
        live.P += (live.v * dt) / sub
      }
      if (Math.abs(live.P - live.to) < 4e-4 && Math.abs(live.v) < 3e-3) {
        live.P = live.to
        live.v = 0
        live.mode = 'rest'
      }
    } else if (live.mode === 'fade') {
      const m = Math.min(1, (now - live.fadeT0) / 0.45)
      if (m >= 1) live.mode = 'rest'
      return { P: live.P, Pb: live.fadeFrom, mix: 1 - m * m * (3 - 2 * m) }
    }
    return { P: live.P, Pb: 0, mix: 0 }
  }

  const poseArr = new Float32Array(32)
  const glowArr = new Float32Array(24)
  const shapeArr = new Float32Array(24)
  const fill = (set: { pose: Pose; layer: number }[], off: number) => {
    set.forEach((s, i) => {
      const j = off + i
      poseArr[j * 4] = s.pose[0]
      poseArr[j * 4 + 1] = s.pose[1]
      poseArr[j * 4 + 2] = s.pose[2]
      poseArr[j * 4 + 3] = s.layer
      const gc = s.layer >= 0 ? glowCols[s.layer] : [255, 255, 255]
      glowArr[j * 3] = gc[0] / 255
      glowArr[j * 3 + 1] = gc[1] / 255
      glowArr[j * 3 + 2] = gc[2] / 255
      const gs = s.layer >= 0 ? glowShape(s.pose) : [0, 1, 0]
      shapeArr[j * 3] = gs[0]
      shapeArr[j * 3 + 1] = gs[1]
      shapeArr[j * 3 + 2] = gs[2]
    })
  }

  const draw = (now: number) => {
    if (disposed) return
    const { P, Pb, mix } = progressAt(now)
    const setA = poseSet(P)
    if (gls) {
      const { gl, prog, vao, loc } = gls
      gl.viewport(0, 0, W, H)
      if (isTransparent) {
        gl.clearColor(0, 0, 0, 0)
        gl.clear(gl.COLOR_BUFFER_BIT)
      }
      gl.useProgram(prog)
      if (vao) gl.bindVertexArray(vao)
      fill(setA, 0)
      if (mix > 0) fill(poseSet(Pb), 4)
      gl.activeTexture(gl.TEXTURE0)
      gl.bindTexture(gl.TEXTURE_2D_ARRAY, gls.tex)
      gl.uniform1i(loc.uTex, 0)
      gl.uniform2f(loc.uRes, W, H)
      gl.uniform1f(loc.uUnit, unit)
      gl.uniform4fv(loc.uPose, poseArr)
      gl.uniform3fv(loc.uGlowCol, glowArr)
      gl.uniform3fv(loc.uGlowShape, shapeArr)
      gl.uniform3f(loc.uBg, bg[0] / 255, bg[1] / 255, bg[2] / 255)
      gl.uniform1f(loc.uTransparent, isTransparent ? 1.0 : 0.0)
      gl.uniform1f(loc.uWarp, Math.max(0, Math.min(1, props.warp)))
      gl.uniform1f(loc.uMix, mix)
      gl.drawArrays(gl.TRIANGLES, 0, 3)

      if (!drawChecked) {
        drawChecked = true
        if (gl.getError() !== gl.NO_ERROR) {
          void switchToFresh2DCanvas()
        }
      }
    } else if (ctx2d) {
      const css = isTransparent ? 'transparent' : `rgb(${bg[0]}, ${bg[1]}, ${bg[2]})`
      drawFallback(ctx2d, W, H, unit, setA, cardCanvases, css, glowCols)
      if (mix > 0) {
        ctx2d.globalAlpha = mix
        drawFallback(ctx2d, W, H, unit, poseSet(Pb), cardCanvases, css, glowCols)
        ctx2d.globalAlpha = 1
      }
    }
  }

  const loop = () => {
    raf = 0
    if (disposed || !live.visible) return
    const now = performance.now() / 1000
    const pausedHover = props.pauseOnHover && hovering.value
    if (
      props.seconds === undefined &&
      props.autoplay &&
      !pausedHover &&
      live.mode !== 'drag' &&
      live.mode !== 'spring' &&
      now >= live.nextAuto
    ) {
      live.nextAuto = Math.max(live.nextAuto + gap.value, now + gap.value * 0.5)
      live.autoPending = true
      request(lastIndex + stepN.value)
    }
    draw(now)
    const busy = props.seconds === undefined && (live.mode !== 'rest' || (props.autoplay && !pausedHover))
    if (busy) raf = requestAnimationFrame(loop)
  }

  const kick = () => {
    if (!raf && !disposed && live.visible) raf = requestAnimationFrame(loop)
  }

  handles = { kick, draw: () => draw(performance.now() / 1000) }

  const t0 = performance.now() / 1000
  if (props.autoplay && !reduced.value && props.seconds === undefined) {
    live.from = current.value - stepN.value + DRIFT
    live.to = current.value + DRIFT
    live.t0 = t0 - REST_PHASE / 30
    live.n = STEP_FRAMES
    live.mode = 'spin'
    live.P = live.from + (live.to - live.from) * spin(REST_PHASE)
    live.nextAuto = t0 + LEAD
  } else {
    live.nextAuto = t0 + gap.value
  }

  resize()

  const ro =
    typeof ResizeObserver !== 'undefined'
      ? new ResizeObserver(() => {
          resize()
          draw(performance.now() / 1000)
        })
      : null
  ro?.observe(wrap)

  const setVisible = (vis: boolean) => {
    const now = performance.now() / 1000
    if (vis === live.visible) return
    if (!vis) live.hiddenAt = now
    else {
      const dt = now - live.hiddenAt
      live.t0 += dt
      live.fadeT0 += dt
      live.nextAuto += dt
      live.lastT = now
    }
    live.visible = vis
    if (vis) kick()
  }

  let inView = true
  const io =
    typeof IntersectionObserver !== 'undefined'
      ? new IntersectionObserver((ents) => {
          inView = ents.some((e) => e.isIntersecting)
          setVisible(inView && document.visibilityState === 'visible')
        })
      : null
  io?.observe(wrap)

  const onVis = () => setVisible(inView && document.visibilityState === 'visible')
  document.addEventListener('visibilitychange', onVis)

  let lost = false
  const onLost = (e: Event) => {
    e.preventDefault()
    lost = true
  }
  const onRestored = () => {
    if (!lost || force2D) return
    lost = false
    const c = canvasRef.value
    if (!c) return
    disposeGL(gls)
    gls = createGL(c, isTransparent)
    drawChecked = false
    texW = 0
    resize()
    kick()
  }
  canvas.addEventListener('webglcontextlost', onLost)
  canvas.addEventListener('webglcontextrestored', onRestored)

  const fonts = (document as unknown as { fonts?: FontFaceSet }).fonts
  const repaint = () => {
    if (disposed) return
    texW = 0
    resize()
    draw(performance.now() / 1000)
  }
  fonts?.addEventListener?.('loadingdone', repaint)

  draw(t0)
  kick()

  cleanupEngine = () => {
    disposed = true
    if (raf) cancelAnimationFrame(raf)
    ro?.disconnect()
    io?.disconnect()
    document.removeEventListener('visibilitychange', onVis)
    canvas.removeEventListener('webglcontextlost', onLost)
    canvas.removeEventListener('webglcontextrestored', onRestored)
    fonts?.removeEventListener?.('loadingdone', repaint)
    disposeGL(gls)
    gls = null
  }
}

watch(
  [list, () => props.background, () => props.glow, () => props.warp, () => props.font, N],
  () => {
    if (wrapRef.value && canvasRef.value) setupEngine()
  },
  { flush: 'post' },
)

watch(
  [() => props.seconds, () => props.autoplay, reduced],
  () => {
    if (props.seconds !== undefined) handles.draw()
    else handles.kick()
  },
  { flush: 'post' },
)

/* ---------------- Pausa al deslizar el mouse e interacción ---------------- */

function activarPausaHover() {
  if (!props.pauseOnHover || hovering.value) return
  hovering.value = true
  const now = performance.now() / 1000
  live.nextAuto = Infinity
  // Si estaba a mitad de giro automático, encajar suavemente al nodo más cercano para que el usuario pueda leer y elegir
  if (live.mode === 'spin') {
    const progress = spinN((now - live.t0) * 30, live.n)
    if (progress < 0.85) {
      const snapped = Math.round(live.P - DRIFT)
      live.to = snapped + DRIFT
      live.mode = 'spring'
      live.lastT = now
      const nextMod = mod(snapped, realCount.value)
      if (nextMod !== mod(lastIndex, realCount.value)) {
        lastIndex = nextMod
        emit('update:index', nextMod)
        if (!controlled.value) inner.value = nextMod
      }
      handles.kick()
    } else {
      live.P = live.to
      live.mode = 'rest'
      const settledMod = mod(Math.round(live.to - DRIFT), realCount.value)
      if (settledMod !== mod(lastIndex, realCount.value)) {
        lastIndex = settledMod
        emit('update:index', settledMod)
        if (!controlled.value) inner.value = settledMod
      }
      handles.draw()
    }
  }
}

function desactivarPausaHover() {
  if (!hovering.value) return
  hovering.value = false
  if (live.mode !== 'drag') {
    live.nextAuto = performance.now() / 1000 + Math.min(1.4, gap.value)
  }
  handles.kick()
}

let rectWrapCache: DOMRect | null = null

function refrescarRectWrap() {
  const wrap = wrapRef.value
  if (wrap) rectWrapCache = wrap.getBoundingClientRect()
}

function onPointerEnter() {
  refrescarRectWrap()
  activarPausaHover()
}

function onPointerLeave() {
  desactivarPausaHover()
}

function onPointerDown(e: PointerEvent) {
  if (props.seconds !== undefined || e.button > 0) return
  refrescarRectWrap()
  activarPausaHover()
  const target = e.currentTarget as HTMLDivElement | null
  target?.setPointerCapture?.(e.pointerId)
  live.mode = 'drag'
  live.dragX = e.clientX
  live.downX = e.clientX
  live.dragP = live.P
  live.v = 0
  live.moved = false
  live.lastT = performance.now() / 1000
  handles.kick()
}

function onPointerMove(e: PointerEvent) {
  const wrap = wrapRef.value
  if (!wrap) return
  const r = rectWrapCache ?? wrap.getBoundingClientRect()
  rectWrapCache = r
  if (r.width <= 0 || r.height <= 0) return
  const unitCss = Math.max(0.1, Math.min(r.width / 720, r.height / 440))
  const u = (e.clientX - r.left - r.width / 2) / unitCss
  hoveredZone.value = Math.abs(u) <= 168 ? 'center' : 'side'

  activarPausaHover()

  if (live.mode !== 'drag') return
  const now = performance.now() / 1000
  const P = live.dragP - (e.clientX - live.dragX) / (unitCss * 300)
  const dt = Math.max(1 / 240, now - live.lastT)
  live.v = 0.6 * live.v + 0.4 * ((P - live.P) / dt)
  live.P = P
  live.lastT = now
  if (Math.abs(e.clientX - live.downX) > 5) live.moved = true
  const dragMod = mod(Math.round(live.P - DRIFT), realCount.value)
  if (dragMod !== mod(lastIndex, realCount.value)) {
    lastIndex = dragMod
    emit('update:index', dragMod)
    if (!controlled.value) inner.value = dragMod
  }
  handles.draw()
}

function onPointerUp(e: PointerEvent) {
  if (live.mode !== 'drag') return
  const now = performance.now() / 1000
  live.nextAuto = hovering.value && props.pauseOnHover ? Infinity : now + gap.value
  if (!live.moved) {
    live.mode = 'rest'
    const wrap = wrapRef.value
    if (!wrap) return
    const r = wrap.getBoundingClientRect()
    const unitCss = Math.max(0.1, Math.min(r.width / 720, r.height / 440))
    const u = (e.clientX - r.left - r.width / 2) / unitCss
    if (u > 168) request(lastIndex + 1)
    else if (u < -168) request(lastIndex - 1)
    else {
      const idx = mod(current.value, realCount.value)
      const src = props.cards && props.cards.length ? props.cards : WARP_CAROUSEL_CARDS
      const card = src[idx]
      if (card) emit('select', card)
    }
    return
  }
  if (now - live.lastT > 0.08) live.v = 0
  const snapped = Math.round(live.P + live.v * 0.16 - DRIFT)
  live.to = snapped + DRIFT
  live.mode = 'spring'
  live.lastT = now
  const nextMod = mod(snapped, realCount.value)
  if (nextMod !== mod(lastIndex, realCount.value)) {
    lastIndex = nextMod
    emit('update:index', nextMod)
    if (!controlled.value) inner.value = nextMod
  }
  handles.kick()
}

function onKeyDown(e: KeyboardEvent) {
  if (e.key === 'ArrowRight') {
    e.preventDefault()
    request(lastIndex + 1)
    return
  }
  if (e.key === 'ArrowLeft') {
    e.preventDefault()
    request(lastIndex - 1)
    return
  }
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault()
    const idx = mod(current.value, realCount.value)
    const src = props.cards && props.cards.length ? props.cards : WARP_CAROUSEL_CARDS
    const card = src[idx]
    if (card) emit('select', card)
  }
}

const front = computed(() => list.value[mod(current.value, N.value)])
const anuncioVivo = computed(() => {
  const f = front.value
  if (!f) return ''
  return `${f.title.replace(/\n/g, ' ')}: ${f.value}${f.unit || ''}. ${f.description || f.footer || ''}`
})

onMounted(() => {
  if (typeof window !== 'undefined' && window.matchMedia) {
    mqReduced = window.matchMedia('(prefers-reduced-motion: reduce)')
    onMqChange = () => {
      reduced.value = Boolean(mqReduced?.matches)
    }
    onMqChange()
    mqReduced.addEventListener?.('change', onMqChange)
  }
  setupEngine()
})

onBeforeUnmount(() => {
  cleanupEngine?.()
  cleanupEngine = null
  if (mqReduced && onMqChange) {
    mqReduced.removeEventListener?.('change', onMqChange)
  }
})
</script>

<template>
  <div
    ref="wrapRef"
    role="region"
    aria-roledescription="carousel"
    :aria-label="ariaLabel"
    tabindex="0"
    class="relative h-full min-h-[420px] w-full aspect-[5/4] overflow-hidden select-none outline-none focus-visible:ring-2 focus-visible:ring-[#A3E635]"
    :class="cursorClase"
    :style="{ background: background === 'transparent' ? 'transparent' : background, touchAction: 'pan-y' }"
    @pointerenter="onPointerEnter"
    @pointerleave="onPointerLeave"
    @pointerdown="onPointerDown"
    @pointermove="onPointerMove"
    @pointerup="onPointerUp"
    @pointercancel="onPointerUp"
    @keydown="onKeyDown"
  >
    <canvas
      :key="canvasKey"
      ref="canvasRef"
      aria-hidden="true"
      class="absolute inset-0 block h-full w-full"
    />
    <div
      aria-live="polite"
      class="sr-only"
    >
      {{ anuncioVivo }}
    </div>
  </div>
</template>
