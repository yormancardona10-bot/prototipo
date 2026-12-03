<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import * as THREE from 'three'
import { Activity, AlertTriangle, ClipboardCheck, Cpu, FileCheck2, Orbit } from '@lucide/vue'

interface EstrellaConfig {
  id: string
  titulo: string
  etiqueta: string
  ruta: string
  color: string
  radio: number
  anguloInicial: number
  inclinacionX: number
  inclinacionZ: number
  altura: number
}

const ESTRELLAS: ReadonlyArray<EstrellaConfig> = [
  {
    id: 'mando',
    titulo: 'Centro de Mando',
    etiqueta: '01 HUB',
    ruta: '/app',
    color: '#A3E635',
    radio: 3.15,
    anguloInicial: 0.2,
    inclinacionX: 0.28,
    inclinacionZ: 0.14,
    altura: 0.35,
  },
  {
    id: 'gemelo',
    titulo: 'Gemelo Digital 3D',
    etiqueta: '3D LIVE',
    ruta: '/app/gemelo',
    color: '#2DD4BF',
    radio: 3.45,
    anguloInicial: 0.2 + (Math.PI * 2) / 5,
    inclinacionX: -0.24,
    inclinacionZ: -0.18,
    altura: -0.28,
  },
  {
    id: 'gtc45',
    titulo: 'Matriz GTC-45',
    etiqueta: '36 RIESGOS',
    ruta: '/app/gtc45',
    color: '#F59E0B',
    radio: 3.25,
    anguloInicial: 0.2 + (Math.PI * 4) / 5,
    inclinacionX: 0.34,
    inclinacionZ: -0.1,
    altura: 0.18,
  },
  {
    id: 'res0312',
    titulo: 'Resolución 0312',
    etiqueta: '21 EST.',
    ruta: '/app/autoevaluacion',
    color: '#22C55E',
    radio: 3.55,
    anguloInicial: 0.2 + (Math.PI * 6) / 5,
    inclinacionX: -0.3,
    inclinacionZ: 0.2,
    altura: -0.36,
  },
  {
    id: 'informe',
    titulo: 'Informe Ejecutivo',
    etiqueta: 'ACTA PDF',
    ruta: '/app/autoevaluacion/informe',
    color: '#38BDF8',
    radio: 3.05,
    anguloInicial: 0.2 + (Math.PI * 8) / 5,
    inclinacionX: 0.18,
    inclinacionZ: 0.24,
    altura: 0.42,
  },
]

const COLOR_NUCLEO_BASE = '#A3E635'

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
    if (!ext) return false
    const nombre = String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '')
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(nombre)
  } catch {
    return false
  }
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
let temporizadorSoftware = 0
let resizeObserver: ResizeObserver | null = null
let intersectionObserver: IntersectionObserver | null = null
let mqlMovimiento: MediaQueryList | null = null
let enViewport = true
let paginaOculta = false
let contextoPerdido = false
let limpiarEscena: (() => void) | null = null

const puntero = { x: 0, y: 0 }

