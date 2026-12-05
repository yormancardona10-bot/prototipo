<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { crearEntornoEstudioDomo, generarDomoTexturasPBR } from './domoTexturas'
import {
  agregarAuraObjeto,
  construirObjetosSSTRealistas,
  crearMaterialesDomo,
} from './domoObjetosSST'
import { Activity, AlertTriangle, ClipboardCheck, Cpu, FileCheck2, Orbit } from '@lucide/vue'

interface EstrellaConfig {
  id: string
  titulo: string
  etiqueta: string
  ruta: string
  color: string
  sateliteIdx: number
}

const ESTRELLAS: ReadonlyArray<EstrellaConfig> = [
  {
    id: 'mando',
    titulo: 'Centro de Mando',
    etiqueta: '01 HUB',
    ruta: '/app',
    color: '#A3E635',
    sateliteIdx: 3, // Botiquín de Primeros Auxilios
  },
  {
    id: 'gemelo',
    titulo: 'Gemelo Digital 3D',
    etiqueta: '3D LIVE',
    ruta: '/app/gemelo',
    color: '#2DD4BF',
    sateliteIdx: 5, // Cámara de Inspección Industrial
  },
  {
    id: 'gtc45',
    titulo: 'Matriz GTC-45',
    etiqueta: '36 RIESGOS',
    ruta: '/app/gtc45',
    color: '#F59E0B',
    sateliteIdx: 4, // Señal de Advertencia Triangular
  },
  {
    id: 'res0312',
    titulo: 'Resolución 0312',
    etiqueta: '21 EST.',
    ruta: '/app/autoevaluacion',
    color: '#22C55E',
    sateliteIdx: 0, // Casco de Seguridad Industrial
  },
  {
    id: 'informe',
    titulo: 'Informe Ejecutivo',
    etiqueta: 'ACTA PDF',
    ruta: '/app/autoevaluacion/informe',
    color: '#38BDF8',
    sateliteIdx: 2, // Extintor Multipropósito PQS
  },
]

const emit = defineEmits<{
  (e: 'navegar', ruta: string): void
}>()

const contenedorRef = ref<HTMLElement | null>(null)
const canvasHostRef = ref<HTMLElement | null>(null)
const botonRefs = ref<Array<HTMLButtonElement | null>>([])

function soportaWebGL(): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false
  try {
    const canvas = document.createElement('canvas')
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext('webgl2') || canvas.getContext('webgl')),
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

function crearGeometriaEngranajePrecision(
  dientes: number,
  rExt: number,
  rInt: number,
  grosor: number,
): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape()
  const paso = (Math.PI * 2) / dientes
  for (let i = 0; i < dientes; i++) {
    const a0 = i * paso
    const a1 = a0 + paso * 0.18
    const a2 = a0 + paso * 0.32
    const a3 = a0 + paso * 0.68
    const a4 = a0 + paso * 0.82
    if (i === 0) shape.moveTo(Math.cos(a0) * rInt, Math.sin(a0) * rInt)
    else shape.lineTo(Math.cos(a0) * rInt, Math.sin(a0) * rInt)
    shape.lineTo(Math.cos(a1) * rInt, Math.sin(a1) * rInt)
    shape.lineTo(Math.cos(a2) * rExt, Math.sin(a2) * rExt)
    shape.lineTo(Math.cos(a3) * rExt, Math.sin(a3) * rExt)
    shape.lineTo(Math.cos(a4) * rInt, Math.sin(a4) * rInt)
  }
  shape.closePath()

  const hueco = new THREE.Path()
  hueco.absarc(0, 0, rInt * 0.34, 0, Math.PI * 2, true)
  shape.holes.push(hueco)

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: grosor,
    bevelEnabled: true,
    bevelThickness: 0.011,
    bevelSize: 0.009,
    bevelSegments: 3,
  })
  geo.rotateX(-Math.PI / 2)
  geo.translate(0, -grosor / 2, 0)
  return geo
}

function crearPaginaCurvaLibro(lado: -1 | 1, ancho: number, fondo: number, grosor: number): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape()
  const pasos = 14
  const puntosSup: THREE.Vector2[] = []
  const puntosInf: THREE.Vector2[] = []

  for (let i = 0; i <= pasos; i++) {
    const u = i / pasos
    const x = lado * u * ancho
    const arco = Math.sin(u * Math.PI) * 0.028 + u * 0.01
    puntosSup.push(new THREE.Vector2(x, arco + grosor))
    puntosInf.push(new THREE.Vector2(x, arco))
  }

  if (lado === 1) {
    shape.moveTo(puntosSup[0].x, puntosSup[0].y)
    for (let i = 1; i < puntosSup.length; i++) shape.lineTo(puntosSup[i].x, puntosSup[i].y)
    for (let i = puntosInf.length - 1; i >= 0; i--) shape.lineTo(puntosInf[i].x, puntosInf[i].y)
  } else {
    shape.moveTo(puntosSup[puntosSup.length - 1].x, puntosSup[puntosSup.length - 1].y)
    for (let i = puntosSup.length - 2; i >= 0; i--) shape.lineTo(puntosSup[i].x, puntosSup[i].y)
    for (let i = 0; i < puntosInf.length; i++) shape.lineTo(puntosInf[i].x, puntosInf[i].y)
  }
  shape.closePath()

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: fondo,
    bevelEnabled: true,
    bevelSize: 0.003,
    bevelThickness: 0.003,
    bevelSegments: 2,
  })
  geo.translate(0, 0, -fondo / 2)
  return geo
}

const errorWebgl = ref(!soportaWebGL())
const estrellaActivaId = ref<string | null>(null)

function iconoEstrella(id: string) {
  switch (id) {
    case 'mando':
      return Activity
    case 'gemelo':
      return Cpu
    case 'gtc45':
      return AlertTriangle
    case 'res0312':
      return ClipboardCheck
    default:
      return FileCheck2
  }
}

function estrellaActivaActual(): EstrellaConfig | undefined {
  return ESTRELLAS.find((item) => item.id === estrellaActivaId.value)
}

function asignarBotonRef(el: unknown, indice: number): void {
  botonRefs.value[indice] = el instanceof HTMLButtonElement ? el : null
}

function alEntrarEstrella(id: string): void {
  estrellaActivaId.value = id
}

function alSalirEstrella(id: string): void {
  if (estrellaActivaId.value === id) {
    estrellaActivaId.value = null
  }
}

let frameId = 0
let timerSoftware = 0
let resizeObserver: ResizeObserver | null = null
let intersectionObserver: IntersectionObserver | null = null
let mqlMovimiento: MediaQueryList | null = null
let limpiarEscena: (() => void) | null = null

