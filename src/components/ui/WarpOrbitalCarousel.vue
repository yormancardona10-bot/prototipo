<script setup lang="ts">
import {
  computed,
  onMounted,
  onUnmounted,
  ref,
  watch,
  nextTick,
} from 'vue'

export interface WarpCardOrbital {
  title: string
  value: string | number
  unit?: string
  footer?: string
  route?: string
  cta?: string
  accent?: string
  glow?: string
  detail?: 'slider' | 'ring' | 'wave' | 'cross'
  labels?: string[]
  mesh?: string[]
}

const props = withDefaults(
  defineProps<{
  cards: WarpCardOrbital[]
  modelValue?: number
}>(),
  { modelValue: 0 },
)

const emit = defineEmits<{
  'update:modelValue': [value: number]
  select: [card: WarpCardOrbital]
}>()

const indiceActivo = ref(props.modelValue)
const contenedorRef = ref<HTMLDivElement | null>(null)
const canvasRef = ref<HTMLCanvasElement | null>(null)

/* ============================================================================
   CONSTANTES DEL ORBITADO
   ============================================================================ */

const TARJETA_ANCHO = 420
const TARJETA_ALTO = 600
const RADIO_ORBITA = 2.0
const ESCALA_BASE = 0.58
const CAMARA_Y = 0.8
const CAMARA_Z = 6.5
const FOV = (50 * Math.PI) / 180
const CERCA = 0.5
const LEJOS = 30
const ALFA_HALO = 0.45
const VELOCIDAD_AUTOPLAY = 0.10 // radianes por segundo

const tarjetas = computed(() => props.cards)
const paso = computed(() => (tarjetas.value.length > 0 ? (2 * Math.PI) / tarjetas.value.length : 0))

const dpr = ref(Math.min(typeof window !== 'undefined' ? window.devicePixelRatio ?? 1 : 1, 1.5))

/* ============================================================================
   WEBGL
   ============================================================================ */

const modoWebgl = ref(false)

let gl: WebGL2RenderingContext | null = null
let programa: WebGLProgram | null = null
let ubicaciones: {
  matriz: WebGLUniformLocation
  textura: WebGLUniformLocation
  tipo: WebGLUniformLocation
  teinte: WebGLUniformLocation
  alfa: WebGLUniformLocation
  aberracion: WebGLUniformLocation
  tiempo: WebGLUniformLocation
} | null = null
let bufferPosicion: WebGLBuffer | null = null
let bufferCoord: WebGLBuffer | null = null
let locPosicion = -1
let locCoord = -1
let texturaBlanca: WebGLTexture | null = null
let texturas: WebGLTexture[] = []
let lienzosTarjeta: HTMLCanvasElement[] = []
let frameId = 0
let ultimoTiempo = 0

const VERTEX_SHADER = `#version 300 es
in vec2 a_posicion;
in vec2 a_coord;
uniform mat4 u_matriz;
out vec2 v_uv;
void main() {
  gl_Position = u_matriz * vec4(a_posicion, 0.0, 1.0);
  v_uv = a_coord;
}
`

const FRAGMENT_SHADER = `#version 300 es
precision highp float;
uniform sampler2D u_carta;
uniform int u_tipo;           // 0: tarjeta, 1: halo de luz
uniform vec4 u_teinte;
uniform float u_alfa;
uniform float u_aberracion;
uniform float u_tiempo;
in vec2 v_uv;
out vec4 fragColor;
void main() {
  vec2 centro = v_uv - 0.5;
  float d2 = dot(centro, centro);
  vec2 uv = v_uv * (1.0 + 0.05 * d2); // lente gran angular: distorsión de barril suave
  if (u_tipo == 1) {
    // Halo: alfa máxima 0.45 en el borde de la tarjeta, desvanece hacia fuera.
    float dBorde = max(abs(centro.x), abs(centro.y)) - 0.5;
    float halo = dBorde > 0.0 ? 1.0 - smoothstep(0.0, 0.55, dBorde) : 0.0;
    halo *= 0.85 + 0.15 * sin(u_tiempo * 2.4);
    float a = clamp(halo * u_alfa, 0.0, ALFA_HALO);
    if (a <= 0.0) discard;
    vec3 color = u_teinte.rgb * (0.55 + 0.45 * cos(d2 * 6.0));
    fragColor = vec4(color * a, a); // alfa premultiplicada
    return;
  }
  // Aberración cromática lateral: canales R y B desplazados en direcciones opuestas.
  vec2 aber = u_aberracion * centro * 0.014;
  vec4 tex;
  tex.r = texture(u_carta, uv + aber).r;
  tex.g = texture(u_carta, uv).g;
  tex.b = texture(u_carta, uv - aber).b;
  tex.a = texture(u_carta, uv).a;
  float a = tex.a * u_alfa;
  if (a <= 0.0) discard; // transparencia total fuera de la tarjeta: se ve el fondo
  vec3 color = tex.rgb * u_teinte.rgb;
  color *= 0.92 + 0.08 * cos(uv.y * 3.1415926);
  fragColor = vec4(color * a, a); // alfa premultiplicada
}
`