function alMoverPuntero(evento: PointerEvent): void {
  const contenedor = contenedorRef.value
  if (!contenedor) return
  const rect = contenedor.getBoundingClientRect()
  if (rect.width <= 0 || rect.height <= 0) return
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

  // Sonda previa para detectar renderizado por software antes de instanciar Three.js
  const canvasSonda = document.createElement('canvas')
  const glSonda =
    canvasSonda.getContext('webgl2') || canvasSonda.getContext('webgl')
  if (!glSonda) {
    errorWebgl.value = true
    return
  }
  const softwareGl = esWebGLSoftware(glSonda)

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

  let ancho = contenedor.clientWidth || 560
  let alto = contenedor.clientHeight || 500

  renderer.setPixelRatio(softwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 1.75))
  renderer.setSize(ancho, alto)
  renderer.setClearColor(0x000000, 0)
  renderer.domElement.style.display = 'block'
  renderer.domElement.style.width = '100%'
  renderer.domElement.style.height = '100%'
  host.appendChild(renderer.domElement)

  const escena = new THREE.Scene()
  const camara = new THREE.PerspectiveCamera(42, ancho / alto, 0.1, 60)
  camara.position.set(0, 1.15, 9.4)
  camara.lookAt(0, 0, 0)

  // Iluminación reactiva de la supernova
  escena.add(new THREE.AmbientLight(0xd1fae5, 0.6))
  const luzPrincipal = new THREE.DirectionalLight(0xf8fafc, 1.1)
  luzPrincipal.position.set(5, 8, 6)
  escena.add(luzPrincipal)

  const luzNucleo = new THREE.PointLight(COLOR_NUCLEO_BASE, 2.8, 18)
  luzNucleo.position.set(0, 0, 0)
  escena.add(luzNucleo)

  const luzCorona = new THREE.PointLight(0x2dd4bf, 1.4, 14)
  luzCorona.position.set(-4, 3, 4)
  escena.add(luzCorona)

  // Grupo principal sujeto a paralaje del puntero
  const grupoSistema = new THREE.Group()
  escena.add(grupoSistema)

  // 1. Núcleo vital 3D de Bienestar Laboral (corazón protector + cruz luminosa)
  const nucleoMat = new THREE.MeshStandardMaterial({
    color: 0x091f12,
    emissive: new THREE.Color(COLOR_NUCLEO_BASE),
    emissiveIntensity: 1.45,
    roughness: 0.22,
    metalness: 0.45,
  })
  const nucleoGrupo = new THREE.Group()
  const nucleoEsfera = new THREE.Mesh(new THREE.SphereGeometry(0.68, 28, 28), nucleoMat)
  const cruzH = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.34, 0.34), nucleoMat)
  const cruzV = new THREE.Mesh(new THREE.BoxGeometry(0.34, 1.18, 0.34), nucleoMat)
  nucleoGrupo.add(nucleoEsfera, cruzH, cruzV)
  grupoSistema.add(nucleoGrupo)
  const nucleoMesh = nucleoGrupo

  // 2. Halo plasmático translúcido
  const haloGeo = new THREE.SphereGeometry(1.18, 24, 24)
  const haloMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(COLOR_NUCLEO_BASE),
    transparent: true,
    opacity: 0.16,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  })
  const haloMesh = new THREE.Mesh(haloGeo, haloMat)
  grupoSistema.add(haloMesh)

  // 3. Corona wireframe icosaédrica (#2DD4BF)
  const coronaGeo = new THREE.IcosahedronGeometry(1.44, 1)
  const coronaMat = new THREE.MeshBasicMaterial({
    color: 0x2dd4bf,
    wireframe: true,
    transparent: true,
    opacity: 0.36,
    depthWrite: false,
  })
  const coronaMesh = new THREE.Mesh(coronaGeo, coronaMat)
  grupoSistema.add(coronaMesh)

  // 4. Anillo de onda expansiva (#F59E0B)
  const ondaGeo = new THREE.RingGeometry(1.78, 1.93, 64)
  const ondaMat = new THREE.MeshBasicMaterial({
    color: 0xf59e0b,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.55,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  })
  const ondaMesh = new THREE.Mesh(ondaGeo, ondaMat)
  ondaMesh.rotation.x = Math.PI * 0.42
  ondaMesh.rotation.y = 0.24
  grupoSistema.add(ondaMesh)

  // 5. Anillos orbitales de referencia
  const configuracionAnillos: ReadonlyArray<{ radio: number; rx: number; rz: number; color: number }> = [
    { radio: 3.15, rx: Math.PI / 2 + 0.28, rz: 0.14, color: 0x22c55e },
    { radio: 3.45, rx: Math.PI / 2 - 0.24, rz: -0.18, color: 0x2dd4bf },
  ]
  for (const cfg of configuracionAnillos) {
    const aroGeo = new THREE.TorusGeometry(cfg.radio, 0.012, 8, 96)
    const aroMat = new THREE.MeshBasicMaterial({
      color: cfg.color,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
    })
    const aro = new THREE.Mesh(aroGeo, aroMat)
    aro.rotation.x = cfg.rx
    aro.rotation.z = cfg.rz
    grupoSistema.add(aro)
  }

  // 6. Nube de partículas estelares procedurales
  const totalParticulas = softwareGl ? 100 : 210
  const posicionesParticulas = new Float32Array(totalParticulas * 3)
  for (let i = 0; i < totalParticulas; i++) {
    const phi = Math.acos(2 * Math.random() - 1)
    const theta = Math.random() * Math.PI * 2
    const r = 2.4 + Math.random() * 4.2
    const i3 = i * 3
    posicionesParticulas[i3] = r * Math.sin(phi) * Math.cos(theta)
    posicionesParticulas[i3 + 1] = r * Math.cos(phi) * 0.72
    posicionesParticulas[i3 + 2] = r * Math.sin(phi) * Math.sin(theta)
  }
  const campoEstelarGeo = new THREE.BufferGeometry()
  campoEstelarGeo.setAttribute(
    'position',
    new THREE.BufferAttribute(posicionesParticulas, 3),
  )
  const campoEstelarMat = new THREE.PointsMaterial({
    color: 0x99f6e4,
    size: 0.055,
    transparent: true,
    opacity: 0.52,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  })
  const campoEstelar = new THREE.Points(campoEstelarGeo, campoEstelarMat)
  grupoSistema.add(campoEstelar)

  // 7. 5 objetos 3D de Bienestar en el Trabajo vinculados a los botones DOM proyectados
  interface NodoEstrella3D {
    config: EstrellaConfig
    color: THREE.Color
    pivote: THREE.Group
    esfera: THREE.Group
    material: THREE.MeshStandardMaterial
  }
  const nodosEstrella: NodoEstrella3D[] = []

  const construirObjetoBienestar = (id: string, mat: THREE.MeshStandardMaterial): THREE.Group => {
    const g = new THREE.Group()
    if (id === 'mando') {
      // Botiquín / Cruz de Primeros Auxilios 3D
      const caja = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.24, 0.14), mat)
      const barraH = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.07, 0.18), mat)
      const barraV = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.22, 0.18), mat)
      const asa = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.018, 8, 16, Math.PI), mat)
      asa.position.y = 0.12
      g.add(caja, barraH, barraV, asa)
      return g
    }
    if (id === 'gemelo') {
      // Silla Ergonómica 3D de estación de trabajo
      const asiento = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.05, 0.22), mat)
      const respaldo = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.28, 0.05), mat)
      respaldo.position.set(0, 0.15, -0.09)
      respaldo.rotation.x = -0.14
      const vastago = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.16, 10), mat)
      vastago.position.y = -0.1
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.025, 16), mat)
      base.position.y = -0.18
      g.add(asiento, respaldo, vastago, base)
      return g
    }
    if (id === 'gtc45') {
      // Casco de Seguridad Industrial 3D
      const cupula = new THREE.Mesh(
        new THREE.SphereGeometry(0.18, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.54),
        mat,
      )
      const visera = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.22, 0.025, 20), mat)
      visera.position.set(0, 0, 0.02)
      const cresta = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.07, 0.28), mat)
      cresta.position.y = 0.15
      g.add(cupula, visera, cresta)
      return g
    }
    if (id === 'res0312') {
      // Corazón Vital 3D de Salud Ocupacional
      const shape = new THREE.Shape()
      shape.moveTo(0, -0.14)
      shape.bezierCurveTo(-0.22, -0.02, -0.22, 0.16, -0.07, 0.16)
      shape.bezierCurveTo(-0.01, 0.16, 0, 0.1, 0, 0.08)
      shape.bezierCurveTo(0, 0.1, 0.01, 0.16, 0.07, 0.16)
      shape.bezierCurveTo(0.22, 0.16, 0.22, -0.02, 0, -0.14)
      const corazonGeo = new THREE.ExtrudeGeometry(shape, {
        depth: 0.08,
        bevelEnabled: true,
        bevelThickness: 0.025,
        bevelSize: 0.02,
        bevelSegments: 2,
      })
      corazonGeo.center()
      g.add(new THREE.Mesh(corazonGeo, mat))
      return g
    }
    // Termo / Estación de Hidratación y Pausa Activa 3D
    const cuerpo = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.28, 16), mat)
    const cuello = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.09, 0.07, 16), mat)
    cuello.position.y = 0.17
    const tapa = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.05, 16), mat)
    tapa.position.y = 0.22
    g.add(cuerpo, cuello, tapa)
    return g
  }

  for (const cfg of ESTRELLAS) {
    const pivote = new THREE.Group()
    pivote.rotation.x = cfg.inclinacionX
    pivote.rotation.z = cfg.inclinacionZ
    grupoSistema.add(pivote)

    const colorObj = new THREE.Color(cfg.color)
    const objMat = new THREE.MeshStandardMaterial({
      color: colorObj,
      emissive: colorObj,
      emissiveIntensity: 1.15,
      roughness: 0.25,
      metalness: 0.35,
    })
    const objetoGrupo = construirObjetoBienestar(cfg.id, objMat)
    pivote.add(objetoGrupo)

    nodosEstrella.push({
      config: cfg,
      color: colorObj,
      pivote,
      esfera: objetoGrupo,
      material: objMat,
    })
  }

  // Objetos temporales preasignados para evitar GC dentro del bucle de animación
  const vecMundo = new THREE.Vector3()
  const vecProyectado = new THREE.Vector3()
  const colorBaseObj = new THREE.Color(COLOR_NUCLEO_BASE)
  const colorCoronaBase = new THREE.Color(0x2dd4bf)
  const colorOndaBase = new THREE.Color(0xf59e0b)
  const colorObjetivoNucleo = new THREE.Color(COLOR_NUCLEO_BASE)

  // Control de movimiento reducido
  mqlMovimiento = window.matchMedia('(prefers-reduced-motion: reduce)')
  let reducirMovimiento = mqlMovimiento.matches
  const alCambiarMovimiento = (ev: MediaQueryListEvent) => {
    reducirMovimiento = ev.matches
  }
  mqlMovimiento.addEventListener('change', alCambiarMovimiento)

  let anguloOrbital = 0
  let factorVelocidad = 1
  let ultimoMs = performance.now()
  let activoBucle = false

  const actualizarProyeccionBotones = (): void => {
    const mitadAncho = ancho * 0.5
    const mitadAlto = alto * 0.5

    for (let i = 0; i < nodosEstrella.length; i++) {
      const nodo = nodosEstrella[i]
      const boton = botonRefs.value[i]
      if (!boton) continue

      nodo.esfera.getWorldPosition(vecMundo)
      vecProyectado.copy(vecMundo).project(camara)

      // Clamp suave dentro del lienzo para que ningún botón se corte fuera del marco
      const xRaw = (vecProyectado.x * 0.5 + 0.5) * ancho
      const yRaw = (-vecProyectado.y * 0.5 + 0.5) * alto
      const x = Math.max(76, Math.min(ancho - 76, xRaw))
      const y = Math.max(36, Math.min(alto - 36, yRaw))

      // Profundidad normalizada para escala y z-index
      const profundidad = Math.max(-1, Math.min(1, vecMundo.z / 3.8))
      const esHover = estrellaActivaId.value === nodo.config.id
      const escala = esHover ? 1.07 : 0.88 + (profundidad + 1) * 0.08
      const opacidad = esHover ? 1 : 0.76 + (profundidad + 1) * 0.12

      // Evitar escritura si el contenedor aún no tiene dimensiones reales
      if (mitadAncho > 0 && mitadAlto > 0) {
        boton.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -50%) scale(${escala.toFixed(3)})`
        boton.style.opacity = opacidad.toFixed(2)
        boton.style.zIndex = esHover ? '30' : String(Math.round(15 + (profundidad + 1) * 6))
      }
    }
  }

  const ejecutarCuadro = (ahoraMs: number): void => {
    if (!activoBucle || contextoPerdido) return

    const dt = Math.min(0.05, Math.max(0, (ahoraMs - ultimoMs) / 1000))
    ultimoMs = ahoraMs
    const t = ahoraMs * 0.001

    const activa = estrellaActivaActual()
    const objetivoVel = reducirMovimiento ? 0 : activa ? 0.04 : 1
    factorVelocidad += (objetivoVel - factorVelocidad) * (reducirMovimiento ? 1 : 0.08)

    if (!reducirMovimiento) {
      anguloOrbital += dt * 0.34 * factorVelocidad
      nucleoMesh.rotation.y += dt * 0.45
      coronaMesh.rotation.y += dt * 0.28 * (0.35 + factorVelocidad * 0.65)
      coronaMesh.rotation.x += dt * 0.14 * (0.35 + factorVelocidad * 0.65)
      campoEstelar.rotation.y -= dt * 0.05
    }

    // Paralaje suave con el puntero
    const rotObjetivoY = reducirMovimiento ? 0 : puntero.x * 0.22
    const rotObjetivoX = reducirMovimiento ? 0 : -puntero.y * 0.14
    const lerpParalaje = reducirMovimiento ? 1 : 0.06
    grupoSistema.rotation.y += (rotObjetivoY - grupoSistema.rotation.y) * lerpParalaje
    grupoSistema.rotation.x += (rotObjetivoX - grupoSistema.rotation.x) * lerpParalaje

    // Color objetivo del núcleo según la estrella enfocada
    if (activa) {
      colorObjetivoNucleo.set(activa.color)
    } else {
      colorObjetivoNucleo.copy(colorBaseObj)
    }

    nucleoMat.emissive.lerp(colorObjetivoNucleo, 0.08)
    haloMat.color.lerp(colorObjetivoNucleo, 0.08)
    luzNucleo.color.lerp(colorObjetivoNucleo, 0.08)
    coronaMat.color.lerp(activa ? colorObjetivoNucleo : colorCoronaBase, 0.06)
    ondaMat.color.lerp(activa ? colorObjetivoNucleo : colorOndaBase, 0.06)

    // Pulso de onda expansiva
    if (!reducirMovimiento) {
      const faseOnda = (t * 0.45) % 1
      const escalaOnda = 0.86 + faseOnda * 0.68
      ondaMesh.scale.set(escalaOnda, escalaOnda, 1)
      ondaMat.opacity = (1 - faseOnda) * (activa ? 0.65 : 0.45)

      const pulsoNucleo = 1 + Math.sin(t * 2.2) * 0.035
      nucleoMesh.scale.setScalar(pulsoNucleo)
      haloMesh.scale.setScalar(1 + Math.sin(t * 2.2 + 0.8) * 0.06)
    }

    // Actualizar posición orbital y giro propio de los 5 objetos de bienestar en 3D
    for (const nodo of nodosEstrella) {
      const angulo = nodo.config.anguloInicial + anguloOrbital
      nodo.esfera.position.set(
        Math.cos(angulo) * nodo.config.radio,
        nodo.config.altura + (reducirMovimiento ? 0 : Math.sin(t * 1.4 + nodo.config.anguloInicial) * 0.08),
        Math.sin(angulo) * nodo.config.radio,
      )
      if (!reducirMovimiento) {
        nodo.esfera.rotation.y += dt * 0.9
      }
      const esHover = estrellaActivaId.value === nodo.config.id
      nodo.esfera.scale.setScalar(esHover ? 1.48 : 1.05)
      nodo.material.emissiveIntensity = esHover ? 2.1 : 1.15
    }

    grupoSistema.updateMatrixWorld(true)
    camara.updateMatrixWorld(true)
    renderer.render(escena, camara)
    actualizarProyeccionBotones()

    if (!activoBucle) return
    if (softwareGl) {
      temporizadorSoftware = window.setTimeout(() => {
        if (activoBucle) frameId = requestAnimationFrame(ejecutarCuadro)
      }, 28)
    } else {
      frameId = requestAnimationFrame(ejecutarCuadro)
    }
  }

  const iniciarBucle = (): void => {
    if (activoBucle || !enViewport || paginaOculta || contextoPerdido) return
    activoBucle = true
    ultimoMs = performance.now()
    frameId = requestAnimationFrame(ejecutarCuadro)
  }

  const pausarBucle = (): void => {
    activoBucle = false
    if (frameId) {
      cancelAnimationFrame(frameId)
      frameId = 0
    }
    if (temporizadorSoftware) {
      clearTimeout(temporizadorSoftware)
      temporizadorSoftware = 0
    }
  }

  // Render inicial inmediato para asegurar botones posicionados desde el primer cuadro
  for (const nodo of nodosEstrella) {
    const angulo = nodo.config.anguloInicial
    nodo.esfera.position.set(
      Math.cos(angulo) * nodo.config.radio,
      nodo.config.altura,
      Math.sin(angulo) * nodo.config.radio,
    )
  }
  grupoSistema.updateMatrixWorld(true)
  camara.updateMatrixWorld(true)
  renderer.render(escena, camara)
  actualizarProyeccionBotones()

  iniciarBucle()

  // ResizeObserver
  if (typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver(() => {
      ancho = contenedor.clientWidth || 560
      alto = contenedor.clientHeight || 500
      camara.aspect = ancho / alto
      camara.updateProjectionMatrix()
      renderer.setSize(ancho, alto)
      actualizarProyeccionBotones()
    })
    resizeObserver.observe(contenedor)
  }

  // IntersectionObserver para pausa automática fuera de viewport
  if (typeof IntersectionObserver !== 'undefined') {
    intersectionObserver = new IntersectionObserver(
      (entradas) => {
        enViewport = Boolean(entradas[0]?.isIntersecting)
        if (enViewport && !paginaOculta) {
          iniciarBucle()
        } else {
          pausarBucle()
        }
      },
      { threshold: 0.08 },
    )
    intersectionObserver.observe(contenedor)
  }

  const alCambiarVisibilidad = (): void => {
    paginaOculta = document.hidden
    if (paginaOculta) {
      pausarBucle()
    } else if (enViewport) {
      iniciarBucle()
    }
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
    contenedor.removeEventListener('pointermove', alMoverPuntero)
    contenedor.removeEventListener('pointerleave', alSalirPuntero)
    renderer.domElement.removeEventListener('webglcontextlost', alPerderContexto)
    renderer.domElement.removeEventListener('webglcontextrestored', alRestaurarContexto)

    escena.traverse((objeto) => {
      const recurso = objeto as THREE.Object3D & {
        geometry?: THREE.BufferGeometry
        material?: THREE.Material | THREE.Material[]
      }
      recurso.geometry?.dispose()
      if (Array.isArray(recurso.material)) {
        recurso.material.forEach((mat) => mat.dispose())
      } else {
        recurso.material?.dispose()
      }
    })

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
    ref="contenedorRef"
    class="pointer-events-auto relative h-[440px] w-full overflow-hidden bg-transparent border-0 shadow-none sm:h-[490px] lg:h-[520px]"
    role="region"
    aria-label="Núcleo orbital 3D de navegación SISGESST"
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

    <!-- Escena WebGL Three.js + botones proyectados 3D -> 2D -->
    <template v-else>
      <div
        ref="canvasHostRef"
        aria-hidden="true"
        class="absolute inset-0 h-full w-full"
      />

      <!-- Anillo sutil central de lectura sin tapar el núcleo -->
      <div class="pointer-events-none absolute inset-x-4 top-4 z-10 flex items-center justify-between gap-2">
        <span class="inline-flex items-center gap-1.5 rounded border border-[#22C55E]/30 bg-[#050C08]/90 px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.14em] text-[#9FB3C8]">
          <Orbit class="size-3.5 text-[#A3E635]" aria-hidden="true" />
          Núcleo Orbital · Three.js
        </span>
        <span
          class="rounded border px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.12em] bg-[#050C08]/90 transition-colors"
          :style="{
            borderColor: `${estrellaActivaActual()?.color ?? '#A3E635'}55`,
            color: estrellaActivaActual()?.color ?? '#A3E635',
          }"
        >
          {{ estrellaActivaActual() ? estrellaActivaActual()!.titulo : 'Supernova SST · 5 Rutas' }}
        </span>
      </div>

      <!-- 5 estrellas flotantes proyectadas desde coordenadas 3D -->
      <button
        v-for="(estrella, indice) in ESTRELLAS"
        :key="estrella.id"
        :ref="(el) => asignarBotonRef(el, indice)"
        type="button"
        class="supernova-estrella absolute left-0 top-0 flex items-center gap-2 rounded-lg border bg-[#06110B]/92 px-3 py-2 text-left shadow-[0_12px_28px_rgba(0,0,0,0.65)] transition-[border-color,background-color,box-shadow] duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF]"
        :style="{
          borderColor:
            estrellaActivaId === estrella.id ? estrella.color : `${estrella.color}66`,
          boxShadow:
            estrellaActivaId === estrella.id
              ? `0 0 22px ${estrella.color}44, 0 12px 28px rgba(0,0,0,0.75)`
              : '0 10px 24px rgba(0,0,0,0.65)',
        }"
        @mouseenter="alEntrarEstrella(estrella.id)"
        @mouseleave="alSalirEstrella(estrella.id)"
        @focus="alEntrarEstrella(estrella.id)"
        @blur="alSalirEstrella(estrella.id)"
        @click="emit('navegar', estrella.ruta)"
      >
        <span
          class="flex size-7 shrink-0 items-center justify-center rounded border"
          :style="{
            borderColor: `${estrella.color}66`,
            backgroundColor: `${estrella.color}20`,
            color: estrella.color,
          }"
        >
          <component :is="iconoEstrella(estrella.id)" class="size-3.5" aria-hidden="true" />
        </span>
        <span class="min-w-0">
          <span class="block whitespace-nowrap text-xs font-bold leading-tight text-white">
            {{ estrella.titulo }}
          </span>
          <span
            class="block font-mono text-[9px] font-semibold tracking-wider"
            :style="{ color: estrella.color }"
          >
            {{ estrella.etiqueta }}
          </span>
        </span>
      </button>

      <p class="pointer-events-none absolute inset-x-4 bottom-3 z-10 text-center font-mono text-[10px] uppercase tracking-[0.14em] text-[#9FB3C8] drop-shadow-[0_2px_12px_rgba(0,0,0,0.95)]">
        Pasa el puntero sobre una órbita para fijar su módulo o haz clic para ingresar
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