const puntero = { x: 0, y: 0 }
let rectContenedor: DOMRect | null = null

function actualizarRectContenedor(): void {
  const contenedor = contenedorRef.value
  if (contenedor) rectContenedor = contenedor.getBoundingClientRect()
}

function alMoverPuntero(evento: PointerEvent): void {
  const rect = rectContenedor
  if (!rect || rect.width <= 0 || rect.height <= 0) return
  puntero.x = ((evento.clientX - rect.left) / rect.width) * 2 - 1
  puntero.y = -(((evento.clientY - rect.top) / rect.height) * 2 - 1)
}

function alSalirPuntero(): void {
  puntero.x = 0
  puntero.y = 0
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

  let ancho = contenedor.clientWidth || 960
  let alto = contenedor.clientHeight || 440

  renderer.outputColorSpace = THREE.SRGBColorSpace
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 0.78
  renderer.setPixelRatio(softwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 1.5))
  renderer.setSize(ancho, alto)
  renderer.setClearColor(0x020503, 0)
  renderer.shadowMap.enabled = !softwareGl
  renderer.shadowMap.type = THREE.PCFSoftShadowMap
  renderer.domElement.style.display = 'block'
  renderer.domElement.style.width = '100%'
  renderer.domElement.style.height = '100%'
  host.appendChild(renderer.domElement)

  const escena = new THREE.Scene()
  const camara = new THREE.PerspectiveCamera(33, ancho / alto, 0.1, 80)
  camara.position.set(0, 3.65, 9.85)
  camara.lookAt(0, 0.2, 0)

  const entornoPbr = crearEntornoEstudioDomo(renderer)
  escena.environment = entornoPbr

  const maxAniso = renderer.capabilities.getMaxAnisotropy()
  const tex = generarDomoTexturasPBR(maxAniso)
  const mats = crearMaterialesDomo(tex, softwareGl)

  // Iluminación idéntica al domo cristalino original sin brillos encandilantes
  escena.add(new THREE.HemisphereLight(0xa7f3d0, 0x030705, 0.36))

  const luzClave = new THREE.DirectionalLight(0xe2e8f0, 0.88)
  luzClave.position.set(5.5, 9.5, 6.2)
  if (!softwareGl) {
    luzClave.castShadow = true
    luzClave.shadow.mapSize.set(1024, 1024)
    luzClave.shadow.camera.near = 1
    luzClave.shadow.camera.far = 26
    const d = 4.6
    luzClave.shadow.camera.left = -d
    luzClave.shadow.camera.right = d
    luzClave.shadow.camera.top = d
    luzClave.shadow.camera.bottom = -d
    luzClave.shadow.bias = -0.0004
    luzClave.shadow.normalBias = 0.02
    luzClave.shadow.radius = 3
  }
  escena.add(luzClave)

  const luzRecorteCian = new THREE.DirectionalLight(0x2dd4bf, 0.42)
  luzRecorteCian.position.set(-6.5, 3.8, 3.8)
  escena.add(luzRecorteCian)

  const luzContraLima = new THREE.DirectionalLight(0x84cc16, 0.28)
  luzContraLima.position.set(4.5, 2.2, -6.2)
  escena.add(luzContraLima)

  const luzNucleo = new THREE.PointLight(0x2dd4bf, 0.45, 5.2)
  luzNucleo.position.set(0, 0.65, 0)
  escena.add(luzNucleo)

  const grupoRaiz = new THREE.Group()
  grupoRaiz.position.y = -0.18
  escena.add(grupoRaiz)

  // ---------------------------------------------------------------------------
  // 1. CHASIS MECANIZADO EN TORNO + PERNOS INSTANCIADOS + PCB
  // ---------------------------------------------------------------------------
  const grupoDomo = new THREE.Group()
  grupoRaiz.add(grupoDomo)

  const perfilChasis: THREE.Vector2[] = [
    new THREE.Vector2(0, -0.22),
    new THREE.Vector2(1.56, -0.22),
    new THREE.Vector2(1.66, -0.18),
    new THREE.Vector2(1.68, -0.09),
    new THREE.Vector2(1.61, -0.04),
    new THREE.Vector2(1.56, 0.01),
    new THREE.Vector2(1.46, 0.01),
    new THREE.Vector2(1.46, -0.03),
    new THREE.Vector2(0, -0.03),
  ]
  const chasisMesh = new THREE.Mesh(new THREE.LatheGeometry(perfilChasis, 96), mats.aluminioOscuro)
  chasisMesh.receiveShadow = true
  chasisMesh.castShadow = true
  grupoDomo.add(chasisMesh)

  const biselTitanio = new THREE.Mesh(
    new THREE.TorusGeometry(1.54, 0.042, 20, 128),
    mats.titanioCepillado,
  )
  biselTitanio.rotation.x = Math.PI / 2
  biselTitanio.position.y = 0.008
  biselTitanio.castShadow = true
  biselTitanio.receiveShadow = true
  grupoDomo.add(biselTitanio)

  const guiaOptica = new THREE.Mesh(
    new THREE.TorusGeometry(1.475, 0.012, 12, 128),
    mats.acentoCian,
  )
  guiaOptica.rotation.x = Math.PI / 2
  guiaOptica.position.y = 0.018
  grupoDomo.add(guiaOptica)

  const pernosCount = 24
  const pernoGeo = new THREE.CylinderGeometry(0.022, 0.022, 0.026, 6)
  const pernosMesh = new THREE.InstancedMesh(pernoGeo, mats.cromoPulido, pernosCount)
  const dummyMat = new THREE.Object3D()
  for (let i = 0; i < pernosCount; i++) {
    const a = (i / pernosCount) * Math.PI * 2
    dummyMat.position.set(Math.cos(a) * 1.54, 0.042, Math.sin(a) * 1.54)
    dummyMat.rotation.set(0, -a, 0)
    dummyMat.updateMatrix()
    pernosMesh.setMatrixAt(i, dummyMat.matrix)
  }
  pernosMesh.instanceMatrix.needsUpdate = true
  pernosMesh.computeBoundingSphere()
  grupoDomo.add(pernosMesh)

  const pisoCircuitoMat = new THREE.MeshStandardMaterial({
    map: tex.pcbAlbedo,
    normalMap: tex.pcbNormal,
    normalScale: new THREE.Vector2(1.4, 1.4),
    roughnessMap: tex.pcbRoughness,
    emissiveMap: tex.pcbEmissive,
    emissive: new THREE.Color(0x14b8a6),
    emissiveIntensity: 0.34,
    metalness: 0.22,
    roughness: 0.78,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  })
  const pisoCircuito = new THREE.Mesh(new THREE.CircleGeometry(1.465, 96), pisoCircuitoMat)
  pisoCircuito.rotation.x = -Math.PI / 2
  pisoCircuito.position.y = -0.02
  pisoCircuito.receiveShadow = true
  grupoDomo.add(pisoCircuito)

  const smdCount = 24
  const smdGeo = new RoundedBoxGeometry(0.068, 0.026, 0.036, 2, 0.005)
  const smdMesh = new THREE.InstancedMesh(smdGeo, mats.bronceMecanizado, smdCount)
  for (let i = 0; i < smdCount; i++) {
    const a = (i / smdCount) * Math.PI * 2 + 0.13
    const rad = i % 2 === 0 ? 1.18 : 0.96
    dummyMat.position.set(Math.cos(a) * rad, -0.006, Math.sin(a) * rad)
    dummyMat.rotation.set(0, -a + Math.PI / 2, 0)
    dummyMat.updateMatrix()
    smdMesh.setMatrixAt(i, dummyMat.matrix)
  }
  smdMesh.instanceMatrix.needsUpdate = true
  smdMesh.computeBoundingSphere()
  smdMesh.castShadow = true
  smdMesh.receiveShadow = true
  grupoDomo.add(smdMesh)

  // ---------------------------------------------------------------------------
  // 2. INTERIOR DEL DOMO: NÚCLEO, HÉLICE, ENGRANAJES, MONITOR OLED Y LIBRO
  // ---------------------------------------------------------------------------
  const grupoInternos = new THREE.Group()
  grupoDomo.add(grupoInternos)

  const aoMat = new THREE.MeshBasicMaterial({
    map: tex.aoContacto,
    transparent: true,
    opacity: 0.82,
    depthWrite: false,
  })
  const agregarAoSuelo = (x: number, z: number, radio: number) => {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(radio * 2, radio * 2), aoMat)
    p.rotation.x = -Math.PI / 2
    p.position.set(x, -0.012, z)
    grupoInternos.add(p)
  }
  agregarAoSuelo(0, 0, 0.5)
  agregarAoSuelo(-0.56, 0.36, 0.42)
  agregarAoSuelo(0.56, 0.34, 0.36)
  agregarAoSuelo(0.02, -0.62, 0.32)
  agregarAoSuelo(-0.54, 0.18, 0.38)
  agregarAoSuelo(0.56, 0.14, 0.38)

  const zocaloChip = new THREE.Mesh(
    new RoundedBoxGeometry(0.46, 0.07, 0.46, 3, 0.015),
    mats.aluminioOscuro,
  )
  zocaloChip.position.y = 0.025
  zocaloChip.castShadow = true
  zocaloChip.receiveShadow = true

  const anilloDisipador = new THREE.Mesh(
    new THREE.CylinderGeometry(0.185, 0.21, 0.045, 32),
    mats.titanioCepillado,
  )
  anilloDisipador.position.y = 0.075
  anilloDisipador.castShadow = true

  const silicioChip = new THREE.Mesh(
    new RoundedBoxGeometry(0.24, 0.032, 0.24, 3, 0.008),
    mats.titanioCepillado,
  )
  silicioChip.position.y = 0.105
  const marcoSilicio = new THREE.Mesh(
    new THREE.TorusGeometry(0.135, 0.008, 10, 40),
    mats.acentoCian,
  )
  marcoSilicio.rotation.x = Math.PI / 2
  marcoSilicio.position.y = 0.122

  const pinesMesh = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.018, 0.016, 0.042),
    mats.bronceMecanizado,
    16,
  )
  for (let i = 0; i < 16; i++) {
    const lado = Math.floor(i / 4)
    const pos = ((i % 4) - 1.5) * 0.09
    if (lado === 0) {
      dummyMat.position.set(pos, 0.018, 0.245)
      dummyMat.rotation.set(0, 0, 0)
    } else if (lado === 1) {
      dummyMat.position.set(pos, 0.018, -0.245)
      dummyMat.rotation.set(0, 0, 0)
    } else if (lado === 2) {
      dummyMat.position.set(0.245, 0.018, pos)
      dummyMat.rotation.set(0, Math.PI / 2, 0)
    } else {
      dummyMat.position.set(-0.245, 0.018, pos)
      dummyMat.rotation.set(0, Math.PI / 2, 0)
    }
    dummyMat.updateMatrix()
    pinesMesh.setMatrixAt(i, dummyMat.matrix)
  }
  pinesMesh.instanceMatrix.needsUpdate = true
  pinesMesh.computeBoundingSphere()
  grupoInternos.add(zocaloChip, anilloDisipador, silicioChip, marcoSilicio, pinesMesh)

  const hazVolumetricoMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uColorA: { value: new THREE.Color(0x2dd4bf) },
      uColorB: { value: new THREE.Color(0xa3e635) },
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewDir;
      void main() {
        vUv = uv;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vViewDir = normalize(-mv.xyz);
        vNormalView = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewDir;
      uniform float uTime;
      uniform vec3 uColorA;
      uniform vec3 uColorB;
      void main() {
        float rim = pow(abs(dot(normalize(vNormalView), normalize(vViewDir))), 1.45);
        float verticalFade = smoothstep(0.0, 0.18, vUv.y) * smoothstep(1.0, 0.25, vUv.y);
        float pulse = 0.78 + 0.22 * sin(vUv.y * 12.0 - uTime * 2.8);
        vec3 col = mix(uColorA, uColorB, vUv.y * 0.65);
        gl_FragColor = vec4(col, rim * verticalFade * pulse * 0.11);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  })
  const hazNucleo = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.42, 1.08, 32, 1, true),
    hazVolumetricoMat,
  )
  hazNucleo.position.y = 0.64
  grupoInternos.add(hazNucleo)

  const auraChip = agregarAuraObjeto(zocaloChip, 0x38bdf8, tex, 0.36, 0.52, 0.14)

  const matEngranajeEsmeralda = new THREE.MeshPhysicalMaterial({
    color: 0x0d9488,
    normalMap: tex.titanioNormal,
    normalScale: new THREE.Vector2(0.24, 0.24),
    metalness: 0.78,
    roughness: 0.38,
    ...(softwareGl ? {} : { clearcoat: 0.12 }),
    envMapIntensity: 0.45,
  })

  const construirEngranajeCompuesto = (
    dientes: number,
    rExt: number,
    rInt: number,
    mat: THREE.Material,
  ): THREE.Group => {
    const g = new THREE.Group()
    const corona = new THREE.Mesh(crearGeometriaEngranajePrecision(dientes, rExt, rInt, 0.058), mat)
    corona.castShadow = true
    corona.receiveShadow = true
    const buje = new THREE.Mesh(new THREE.CylinderGeometry(rInt * 0.55, rInt * 0.58, 0.08, 24), mats.titanioCepillado)
    buje.castShadow = true
    const ejeBronce = new THREE.Mesh(new THREE.CylinderGeometry(rInt * 0.24, rInt * 0.24, 0.105, 16), mats.bronceMecanizado)
    g.add(corona, buje, ejeBronce)
    return g
  }

  const engranaje1 = construirEngranajeCompuesto(14, 0.37, 0.29, mats.titanioCepillado)
  engranaje1.position.set(-0.56, 0.044, 0.36)
  const auraEng1 = agregarAuraObjeto(engranaje1, 0x94a3b8, tex, 0.3, 0.42, 0.05)
  const engranaje2 = construirEngranajeCompuesto(12, 0.31, 0.24, matEngranajeEsmeralda)
  engranaje2.position.set(0.56, 0.044, 0.34)
  const auraEng2 = agregarAuraObjeto(engranaje2, 0x10b981, tex, 0.28, 0.48, 0.05)
  const engranaje3 = construirEngranajeCompuesto(10, 0.27, 0.21, mats.bronceMecanizado)
  engranaje3.position.set(0.02, 0.044, -0.6)
  const auraEng3 = agregarAuraObjeto(engranaje3, 0xf59e0b, tex, 0.25, 0.46, 0.05)
  grupoInternos.add(engranaje1, engranaje2, engranaje3)

  const grupoMonitor = new THREE.Group()
  grupoMonitor.position.set(-0.52, 0.68, 0.24)
  grupoMonitor.rotation.set(-0.08, 0.38, 0)
  grupoMonitor.scale.setScalar(1.16)

  const marcoMonitor = new THREE.Mesh(
    new RoundedBoxGeometry(0.64, 0.42, 0.044, 3, 0.012),
    mats.aluminioOscuro,
  )
  marcoMonitor.castShadow = true
  const biselMonitor = new THREE.Mesh(
    new RoundedBoxGeometry(0.665, 0.445, 0.026, 3, 0.01),
    mats.titanioCepillado,
  )
  biselMonitor.position.z = -0.008

  const pantallaOled = new THREE.Mesh(
    new THREE.PlaneGeometry(0.56, 0.34),
    new THREE.MeshBasicMaterial({ map: tex.monitorEcg.tex }),
  )
  pantallaOled.position.z = 0.0235

  const vidrioMonitor = new THREE.Mesh(
    new THREE.PlaneGeometry(0.57, 0.35),
    new THREE.MeshPhysicalMaterial({
      color: 0xdbeafe,
      transparent: true,
      opacity: 0.03,
      roughness: 0.16,
      clearcoat: 0.1,
      envMapIntensity: 0.18,
      depthWrite: false,
    }),
  )
  vidrioMonitor.position.z = 0.026

  const brazoMonitor = new THREE.Mesh(
    new THREE.CylinderGeometry(0.016, 0.022, 0.42, 14),
    mats.titanioCepillado,
  )
  brazoMonitor.position.set(0, -0.39, -0.04)

  grupoMonitor.add(biselMonitor, marcoMonitor, pantallaOled, vidrioMonitor, brazoMonitor)
  const auraMonitor = agregarAuraObjeto(grupoMonitor, 0x2dd4bf, tex, 0.44, 0.56, 0.02)
  grupoInternos.add(grupoMonitor)

  const grupoLibro = new THREE.Group()
  grupoLibro.position.set(0.54, 0.64, 0.2)
  grupoLibro.rotation.set(0.4, -0.38, 0.04)
  grupoLibro.scale.setScalar(1.18)

  const cubiertaMat = new THREE.MeshPhysicalMaterial({
    color: 0x064e3b,
    normalMap: tex.polimeroNormal,
    normalScale: new THREE.Vector2(0.35, 0.35),
    roughness: 0.52,
    metalness: 0.14,
    ...(softwareGl ? {} : { clearcoat: 0.2 }),
  })
  const lomoLibro = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.39, 16), mats.bronceMecanizado)
  lomoLibro.rotation.x = Math.PI / 2
  lomoLibro.position.y = -0.005

  const tapaIzq = new THREE.Mesh(new RoundedBoxGeometry(0.29, 0.018, 0.39, 2, 0.005), cubiertaMat)
  tapaIzq.position.set(-0.15, -0.006, 0)
  tapaIzq.rotation.z = 0.06
  tapaIzq.castShadow = true

  const tapaDer = new THREE.Mesh(new RoundedBoxGeometry(0.29, 0.018, 0.39, 2, 0.005), cubiertaMat)
  tapaDer.position.set(0.15, -0.006, 0)
  tapaDer.rotation.z = -0.06
  tapaDer.castShadow = true

  const matPaginaLibro = new THREE.MeshStandardMaterial({
    map: tex.libroAlbedo,
    emissiveMap: tex.libroEmissive,
    emissive: new THREE.Color(0x2dd4bf),
    emissiveIntensity: 0.05,
    roughness: 0.78,
    metalness: 0.02,
  })
  const bloquePagIzq = new THREE.Mesh(crearPaginaCurvaLibro(-1, 0.265, 0.35, 0.026), matPaginaLibro)
  bloquePagIzq.castShadow = true
  const bloquePagDer = new THREE.Mesh(crearPaginaCurvaLibro(1, 0.265, 0.35, 0.026), matPaginaLibro)
  bloquePagDer.castShadow = true

  const marcapaginas = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.004, 0.42), mats.acentoLima)
  marcapaginas.position.set(0.01, 0.018, 0.03)
  marcapaginas.rotation.y = 0.12

  const mastilLibro = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.02, 0.36, 14), mats.titanioCepillado)
  mastilLibro.position.set(0, -0.2, -0.04)
  mastilLibro.rotation.x = -0.35

  grupoLibro.add(lomoLibro, tapaIzq, tapaDer, bloquePagIzq, bloquePagDer, marcapaginas, mastilLibro)
  const auraLibro = agregarAuraObjeto(grupoLibro, 0x34d399, tex, 0.42, 0.54, 0.04)
  grupoInternos.add(grupoLibro)

  const grupoHelice = new THREE.Group()
  grupoHelice.position.set(0, 0.22, -0.18)
  grupoHelice.scale.setScalar(1.12)
  const ptsA: THREE.Vector3[] = []
  const ptsB: THREE.Vector3[] = []
  const pasosH = 36
  for (let i = 0; i <= pasosH; i++) {
    const u = i / pasosH
    const y = u * 0.92
    const a = u * Math.PI * 2.4
    ptsA.push(new THREE.Vector3(Math.cos(a) * 0.135, y, Math.sin(a) * 0.135))
    ptsB.push(new THREE.Vector3(-Math.cos(a) * 0.135, y, -Math.sin(a) * 0.135))
  }
  const tuboA = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ptsA), 64, 0.018, 12, false),
    mats.acentoLima,
  )
  const tuboB = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ptsB), 64, 0.018, 12, false),
    mats.acentoCian,
  )
  grupoHelice.add(tuboA, tuboB)

  const geoBarraH = new THREE.CylinderGeometry(0.007, 0.007, 0.265, 8)
  const geoCapH = new THREE.SphereGeometry(0.022, 12, 10)
  for (let i = 1; i < 10; i++) {
    const u = i / 10
    const y = u * 0.92
    const a = u * Math.PI * 2.4
    const barra = new THREE.Mesh(geoBarraH, mats.cromoPulido)
    barra.position.set(0, y, 0)
    barra.rotation.z = Math.PI / 2
    barra.rotation.y = -a
    const cap1 = new THREE.Mesh(geoCapH, mats.acentoLima)
    cap1.position.set(Math.cos(a) * 0.135, y, Math.sin(a) * 0.135)
    const cap2 = new THREE.Mesh(geoCapH, mats.acentoCian)
    cap2.position.set(-Math.cos(a) * 0.135, y, -Math.sin(a) * 0.135)
    grupoHelice.add(barra, cap1, cap2)
  }
  const auraHelice = agregarAuraObjeto(grupoHelice, 0xa3e635, tex, 0.44, 0.56, 0.46)
  grupoInternos.add(grupoHelice)

  const domoGeo = new THREE.SphereGeometry(1.48, 64, 42, 0, Math.PI * 2, 0, Math.PI * 0.52)
  const domoCristal = new THREE.Mesh(domoGeo, mats.cristalOptico)
  domoCristal.renderOrder = 3
  grupoDomo.add(domoCristal)

  const domoFresnelMat = new THREE.ShaderMaterial({
    uniforms: {
      uColorA: { value: new THREE.Color(0x2dd4bf) },
      uColorB: { value: new THREE.Color(0xa3e635) },
      uTime: { value: 0 },
    },
    vertexShader: `
      varying vec3 vNormalView;
      varying vec3 vViewPos;
      void main() {
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vViewPos = -mvPos.xyz;
        vNormalView = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      varying vec3 vNormalView;
      varying vec3 vViewPos;
      uniform vec3 uColorA;
      uniform vec3 uColorB;
      uniform float uTime;
      void main() {
        vec3 n = normalize(vNormalView);
        vec3 v = normalize(vViewPos);
        float fresnel = pow(1.0 - max(dot(n, v), 0.0), 5.2);
        float wave = 0.5 + 0.5 * sin(uTime * 1.0 + vNormalView.x * 2.4);
        vec3 col = mix(uColorA, uColorB, wave * 0.3);
        gl_FragColor = vec4(col, fresnel * 0.14);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  })
  const domoFresnel = new THREE.Mesh(domoGeo, domoFresnelMat)
  domoFresnel.scale.setScalar(1.004)
  domoFresnel.renderOrder = 4
  grupoDomo.add(domoFresnel)

  // ---------------------------------------------------------------------------
  // 3. ANILLOS ORBITALES + BOKEH + 6 OBJETOS SST REALISTAS CONECTADOS A BOTONES
  // ---------------------------------------------------------------------------
  const grupoOrbitas = new THREE.Group()
  grupoOrbitas.position.y = 0.08
  grupoRaiz.add(grupoOrbitas)

  const specsAnillos = [
    { radio: 1.94, grosor: 0.008, metal: true, color: 0x2dd4bf, opacidad: 0.24, vel: 0.14, arco: Math.PI * 2 },
    { radio: 2.34, grosor: 0.006, metal: false, color: 0x2dd4bf, opacidad: 0.22, vel: -0.1, arco: Math.PI * 1.68 },
    { radio: 2.78, grosor: 0.008, metal: true, color: 0x22c55e, opacidad: 0.22, vel: 0.08, arco: Math.PI * 2 },
    { radio: 3.22, grosor: 0.005, metal: false, color: 0xa3e635, opacidad: 0.18, vel: -0.07, arco: Math.PI * 1.52 },
    { radio: 3.64, grosor: 0.004, metal: false, color: 0x2dd4bf, opacidad: 0.12, vel: 0.05, arco: Math.PI * 2 },
  ]

  const anillosOrbitales: Array<{ mesh: THREE.Mesh; vel: number }> = []
  for (let i = 0; i < specsAnillos.length; i++) {
    const s = specsAnillos[i]
    const geo = new THREE.TorusGeometry(s.radio, s.grosor, 12, 140, s.arco)
    const mat = s.metal
      ? mats.aleacionOrbital
      : new THREE.MeshBasicMaterial({
          color: s.color,
          transparent: true,
          opacity: s.opacidad,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
    const m = new THREE.Mesh(geo, mat)
    m.rotation.x = Math.PI / 2
    m.rotation.z = i * 0.7
    m.position.y = -0.05
    grupoOrbitas.add(m)
    anillosOrbitales.push({ mesh: m, vel: s.vel })
  }

  const nodoOrbGeo = new THREE.SphereGeometry(0.036, 14, 12)
  const nodosOrbitales: Array<{ mesh: THREE.Mesh; radio: number; vel: number; fase: number }> = []
  for (let i = 0; i < 6; i++) {
    const m = new THREE.Mesh(
      nodoOrbGeo,
      i % 2 === 0 ? mats.acentoLima : mats.acentoCian,
    )
    grupoOrbitas.add(m)
    nodosOrbitales.push({
      mesh: m,
      radio: specsAnillos[i % specsAnillos.length].radio,
      vel: i % 2 === 0 ? 0.34 : -0.26,
      fase: i * 1.05,
    })
  }

  const totalParticulas = softwareGl ? 85 : 170
  const posPart = new Float32Array(totalParticulas * 3)
  const colPart = new Float32Array(totalParticulas * 3)
  const coloresPart = [new THREE.Color(0x22c55e), new THREE.Color(0x2dd4bf), new THREE.Color(0xa3e635)]
  for (let i = 0; i < totalParticulas; i++) {
    const ang = (i * 137.5 * Math.PI) / 180
    const rad = 1.7 + ((i * 37) % 100) * 0.034
    posPart[i * 3] = Math.cos(ang) * rad
    posPart[i * 3 + 1] = (((i * 23) % 100) / 100 - 0.3) * 2.7
    posPart[i * 3 + 2] = Math.sin(ang) * rad
    const c = coloresPart[i % coloresPart.length]
    colPart[i * 3] = c.r
    colPart[i * 3 + 1] = c.g
    colPart[i * 3 + 2] = c.b
  }
  const partGeo = new THREE.BufferGeometry()
  partGeo.setAttribute('position', new THREE.BufferAttribute(posPart, 3))
  partGeo.setAttribute('color', new THREE.BufferAttribute(colPart, 3))
  const partMat = new THREE.PointsMaterial({
    size: softwareGl ? 0.12 : 0.1,
    map: tex.bokehParticula,
    vertexColors: true,
    transparent: true,
    opacity: 0.44,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  })
  const campoParticulas = new THREE.Points(partGeo, partMat)
  grupoRaiz.add(campoParticulas)

  const gruposSST = construirObjetosSSTRealistas(mats, tex)
  const radiosOrbitaSST = [2.34, 2.78, 3.16, 2.78, 3.16, 2.34]
  const alturasSST = [0.2, 0.3, 0.18, 0.26, 0.24, 0.18]
  const satelitesSST = gruposSST.map((grupo, idx) => {
    grupo.scale.setScalar(0.88)
    grupo.userData.sateliteIdx = idx
    grupoOrbitas.add(grupo)
    return {
      grupo,
      radio: radiosOrbitaSST[idx],
      angBase: 0.42 + (idx * Math.PI * 2) / gruposSST.length,
      altBase: alturasSST[idx],
    }
  })

  const aurasInternas = [auraChip, auraEng1, auraEng2, auraEng3, auraMonitor, auraLibro, auraHelice]
  const aurasOrbitales = satelitesSST
    .map((s) => s.grupo.getObjectByName('auraObjeto'))
    .filter((a): a is THREE.Object3D => Boolean(a))

  renderer.compile(escena, camara)

  // Raycaster para permitir clic directo sobre los objetos 3D que orbitan el domo
  const raycaster = new THREE.Raycaster()
  const punteroNdc = new THREE.Vector2()
  let downPos = { x: 0, y: 0 }
  const alBajarPunteroCanvas = (ev: PointerEvent) => {
    downPos = { x: ev.clientX, y: ev.clientY }
  }
  const alSubirPunteroCanvas = (ev: PointerEvent) => {
    if (Math.hypot(ev.clientX - downPos.x, ev.clientY - downPos.y) > 8) return
    const rect = renderer.domElement.getBoundingClientRect()
    if (rect.width <= 0 || rect.height <= 0) return
    punteroNdc.set(
      ((ev.clientX - rect.left) / rect.width) * 2 - 1,
      -(((ev.clientY - rect.top) / rect.height) * 2 - 1),
    )
    raycaster.setFromCamera(punteroNdc, camara)
    const hits = raycaster.intersectObjects(gruposSST, true)
    if (hits.length === 0) return
    let cur: THREE.Object3D | null = hits[0].object
    while (cur && cur.userData.sateliteIdx === undefined) cur = cur.parent
    const idx = cur?.userData.sateliteIdx as number | undefined
    if (idx === undefined) return
    const estrella = ESTRELLAS.find((e) => e.sateliteIdx === idx)
    emit('navegar', estrella?.ruta ?? '/app/procesos')
  }
  renderer.domElement.addEventListener('pointerdown', alBajarPunteroCanvas)
  renderer.domElement.addEventListener('pointerup', alSubirPunteroCanvas)

  const vecMundo = new THREE.Vector3()
  const vecProyectado = new THREE.Vector3()
  const puntosProy = ESTRELLAS.map(() => ({ x: 0, y: 0, profundidad: 0, w: 146, h: 42 }))

  const ultimoEstiloBotones = ESTRELLAS.map(() => ({ transform: '', opacity: '', zIndex: '' }))

  const actualizarProyeccionBotones = (): void => {
    const mitadAncho = ancho * 0.5
    const mitadAlto = alto * 0.5
    if (mitadAncho <= 0 || mitadAlto <= 0) return

    const radioDomoX = Math.min(mitadAncho, mitadAlto) * 0.64
    const radioDomoY = Math.min(mitadAncho, mitadAlto) * 0.45

    for (let i = 0; i < ESTRELLAS.length; i++) {
      const estrella = ESTRELLAS[i]
      const sat = satelitesSST[estrella.sateliteIdx]
      const boton = botonRefs.value[i]
      const p = puntosProy[i]
      sat.grupo.getWorldPosition(vecMundo)
      vecProyectado.copy(vecMundo).project(camara)

      p.x = (vecProyectado.x * 0.5 + 0.5) * ancho
      p.y = (-vecProyectado.y * 0.5 + 0.5) * alto
      p.profundidad = Math.max(-1, Math.min(1, vecMundo.z / 3.4))
      if (boton) {
        p.w = Math.max(126, boton.offsetWidth || 146)
        p.h = Math.max(36, boton.offsetHeight || 42)
      }
    }

    const despejarDomo = (): void => {
      for (let i = 0; i < puntosProy.length; i++) {
        const p = puntosProy[i]
        const rx = Math.min(mitadAncho - p.w * 0.5 - 14, radioDomoX + p.w * 0.5 + 18)
        const ry = Math.min(mitadAlto - p.h * 0.5 - 42, radioDomoY + p.h * 0.5 + 12)
        if (rx <= 12 || ry <= 12) continue
        const dxC = p.x - mitadAncho
        const dyC = p.y - mitadAlto
        const distNorm = Math.hypot(dxC / rx, dyC / ry)
        if (distNorm < 1) {
          const ang =
            distNorm > 0.02 ? Math.atan2(dyC / ry, dxC / rx) : (i * Math.PI * 2) / ESTRELLAS.length
          p.x = mitadAncho + Math.cos(ang) * rx
          p.y = mitadAlto + Math.sin(ang) * ry
        }
      }
    }

    const acotarContenedor = (): void => {
      for (let i = 0; i < puntosProy.length; i++) {
        const p = puntosProy[i]
        const padX = Math.max(78, p.w * 0.5 + 12)
        const padTop = Math.max(46, p.h * 0.5 + 26)
        const padBottom = Math.max(34, p.h * 0.5 + 32)
        p.x = Math.max(padX, Math.min(ancho - padX, p.x))
        p.y = Math.max(padTop, Math.min(alto - padBottom, p.y))
      }
    }

    for (let iter = 0; iter < 5; iter++) {
      despejarDomo()
      for (let i = 0; i < puntosProy.length; i++) {
        for (let j = i + 1; j < puntosProy.length; j++) {
          const a = puntosProy[i]
          const b = puntosProy[j]
          const minX = (a.w + b.w) * 0.5 + 12
          const minY = (a.h + b.h) * 0.5 + 10
          const dx = b.x - a.x
          const dy = b.y - a.y
          const solapeX = minX - Math.abs(dx)
          const solapeY = minY - Math.abs(dy)
          if (solapeX > 0 && solapeY > 0) {
            if (solapeY < solapeX) {
              const dir = dy >= 0 ? 1 : -1
              a.y -= dir * solapeY * 0.5
              b.y += dir * solapeY * 0.5
            } else {
              const dir = dx >= 0 ? 1 : -1
              a.x -= dir * solapeX * 0.5
              b.x += dir * solapeX * 0.5
            }
          }
        }
      }
      acotarContenedor()
    }
    despejarDomo()
    acotarContenedor()

    for (let i = 0; i < ESTRELLAS.length; i++) {
      const estrella = ESTRELLAS[i]
      const boton = botonRefs.value[i]
      if (!boton) continue
      const p = puntosProy[i]
      const esHover = estrellaActivaId.value === estrella.id
      const escala = esHover ? 1.06 : 0.92 + (p.profundidad + 1) * 0.04
      const opacidad = esHover ? 1 : 0.85 + (p.profundidad + 1) * 0.075
      const nextTransform = `translate3d(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px, 0) translate(-50%, -50%) scale(${escala.toFixed(3)})`
      const nextOpacity = opacidad.toFixed(2)
      const nextZ = esHover ? '30' : String(Math.round(15 + (p.profundidad + 1) * 6))

      const cache = ultimoEstiloBotones[i]
      if (cache.transform !== nextTransform) {
        boton.style.transform = nextTransform
        cache.transform = nextTransform
      }
      if (cache.opacity !== nextOpacity) {
        boton.style.opacity = nextOpacity
        cache.opacity = nextOpacity
      }
      if (cache.zIndex !== nextZ) {
        boton.style.zIndex = nextZ
        cache.zIndex = nextZ
      }
    }
  }

  mqlMovimiento = window.matchMedia('(prefers-reduced-motion: reduce)')
  let reducirMovimiento = mqlMovimiento.matches
  const alCambiarMovimiento = (ev: MediaQueryListEvent) => {
    reducirMovimiento = ev.matches
  }
  mqlMovimiento.addEventListener('change', alCambiarMovimiento)

  let enViewport = true
  let paginaOculta = false
  let contextoPerdido = false
  let activoBucle = false
  let ultimoMs = performance.now()
  let ultimoMonitorMs = -1000
  let tiempoOrbita = 0
  let factorVelocidad = 1

  function actualizarEscena(t: number, dt: number): void {
    const activa = estrellaActivaActual()
    const velObjetivo = reducirMovimiento ? 0 : activa ? 0.08 : 1
    factorVelocidad += (velObjetivo - factorVelocidad) * (reducirMovimiento ? 1 : 0.08)
    tiempoOrbita += dt * factorVelocidad

    const tAnim = reducirMovimiento ? 0 : t
    domoFresnelMat.uniforms.uTime.value = tAnim
    hazVolumetricoMat.uniforms.uTime.value = tAnim

    if (!reducirMovimiento) {
      engranaje1.rotation.y += dt * 0.72
      engranaje2.rotation.y -= dt * 0.86
      engranaje3.rotation.y += dt * 0.62

      grupoHelice.rotation.y = tAnim * 0.5
      grupoMonitor.position.y = 0.68 + Math.sin(tAnim * 1.35) * 0.025
      grupoLibro.position.y = 0.64 + Math.cos(tAnim * 1.2) * 0.025
      silicioChip.rotation.y = tAnim * 0.3

      grupoRaiz.rotation.y += (puntero.x * 0.16 - grupoRaiz.rotation.y) * 0.06
      grupoRaiz.rotation.x += (-puntero.y * 0.08 - grupoRaiz.rotation.x) * 0.06

      camara.position.x = Math.sin(tAnim * 0.2) * 0.34
      camara.lookAt(0, 0.2, 0)
      campoParticulas.rotation.y = tAnim * 0.05
    }

    if (!reducirMovimiento && t * 1000 - ultimoMonitorMs > 100) {
      tex.monitorEcg.actualizar(tAnim)
      ultimoMonitorMs = t * 1000
    }

    for (const anillo of anillosOrbitales) {
      anillo.mesh.rotation.z += dt * (reducirMovimiento ? 0 : anillo.vel * factorVelocidad)
    }

    for (const nodo of nodosOrbitales) {
      const a = nodo.fase + tiempoOrbita * nodo.vel
      nodo.mesh.position.set(Math.cos(a) * nodo.radio, -0.05, Math.sin(a) * nodo.radio)
    }

    for (let i = 0; i < satelitesSST.length; i++) {
      const sat = satelitesSST[i]
      const ang = sat.angBase + tiempoOrbita * 0.15
      sat.grupo.position.set(
        Math.cos(ang) * sat.radio,
        sat.altBase + (reducirMovimiento ? 0 : Math.sin(tAnim * 1.35 + i) * 0.1),
        Math.sin(ang) * sat.radio,
      )
      sat.grupo.rotation.y = -ang + Math.PI / 2 + Math.sin(tAnim * 0.65 + i) * 0.32

      const esHoverSat = activa?.sateliteIdx === i
      sat.grupo.scale.setScalar(esHoverSat ? 1.06 : 0.88)

      const aura = aurasOrbitales[i]
      if (aura && !reducirMovimiento) {
        const base = esHoverSat ? 1.32 : 1
        aura.scale.setScalar(base + Math.sin(tAnim * 2.1 + i * 1.1) * 0.06)
      }
    }

    if (!reducirMovimiento) {
      for (let i = 0; i < aurasInternas.length; i++) {
        aurasInternas[i].scale.setScalar(1 + Math.sin(tAnim * 1.8 + i * 0.9) * 0.05)
      }
    }

    grupoRaiz.updateMatrixWorld(true)
    camara.updateMatrixWorld(true)
    actualizarProyeccionBotones()
  }

  function renderizar(): void {
    renderer.render(escena, camara)
  }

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
          timerSoftware = window.setTimeout(cb, 70)
        }
      }
      timerSoftware = window.setTimeout(sondeo, 5)
    } else {
      timerSoftware = window.setTimeout(cb, 70)
    }
  }

  function ejecutarCuadro(ahoraMs: number): void {
    if (!activoBucle || contextoPerdido) return
    const dt = Math.min(0.05, Math.max(0.001, (ahoraMs - ultimoMs) / 1000))
    ultimoMs = ahoraMs
    actualizarEscena(ahoraMs * 0.001, dt)
    renderizar()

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

  actualizarEscena(0, 0.016)
  renderizar()
  iniciarBucle()

  actualizarRectContenedor()

  if (typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver(() => {
      ancho = contenedor.clientWidth || 960
      alto = contenedor.clientHeight || 440
      actualizarRectContenedor()
      camara.aspect = ancho / alto
      camara.updateProjectionMatrix()
      renderer.setSize(ancho, alto)
      actualizarProyeccionBotones()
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
  contenedor.addEventListener('pointerenter', actualizarRectContenedor, { passive: true })
  contenedor.addEventListener('pointermove', alMoverPuntero, { passive: true })
  contenedor.addEventListener('pointerleave', alSalirPuntero)

  limpiarEscena = () => {
    pausarBucle()
    resizeObserver?.disconnect()
    resizeObserver = null
    intersectionObserver?.disconnect()
    intersectionObserver = null
    mqlMovimiento?.removeEventListener('change', alCambiarMovimiento)
    mqlMovimiento = null
    document.removeEventListener('visibilitychange', alCambiarVisibilidad)
    contenedor.removeEventListener('pointerenter', actualizarRectContenedor)
    contenedor.removeEventListener('pointermove', alMoverPuntero)
    contenedor.removeEventListener('pointerleave', alSalirPuntero)
    rectContenedor = null
    renderer.domElement.removeEventListener('pointerdown', alBajarPunteroCanvas)
    renderer.domElement.removeEventListener('pointerup', alSubirPunteroCanvas)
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

    tex.disponer()
    entornoPbr.dispose()
    renderer.dispose()
    try {
      renderer.forceContextLoss()
    } catch {
      // Ignorar en navegadores sin soporte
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
    ref="contenedorRef"
    class="pointer-events-auto relative h-[380px] w-full overflow-hidden border-0 bg-transparent shadow-none sm:h-[430px] lg:h-[470px]"
    role="region"
    aria-label="Domo orbital 3D de navegación SISGESST"
  >
    <!-- Fallback elegante sin WebGL -->
    <div
      v-if="errorWebgl"
      class="flex h-full flex-col justify-between gap-4 p-6"
    >
      <div class="flex items-center gap-3">
        <div class="flex size-10 items-center justify-center rounded-lg border border-[#A3E635]/40 bg-[#0B1710] text-[#A3E635]">
          <Orbit class="size-5" />
        </div>
        <div>
          <p class="font-mono text-[11px] uppercase tracking-[0.16em] text-[#2DD4BF]">
            Núcleo Orbital SISGESST
          </p>
          <p class="text-sm font-semibold text-white">
            Acceso directo a los cinco módulos tácticos
          </p>
        </div>
      </div>

      <div class="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        <button
          v-for="estrella in ESTRELLAS"
          :key="estrella.id"
          type="button"
          class="flex items-center justify-between gap-3 rounded-lg border bg-[#08120C] px-3.5 py-3 text-left transition-colors hover:bg-[#0D1E14]"
          :style="{ borderColor: `${estrella.color}55` }"
          @click="emit('navegar', estrella.ruta)"
        >
          <span class="flex items-center gap-2.5">
            <span
              class="flex size-8 shrink-0 items-center justify-center rounded border"
              :style="{
                borderColor: `${estrella.color}66`,
                backgroundColor: `${estrella.color}18`,
                color: estrella.color,
              }"
            >
              <component :is="iconoEstrella(estrella.id)" class="size-4" aria-hidden="true" />
            </span>
            <span>
              <span class="block text-xs font-bold text-white">{{ estrella.titulo }}</span>
              <span class="block font-mono text-[10px] tracking-wider" :style="{ color: estrella.color }">
                {{ estrella.etiqueta }}
              </span>
            </span>
          </span>
        </button>
      </div>
    </div>

    <!-- Escena Domo Cristalino 3D + botones proyectados 3D -> 2D -->
    <template v-else>
      <div
        ref="canvasHostRef"
        aria-hidden="true"
        class="absolute inset-0 h-full w-full"
      />

      <!-- 5 accesos flotantes proyectados desde los satélites 3D del domo sin taparlo -->
      <button
        v-for="(estrella, indice) in ESTRELLAS"
        :key="estrella.id"
        :ref="(el) => asignarBotonRef(el, indice)"
        type="button"
        class="supernova-estrella pointer-events-auto absolute left-0 top-0 flex items-center gap-2 rounded-lg border bg-[#050D08]/88 px-2.5 py-1.5 text-left shadow-[0_10px_24px_rgba(0,0,0,0.65)] transition-[border-color,background-color,box-shadow] duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF]"
        :style="{
          borderColor:
            estrellaActivaId === estrella.id ? estrella.color : `${estrella.color}48`,
          boxShadow:
            estrellaActivaId === estrella.id
              ? `0 0 20px ${estrella.color}40, 0 10px 24px rgba(0,0,0,0.75)`
              : '0 8px 20px rgba(0,0,0,0.6)',
        }"
        @mouseenter="alEntrarEstrella(estrella.id)"
        @mouseleave="alSalirEstrella(estrella.id)"
        @focus="alEntrarEstrella(estrella.id)"
        @blur="alSalirEstrella(estrella.id)"
        @click="emit('navegar', estrella.ruta)"
      >
        <component
          :is="iconoEstrella(estrella.id)"
          class="size-3.5 shrink-0"
          :style="{ color: estrella.color }"
          aria-hidden="true"
        />
        <span class="min-w-0">
          <span class="block whitespace-nowrap text-[11px] font-semibold leading-tight text-white">
            {{ estrella.titulo }}
          </span>
          <span
            class="block font-mono text-[9px] tracking-wider opacity-85"
            :style="{ color: estrella.color }"
          >
            {{ estrella.etiqueta }}
          </span>
        </span>
      </button>

      <p class="pointer-events-none absolute inset-x-4 bottom-2 z-10 text-center text-[11px] text-[#9FB3C8]/75 drop-shadow-[0_2px_10px_rgba(0,0,0,0.95)]">
        {{ estrellaActivaActual() ? `Abrir módulo: ${estrellaActivaActual()!.titulo}` : 'Pasa el cursor por una órbita o haz clic para ingresar' }}
      </p>
    </template>
  </div>
</template>

<style scoped>
.supernova-estrella {
  will-change: transform, opacity;
}

@media (prefers-reduced-motion: reduce) {
  .supernova-estrella {
    transition: none !important;
  }
}
</style>