function identidad(): Float32Array {
  return new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1])
}

function multiplicar(a: Float32Array, b: Float32Array): Float32Array {
  const out = new Float32Array(16)
  for (let i = 0; i < 4; i++) {
    for (let j = 0; j < 4; j++) {
      out[i * 4 + j] =
        a[i * 4] * b[j] +
        a[i * 4 + 1] * b[4 + j] +
        a[i * 4 + 2] * b[8 + j] +
        a[i * 4 + 3] * b[12 + j]
    }
  }
  return out
}

function translacion(x: number, y: number, z: number): Float32Array {
  const m = identidad()
  m[12] = x
  m[13] = y
  m[14] = z
  return m
}

function rotacionY(angulo: number): Float32Array {
  const m = identidad()
  const c = Math.cos(angulo)
  const s = Math.sin(angulo)
  m[0] = c
  m[2] = s
  m[8] = -s
  m[10] = c
  return m
}

function escala3(x: number, y: number, z: number): Float32Array {
  const m = identidad()
  m[0] = x
  m[5] = y
  m[10] = z
  return m
}

function perspectiva(fov: number, aspect: number, cerca: number, lejos: number): Float32Array {
  const m = new Float32Array(16)
  const f = 1.0 / Math.tan(fov / 2)
  m[0] = f / aspect
  m[5] = f
  m[10] = (lejos + cerca) / (cerca - lejos)
  m[11] = (2 * lejos * cerca) / (cerca - lejos)
  m[14] = -1
  return m
}

function mirar(
  ojo: [number, number, number],
  objetivo: [number, number, number],
  arriba: [number, number, number],
): Float32Array {
  const zx = ojo[0] - objetivo[0]
  const zy = ojo[1] - objetivo[1]
  const zz = ojo[2] - objetivo[2]
  const largoZ = Math.hypot(zx, zy, zz) || 1
  const ax = arriba[1] * zz - arriba[2] * zy
  const ay = arriba[2] * zx - arriba[0] * zz
  const az = arriba[0] * zy - arriba[1] * zx
  const largoA = Math.hypot(ax, ay, az) || 1
  const yx = zy * ax / largoA - zz * ay / largoA
  const yy = zz * ax / largoA - zx * az / largoA
  const yz = zx * ay / largoA - zy * ax / largoA
  const m = new Float32Array(16)
  m[0] = ax / largoA
  m[1] = ay / largoA
  m[2] = az / largoA
  m[3] = -(ax / largoA * ojo[0] + ay / largoA * ojo[1] + az / largoA * ojo[2])
  m[4] = yx
  m[5] = yy
  m[6] = yz
  m[7] = -(yx * ojo[0] + yy * ojo[1] + yz * ojo[2])
  m[8] = zx / largoZ
  m[9] = zy / largoZ
  m[10] = zz / largoZ
  m[11] = -(zx / largoZ * ojo[0] + zy / largoZ * ojo[1] + zz / largoZ * ojo[2])
  m[12] = 0
  m[13] = 0
  m[14] = 0
  m[15] = 1
  return m
}

function compilarShader(tipo: number, fuente: string): WebGLShader | null {
  if (!gl) return null
  const shader = gl.createShader(tipo)
  if (!shader) return null
  gl.shaderSource(shader, fuente)
  gl.compileShader(shader)
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    console.warn(gl.getShaderInfoLog(shader))
    gl.deleteShader(shader)
    return null
  }
  return shader
}

function crearPrograma(): WebGLProgram | null {
  if (!gl) return null
  const vert = compilarShader(gl.VERTEX_SHADER, VERTEX_SHADER)
  const frag = compilarShader(gl.FRAGMENT_SHADER, FRAGMENT_SHADER)
  if (!vert || !frag) return null
  const prog = gl.createProgram()
  if (!prog) return null
  gl.attachShader(prog, vert)
  gl.attachShader(prog, frag)
  gl.linkProgram(prog)
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    console.warn(gl.getProgramInfoLog(prog))
    gl.deleteProgram(prog)
    return null
  }
  return prog
}

function hexRgb(hex: string): [number, number, number] {
  const h = hex.replace('#', '')
  const valor = parseInt(h, 16)
  return [(valor >> 16) & 255, (valor >> 8) & 255, valor & 255]
}

