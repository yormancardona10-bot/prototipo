<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import * as THREE from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { RefreshCw, ShieldCheck } from '@lucide/vue'
import { generarTexturasCoinFlip, type TexturasCoinFlip } from './texturasCoinFlip'

export type FaseCoinFlip = 'relieve' | 'token' | 'datos' | 'portal' | 'ascii'

interface ConfigFase {
  id: FaseCoinFlip
  codigo: string
  etiqueta: string
  titulo: string
  acento: string
  rotY: number
  rotX: number
}

const FASES: ReadonlyArray<ConfigFase> = [
  {
    id: 'relieve',
    codigo: '01',
    etiqueta: 'Relieve',
    titulo: 'Medallón Res. 0312',
    acento: '#E2E8F0',
    rotY: 0,
    rotX: 0.04,
  },
  {
    id: 'token',
    codigo: '02',
    etiqueta: 'Token',
    titulo: 'Token Ciber GTC-45',
    acento: '#2DD4BF',
    rotY: Math.PI,
    rotX: -0.04,
  },
  {
    id: 'datos',
    codigo: '03',
    etiqueta: 'Núcleo',
    titulo: 'Módulo PHVA 89,4 %',
    acento: '#A3E635',
    rotY: Math.PI * 2 + 0.32,
    rotX: -0.2,
  },
  {
    id: 'portal',
    codigo: '04',
    etiqueta: 'Portal',
    titulo: 'Vórtice Orbital',
    acento: '#F8FAFC',
    rotY: Math.PI * 3.5,
    rotX: 0.08,
  },
  {
    id: 'ascii',
    codigo: '05',
    etiqueta: 'ASCII',
    titulo: 'Matriz de Glifos SST',
    acento: '#22C55E',
    rotY: Math.PI * 4,
    rotX: 0.02,
  },
]

const props = withDefaults(
  defineProps<{
    /** Renderiza solo el lienzo WebGL transparente sin controles ni interacciones para uso de fondo */
    modoFondo?: boolean
  }>(),
  {
    modoFondo: false,
  },
)

const contenedorRef = ref<HTMLElement | null>(null)
const canvasHostRef = ref<HTMLElement | null>(null)

function soportaWebGL(): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false
  try {
    const c = document.createElement('canvas')
    return Boolean(
      window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')),
    )
  } catch {
    return false
  }
}

function esWebGLSoftware(gl: WebGLRenderingContext | WebGL2RenderingContext): boolean {
  try {
    const ext = gl.getExtension('WEBGL_debug_renderer_info')
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER
    const gpu = String(gl.getParameter(param) || '')
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu)
  } catch {
    return false
  }
}

const errorWebgl = ref(!soportaWebGL())
const indiceFase = ref(0)
const arrastrando = ref(false)

const faseActiva = computed(() => FASES[indiceFase.value] ?? FASES[0])

let giroExtraObjetivo = 0
let temporizadorAuto = 0
let frameId = 0
let resizeObserver: ResizeObserver | null = null
let intersectionObserver: IntersectionObserver | null = null
let mqlMovimiento: MediaQueryList | null = null
let reducirMovimiento = false
let enViewport = true
let paginaOculta = false
let contextoPerdido = false
let limpiarEscena: (() => void) | null = null

const arrastre = {
  activo: false,
  inicioX: 0,
  inicioY: 0,
  movio: false,
  offsetX: 0,
  offsetY: 0,
}

function reiniciarAuto(): void {
  if (temporizadorAuto) {
    window.clearInterval(temporizadorAuto)
    temporizadorAuto = 0
  }
  if (reducirMovimiento || errorWebgl.value) return
  temporizadorAuto = window.setInterval(() => {
    if (!enViewport || paginaOculta || arrastre.activo) return
    avanzarFase(1, false)
  }, 2400)
}

function seleccionarFase(idx: number): void {
  if (props.modoFondo) return
  const normalizado = ((idx % FASES.length) + FASES.length) % FASES.length
  giroExtraObjetivo += Math.PI * 2
  indiceFase.value = normalizado
  arrastre.offsetX = 0
  arrastre.offsetY = 0
  reiniciarAuto()
}

function avanzarFase(delta = 1, impulsoExtra = true): void {
  if (impulsoExtra) {
    giroExtraObjetivo += Math.PI * 2
  }
  indiceFase.value = (((indiceFase.value + delta) % FASES.length) + FASES.length) % FASES.length
  arrastre.offsetX = 0
  arrastre.offsetY = 0
  if (impulsoExtra) reiniciarAuto()
}

function alBajarPuntero(ev: PointerEvent): void {
  if (props.modoFondo || ev.button !== 0) return
  arrastre.activo = true
  arrastre.movio = false
  arrastre.inicioX = ev.clientX
  arrastre.inicioY = ev.clientY
  arrastrando.value = true
}

function alMoverPuntero(ev: PointerEvent): void {
  if (props.modoFondo || !arrastre.activo) return
  const dx = ev.clientX - arrastre.inicioX
  const dy = ev.clientY - arrastre.inicioY
  if (Math.hypot(dx, dy) > 6) {
    arrastre.movio = true
  }
  arrastre.offsetY += dx * 0.01
  arrastre.offsetX = THREE.MathUtils.clamp(arrastre.offsetX + dy * 0.007, -0.75, 0.75)
  arrastre.inicioX = ev.clientX
  arrastre.inicioY = ev.clientY
}

function alSoltarPuntero(): void {
  if (props.modoFondo || !arrastre.activo) return
  const fueClic = !arrastre.movio
  arrastre.activo = false
  arrastrando.value = false
  if (fueClic) {
    avanzarFase(1, true)
  }
}