function bspline(t: number, p0: number, p1: number, p2: number, p3: number): number {
  return (
    (-t * t * t + 3 * t * t - 3 * t + 1) * p0 +
    (3 * t * t * t - 6 * t * t + 4) * p1 +
    (-3 * t * t * t + 3 * t * t + 3 * t + 1) * p2 +
    t * t * t * p3
  ) / 6
}

function modulo(valor: number, divisor: number): number {
  return ((valor % divisor) + divisor) % divisor
}

function envolverAngulo(angulo: number): number {
  return ((angulo + Math.PI) % (2 * Math.PI)) - Math.PI
}

/* ============================================================================
   TARJETAS EN CANVAS 2D (gradientes B-spline)
   ============================================================================ */

function crearLienzoCarta(carta: WarpCardOrbital, g: number): HTMLCanvasElement {
  const lienzo = document.createElement('canvas')
  lienzo.width = TARJETA_ANCHO * g
  lienzo.height = TARJETA_ALTO * g
  const ctx = lienzo.getContext('2d')
  if (!ctx) return lienzo
  ctx.scale(g, g)
  dibujarCarta2D(ctx, TARJETA_ANCHO, TARJETA_ALTO, carta)
  return lienzo
}

function dibujarCarta2D(
  ctx: CanvasRenderingContext2D,
  ancho: number,
  alto: number,
  carta: WarpCardOrbital,
): void {
  const accent = hexRgb(carta.accent ?? '#22C55E')
  const glow = hexRgb(carta.glow ?? '#2DD4BF')

  // Fondo abisal (transparente sobre el orbe).
  ctx.fillStyle = '#040906'
  ctx.fillRect(0, 0, ancho, alto)

  // Gradiente B-spline horizontal sobre los colores de la tarjeta.
  const controles = [
    { r: 4, g: 9, b: 6, a: 0.22 },
    { r: accent[0] * 0.5, g: accent[1] * 0.5, b: accent[2] * 0.5, a: 0.48 },
    { r: glow[0] * 0.42, g: glow[1] * 0.42, b: glow[2] * 0.42, a: 0.52 },
    { r: accent[0] * 0.5, g: accent[1] * 0.5, b: accent[2] * 0.5, a: 0.48 },
    { r: 4, g: 9, b: 6, a: 0.22 },
  ]
  const fila = document.createElement('canvas')
  fila.width = ancho
  fila.height = 1
  const fc = fila.getContext('2d')!
  const datos = fc.createImageData(ancho, 1)
  for (let x = 0; x < ancho; x++) {
    const tx = (x / ancho) * 3
    const indice = Math.min(Math.floor(tx), 2)
    const fraccion = tx - indice
    const obtener = (j: number) => controles[Math.max(0, Math.min(4, j))]
    const c0 = obtener(indice)
    const c1 = obtener(indice + 1)
    const c2 = obtener(indice + 2)
    const c3 = obtener(indice + 3)
    const k = x * 4
    datos[k] = bspline(fraccion, c0.r, c1.r, c2.r, c3.r)
    datos[k + 1] = bspline(fraccion, c0.g, c1.g, c2.g, c3.g)
    datos[k + 2] = bspline(fraccion, c0.b, c1.b, c2.b, c3.b)
    datos[k + 3] = bspline(fraccion, c0.a, c1.a, c2.a, c3.a) * 255
  }
  fc.putImageData(datos, 0, 0)

  ctx.globalAlpha = 0.55
  ctx.drawImage(fila, 0, 0, ancho, alto)
  ctx.globalAlpha = 1

  // Vignete inferior.
  const vignete = ctx.createLinearGradient(0, alto * 0.5, 0, alto)
  vignete.addColorStop(0, 'rgba(4, 9, 6, 0)')
  vignete.addColorStop(1, 'rgba(4, 9, 6, 0.7)')
  ctx.fillStyle = vignete
  ctx.fillRect(0, 0, ancho, alto)

  // Malla puntual sutil (detalle técnico).
  if (carta.mesh && carta.mesh.length > 0) {
    ctx.fillStyle = 'rgba(45, 212, 191, 0.10)'
    for (let y = 44; y < alto - 64; y += 28) {
      for (let x = 40; x < ancho - 40; x += 28) {
        ctx.beginPath()
        ctx.arc(x, y, 1.2, 0, Math.PI * 2)
        ctx.fill()
      }
    }
  }

  // Etiquetas superiores (esquina derecha).
  if (carta.labels && carta.labels.length > 0) {
    ctx.font = '700 10px ui-monospace, monospace'
    ctx.textAlign = 'right'
    ctx.textBaseline = 'top'
    let yy = 20
    for (const etiqueta of carta.labels) {
      ctx.fillStyle = `rgba(${glow.join(', ')}, 0.8)`
      ctx.fillText(etiqueta.toUpperCase(), ancho - 26, yy)
      yy += 16
    }
  }

  // Título.
  ctx.font = '700 23px ui-sans-serif, system-ui, -apple-system, sans-serif'
  ctx.textAlign = 'left'
  ctx.textBaseline = 'top'
  ctx.shadowColor = `rgba(${glow.join(', ')}, 0.45)`
  ctx.shadowBlur = 10
  ctx.fillStyle = '#f5fff9'
  ctx.fillText(carta.title, 30, 52)
  ctx.shadowColor = 'transparent'
  ctx.shadowBlur = 0

  // Valor + unidad (centro).
  ctx.fontVariantNumeric = 'tabular-nums'
  ctx.font = '700 72px ui-monospace, monospace'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = '#f5fff9'
  ctx.fillText(String(carta.value), ancho / 2, alto * 0.44)
  if (carta.unit) {
    ctx.fontVariantNumeric = 'tabular-nums'
    ctx.font = '700 14px ui-sans-serif, system-ui, -apple-system, sans-serif'
    ctx.fillStyle = `rgba(${accent.join(', ')}, 0.85)`
    ctx.fillText(String(carta.unit).toUpperCase(), ancho / 2, alto * 0.535)
  }

  // Pie de tarjeta.
  if (carta.footer) {
    ctx.font = '12px ui-sans-serif, system-ui, -apple-system, sans-serif'
    ctx.fillStyle = 'rgba(150, 170, 160, 0.6)'
    ctx.fillText(carta.footer, ancho / 2, alto - 62)
  }

  // Detalle procedimental según el tipo de tarjeta.
  const detalleColor = `rgba(${accent.join(', ')}, 0.5)`
  ctx.strokeStyle = detalleColor
  ctx.fillStyle = detalleColor
  ctx.lineWidth = 2
  ctx.lineCap = 'round'
  const cx = ancho / 2 + 94
  const cy = alto * 0.46
  const escala = 0.85
  if (carta.detail === 'slider') {
    ctx.beginPath()
    ctx.moveTo(cx - 34 * escala, cy)
    ctx.lineTo(cx + 34 * escala, cy)
    ctx.stroke()
    ctx.beginPath()
    ctx.arc(cx - 8 * escala, cy, 6 * escala, 0, Math.PI * 2)
    ctx.fill()
  } else if (carta.detail === 'ring') {
    ctx.beginPath()
    ctx.arc(cx, cy, 14 * escala, 0, Math.PI * 2)
    ctx.stroke()
    ctx.beginPath()
    ctx.arc(cx, cy, 26 * escala, 0, Math.PI * 2)
    ctx.stroke()
    ctx.beginPath()
    ctx.arc(cx, cy, 4 * escala, 0, Math.PI * 2)
    ctx.fill()
  } else if (carta.detail === 'wave') {
    ctx.beginPath()
    for (let x = cx - 40 * escala; x <= cx + 40 * escala; x += 4) {
      const y = cy + Math.sin((x - cx) / 12) * 9 * escala
      if (x === cx - 40 * escala) ctx.moveTo(x, y)
      else ctx.lineTo(x, y)
    }
    ctx.stroke()
  } else if (carta.detail === 'cross') {
    ctx.beginPath()
    ctx.moveTo(cx - 26 * escala, cy - 26 * escala)
    ctx.lineTo(cx + 26 * escala, cy + 26 * escala)
    ctx.moveTo(cx + 26 * escala, cy - 26 * escala)
    ctx.lineTo(cx - 26 * escala, cy + 26 * escala)
    ctx.stroke()
    ctx.beginPath()
    ctx.arc(cx, cy, 4 * escala, 0, Math.PI * 2)
    ctx.fill()
  }

  // Píldora HUD con el CTA (esquina inferior derecha de cada tarjeta).
  if (carta.cta) {
    ctx.font = '700 12px ui-sans-serif, system-ui, -apple-system, sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    const avance = ctx.measureText(carta.cta)
    const anchoP = avance.width + 24
    const altoP = 26
    const px = ancho - anchoP - 24
    const py = alto - 42
    ctx.fillStyle = `rgba(${accent.join(', ')}, 0.94)`
    ctx.beginPath()
    ctx.roundRect(px, py, anchoP, altoP, 10)
    ctx.fill()
    ctx.fillStyle = '#040906'
    ctx.fillText(carta.cta, px + anchoP / 2, py + altoP / 2)
  }
}

/* ============================================================================
   RECURSOS WEBGL POR TARJETA
   ============================================================================ */

function crearRecursosTarjetas(): void {
  if (gl) {
    for (const textura of texturas) gl.deleteTexture(textura)
    texturas = []
    if (texturaBlanca) {
      gl.deleteTexture(texturaBlanca)
      texturaBlanca = null
    }
  }
  lienzosTarjeta = []
  const g = dpr.value
  for (let i = 0; i < tarjetas.value.length; i++) {
    lienzosTarjeta[i] = crearLienzoCarta(tarjetas.value[i], g)
    if (gl && modoWebgl.value) {
      const textura = gl.createTexture()
      if (!textura) continue
      gl.bindTexture(gl.TEXTURE_2D, textura)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, lienzosTarjeta[i])
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
      texturas.push(textura)
    }
  }
  if (gl && modoWebgl.value) {
    texturaBlanca = gl.createTexture()
    if (texturaBlanca) {
      gl.bindTexture(gl.TEXTURE_2D, texturaBlanca)
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.RGBA,
        1,
        1,
        0,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        new Uint8Array([255, 255, 255, 255]),
      )
    }
  }
}

/* ============================================================================
   ESTADO DEL ORBITADO (física de resorte + autoplay)
   ============================================================================ */