onMounted(() => {
  const contenedor = contenedorRef.value
  const host = canvasHostRef.value
  if (!contenedor || !host || errorWebgl.value) return

  const canvasSonda = document.createElement('canvas')
  const glSonda = canvasSonda.getContext('webgl2') || canvasSonda.getContext('webgl')
  if (!glSonda) {
    errorWebgl.value = true
    return
  }
  const softwareGl = esWebGLSoftware(glSonda)
  glSonda.getExtension('WEBGL_lose_context')?.loseContext()

  let renderer: THREE.WebGLRenderer
  try {
    renderer = new THREE.WebGLRenderer({
      antialias: !softwareGl,
      alpha: true,
      powerPreference: 'high-performance',
    })
  } catch {
    errorWebgl.value = true
    return
  }

  let ancho = contenedor.clientWidth || 620
  let alto = contenedor.clientHeight || 480

  renderer.outputColorSpace = THREE.SRGBColorSpace
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.24
  renderer.setPixelRatio(softwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2))
  renderer.setSize(ancho, alto)
  renderer.setClearColor(0x000000, 0)
  renderer.domElement.style.display = 'block'
  renderer.domElement.style.width = '100%'
  renderer.domElement.style.height = '100%'
  host.appendChild(renderer.domElement)

  const escena = new THREE.Scene()
  const camara = new THREE.PerspectiveCamera(35, ancho / alto, 0.1, 60)
  camara.position.set(0, 0, props.modoFondo ? 7.9 : 6.45)
  camara.lookAt(0, 0, 0)

  const pmremGenerator = new THREE.PMREMGenerator(renderer)
  const entornoPbr = pmremGenerator.fromScene(new RoomEnvironment(), 0.04)
  escena.environment = entornoPbr.texture
  pmremGenerator.dispose()

  // Iluminación armonizada con la paleta Cyber-Industrial SST (menta, turquesa y lima)
  escena.add(new THREE.HemisphereLight(0xd1fae5, 0x031109, 0.68))

  const luzClave = new THREE.DirectionalLight(0xecfdf5, 2.55)
  luzClave.position.set(4.2, 4.5, 4.8)
  escena.add(luzClave)

  const luzCian = new THREE.DirectionalLight(0x2dd4bf, 2.05)
  luzCian.position.set(-4.8, 1.1, 3.2)
  escena.add(luzCian)

  const luzLima = new THREE.PointLight(0xa3e635, 2.4, 14)
  luzLima.position.set(2.4, -2.5, 3.0)
  escena.add(luzLima)

  const luzEsmeralda = new THREE.PointLight(0x22c55e, 1.85, 13)
  luzEsmeralda.position.set(-2.2, 2.4, 2.6)
  escena.add(luzEsmeralda)

  const maxAniso = renderer.capabilities.getMaxAnisotropy()
  const texturas: TexturasCoinFlip = generarTexturasCoinFlip(maxAniso)

  // Halo atmosférico suave detrás de la escultura (solo gradiente radial aditivo)
  const haloFondoGeo = new THREE.PlaneGeometry(7.2, 7.2)
  const haloFondoMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uColorA: { value: new THREE.Color(0x22c55e) },
      uColorB: { value: new THREE.Color(0x2dd4bf) },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      varying vec2 vUv;
      uniform float uTime;
      uniform vec3 uColorA;
      uniform vec3 uColorB;
      void main() {
        vec2 c = vUv - 0.5;
        float d = length(c) * 2.0;
        float glow = exp(-d * d * 4.4) * 0.24;
        float wave = 0.5 + 0.5 * sin(uTime * 0.9 + c.x * 2.6 - c.y * 2.1);
        vec3 col = mix(uColorA, uColorB, wave);
        gl_FragColor = vec4(col, glow * smoothstep(1.0, 0.22, d));
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  })
  const haloFondoMesh = new THREE.Mesh(haloFondoGeo, haloFondoMat)
  haloFondoMesh.position.z = -1.6
  escena.add(haloFondoMesh)

  const grupoMaestro = new THREE.Group()
  grupoMaestro.scale.setScalar(props.modoFondo ? 0.68 : 0.88)
  escena.add(grupoMaestro)

  // ---------------------------------------------------------------------------
  // 1. MONEDA METÁLICA ACUÑADA HD (Relieve Sobel + Canto Estriado + Token Ciber)
  // ---------------------------------------------------------------------------
  const grupoMoneda = new THREE.Group()
  grupoMaestro.add(grupoMoneda)

  const cantoGeo = new THREE.CylinderGeometry(1.42, 1.42, 0.19, 128, 1, true)
  cantoGeo.rotateX(Math.PI / 2)
  const cantoMat = new THREE.MeshPhysicalMaterial({
    color: 0xd1fae5,
    normalMap: texturas.cantoNormal,
    normalScale: new THREE.Vector2(1.55, 1.55),
    metalness: 0.96,
    roughness: 0.18,
    clearcoat: 0.55,
    anisotropy: 0.85,
    envMapIntensity: 1.4,
  })
  grupoMoneda.add(new THREE.Mesh(cantoGeo, cantoMat))

  const biselGeo = new THREE.TorusGeometry(1.42, 0.042, 24, 128)
  const biselMat = new THREE.MeshPhysicalMaterial({
    color: 0xecfdf5,
    metalness: 0.97,
    roughness: 0.13,
    clearcoat: 0.9,
    envMapIntensity: 1.45,
  })
  const biselFront = new THREE.Mesh(biselGeo, biselMat)
  biselFront.position.z = 0.092
  const biselBack = new THREE.Mesh(biselGeo, biselMat)
  biselBack.position.z = -0.092
  grupoMoneda.add(biselFront, biselBack)

  // Filamentos de luz integrados en el bisel de la moneda
  const filoGeo = new THREE.TorusGeometry(1.445, 0.0085, 12, 128)
  const filoFrontMat = new THREE.MeshBasicMaterial({
    color: 0xa3e635,
    transparent: true,
    opacity: 0.65,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  })
  const filoFront = new THREE.Mesh(filoGeo, filoFrontMat)
  filoFront.position.z = 0.094
  const filoBackMat = new THREE.MeshBasicMaterial({
    color: 0x2dd4bf,
    transparent: true,
    opacity: 0.72,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  })
  const filoBack = new THREE.Mesh(filoGeo, filoBackMat)
  filoBack.position.z = -0.094
  grupoMoneda.add(filoFront, filoBack)

  const discoGeo = new THREE.CircleGeometry(1.41, 128)
  const caraAMat = new THREE.MeshPhysicalMaterial({
    map: texturas.relieveAlbedo,
    normalMap: texturas.relieveNormal,
    normalScale: new THREE.Vector2(2.05, 2.05),
    roughnessMap: texturas.relieveRoughness,
    metalness: 0.95,
    roughness: 0.19,
    clearcoat: 0.42,
    clearcoatRoughness: 0.14,
    iridescence: 0.24,
    iridescenceIOR: 1.35,
    envMapIntensity: 1.4,
  })
  const caraAMesh = new THREE.Mesh(discoGeo, caraAMat)
  caraAMesh.position.z = 0.096
  grupoMoneda.add(caraAMesh)

  const caraBMat = new THREE.MeshPhysicalMaterial({
    map: texturas.tokenAlbedo,
    emissiveMap: texturas.tokenEmissive,
    emissive: new THREE.Color(0xffffff),
    emissiveIntensity: 1.2,
    normalMap: texturas.tokenNormal,
    normalScale: new THREE.Vector2(1.65, 1.65),
    metalness: 0.89,
    roughness: 0.22,
    clearcoat: 0.7,
    iridescence: 0.28,
    iridescenceIOR: 1.38,
    envMapIntensity: 1.35,
  })
  const caraBMesh = new THREE.Mesh(discoGeo, caraBMat)
  caraBMesh.position.z = -0.096
  caraBMesh.rotation.y = Math.PI
  grupoMoneda.add(caraBMesh)

  // ---------------------------------------------------------------------------
  // 2. HOLOGRAMA DE PERFIL WIREFRAME + ESQUINEROS + ARO ÓPTICO + OBJETOS SST FLOTANTES
  // ---------------------------------------------------------------------------
  const grupoHud = new THREE.Group()
  grupoMaestro.add(grupoHud)

  const jaulaGeo = new THREE.CylinderGeometry(1.52, 1.52, 0.26, 40, 2, true)
  jaulaGeo.rotateX(Math.PI / 2)
  const jaulaMat = new THREE.MeshBasicMaterial({
    color: 0xa7f3d0,
    wireframe: true,
    transparent: true,
    opacity: 0.14,
    depthWrite: false,
  })
  grupoHud.add(new THREE.Mesh(jaulaGeo, jaulaMat))

  const aroAsciiGeo = new THREE.TorusGeometry(1.52, 0.011, 12, 128)
  const aroAsciiMat = new THREE.MeshBasicMaterial({
    color: 0x2dd4bf,
    transparent: true,
    opacity: 0.12,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  })
  const aroAsciiMesh = new THREE.Mesh(aroAsciiGeo, aroAsciiMat)
  grupoHud.add(aroAsciiMesh)

  // ---------------------------------------------------------------------------
  // 2B. OBJETOS SST SOLIDOS DE ALTA VISIBILIDAD EN ÓRBITA INDEPENDIENTE
  // ---------------------------------------------------------------------------
  const grupoObjetosSST = new THREE.Group()
  escena.add(grupoObjetosSST)

  const guiaOrbitalGeo = new THREE.TorusGeometry(1.74, 0.009, 10, 96)
  const guiaOrbitalMat = new THREE.MeshBasicMaterial({
    color: 0x2dd4bf,
    transparent: true,
    opacity: props.modoFondo ? 0.24 : 0.16,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  })
  const guiaOrbital = new THREE.Mesh(guiaOrbitalGeo, guiaOrbitalMat)
  guiaOrbital.scale.set(1, 0.84, 1)
  grupoObjetosSST.add(guiaOrbital)

  // Materiales PBR con brillo emisivo sutil para destacar objetos SST sobre fondo oscuro
  const matCascoAmarillo = new THREE.MeshPhysicalMaterial({
    color: 0xfacc15,
    emissive: 0x854d0e,
    emissiveIntensity: 0.42,
    roughness: 0.22,
    metalness: 0.18,
    clearcoat: 0.85,
  })
  const matBandaReflectiva = new THREE.MeshStandardMaterial({
    color: 0xa3e635,
    emissive: 0x65a30d,
    emissiveIntensity: 0.65,
    roughness: 0.28,
    metalness: 0.35,
  })
  const matBotiquinCaja = new THREE.MeshPhysicalMaterial({
    color: 0xf1f5f9,
    emissive: 0x1e293b,
    emissiveIntensity: 0.24,
    roughness: 0.28,
    metalness: 0.25,
    clearcoat: 0.5,
  })
  const matCruzVerde = new THREE.MeshStandardMaterial({
    color: 0x22c55e,
    emissive: 0x22c55e,
    emissiveIntensity: 0.85,
    roughness: 0.25,
    metalness: 0.2,
  })
  const matRojoExtintor = new THREE.MeshPhysicalMaterial({
    color: 0xef4444,
    emissive: 0x7f1d1d,
    emissiveIntensity: 0.48,
    roughness: 0.22,
    metalness: 0.32,
    clearcoat: 0.85,
  })
  const matMetalOscuro = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.38,
    metalness: 0.82,
  })
  const matBronceValvula = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0x78350f,
    emissiveIntensity: 0.28,
    roughness: 0.26,
    metalness: 0.86,
  })
  const matConoNaranja = new THREE.MeshPhysicalMaterial({
    color: 0xf97316,
    emissive: 0x9a3412,
    emissiveIntensity: 0.48,
    roughness: 0.3,
    metalness: 0.12,
    clearcoat: 0.45,
  })
  const matBalizaPulsante = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.25,
    roughness: 0.15,
    metalness: 0.1,
  })
  const matCianEscudo = new THREE.MeshPhysicalMaterial({
    color: 0x0f766e,
    emissive: 0x115e59,
    emissiveIntensity: 0.42,
    roughness: 0.24,
    metalness: 0.72,
    clearcoat: 0.65,
  })

  // 1) Casco de Seguridad Industrial
  const cascoGrupo = new THREE.Group()
  const domoCasco = new THREE.Mesh(
    new THREE.SphereGeometry(0.22, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.56),
    matCascoAmarillo,
  )
  domoCasco.position.y = -0.02
  const alaCasco = new THREE.Mesh(new THREE.CylinderGeometry(0.232, 0.252, 0.042, 24), matCascoAmarillo)
  alaCasco.position.y = -0.042
  const viseraCasco = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.028, 0.15), matCascoAmarillo)
  viseraCasco.position.set(0, -0.052, 0.21)
  viseraCasco.rotation.x = 0.18
  const crestaCasco = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.055, 0.38), matCascoAmarillo)
  crestaCasco.position.y = 0.185
  const cintaCasco = new THREE.Mesh(new THREE.TorusGeometry(0.228, 0.013, 10, 32), matBandaReflectiva)
  cintaCasco.rotation.x = Math.PI / 2
  cintaCasco.position.y = -0.02
  cascoGrupo.add(domoCasco, alaCasco, viseraCasco, crestaCasco, cintaCasco)

  // 2) Botiquín de Primeros Auxilios
  const botiquinGrupo = new THREE.Group()
  const cajaBotiquin = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.31, 0.15), matBotiquinCaja)
  const asaBotiquin = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.018, 10, 20, Math.PI), matMetalOscuro)
  asaBotiquin.position.y = 0.155
  const brocheIzq = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.042, 0.165), matMetalOscuro)
  brocheIzq.position.set(-0.11, 0.155, 0)
  const brocheDer = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.042, 0.165), matMetalOscuro)
  brocheDer.position.set(0.11, 0.155, 0)
  const cruzH = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.068, 0.172), matCruzVerde)
  const cruzV = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.2, 0.172), matCruzVerde)
  botiquinGrupo.add(cajaBotiquin, asaBotiquin, brocheIzq, brocheDer, cruzH, cruzV)

  // 3) Extintor Industrial Contra Incendios
  const extintorGrupo = new THREE.Group()
  const cilindroExt = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.125, 0.36, 22), matRojoExtintor)
  cilindroExt.position.y = -0.04
  const domoExt = new THREE.Mesh(
    new THREE.SphereGeometry(0.125, 22, 12, 0, Math.PI * 2, 0, Math.PI / 2),
    matRojoExtintor,
  )
  domoExt.position.y = 0.14
  const baseExt = new THREE.Mesh(new THREE.CylinderGeometry(0.132, 0.136, 0.045, 22), matMetalOscuro)
  baseExt.position.y = -0.22
  const cuelloExt = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.056, 0.07, 16), matBronceValvula)
  cuelloExt.position.y = 0.275
  const manijaExt = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.024, 0.036), matMetalOscuro)
  manijaExt.position.set(-0.04, 0.32, 0)
  const boquillaExt = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.042, 0.14, 14), matMetalOscuro)
  boquillaExt.position.set(0.115, 0.265, 0)
  boquillaExt.rotation.z = -Math.PI / 3
  const manometroExt = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.032, 16), matBandaReflectiva)
  manometroExt.rotation.x = Math.PI / 2
  manometroExt.position.set(0, 0.275, 0.045)
  extintorGrupo.add(cilindroExt, domoExt, baseExt, cuelloExt, manijaExt, boquillaExt, manometroExt)

  // 4) Cono de Señalización SST + Baliza Luminosa
  const conoGrupo = new THREE.Group()
  const baseCono = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.042, 0.36), matMetalOscuro)
  baseCono.position.y = -0.21
  const cuerpoCono = new THREE.Mesh(new THREE.ConeGeometry(0.145, 0.42, 24), matConoNaranja)
  cuerpoCono.position.y = 0.02
  const anilloCono1 = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.104, 0.052, 24), matBotiquinCaja)
  anilloCono1.position.y = -0.02
  const anilloCono2 = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.068, 0.046, 24), matBandaReflectiva)
  anilloCono2.position.y = 0.1
  const balizaCono = new THREE.Mesh(new THREE.SphereGeometry(0.05, 16, 12), matBalizaPulsante)
  balizaCono.position.y = 0.255
  conoGrupo.add(baseCono, cuerpoCono, anilloCono1, anilloCono2, balizaCono)

  // 5) Señal Triangular de Prevención GTC-45
  const trianguloGrupo = new THREE.Group()
  const formaTri = new THREE.Shape()
  formaTri.moveTo(0, 0.24)
  formaTri.lineTo(0.23, -0.17)
  formaTri.lineTo(-0.23, -0.17)
  formaTri.closePath()
  const triGeo = new THREE.ExtrudeGeometry(formaTri, {
    depth: 0.055,
    bevelEnabled: true,
    bevelThickness: 0.018,
    bevelSize: 0.018,
    bevelSegments: 2,
  })
  triGeo.translate(0, 0, -0.0275)
  const placaTri = new THREE.Mesh(triGeo, matCascoAmarillo)
  const barraAdm = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.14, 0.105), matMetalOscuro)
  barraAdm.position.y = 0.03
  const puntoAdm = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.105), matMetalOscuro)
  puntoAdm.position.y = -0.095
  trianguloGrupo.add(placaTri, barraAdm, puntoAdm)

  // 6) Escudo de Protección Normativa Res. 0312
  const escudoGrupo = new THREE.Group()
  const formaEscudo = new THREE.Shape()
  formaEscudo.moveTo(0, 0.25)
  formaEscudo.lineTo(0.21, 0.17)
  formaEscudo.lineTo(0.18, -0.06)
  formaEscudo.quadraticCurveTo(0.12, -0.2, 0, -0.27)
  formaEscudo.quadraticCurveTo(-0.12, -0.2, -0.18, -0.06)
  formaEscudo.lineTo(-0.21, 0.17)
  formaEscudo.closePath()
  const escudoGeo = new THREE.ExtrudeGeometry(formaEscudo, {
    depth: 0.06,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.02,
    bevelSegments: 2,
  })
  escudoGeo.translate(0, 0, -0.03)
  const cuerpoEscudo = new THREE.Mesh(escudoGeo, matCianEscudo)
  const matBordeCian = new THREE.LineBasicMaterial({
    color: 0x2dd4bf,
    transparent: true,
    opacity: 0.92,
  })
  const marcoEscudo = new THREE.LineSegments(new THREE.EdgesGeometry(escudoGeo), matBordeCian)
  marcoEscudo.scale.set(1.03, 1.03, 1.04)
  const checkCorto = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.034, 0.115), matBandaReflectiva)
  checkCorto.position.set(-0.042, -0.02, 0)
  checkCorto.rotation.z = -0.75
  const checkLargo = new THREE.Mesh(new THREE.BoxGeometry(0.155, 0.034, 0.115), matBandaReflectiva)
  checkLargo.position.set(0.032, 0.015, 0)
  checkLargo.rotation.z = 0.72
  escudoGrupo.add(cuerpoEscudo, marcoEscudo, checkCorto, checkLargo)

  const objetosSSTOrbitando = [
    { grupo: cascoGrupo, anguloBase: 0.38 },
    { grupo: botiquinGrupo, anguloBase: 0.38 + (Math.PI * 2) / 6 },
    { grupo: extintorGrupo, anguloBase: 0.38 + (Math.PI * 4) / 6 },
    { grupo: conoGrupo, anguloBase: 0.38 + (Math.PI * 6) / 6 },
    { grupo: trianguloGrupo, anguloBase: 0.38 + (Math.PI * 8) / 6 },
    { grupo: escudoGrupo, anguloBase: 0.38 + (Math.PI * 10) / 6 },
  ]
  for (const item of objetosSSTOrbitando) {
    item.grupo.scale.setScalar(props.modoFondo ? 0.94 : 0.78)
    grupoObjetosSST.add(item.grupo)
  }

  const vertsEsq: number[] = []
  const rE = 1.66
  const brazo = 0.3
  for (const sx of [-1, 1]) {
    for (const sy of [-1, 1]) {
      const cx = sx * rE
      const cy = sy * rE
      vertsEsq.push(cx, cy, 0, cx - sx * brazo, cy, 0)
      vertsEsq.push(cx, cy, 0, cx, cy - sy * brazo, 0)
    }
  }
  const esqGeo = new THREE.BufferGeometry()
  esqGeo.setAttribute('position', new THREE.Float32BufferAttribute(vertsEsq, 3))
  const esqMat = new THREE.LineBasicMaterial({
    color: 0x2dd4bf,
    transparent: true,
    opacity: 0.38,
  })
  grupoHud.add(new THREE.LineSegments(esqGeo, esqMat))

  // ---------------------------------------------------------------------------
  // 3. MÓDULO DE DATOS 3D (con relieves Sobel + chasis esmeralda anodizado)
  // ---------------------------------------------------------------------------
  const grupoTarjeta = new THREE.Group()
  grupoMaestro.add(grupoTarjeta)

  const formaCard = new THREE.Shape()
  const wC = 1.12
  const hC = 1.42
  formaCard.moveTo(-wC + 0.24, hC)
  formaCard.lineTo(wC - 0.1, hC)
  formaCard.lineTo(wC, hC - 0.1)
  formaCard.lineTo(wC, -hC + 0.1)
  formaCard.lineTo(wC - 0.1, -hC)
  formaCard.lineTo(-wC + 0.1, -hC)
  formaCard.lineTo(-wC, -hC + 0.1)
  formaCard.lineTo(-wC, hC - 0.24)
  formaCard.closePath()

  const cardGeo = new THREE.ExtrudeGeometry(formaCard, {
    depth: 0.12,
    bevelEnabled: true,
    bevelThickness: 0.028,
    bevelSize: 0.028,
    bevelSegments: 3,
  })
  cardGeo.translate(0, 0, -0.06)

  const cardBodyMat = new THREE.MeshPhysicalMaterial({
    color: 0x0a2217,
    metalness: 0.84,
    roughness: 0.24,
    clearcoat: 0.65,
    envMapIntensity: 1.35,
  })
  grupoTarjeta.add(new THREE.Mesh(cardGeo, cardBodyMat))

  const cardFaceGeo = new THREE.PlaneGeometry(2.0, 2.54)
  const cardFaceMat = new THREE.MeshPhysicalMaterial({
    map: texturas.tarjetaAlbedo,
    emissiveMap: texturas.tarjetaEmissive,
    emissive: new THREE.Color(0xffffff),
    emissiveIntensity: 1.08,
    normalMap: texturas.tarjetaNormal,
    normalScale: new THREE.Vector2(1.4, 1.4),
    roughnessMap: texturas.tarjetaRoughness,
    metalness: 0.55,
    roughness: 0.28,
    clearcoat: 0.45,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  })
  const faceFront = new THREE.Mesh(cardFaceGeo, cardFaceMat)
  faceFront.position.z = 0.092
  const faceBack = new THREE.Mesh(cardFaceGeo, cardFaceMat)
  faceBack.position.z = -0.092
  faceBack.rotation.y = Math.PI
  grupoTarjeta.add(faceFront, faceBack)

  const cardEdgeGeo = new THREE.EdgesGeometry(cardGeo)
  const cardEdgeMat = new THREE.LineBasicMaterial({
    color: 0xa3e635,
    transparent: true,
    opacity: 0.72,
  })
  grupoTarjeta.add(new THREE.LineSegments(cardEdgeGeo, cardEdgeMat))
  grupoTarjeta.visible = false

  // ---------------------------------------------------------------------------
  // 4. VÓRTICE DE ANILLOS CONCÉNTRICOS + ARCOS DE TELEMETRÍA (frames 00:08 / 00:13)
  // ---------------------------------------------------------------------------
  const grupoPortal = new THREE.Group()
  escena.add(grupoPortal)

  const specsPortal = [
    { radio: 1.38, grosor: 0.022, color: 0xecfdf5, vz: 0.72, arco: Math.PI * 2 },
    { radio: 1.56, grosor: 0.018, color: 0xa3e635, vz: -0.62, arco: Math.PI * 1.45 },
    { radio: 1.76, grosor: 0.022, color: 0x2dd4bf, vz: 0.5, arco: Math.PI * 2 },
    { radio: 1.98, grosor: 0.015, color: 0x6ee7b7, vz: -0.42, arco: Math.PI * 1.2 },
    { radio: 2.2, grosor: 0.016, color: 0xecfdf5, vz: 0.34, arco: Math.PI * 2 },
    { radio: 2.42, grosor: 0.013, color: 0x22c55e, vz: -0.28, arco: Math.PI * 1.35 },
    { radio: 2.64, grosor: 0.01, color: 0x2dd4bf, vz: 0.22, arco: Math.PI * 2 },
  ]
  const anillosPortal: Array<{
    mesh: THREE.Mesh<THREE.TorusGeometry, THREE.MeshBasicMaterial>
    vz: number
  }> = []

  for (let i = 0; i < specsPortal.length; i++) {
    const s = specsPortal[i]
    const geo = new THREE.TorusGeometry(s.radio, s.grosor, 14, 128, s.arco)
    const mat = new THREE.MeshBasicMaterial({
      color: s.color,
      transparent: true,
      opacity: 0.08,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
    const mesh = new THREE.Mesh(geo, mat)
    mesh.position.z = -i * 0.14
    mesh.rotation.z = i * 0.85
    grupoPortal.add(mesh)
    anillosPortal.push({ mesh, vz: s.vz })
  }

  // Partículas orbitales en armonía esmeralda / lima / turquesa
  const totalParticulas = softwareGl ? 56 : 110
  const posParticulas = new Float32Array(totalParticulas * 3)
  const colParticulas = new Float32Array(totalParticulas * 3)
  const paletaParticulas = [
    new THREE.Color(0xa3e635),
    new THREE.Color(0x2dd4bf),
    new THREE.Color(0x6ee7b7),
  ]
  for (let i = 0; i < totalParticulas; i++) {
    const ang = (i / totalParticulas) * Math.PI * 2 + (i % 5) * 0.37
    const rad = 1.68 + ((i * 73) % 100) * 0.012
    posParticulas[i * 3] = Math.cos(ang) * rad
    posParticulas[i * 3 + 1] = Math.sin(ang) * rad
    posParticulas[i * 3 + 2] = (((i * 29) % 100) / 100 - 0.5) * 1.4
    const c = paletaParticulas[i % paletaParticulas.length]
    colParticulas[i * 3] = c.r
    colParticulas[i * 3 + 1] = c.g
    colParticulas[i * 3 + 2] = c.b
  }
  const particulasGeo = new THREE.BufferGeometry()
  particulasGeo.setAttribute('position', new THREE.BufferAttribute(posParticulas, 3))
  particulasGeo.setAttribute('color', new THREE.BufferAttribute(colParticulas, 3))
  const particulasMat = new THREE.PointsMaterial({
    size: softwareGl ? 0.045 : 0.036,
    vertexColors: true,
    transparent: true,
    opacity: 0.55,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  })
  const campoParticulas = new THREE.Points(particulasGeo, particulasMat)
  escena.add(campoParticulas)

  // ---------------------------------------------------------------------------
  // 5. MATRIZ CIRCULAR RECTILÍNEA DE GLIFOS ASCII HD (frame 00:14)
  // ---------------------------------------------------------------------------
  const columnas = softwareGl ? 26 : 36
  const puntosValidos: number[] = []
  const glifosIdx: number[] = []
  const fasesAscii: number[] = []

  for (let iy = 0; iy < columnas; iy++) {
    for (let ix = 0; ix < columnas; ix++) {
      const nx = (ix / (columnas - 1)) * 2 - 1
      const ny = (iy / (columnas - 1)) * 2 - 1
      const dist = Math.hypot(nx, ny)
      if (dist <= 0.98) {
        puntosValidos.push(nx * 1.42, ny * 1.42, Math.sin(nx * 4) * Math.cos(ny * 4) * 0.045)
        const idx = (ix * 3 + iy * 5) % 8
        glifosIdx.push(idx)
        fasesAscii.push(nx * 3.1 + ny * 2.4)
      }
    }
  }

  const asciiGeo = new THREE.BufferGeometry()
  asciiGeo.setAttribute('position', new THREE.Float32BufferAttribute(puntosValidos, 3))
  asciiGeo.setAttribute('aGlyph', new THREE.Float32BufferAttribute(glifosIdx, 1))
  asciiGeo.setAttribute('aPhase', new THREE.Float32BufferAttribute(fasesAscii, 1))

  const asciiMat = new THREE.ShaderMaterial({
    uniforms: {
      uAtlas: { value: texturas.atlasAscii },
      uTime: { value: 0 },
      uOpacity: { value: 0 },
      uPointScale: { value: renderer.getPixelRatio() * 21 },
      uColorWhite: { value: new THREE.Color(0xecfdf5) },
      uColorLime: { value: new THREE.Color(0xa3e635) },
      uColorCyan: { value: new THREE.Color(0x2dd4bf) },
    },
    vertexShader: `
      attribute float aGlyph;
      attribute float aPhase;
      varying float vGlyph;
      varying float vPhase;
      varying float vDist;
      uniform float uTime;
      uniform float uPointScale;
      void main() {
        vGlyph = aGlyph;
        vPhase = aPhase;
        vDist = length(position.xy) / 1.42;
        vec3 p = position;
        p.z += sin(uTime * 2.5 + aPhase) * 0.035;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_PointSize = clamp(uPointScale / -mv.z, 5.5, 24.0);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      uniform sampler2D uAtlas;
      uniform float uOpacity;
      uniform float uTime;
      uniform vec3 uColorWhite;
      uniform vec3 uColorLime;
      uniform vec3 uColorCyan;
      varying float vGlyph;
      varying float vPhase;
      varying float vDist;
      void main() {
        if (uOpacity <= 0.01) discard;
        float idx = floor(mod(vGlyph + floor(uTime * 2.4 + vPhase), 8.0));
        vec2 uv = vec2((idx + gl_PointCoord.x) / 8.0, 1.0 - gl_PointCoord.y);
        float a = smoothstep(0.14, 0.72, texture2D(uAtlas, uv).a);
        if (a <= 0.02) discard;
        float wave = 0.5 + 0.5 * sin(vDist * 6.0 - uTime * 2.6 + vPhase * 0.7);
        vec3 col = mix(uColorWhite, mix(uColorCyan, uColorLime, wave), smoothstep(0.25, 0.98, vDist) * 0.78);
        gl_FragColor = vec4(col, a * uOpacity);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  })
  const puntosAscii = new THREE.Points(asciiGeo, asciiMat)
  grupoMaestro.add(puntosAscii)

  mqlMovimiento = window.matchMedia('(prefers-reduced-motion: reduce)')
  reducirMovimiento = mqlMovimiento.matches
  const alCambiarMovimiento = (ev: MediaQueryListEvent) => {
    reducirMovimiento = ev.matches
    reiniciarAuto()
  }
  mqlMovimiento.addEventListener('change', alCambiarMovimiento)

  let rotYActual = 0
  let rotXActual = 0.04
  let giroExtraActual = 0
  let mezclaTarjeta = 0
  let mezclaPortal = 0
  let mezclaAscii = 0
  let ultimoMs = performance.now()
  let activoBucle = false

  if (!softwareGl) {
    renderer.compile(escena, camara)
  }

  function actualizarEstado(dt: number, t: number): void {
    const fase = FASES[indiceFase.value] ?? FASES[0]
    const objTarjeta = fase.id === 'datos' ? 1 : 0
    const objPortal = fase.id === 'portal' ? 1 : 0
    const objAscii = fase.id === 'ascii' ? 1 : 0

    const lambda = reducirMovimiento ? 40 : 6.5
    mezclaTarjeta = THREE.MathUtils.damp(mezclaTarjeta, objTarjeta, lambda, dt)
    mezclaPortal = THREE.MathUtils.damp(mezclaPortal, objPortal, lambda, dt)
    mezclaAscii = THREE.MathUtils.damp(mezclaAscii, objAscii, lambda, dt)
    giroExtraActual = THREE.MathUtils.damp(giroExtraActual, giroExtraObjetivo, 5.2, dt)

    const objY =
      fase.rotY +
      giroExtraActual +
      arrastre.offsetY +
      (reducirMovimiento || arrastre.activo ? 0 : Math.sin(t * 0.9) * 0.25)
    const objX =
      fase.rotX +
      arrastre.offsetX +
      (reducirMovimiento || arrastre.activo ? 0 : Math.cos(t * 0.75) * 0.07)

    rotYActual = THREE.MathUtils.damp(rotYActual, objY, 6.0, dt)
    rotXActual = THREE.MathUtils.damp(rotXActual, objX, 6.0, dt)

    grupoMaestro.rotation.y = rotYActual
    grupoMaestro.rotation.x = rotXActual
    grupoMaestro.position.y = reducirMovimiento ? 0 : Math.sin(t * 1.35) * 0.05

    // Órbita suave de la luz esmeralda y recorrido orbital de los 6 objetos SST
    if (!reducirMovimiento) {
      luzEsmeralda.position.x = Math.cos(t * 0.85) * 2.8
      luzEsmeralda.position.y = Math.sin(t * 0.65) * 2.2
      campoParticulas.rotation.z = t * 0.09
      campoParticulas.rotation.y = Math.sin(t * 0.3) * 0.2
      matBalizaPulsante.emissiveIntensity = 1.1 + Math.sin(t * 4.2) * 0.55
    }

    for (let i = 0; i < objetosSSTOrbitando.length; i++) {
      const item = objetosSSTOrbitando[i]
      const ang = item.anguloBase + (reducirMovimiento ? 0 : t * 0.22)
      item.grupo.position.set(
        Math.cos(ang) * 1.74,
        Math.sin(ang) * 1.46 + (reducirMovimiento ? 0 : Math.sin(t * 1.35 + i) * 0.06),
        Math.sin(ang * 2) * 0.24,
      )
      item.grupo.rotation.y = (reducirMovimiento ? 0.45 : t * 0.65) + i * 0.9
      item.grupo.rotation.z = reducirMovimiento ? 0 : Math.sin(t * 1.05 + i) * 0.09
    }

    haloFondoMat.uniforms.uTime.value = t

    const ocultarMoneda = Math.max(mezclaTarjeta, mezclaAscii * 1.04, mezclaPortal * 0.82)
    const escMoneda = Math.max(0.001, 1 - ocultarMoneda)
    grupoMoneda.visible = escMoneda > 0.04
    grupoMoneda.scale.setScalar(escMoneda)

    const escTarjeta = Math.max(0.001, mezclaTarjeta)
    grupoTarjeta.visible = escTarjeta > 0.04
    grupoTarjeta.scale.setScalar(escTarjeta)

    // Wireframe de perfil automático cuando gira de canto
    const perfil = 1 - Math.abs(Math.cos(rotYActual))
    const impulso = Math.min(1, Math.abs(giroExtraObjetivo - giroExtraActual) * 0.45)
    const holo = Math.min(1, perfil * 0.92 + impulso * 0.72 + mezclaAscii * 0.52)

    jaulaMat.opacity = 0.04 + holo * 0.5
    esqMat.opacity = (fase.id === 'token' ? 0.68 : 0.2) + holo * 0.55
    aroAsciiMat.opacity = 0.06 + mezclaAscii * 0.62 + perfil * 0.25
    grupoHud.scale.setScalar(1 + holo * 0.05)

    // Portal de anillos concéntricos brillando en estado Portal o durante flips rápidos
    const energiaPortal = Math.min(1, mezclaPortal * 1.0 + impulso * 0.58 + perfil * 0.28)
    for (let i = 0; i < anillosPortal.length; i++) {
      const a = anillosPortal[i]
      if (!reducirMovimiento) {
        a.mesh.rotation.z += dt * a.vz * (0.45 + energiaPortal * 2.3)
        a.mesh.rotation.x = Math.sin(t * 0.85 + i) * (0.04 + mezclaPortal * 0.14)
      }
      a.mesh.scale.setScalar(0.92 + mezclaPortal * 0.14 + Math.sin(t * 2.4 + i) * 0.02)
      a.mesh.material.opacity = 0.05 + energiaPortal * (0.72 - i * 0.08)
    }

    asciiMat.uniforms.uTime.value = t
    asciiMat.uniforms.uOpacity.value = Math.min(1, mezclaAscii * 0.98 + perfil * 0.24)
    puntosAscii.scale.setScalar(0.92 + mezclaAscii * 0.08)
  }

  let timerSoftware = 0
  function despuesDeDibujar(cb: () => void): void {
    const gl = renderer.getContext()
    if (typeof WebGL2RenderingContext !== 'undefined' && gl instanceof WebGL2RenderingContext) {
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0)
      gl.flush()
      const sondeo = () => {
        if (!activoBucle) {
          if (sync) gl.deleteSync(sync)
          return
        }
        const estado = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED
        if (estado === gl.UNSIGNALED) {
          timerSoftware = window.setTimeout(sondeo, 5)
        } else {
          if (sync) gl.deleteSync(sync)
          timerSoftware = window.setTimeout(cb, 80)
        }
      }
      timerSoftware = window.setTimeout(sondeo, 5)
    } else {
      timerSoftware = window.setTimeout(cb, 80)
    }
  }

  function ejecutarCuadro(ahoraMs: number): void {
    if (!activoBucle || contextoPerdido) return
    const dt = Math.min(0.05, Math.max(0.001, (ahoraMs - ultimoMs) / 1000))
    ultimoMs = ahoraMs
    const t = ahoraMs * 0.001

    actualizarEstado(dt, t)
    renderer.render(escena, camara)

    if (!activoBucle) return
    if (softwareGl) {
      despuesDeDibujar(() => {
        if (activoBucle) frameId = window.requestAnimationFrame(ejecutarCuadro)
      })
    } else {
      frameId = window.requestAnimationFrame(ejecutarCuadro)
    }
  }

  function iniciarBucle(): void {
    if (activoBucle || !enViewport || paginaOculta || contextoPerdido) return
    activoBucle = true
    ultimoMs = performance.now()
    frameId = window.requestAnimationFrame(ejecutarCuadro)
  }

  function pausarBucle(): void {
    activoBucle = false
    if (frameId) {
      window.cancelAnimationFrame(frameId)
      frameId = 0
    }
    if (timerSoftware) {
      window.clearTimeout(timerSoftware)
      timerSoftware = 0
    }
  }

  actualizarEstado(0.016, 0)
  renderer.render(escena, camara)
  iniciarBucle()
  reiniciarAuto()

  if (typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver(() => {
      ancho = contenedor.clientWidth || 620
      alto = contenedor.clientHeight || 480
      camara.aspect = ancho / alto
      camara.updateProjectionMatrix()
      renderer.setSize(ancho, alto)
      asciiMat.uniforms.uPointScale.value = renderer.getPixelRatio() * 20
    })
    resizeObserver.observe(contenedor)
  }

  if (typeof IntersectionObserver !== 'undefined') {
    intersectionObserver = new IntersectionObserver(
      (entradas) => {
        enViewport = Boolean(entradas[0]?.isIntersecting)
        if (enViewport && !paginaOculta) iniciarBucle()
        else pausarBucle()
      },
      { threshold: 0.05 },
    )
    intersectionObserver.observe(contenedor)
  }

  const alCambiarVisibilidad = (): void => {
    paginaOculta = document.hidden
    if (paginaOculta) pausarBucle()
    else if (enViewport) iniciarBucle()
  }
  document.addEventListener('visibilitychange', alCambiarVisibilidad)

  const alPerderContexto = (ev: Event): void => {
    ev.preventDefault()
    contextoPerdido = true
    pausarBucle()
  }
  const alRestaurarContexto = (): void => {
    contextoPerdido = false
    iniciarBucle()
  }
  renderer.domElement.addEventListener('webglcontextlost', alPerderContexto)
  renderer.domElement.addEventListener('webglcontextrestored', alRestaurarContexto)

  limpiarEscena = () => {
    pausarBucle()
    if (temporizadorAuto) {
      window.clearInterval(temporizadorAuto)
      temporizadorAuto = 0
    }
    resizeObserver?.disconnect()
    resizeObserver = null
    intersectionObserver?.disconnect()
    intersectionObserver = null
    mqlMovimiento?.removeEventListener('change', alCambiarMovimiento)
    mqlMovimiento = null
    document.removeEventListener('visibilitychange', alCambiarVisibilidad)
    renderer.domElement.removeEventListener('webglcontextlost', alPerderContexto)
    renderer.domElement.removeEventListener('webglcontextrestored', alRestaurarContexto)

    escena.traverse((objeto) => {
      const recurso = objeto as THREE.Object3D & {
        geometry?: THREE.BufferGeometry
        material?: THREE.Material | THREE.Material[]
      }
      recurso.geometry?.dispose()
      if (Array.isArray(recurso.material)) {
        recurso.material.forEach((m) => m.dispose())
      } else {
        recurso.material?.dispose()
      }
    })

    texturas.disponer()
    entornoPbr.dispose()
    renderer.dispose()
    try {
      renderer.forceContextLoss()
    } catch {
      // Algunos navegadores ignoran forceContextLoss tras desmontar.
    }
    if (renderer.domElement.parentNode === host) {
      host.removeChild(renderer.domElement)
    }
  }
})

onBeforeUnmount(() => {
  limpiarEscena?.()
  limpiarEscena = null
})
</script>

<template>
  <div
    v-if="modoFondo"
    ref="contenedorRef"
    class="pointer-events-none relative h-full w-full select-none"
    aria-hidden="true"
  >
    <div
      v-if="!errorWebgl"
      ref="canvasHostRef"
      class="h-full w-full"
    />
  </div>

  <div v-else class="flex flex-col items-center space-y-5">
    <!-- Escenario libre y limpio sin recuadros invasivos para que la escultura flote en negro puro -->
    <div
      ref="contenedorRef"
      class="relative mx-auto h-[400px] w-full max-w-[660px] sm:h-[460px] [mask-image:radial-gradient(ellipse_at_center,black_58%,transparent_96%)]"
      role="region"
      aria-label="Escultura interactiva coin-flip SISGESST"
    >
      <div
        class="pointer-events-none absolute inset-0"
        style="background: radial-gradient(circle at 50% 50%, rgba(45, 212, 191, 0.08) 0%, rgba(163, 230, 53, 0.03) 36%, #000000 76%)"
        aria-hidden="true"
      />

      <!-- Mira óptica minimalista detrás del medallón -->
      <svg
        class="pointer-events-none absolute inset-0 h-full w-full opacity-35"
        viewBox="0 0 660 460"
        preserveAspectRatio="xMidYMid meet"
        aria-hidden="true"
      >
        <circle cx="330" cy="230" r="168" fill="none" stroke="rgba(148,163,184,0.22)" stroke-width="1" stroke-dasharray="3 7" />
        <line x1="120" y1="230" x2="540" y2="230" stroke="rgba(148,163,184,0.12)" stroke-width="1" />
        <line x1="330" y1="36" x2="330" y2="424" stroke="rgba(148,163,184,0.12)" stroke-width="1" />
      </svg>

      <!-- Fallback accesible sin WebGL -->
      <div
        v-if="errorWebgl"
        class="relative z-10 flex h-full flex-col items-center justify-center gap-4 text-center"
      >
        <button
          type="button"
          class="flex h-52 w-52 flex-col items-center justify-center rounded-full border-2 border-[#A3E635]/60 bg-[#050B07] p-5 shadow-[0_0_45px_rgba(163,230,53,0.16)] transition hover:scale-105"
          @click="avanzarFase(1)"
        >
          <ShieldCheck class="mb-2 h-9 w-9 text-[#A3E635]" aria-hidden="true" />
          <span class="font-mono text-xs font-bold uppercase tracking-[0.14em] text-white">
            {{ faseActiva.codigo }} · {{ faseActiva.etiqueta }}
          </span>
          <span class="mt-1 text-xs text-[#9FB3C8]">{{ faseActiva.titulo }}</span>
        </button>
      </div>

      <!-- Canvas WebGL 3D -->
      <div
        v-else
        ref="canvasHostRef"
        class="relative z-10 h-full w-full touch-none select-none"
        :class="arrastrando ? 'cursor-grabbing' : 'cursor-grab'"
        @pointerdown="alBajarPuntero"
        @pointermove="alMoverPuntero"
        @pointerup="alSoltarPuntero"
        @pointercancel="alSoltarPuntero"
        @pointerleave="alSoltarPuntero"
      />
    </div>

    <!-- Selector sutil debajo de la escultura (cero intrusión sobre el 3D) -->
    <div class="flex flex-wrap items-center justify-center gap-2">
      <button
        type="button"
        class="inline-flex items-center gap-1.5 rounded-lg border border-[#A3E635]/40 bg-[#060E09] px-3 py-1.5 font-mono text-[11px] font-semibold text-[#A3E635] transition hover:border-[#A3E635] hover:text-white"
        @click="avanzarFase(1)"
      >
        <RefreshCw class="h-3.5 w-3.5" aria-hidden="true" />
        Voltear
      </button>

      <button
        v-for="(fase, idx) in FASES"
        :key="fase.id"
        type="button"
        :aria-pressed="indiceFase === idx"
        class="rounded-lg border px-2.5 py-1.5 font-mono text-[11px] transition"
        :class="
          indiceFase === idx
            ? 'border-[#2DD4BF] bg-[#0B1C18] text-white'
            : 'border-white/10 bg-[#040906] text-[#9FB3C8] hover:border-white/25 hover:text-white'
        "
        @click="seleccionarFase(idx)"
      >
        {{ fase.codigo }} {{ fase.etiqueta }}
      </button>
    </div>

    <p class="font-mono text-[10px] uppercase tracking-[0.16em] text-[#9FB3C8]">
      {{ faseActiva.titulo }} · Haz clic o arrastra la moneda para girar en 3D
    </p>
  </div>
</template>