let anguloBase = 0
let anguloObjetivo = 0
let velocidadAngular = 0
let arrastrando = false
let punteroXInicio = 0
let anguloArrastreInicio = 0
let autoplayPausado = false
let loopPausado = false

interface CartaRender {
  indice: number
  angulo: number
  x: number
  y: number
  z: number
  escala: number
  pantallaX: number
  pantallaY: number
  radioPantalla: number
}
const cartasRender: CartaRender[] = []

function proyectarPantalla(
  mvp: Float32Array,
  x: number,
  y: number,
  z: number,
  ancho: number,
  alto: number,
): { x: number; y: number } | null {
  const c = mvp
  const wx = c[0] * x + c[4] * y + c[8] * z + c[12]
  const wy = c[1] * x + c[5] * y + c[9] * z + c[13]
  const ww = c[3] * x + c[7] * y + c[11] * z + c[15]
  if (Math.abs(ww) < 1e-6) return null
  const nx = wx / ww
  const ny = wy / ww
  return { x: (nx + 1) * 0.5 * ancho, y: (1 - (ny + 1) * 0.5) * alto }
}

function calcularCartas(vistaProyeccion: Float32Array, anchoCss: number, altoCss: number): void {
  const total = tarjetas.value.length
  cartasRender.length = 0
  const pasoActual = paso.value
  for (let i = 0; i < total; i++) {
    const angulo = anguloBase + i * pasoActual
    const c = Math.cos(angulo)
    const s = Math.sin(angulo)
    const escalaCarta = ESCALA_BASE * (0.5 + 0.5 * c)
    cartasRender.push({
      indice: i,
      angulo,
      x: RADIO_ORBITA * s,
      y: 0,
      z: RADIO_ORBITA * c,
      escala: escalaCarta,
      pantallaX: 0,
      pantallaY: 0,
      radioPantalla: 0,
    })
  }
  // Pintor: de atrás hacia delante (cos menor = más alejado).
  cartasRender.sort((a, b) => Math.cos(a.angulo) - Math.cos(b.angulo))
  for (const carta of cartasRender) {
    const modelo = multiplicar(
      multiplicar(translacion(carta.x, carta.y, carta.z), rotacionY(-carta.angulo)),
      escala3(carta.escala * (TARJETA_ANCHO / TARJETA_ALTO), carta.escala, 1),
    )
    const mvp = multiplicar(vistaProyeccion, modelo)
    const centro = proyectarPantalla(mvp, 0, 0, 0, anchoCss, altoCss)
    const tope = proyectarPantalla(mvp, 0, carta.escala, 0, anchoCss, altoCss)
    if (centro && tope) {
      carta.pantallaX = centro.x
      carta.pantallaY = centro.y
      carta.radioPantalla = Math.hypot(tope.x - centro.x, tope.y - centro.y) * 1.25
    }
  }
}

function indiceMasCercanoFrente(): number {
  let mejorIndice = 0
  let mejorDistancia = Infinity
  for (const carta of cartasRender) {
    const distancia = Math.abs(envueltoAngulo(carta.angulo))
    if (distancia < mejorDistancia) {
      mejorDistancia = distancia
      mejorIndice = carta.indice
    }
  }
  return mejorIndice
}

/* ============================================================================
   FALLBACK CANVAS 2D (cuando WebGL2 no está disponible)
   ============================================================================ */

function dibujarFallback2D(): void {
  const canvas = canvasRef.value
  const ctx = canvas?.getContext('2d')
  if (!canvas || !ctx) return
  const g = dpr.value
  ctx.clearRect(0, 0, canvas.width, canvas.height)
  const total = tarjetas.value.length
  if (total === 0 || lienzosTarjeta.length === 0) return
  const cx = canvas.width / 2
  const cy = canvas.height / 2 + 20 * g
  const orden = cartasRender.slice().sort((a, b) => Math.cos(a.angulo) - Math.cos(b.angulo))
  for (const carta of orden) {
    const escalado = Math.max(0.3, 0.5 + 0.5 * Math.cos(carta.angulo))
    const anchoC = TARJETA_ANCHO * g * escalado
    const altoC = TARJETA_ALTO * g * escalado
    const alfa = Math.max(0.4, Math.cos(carta.angulo))
    ctx.save()
    ctx.globalAlpha = alfa
    ctx.drawImage(
      lienzosTarjeta[carta.indice],
      sx(carta) - anchoC / 2,
      cy - altoC / 2,
      anchoC,
      altoC,
    )
    ctx.restore()
  }

  function sx(carta: CartaRender): number {
    return cx + Math.sin(carta.angulo) * 250 * g
  }
}

/* ============================================================================
   INICIALIZACIÓN Y BUCLE DE RENDERIZADO
   ============================================================================ */

const enRedimensionar = () => {
  redimensionar()
}

const onVisibilidadCambio = () => {
  loopPausado = document.hidden
}

function iniciarWebGL(): void {
  const contenedor = contenedorRef.value
  const canvas = canvasRef.value
  if (!contenedor || !canvas) return

  let contexto: WebGL2RenderingContext | null = null
  try {
    contexto = canvas.getContext('webgl2', {
      antialias: false,
      alpha: true,
      premultipliedAlpha: true,
    })
  } catch {
    contexto = null
  }

  if (!contexto) {
    modoWebgl.value = false
    crearRecursosTarjetas()
    redimensionar()
    return
  }

  gl = contexto
  modoWebgl.value = true

  programa = crearPrograma()
  if (!programa) {
    modoWebgl.value = false
    crearRecursosTarjetas()
    redimensionar()
    return
  }

  gl.useProgram(programa)
  ubicaciones = {
    matriz: gl.getUniformLocation(programa, 'u_matriz')!,
    textura: gl.getUniformLocation(programa, 'u_carta')!,
    tipo: gl.getUniformLocation(programa, 'u_tipo')!,
    teinte: gl.getUniformLocation(programa, 'u_teinte')!,
    alfa: gl.getUniformLocation(programa, 'u_alfa')!,
    aberracion: gl.getUniformLocation(programa, 'u_aberracion')!,
    tiempo: gl.getUniformLocation(programa, 'u_tiempo')!,
  }
  locPosicion = gl.getAttribLocation(programa, 'a_posicion')
  locCoord = gl.getAttribLocation(programa, 'a_coord')
  if (locPosicion < 0 || locCoord < 0) {
    modoWebgl.value = false
    crearRecursosTarjetas()
    redimensionar()
    return
  }

  bufferPosicion = gl.createBuffer()
  bufferCoord = gl.createBuffer()
  const posiciones = new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1])
  const coords = new Float32Array([0, 1, 1, 1, 0, 0, 1, 0])
  gl.bindBuffer(gl.ARRAY_BUFFER, bufferPosicion)
  gl.bufferData(gl.ARRAY_BUFFER, posiciones, gl.STATIC_DRAW)
  gl.bindBuffer(gl.ARRAY_BUFFER, bufferCoord)
  gl.bufferData(gl.ARRAY_BUFFER, coords, gl.STATIC_DRAW)

  gl.enable(gl.BLEND)
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA) // alfa premultiplicada
  gl.disable(gl.DEPTH_TEST)
  gl.depthMask(false)
  gl.clearColor(0, 0, 0, 0)

  crearRecursosTarjetas()
  redimensionar()
  bucle(performance.now())
}

function redimensionar(): void {
  const contenedor = contenedorRef.value
  const canvas = canvasRef.value
  if (!contenedor || !canvas) return
  const g = dpr.value
  canvas.width = Math.floor(contenedor.clientWidth * g)
  canvas.height = Math.floor(contenedor.clientHeight * g)
  if (modoWebgl.value && gl) {
    gl.viewport(0, 0, canvas.width, canvas.height)
  } else {
    dibujarFallback2D()
  }
}

function bucle(tiempo: number): void {
  frameId = requestAnimationFrame(bucle)
  if (loopPausado) {
    ultimoTiempo = tiempo
    return
  }
  const previo = ultimoTiempo || tiempo
  ultimoTiempo = tiempo
  let dt = (tiempo - previo) / 1000
  if (dt > 0.05) dt = 0.05
  if (dt < 0) dt = 0

  const total = tarjetas.value.length
  if (total === 0) return

  if (!arrastrando && !autoplayPausado) {
    anguloObjetivo += VELOCIDAD_AUTOPLAY * dt
  }

  const delta = envolverAngulo(anguloObjetivo - anguloBase)
  velocidadAngular += delta * 0.22
  velocidadAngular *= 0.88
  anguloBase += velocidadAngular

  const contenedor = contenedorRef.value
  const canvas = canvasRef.value
  if (!contenedor || !canvas) return
  if (!modoWebgl.value) {
    dibujarFallback2D()
    return
  }
  if (!gl || !programa || !ubicaciones) return
  const anchoCss = contenedor.clientWidth
  const altoCss = contenedor.clientHeight
  if (anchoCss <= 0 || altoCss <= 0) return
  const g = dpr.value
  const anchoDibujo = Math.floor(anchoCss * g)
  const altoDibujo = Math.floor(altoCss * g)
  if (gl.drawingBufferWidth !== anchoDibujo || gl.drawingBufferHeight !== altoDibujo) {
    gl.viewport(0, 0, anchoDibujo, altoDibujo)
  }

  const vista = mirar([0, CAMARA_Y, CAMARA_Z], [0, 0.2, 0], [0, 1, 0])
  const proyecto = perspectiva(FOV, anchoCss / altoCss, CERCA, LEJOS)
  const vistaProyeccion = multiplicar(proyecto, vista)
  calcularCartas(vistaProyeccion, anchoCss, altoCss)

  gl.clearColor(0, 0, 0, 0)
  gl.clear(gl.COLOR_BUFFER_BIT)

  gl.useProgram(programa)
  const u = ubicaciones
  gl.bindBuffer(gl.ARRAY_BUFFER, bufferPosicion!)
  gl.enableVertexAttribArray(locPosicion)
  gl.vertexAttribPointer(locPosicion, 2, gl.FLOAT, false, 0, 0)
  gl.bindBuffer(gl.ARRAY_BUFFER, bufferCoord!)
  gl.enableVertexAttribArray(locCoord)
  gl.vertexAttribPointer(locCoord, 2, gl.FLOAT, false, 0, 0)
  gl.activeTexture(gl.TEXTURE0)
  gl.uniform1f(u.tiempo, tiempo * 0.001)

  for (const carta of cartasRender) {
    const s = carta.escala
    const modelo = multiplicar(
      multiplicar(translacion(carta.x, carta.y, carta.z), rotacionY(-carta.angulo)),
      escala3(s * (TARJETA_ANCHO / TARJETA_ALTO), s, 1),
    )
    const mvp = multiplicar(vistaProyeccion, modelo)

    // Halo de luz detrás de la tarjeta (alfa 0.45).
    gl.bindTexture(gl.TEXTURE_2D, texturaBlanca!)
    gl.uniform1i(u.tipo, 1)
    const colorHalo = hexRgb(tarjetas.value[carta.indice].accent ?? '#22C55E')
    gl.uniform4f(u.teinte, colorHalo[0] / 255, colorHalo[1] / 255, colorHalo[2] / 255, 1)
    gl.uniform1f(u.alfa, ALFA_HALO)
    gl.uniform1f(u.aberracion, 0)
    gl.uniformMatrix4fv(u.matriz, false, mvp)
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)

    // Tarjeta con lente gran angular y aberración cromática.
    gl.bindTexture(gl.TEXTURE_2D, texturas[carta.indice])
    gl.uniform1i(u.tipo, 0)
    gl.uniform4f(u.teinte, 1, 1, 1, 1)
    gl.uniform1f(u.alfa, 1)
    gl.uniform1f(u.aberracion, 0.7)
    gl.uniformMatrix4fv(u.matriz, false, mvp)
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
  }

  const activo = indiceMasCercanoFrente()
  if (activo !== indiceActivo.value) {
    indiceActivo.value = activo
    emit('update:modelValue', activo)
  }
}

/* ============================================================================
   INTERACCIÓN
   ============================================================================ */

function onPuntoAbajo(evento: PointerEvent): void {
  if (tarjetas.value.length === 0) return
  const contenedor = contenedorRef.value
  if (!contenedor) return
  try {
    contenedor.setPointerCapture(evento.pointerId)
  } catch {
    // El navegador no permite capturar el puntero; se ignora.
  }
  arrastrando = true
  autoplayPausado = true
  punteroXInicio = evento.clientX
  anguloArrastreInicio = anguloBase
}

function onPuntoMover(evento: PointerEvent): void {
  if (!arrastrando) return
  const dx = evento.clientX - punteroXInicio
  anguloObjetivo = anguloArrastreInicio + dx * 0.003
}

function onPuntoArriba(evento: PointerEvent): void {
  if (!arrastrando) return
  arrastrando = false
  const contenedor = contenedorRef.value
  try {
    contenedor?.releasePointerCapture(evento.pointerId)
  } catch {
    // Ignorar si el puntero ya no está capturado.
  }
  const contenedorRect = contenedor?.getBoundingClientRect()
  const dxTotal = Math.abs(evento.clientX - punteroXInicio)
  if (
    dxTotal < 8 &&
    modoWebgl.value &&
    contenedorRect &&
    cartasRender.length > 0
  ) {
    const mx = evento.clientX - contenedorRect.left
    const my = evento.clientY - contenedorRect.top
    let golpe: number | null = null
    let mejorDistancia = Infinity
    for (const carta of cartasRender) {
      const distancia = Math.hypot(mx - carta.pantallaX, my - carta.pantallaY)
      if (distancia < carta.radioPantalla && distancia < mejorDistancia) {
        mejorDistancia = distancia
        golpe = carta.indice
      }
    }
    if (golpe !== null) {
      if (golpe === indiceActivo.value) {
        const carta = tarjetas.value[golpe]
        if (carta) emit('select', carta)
      } else {
        indiceActivo.value = golpe
      }
    }
  }
}

function onPuntoEntra(): void {
  autoplayPausado = true
}

function onPuntoSale(): void {
  autoplayPausado = false
}

function onTeclado(evento: KeyboardEvent): void {
  const total = tarjetas.value.length
  if (total === 0) return
  if (evento.key === 'Enter') {
    evento.preventDefault()
    const carta = tarjetas.value[indiceActivo.value]
    if (carta) emit('select', carta)
    return
  }
  if (evento.key === 'ArrowLeft') {
    evento.preventDefault()
    indiceActivo.value = modulo(indiceActivo.value - 1, total)
    return
  }
  if (evento.key === 'ArrowRight') {
    evento.preventDefault()
    indiceActivo.value = modulo(indiceActivo.value + 1, total)
    return
  }
}

/* ============================================================================
   CICLO DE VIDA
   ============================================================================ */

onMounted(() => {
  nextTick(() => {
    iniciarWebGL()
    const contenedor = contenedorRef.value
    if (contenedor) {
      observadorInterseccion = new IntersectionObserver((entradas) => {
        loopPausado = !entradas[0]?.isIntersecting
      })
      observadorInterseccion.observe(contenedor)
    }
    document.addEventListener('visibilitychange', onVisibilidadCambio)
    window.addEventListener('resize', enRedimensionar)
  })
})

let observadorInterseccion: IntersectionObserver | null = null

onUnmounted(() => {
  cancelAnimationFrame(frameId)
  if (observadorInterseccion) {
    observadorInterseccion.disconnect()
    observadorInterseccion = null
  }
  document.removeEventListener('visibilitychange', onVisibilidadCambio)
  window.removeEventListener('resize', enRedimensionar)
  if (gl) {
    if (programa) gl.deleteProgram(programa)
    if (bufferPosicion) gl.deleteBuffer(bufferPosicion)
    if (bufferCoord) gl.deleteBuffer(bufferCoord)
    if (texturaBlanca) gl.deleteTexture(texturaBlanca)
    for (const textura of texturas) gl.deleteTexture(textura)
  }
})

watch(
  () => props.modelValue,
  (mv) => {
    if (mv === undefined || mv === null) return
    const total = tarjetas.value.length
    if (total === 0) return
    const siguiente = modulo(mv, total)
    if (siguiente !== indiceActivo.value) {
      indiceActivo.value = siguiente
    }
  },
)

watch(
  tarjetas,
  () => {
    crearRecursosTarjetas()
    redimensionar()
  },
  { deep: true },
)
</script>

<template>
  <div
    ref="contenedorRef"
    class="warp-orbital w-full h-full overflow-hidden touch-none cursor-grab active:cursor-grabbing"
    role="region"
    aria-label="Carrusel orbital de módulos SISGESST"
    tabindex="0"
    @pointerdown="onPuntoAbajo"
    @pointermove="onPuntoMover"
    @pointerup="onPuntoArriba"
    @pointercancel="onPuntoArriba"
    @pointerenter="onPuntoEntra"
    @pointerleave="onPuntoSale"
    @keydown="onTeclado"
  >
    <canvas ref="canvasRef" class="block w-full h-full" />
  </div>
</template>

<style scoped>
.warp-orbital {
  position: relative;
  width: 100%;
  height: 100%;
  background: transparent;
}
.warp-orbital canvas {
  display: block;
  width: 100%;
  height: 100%;
}
</style>
