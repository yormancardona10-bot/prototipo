<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { ShieldAlert, ShieldCheck } from '@lucide/vue'
import { crearBarreraInvisible, crearPisoTecnologico } from '@/components/three/pisoTecnologico'

const COLOR_HALO_RIESGO = 0xef4444
const COLOR_HALO_AVISO = 0xf59e0b
const COLOR_HALO_SEGURO = 0x22c55e
const COLOR_EDGES = 0x2dd4bf
const COLOR_PARTICULA = 0x38bdf8
const COLOR_PARTICULA_SEGURO = 0x6ee7b7

const PUNTAJE_BASE = 65.9
const PUNTAJE_WHAT_IF = 89.4

type TipoEstacion = 'corte' | 'subestacion' | 'bodega'

interface NaveHero {
  grupo: THREE.Group
  halo: THREE.Mesh<THREE.RingGeometry, THREE.MeshBasicMaterial>
  volumen: THREE.Mesh<THREE.CylinderGeometry, THREE.MeshBasicMaterial>
  nodo: THREE.Mesh<THREE.SphereGeometry, THREE.MeshPhysicalMaterial>
  guarda: THREE.Group | null
  colorBase: THREE.Color
  fase: number
}

const ESTACIONES: ReadonlyArray<{
  id: string
  tipo: TipoEstacion
  pos: readonly [number, number, number]
  radio: number
  color: number
}> = [
  { id: 'corte', tipo: 'corte', pos: [-4.4, 0, 0.2], radio: 1.9, color: COLOR_HALO_RIESGO },
  { id: 'subestacion', tipo: 'subestacion', pos: [0, 0, -1.2], radio: 1.65, color: COLOR_HALO_RIESGO },
  { id: 'bodega', tipo: 'bodega', pos: [4.4, 0, 0.6], radio: 2, color: COLOR_HALO_AVISO },
]

const props = withDefaults(
  defineProps<{
    whatIfActivo?: boolean
    onWhatIfToggle?: () => void
  }>(),
  { whatIfActivo: false },
)

const emit = defineEmits<{
  toggle: []
}>()

const contenedorRef = ref<HTMLElement | null>(null)
const whatIfRef = ref(props.whatIfActivo)
const errorWebgl = ref(!soportaWebGL())

watch(
  () => props.whatIfActivo,
  (valor) => {
    whatIfRef.value = valor
  },
)

function soportaWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas')
    return Boolean(window.WebGLRenderingContext && (canvas.getContext('webgl2') || canvas.getContext('webgl')))
  } catch {
    return false
  }
}

function formatearPuntaje(valor: number): string {
  return valor.toFixed(1).replace('.', ',')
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

function crearTexturaSombra(): THREE.CanvasTexture {
  const c = document.createElement('canvas')
  c.width = 128
  c.height = 128
  const ctx = c.getContext('2d')
  if (ctx) {
    const grad = ctx.createRadialGradient(64, 64, 4, 64, 64, 64)
    grad.addColorStop(0, 'rgba(0, 0, 0, 0.72)')
    grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.28)')
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)')
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, 128, 128)
  }
  return new THREE.CanvasTexture(c)
}

function crearTexturaPantallaTelemetria(): THREE.CanvasTexture {
  const c = document.createElement('canvas')
  c.width = 256
  c.height = 128
  const ctx = c.getContext('2d')
  if (ctx) {
    ctx.fillStyle = '#04120d'
    ctx.fillRect(0, 0, 256, 128)
    ctx.strokeStyle = 'rgba(45, 212, 191, 0.25)'
    ctx.lineWidth = 1
    for (let x = 16; x < 256; x += 32) {
      ctx.beginPath()
      ctx.moveTo(x, 0)
      ctx.lineTo(x, 128)
      ctx.stroke()
    }
    ctx.strokeStyle = '#a3e635'
    ctx.lineWidth = 2.5
    ctx.beginPath()
    ctx.moveTo(12, 74)
    ctx.lineTo(54, 74)
    ctx.lineTo(72, 34)
    ctx.lineTo(94, 96)
    ctx.lineTo(116, 52)
    ctx.lineTo(148, 74)
    ctx.lineTo(192, 42)
    ctx.lineTo(244, 68)
    ctx.stroke()

    ctx.fillStyle = '#2dd4bf'
    ctx.font = 'bold 13px monospace'
    ctx.fillText('PHVA LIVE · 89.4%', 14, 24)
  }
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

let frameId = 0
let temporizadorSoftware = 0

onMounted(() => {
  const contenedor = contenedorRef.value
  if (!contenedor || errorWebgl.value) return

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
    renderer = new THREE.WebGLRenderer({ antialias: !softwareGl, alpha: true, powerPreference: 'high-performance' })
  } catch {
    errorWebgl.value = true
    return
  }

  const ancho = contenedor.clientWidth || 800
  const alto = contenedor.clientHeight || 460

  const escena = new THREE.Scene()

  const camara = new THREE.PerspectiveCamera(42, ancho / alto, 0.1, 80)
  camara.position.set(0, 5.6, 12.4)

  renderer.outputColorSpace = THREE.SRGBColorSpace
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 0.96
  renderer.setPixelRatio(softwareGl ? 1 : Math.min(window.devicePixelRatio, 1.5))
  renderer.setSize(ancho, alto)
  renderer.setClearColor(0x000000, 0)
  renderer.domElement.style.display = 'block'
  renderer.domElement.style.touchAction = 'none'
  contenedor.appendChild(renderer.domElement)

  const pmremGenerator = new THREE.PMREMGenerator(renderer)
  const entornoPbr = pmremGenerator.fromScene(new RoomEnvironment(), 0.04)
  escena.environment = entornoPbr.texture
  pmremGenerator.dispose()

  const texSombra = crearTexturaSombra()
  const texPantalla = crearTexturaPantallaTelemetria()

  const controles = new OrbitControls(camara, renderer.domElement)
  controles.target.set(0, 1.1, 0)
  controles.enableDamping = true
  controles.dampingFactor = 0.075
  controles.enablePan = false
  controles.minDistance = 6.5
  controles.maxDistance = 22
  controles.maxPolarAngle = Math.PI / 2.15
  controles.autoRotateSpeed = 0.45
  controles.update()

  escena.add(new THREE.HemisphereLight(0xd1fae5, 0x05100a, 0.48))

  const luzPrincipal = new THREE.DirectionalLight(0xf8fafc, 1.45)
  luzPrincipal.position.set(7, 12, 8)
  escena.add(luzPrincipal)

  const luzRelleno = new THREE.PointLight(COLOR_EDGES, 0.85, 30)
  luzRelleno.position.set(-7, 5, 6)
  escena.add(luzRelleno)

  const luzVerde = new THREE.PointLight(COLOR_HALO_SEGURO, 0.45, 26)
  luzVerde.position.set(7, 3.5, -5)
  escena.add(luzVerde)

  const grupoMundo = new THREE.Group()
  escena.add(grupoMundo)

  const pisoTecnologico = crearPisoTecnologico({
    ancho: 18,
    profundo: 11,
    pasoCelda: 0.75,
    radiosMedicion: [2.1, 3.8, 5.2],
  })
  grupoMundo.add(pisoTecnologico)

  const { malla: barreraInvisible, material: barreraMat } = crearBarreraInvisible({
    ancho: 14.6,
    alto: 3.1,
    profundo: 7.4,
    color: COLOR_EDGES,
  })
  grupoMundo.add(barreraInvisible)

  const puntosProceso = [
    new THREE.Vector3(-4.4, 0.04, 0.2),
    new THREE.Vector3(-2.2, 0.04, -0.5),
    new THREE.Vector3(0, 0.04, -1.2),
    new THREE.Vector3(2.2, 0.04, -0.3),
    new THREE.Vector3(4.4, 0.04, 0.6),
  ]
  const lineaGeo = new THREE.BufferGeometry().setFromPoints(puntosProceso)
  const lineaMat = new THREE.LineBasicMaterial({ color: COLOR_EDGES, transparent: true, opacity: 0.34 })
  const lineaProceso = new THREE.Line(lineaGeo, lineaMat)
  grupoMundo.add(lineaProceso)

  const crearBloqueBiselado = (anchoCaja: number, altoCaja: number, fondoCaja: number, material: THREE.Material) => {
    const geo = new RoundedBoxGeometry(anchoCaja, altoCaja, fondoCaja, 2, Math.min(0.03, Math.min(anchoCaja, altoCaja, fondoCaja) * 0.25))
    return new THREE.Mesh(geo, material)
  }

  const matSombraContacto = new THREE.MeshBasicMaterial({
    map: texSombra,
    transparent: true,
    opacity: 0.75,
    depthWrite: false,
  })

  const crearDetalleEstacion = (tipo: TipoEstacion, grupo: THREE.Group, radio: number) => {
    const sombra = new THREE.Mesh(new THREE.PlaneGeometry(radio * 2.1, radio * 2.1), matSombraContacto)
    sombra.rotation.x = -Math.PI / 2
    sombra.position.y = 0.015
    grupo.add(sombra)

    const materialEstructura = new THREE.MeshPhysicalMaterial({
      color: 0x162b22,
      roughness: 0.34,
      metalness: 0.74,
      clearcoat: 0.35,
      envMapIntensity: 1.2,
    })
    const materialDetalle = new THREE.MeshPhysicalMaterial({
      color: 0x3b5b4f,
      roughness: 0.28,
      metalness: 0.82,
      clearcoat: 0.55,
      envMapIntensity: 1.25,
    })
    const materialPantalla = new THREE.MeshStandardMaterial({
      map: texPantalla,
      emissive: 0x2dd4bf,
      emissiveMap: texPantalla,
      emissiveIntensity: 0.75,
      roughness: 0.2,
      metalness: 0.15,
    })
    const materialCruz = new THREE.MeshPhysicalMaterial({
      color: 0x22c55e,
      emissive: 0x16a34a,
      emissiveIntensity: 0.45,
      roughness: 0.22,
      clearcoat: 0.75,
    })

    if (tipo === 'corte') {
      const tapete = crearBloqueBiselado(2.55, 0.05, 1.85, materialEstructura)
      tapete.position.y = 0.025
      grupo.add(tapete)

      const tablero = crearBloqueBiselado(2.35, 0.1, 1.1, materialDetalle)
      tablero.position.set(0, 0.88, -0.22)
      grupo.add(tablero)

      for (const x of [-0.95, 0.95]) {
        const pata = crearBloqueBiselado(0.1, 0.84, 0.12, materialEstructura)
        pata.position.set(x, 0.44, -0.22)
        grupo.add(pata)
      }

      for (const x of [-0.46, 0.46]) {
        const soporte = crearBloqueBiselado(0.08, 0.24, 0.08, materialEstructura)
        soporte.position.set(x, 1.05, -0.45)
        const chasisMonitor = crearBloqueBiselado(0.8, 0.5, 0.05, materialEstructura)
        chasisMonitor.position.set(x, 1.24, -0.43)
        const pantalla = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 0.42), materialPantalla)
        pantalla.position.set(x, 1.24, -0.402)
        grupo.add(soporte, chasisMonitor, pantalla)
      }

      const baseSilla = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.34, 0.05, 20), materialEstructura)
      baseSilla.position.set(0, 0.07, 0.48)
      const vastago = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.42, 12), materialDetalle)
      vastago.position.set(0, 0.29, 0.48)
      const asiento = crearBloqueBiselado(0.56, 0.08, 0.5, materialDetalle)
      asiento.position.set(0, 0.52, 0.48)
      const respaldo = crearBloqueBiselado(0.52, 0.62, 0.08, materialEstructura)
      respaldo.position.set(0, 0.86, 0.72)
      respaldo.rotation.x = 0.12
      grupo.add(baseSilla, vastago, asiento, respaldo)
      return
    }

    if (tipo === 'subestacion') {
      const gabinete = crearBloqueBiselado(1.65, 1.68, 1.28, materialEstructura)
      gabinete.position.y = 0.84
      grupo.add(gabinete)

      const puertaGabinete = crearBloqueBiselado(1.42, 1.44, 0.04, materialDetalle)
      puertaGabinete.position.set(0, 0.84, 0.65)
      grupo.add(puertaGabinete)

      const materialAislador = new THREE.MeshPhysicalMaterial({
        color: 0xa7f3d0,
        roughness: 0.2,
        metalness: 0.85,
        clearcoat: 0.85,
      })
      for (const x of [-0.46, 0, 0.46]) {
        const aislador = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 0.36, 16), materialAislador)
        aislador.position.set(x, 1.88, 0)
        grupo.add(aislador)
      }

      const botiquinMat = new THREE.MeshPhysicalMaterial({ color: 0xf1f5f9, roughness: 0.26, metalness: 0.18, clearcoat: 0.7 })
      const botiquin = crearBloqueBiselado(0.56, 0.48, 0.12, botiquinMat)
      botiquin.position.set(0, 0.96, 0.72)
      const cruzH = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.08, 0.04), materialCruz)
      cruzH.position.set(0, 0.96, 0.79)
      const cruzV = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.28, 0.04), materialCruz)
      cruzV.position.set(0, 0.96, 0.79)
      grupo.add(botiquin, cruzH, cruzV)

      const extintorMat = new THREE.MeshPhysicalMaterial({
        color: 0xdc2626,
        roughness: 0.2,
        metalness: 0.35,
        clearcoat: 0.9,
      })
      const cilindro = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.64, 18), extintorMat)
      cilindro.position.set(1.04, 0.36, 0.36)
      const domoExt = new THREE.Mesh(new THREE.SphereGeometry(0.14, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2), extintorMat)
      domoExt.position.set(1.04, 0.68, 0.36)
      const valvula = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 0.12, 12), materialDetalle)
      valvula.position.set(1.04, 0.84, 0.36)
      grupo.add(cilindro, domoExt, valvula)
      return
    }

    const materialRepisa = new THREE.MeshPhysicalMaterial({ color: 0x0f766e, roughness: 0.35, metalness: 0.68, clearcoat: 0.4 })
    const materialCaja = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.52, metalness: 0.35 })
    const materialAgua = new THREE.MeshPhysicalMaterial({
      color: 0x2dd4bf,
      emissive: 0x0d9488,
      emissiveIntensity: 0.28,
      transparent: true,
      opacity: 0.65,
      roughness: 0.1,
      clearcoat: 0.9,
      ior: 1.33,
    })

    for (const y of [0.25, 0.9, 1.55]) {
      const repisa = crearBloqueBiselado(2.1, 0.08, 1.15, materialRepisa)
      repisa.position.set(-0.22, y, -0.1)
      grupo.add(repisa)
    }

    const cajas: ReadonlyArray<readonly [number, number, number]> = [
      [-0.78, 0.55, -0.08],
      [0.24, 0.55, -0.15],
      [-0.55, 1.22, -0.06],
      [0.3, 1.22, -0.1],
      [-0.6, 1.87, -0.12],
    ]
    for (const [x, y, z] of cajas) {
      const caja = crearBloqueBiselado(0.58, 0.48, 0.62, materialCaja)
      caja.position.set(x, y, z)
      grupo.add(caja)
    }

    const baseDispensador = crearBloqueBiselado(0.42, 0.88, 0.42, materialDetalle)
    baseDispensador.position.set(1.18, 0.44, 0.2)
    const garrafon = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.18, 0.48, 18), materialAgua)
    garrafon.position.set(1.18, 1.12, 0.2)
    const tapetePausa = crearBloqueBiselado(1.15, 0.05, 0.68, materialCruz)
    tapetePausa.position.set(-0.2, 0.025, 0.92)
    grupo.add(baseDispensador, garrafon, tapetePausa)
  }

  const crearGuardaSeguridad = (anchoGuarda: number, fondoGuarda: number, altoGuarda: number) => {
    const grupo = new THREE.Group()
    const materialPanel = new THREE.MeshPhysicalMaterial({
      color: 0x22c55e,
      emissive: 0x059669,
      emissiveIntensity: 0.25,
      transparent: true,
      opacity: 0.22,
      roughness: 0.12,
      clearcoat: 0.85,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
    const materialPoste = new THREE.MeshPhysicalMaterial({
      color: 0x34d399,
      emissive: 0x059669,
      emissiveIntensity: 0.35,
      metalness: 0.85,
      roughness: 0.2,
    })

    const paneles: ReadonlyArray<{ geo: THREE.BoxGeometry; pos: readonly [number, number, number] }> = [
      { geo: new THREE.BoxGeometry(anchoGuarda, altoGuarda, 0.04), pos: [0, altoGuarda / 2, fondoGuarda / 2] },
      { geo: new THREE.BoxGeometry(anchoGuarda, altoGuarda, 0.04), pos: [0, altoGuarda / 2, -fondoGuarda / 2] },
      { geo: new THREE.BoxGeometry(0.04, altoGuarda, fondoGuarda), pos: [-anchoGuarda / 2, altoGuarda / 2, 0] },
      { geo: new THREE.BoxGeometry(0.04, altoGuarda, fondoGuarda), pos: [anchoGuarda / 2, altoGuarda / 2, 0] },
    ]
    for (const { geo, pos } of paneles) {
      const panel = new THREE.Mesh(geo, materialPanel)
      panel.position.set(pos[0], pos[1], pos[2])
      grupo.add(panel)
    }

    const esquinas: ReadonlyArray<readonly [number, number]> = [
      [-anchoGuarda / 2, -fondoGuarda / 2],
      [anchoGuarda / 2, -fondoGuarda / 2],
      [-anchoGuarda / 2, fondoGuarda / 2],
      [anchoGuarda / 2, fondoGuarda / 2],
    ]
    for (const [x, z] of esquinas) {
      const poste = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.045, altoGuarda + 0.12, 12), materialPoste)
      poste.position.set(x, (altoGuarda + 0.12) / 2, z)
      grupo.add(poste)
    }

    grupo.visible = false
    grupo.scale.y = 0.04
    return grupo
  }

  const naves: NaveHero[] = []

  for (const [indice, estacion] of ESTACIONES.entries()) {
    const grupo = new THREE.Group()
    grupo.position.set(estacion.pos[0], estacion.pos[1], estacion.pos[2])
    grupo.userData = { tipo: 'estacion', id: estacion.id }

    crearDetalleEstacion(estacion.tipo, grupo, estacion.radio)

    const haloGeo = new THREE.RingGeometry(estacion.radio * 0.82, estacion.radio, 56)
    const haloMat = new THREE.MeshBasicMaterial({
      color: estacion.color,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    })
    const halo = new THREE.Mesh<THREE.RingGeometry, THREE.MeshBasicMaterial>(haloGeo, haloMat)
    halo.rotation.x = -Math.PI / 2
    halo.position.y = 0.035
    grupo.add(halo)

    const volumenGeo = new THREE.CylinderGeometry(estacion.radio * 0.92, estacion.radio * 0.92, 2.4, 36, 1, true)
    const volumenMat = new THREE.MeshBasicMaterial({
      color: estacion.color,
      transparent: true,
      opacity: 0.06,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
    const volumen = new THREE.Mesh<THREE.CylinderGeometry, THREE.MeshBasicMaterial>(volumenGeo, volumenMat)
    volumen.position.y = 1.2
    grupo.add(volumen)

    const nodoMat = new THREE.MeshPhysicalMaterial({
      color: 0x0e7490,
      emissive: COLOR_PARTICULA,
      emissiveIntensity: 0.65,
      roughness: 0.14,
      metalness: 0.65,
      clearcoat: 0.9,
    })
    const nodo = new THREE.Mesh<THREE.SphereGeometry, THREE.MeshPhysicalMaterial>(
      new THREE.SphereGeometry(0.22, 24, 24),
      nodoMat,
    )
    nodo.position.y = 2.15
    grupo.add(nodo)

    const guarda = estacion.tipo === 'subestacion' ? crearGuardaSeguridad(2.4, 1.9, 1.5) : null
    if (guarda) grupo.add(guarda)

    grupoMundo.add(grupo)
    naves.push({
      grupo,
      halo,
      volumen,
      nodo,
      guarda,
      colorBase: new THREE.Color(estacion.color),
      fase: indice * 1.7,
    })
  }

  const cantidadParticulas = softwareGl ? 90 : 160
  const posicionesParticulas = new Float32Array(cantidadParticulas * 3)
  for (let i = 0; i < cantidadParticulas; i++) {
    const i3 = i * 3
    posicionesParticulas[i3] = (Math.random() - 0.5) * 18
    posicionesParticulas[i3 + 1] = Math.random() * 4.6 + 0.25
    posicionesParticulas[i3 + 2] = (Math.random() - 0.5) * 12
  }
  const particulasGeo = new THREE.BufferGeometry()
  particulasGeo.setAttribute('position', new THREE.BufferAttribute(posicionesParticulas, 3))
  const particulasMat = new THREE.PointsMaterial({
    color: COLOR_PARTICULA,
    size: 0.065,
    transparent: true,
    opacity: 0.38,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  })
  const particulas = new THREE.Points(particulasGeo, particulasMat)
  grupoMundo.add(particulas)

  const puntero = { x: 0, y: 0 }
  let rectContenedor = contenedor.getBoundingClientRect()
  const refrescarRect = () => {
    rectContenedor = contenedor.getBoundingClientRect()
  }
  const onPointerMove = (evento: PointerEvent) => {
    if (rectContenedor.width <= 0 || rectContenedor.height <= 0) return
    puntero.x = ((evento.clientX - rectContenedor.left) / rectContenedor.width) * 2 - 1
    puntero.y = -(((evento.clientY - rectContenedor.top) / rectContenedor.height) * 2 - 1)
  }
  const onPointerLeave = () => {
    puntero.x = 0
    puntero.y = 0
  }
  contenedor.addEventListener('pointerenter', refrescarRect, { passive: true })
  contenedor.addEventListener('pointermove', onPointerMove, { passive: true })
  contenedor.addEventListener('pointerleave', onPointerLeave)

  const mqlMovimiento = window.matchMedia('(prefers-reduced-motion: reduce)')
  let reducirMovimiento = mqlMovimiento.matches
  controles.autoRotate = !reducirMovimiento
  const onCambioMovimiento = (evento: MediaQueryListEvent) => {
    reducirMovimiento = evento.matches
    controles.autoRotate = !reducirMovimiento
  }
  mqlMovimiento.addEventListener('change', onCambioMovimiento)

  const colorSeguro = new THREE.Color(COLOR_HALO_SEGURO)
  const colorParticulaBase = new THREE.Color(COLOR_PARTICULA)
  const colorParticulaSeguro = new THREE.Color(COLOR_PARTICULA_SEGURO)
  const colorNodoBase = new THREE.Color(0x0e7490)
  const colorNodoSeguro = new THREE.Color(0x065f46)

  const reloj = new THREE.Clock()
  let activoBucle = false
  let enViewport = true
  let paginaOculta = false
  let contextoPerdido = false

  const animar = (): void => {
    if (!activoBucle || contextoPerdido) return
    const t = reloj.getElapsedTime()
    const activo = whatIfRef.value
    const factorLerp = reducirMovimiento ? 1 : 0.05

    const rotacionYObjetivo = reducirMovimiento ? 0 : puntero.x * 0.14
    const rotacionXObjetivo = reducirMovimiento ? 0 : -puntero.y * 0.045
    grupoMundo.rotation.y += (rotacionYObjetivo - grupoMundo.rotation.y) * factorLerp
    grupoMundo.rotation.x += (rotacionXObjetivo - grupoMundo.rotation.x) * factorLerp

    for (const nave of naves) {
      const colorObjetivo = activo ? colorSeguro : nave.colorBase
      nave.halo.material.color.lerp(colorObjetivo, 0.07)
      nave.volumen.material.color.copy(nave.halo.material.color)
      nave.nodo.material.emissive.lerp(colorObjetivo, 0.07)
      nave.nodo.material.color.lerp(activo ? colorNodoSeguro : colorNodoBase, 0.07)

      const pulso = reducirMovimiento ? 1 : 1 + Math.sin(t * 2.3 + nave.fase) * 0.04
      nave.halo.scale.set(pulso, pulso, 1)

      const opacidadHalo = activo ? 0.65 : 0.4
      nave.halo.material.opacity += (opacidadHalo - nave.halo.material.opacity) * 0.08
      nave.volumen.material.opacity += ((activo ? 0.11 : 0.06) - nave.volumen.material.opacity) * 0.08

      if (nave.guarda) {
        const escalaObjetivo = activo ? 1 : 0.04
        nave.guarda.scale.y += (escalaObjetivo - nave.guarda.scale.y) * (reducirMovimiento ? 1 : 0.12)
        nave.guarda.visible = nave.guarda.scale.y > 0.06
      }
    }

    particulasMat.color.lerp(activo ? colorParticulaSeguro : colorParticulaBase, 0.05)
    const opacidadParticulas = reducirMovimiento ? 0.38 : 0.3 + Math.sin(t * 1.5) * 0.06
    particulasMat.opacity += (opacidadParticulas - particulasMat.opacity) * 0.05
    if (!reducirMovimiento) {
      particulas.rotation.y += 0.0008
    }

    luzRelleno.intensity = reducirMovimiento ? 0.85 : 0.85 + Math.sin(t * 2.2) * 0.25
    if (!reducirMovimiento) luzRelleno.position.x = -7 + puntero.x * 1.4
    lineaMat.opacity = reducirMovimiento ? 0.3 : 0.28 + Math.sin(t * 1.2) * 0.05 + (activo ? 0.1 : 0)

    barreraMat.uniforms.uTime.value = reducirMovimiento ? 0 : t
    barreraMat.uniforms.uColor.value.lerp(activo ? colorSeguro : colorParticulaBase, 0.06)

    controles.update()
    renderer.render(escena, camara)

    if (!activoBucle) return
    if (softwareGl) {
      temporizadorSoftware = window.setTimeout(() => {
        if (activoBucle) frameId = requestAnimationFrame(animar)
      }, 36)
    } else {
      frameId = requestAnimationFrame(animar)
    }
  }

  const iniciarBucle = (): void => {
    if (activoBucle || !enViewport || paginaOculta || contextoPerdido) return
    activoBucle = true
    frameId = requestAnimationFrame(animar)
  }

  const pausarBucle = (): void => {
    activoBucle = false
    cancelAnimationFrame(frameId)
    frameId = 0
    if (temporizadorSoftware) {
      clearTimeout(temporizadorSoftware)
      temporizadorSoftware = 0
    }
  }

  renderer.render(escena, camara)
  iniciarBucle()

  const redimensionar = () => {
    const nuevoAncho = contenedor.clientWidth || 800
    const nuevoAlto = contenedor.clientHeight || 460
    refrescarRect()
    camara.aspect = nuevoAncho / nuevoAlto
    camara.updateProjectionMatrix()
    renderer.setSize(nuevoAncho, nuevoAlto)
  }
  const observador = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(redimensionar) : null
  observador?.observe(contenedor)

  const observadorInterseccion =
    typeof IntersectionObserver !== 'undefined'
      ? new IntersectionObserver(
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
      : null
  observadorInterseccion?.observe(contenedor)

  const alCambiarVisibilidad = () => {
    paginaOculta = document.hidden
    if (paginaOculta) {
      pausarBucle()
    } else if (enViewport) {
      iniciarBucle()
    }
  }
  document.addEventListener('visibilitychange', alCambiarVisibilidad)

  const alPerderContexto = (ev: Event) => {
    ev.preventDefault()
    contextoPerdido = true
    pausarBucle()
  }
  const alRestaurarContexto = () => {
    contextoPerdido = false
    iniciarBucle()
  }
  renderer.domElement.addEventListener('webglcontextlost', alPerderContexto)
  renderer.domElement.addEventListener('webglcontextrestored', alRestaurarContexto)

  onBeforeUnmount(() => {
    pausarBucle()
    observador?.disconnect()
    observadorInterseccion?.disconnect()
    document.removeEventListener('visibilitychange', alCambiarVisibilidad)
    renderer.domElement.removeEventListener('webglcontextlost', alPerderContexto)
    renderer.domElement.removeEventListener('webglcontextrestored', alRestaurarContexto)
    mqlMovimiento.removeEventListener('change', onCambioMovimiento)
    contenedor.removeEventListener('pointerenter', refrescarRect)
    contenedor.removeEventListener('pointermove', onPointerMove)
    contenedor.removeEventListener('pointerleave', onPointerLeave)
    controles.dispose()

    escena.traverse((objeto) => {
      const recurso = objeto as THREE.Object3D & {
        geometry?: THREE.BufferGeometry
        material?: THREE.Material | THREE.Material[]
      }
      recurso.geometry?.dispose()
      if (Array.isArray(recurso.material)) {
        recurso.material.forEach((material) => material.dispose())
      } else {
        recurso.material?.dispose()
      }
    })

    texSombra.dispose()
    texPantalla.dispose()
    entornoPbr.dispose()
    renderer.dispose()
    try {
      renderer.forceContextLoss()
    } catch {
      // Ignorar en entornos sin soporte.
    }
    if (renderer.domElement.parentNode === contenedor) {
      contenedor.removeChild(renderer.domElement)
    }
  })
})

const puntaje = computed(() => formatearPuntaje(props.whatIfActivo ? PUNTAJE_WHAT_IF : PUNTAJE_BASE))
const delta = formatearPuntaje(PUNTAJE_WHAT_IF - PUNTAJE_BASE)
</script>

<template>
  <div v-if="errorWebgl" class="pointer-events-auto flex h-[380px] w-full flex-col items-center justify-center gap-3 bg-transparent border-0 shadow-none p-6 text-center sm:h-[440px] lg:h-[470px]">
    <ShieldCheck aria-hidden class="size-8 text-[#2DD4BF]" />
    <p class="text-sm font-semibold text-texto drop-shadow-[0_2px_12px_rgba(0,0,0,0.95)]">Gemelo digital no disponible</p>
    <p class="max-w-sm text-xs leading-relaxed text-tenue drop-shadow-[0_2px_12px_rgba(0,0,0,0.95)]">
      WebGL está deshabilitado en este entorno. La simulación What-If sigue disponible en el módulo GTC-45 con el
      puntaje de Resolución 0312: {{ puntaje }} %.
    </p>
    <button
      type="button"
      @click="emit('toggle')"
      :aria-pressed="props.whatIfActivo"
      class="mt-1 inline-flex h-9 items-center gap-2 rounded-[8px] border border-xbox-borde-fuerte bg-[#07150D]/75 px-3.5 text-xs font-semibold text-texto transition-colors hover:border-riesgo-acento/50"
    >
      {{ props.whatIfActivo ? 'Desactivar simulación What-If' : 'Activar simulación What-If' }}
    </button>
  </div>

  <div v-else class="pointer-events-auto relative h-[380px] w-full overflow-hidden bg-transparent border-0 shadow-none sm:h-[440px] lg:h-[470px]">
    <div
      ref="contenedorRef"
      role="img"
      aria-label="Gemelo digital 3D holográfico de planta industrial con tres estaciones y simulación What-If"
      class="absolute inset-0 h-full w-full cursor-grab active:cursor-grabbing [mask-image:radial-gradient(ellipse_at_center,black_54%,transparent_96%)]"
    />

    <div class="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between gap-2 p-3.5">
      <p class="inline-flex items-center gap-1.5 font-mono text-[10px] font-medium uppercase tracking-[0.16em] text-[#9FB3C8]">
        Gemelo digital · Three.js
      </p>
      <p
        :class="
          props.whatIfActivo
            ? 'inline-flex items-center gap-1.5 rounded-full border border-[#22C55E]/40 bg-[#05180E]/75 px-3 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#A3E635]'
            : 'inline-flex items-center gap-1.5 rounded-full border border-[#EF4444]/40 bg-[#190808]/75 px-3 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#F87171]'
        "
      >
        {{ props.whatIfActivo ? 'Nivel IV · Aceptable' : 'Nivel I · Crítico' }}
      </p>
    </div>

    <div class="pointer-events-none absolute inset-x-0 bottom-0 flex flex-wrap items-end justify-between gap-3 bg-transparent p-3.5 pt-12">
      <button
        type="button"
        @click="emit('toggle')"
        :aria-pressed="props.whatIfActivo"
        :aria-label="
          props.whatIfActivo
            ? 'Desactivar simulación What-If'
            : 'Activar simulación Control de Ingeniería (What-If)'
        "
        class="pointer-events-auto inline-flex items-center gap-2.5 rounded-full border px-3.5 py-2 text-left backdrop-blur-sm transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF]"
        :class="
          props.whatIfActivo
            ? 'border-[#22C55E]/45 bg-[#071A10]/90 hover:border-[#A3E635] hover:bg-[#0B2416]'
            : 'border-white/15 bg-[#050C08]/88 hover:border-[#2DD4BF]/55'
        "
      >
        <span
          :class="
            props.whatIfActivo
              ? 'flex size-7 shrink-0 items-center justify-center rounded-full bg-[#22C55E]/15 text-[#A3E635]'
              : 'flex size-7 shrink-0 items-center justify-center rounded-full bg-[#EF4444]/15 text-[#F87171]'
          "
        >
          <ShieldCheck v-if="props.whatIfActivo" aria-hidden class="size-3.5" />
          <ShieldAlert v-else aria-hidden class="size-3.5" />
        </span>
        <span>
          <span class="block text-xs font-semibold tracking-tight text-[#F4FFF8]">
            {{ props.whatIfActivo ? 'Control de Ingeniería activo' : 'Activar Control de Ingeniería' }}
          </span>
          <span class="block font-mono text-[10px] text-[#8EA7BC]">Barandillas y guarda física · What-If</span>
        </span>
      </button>

      <div class="pointer-events-auto flex items-center gap-3 rounded-2xl border border-white/12 bg-[#050C08]/88 px-3.5 py-2 backdrop-blur-sm">
        <div>
          <p class="font-mono text-[9px] uppercase tracking-[0.18em] text-[#8EA7BC]">Res. 0312</p>
          <p aria-live="polite" class="font-mono text-2xl font-bold leading-none tabular-nums text-[#F4FFF8]">
            {{ puntaje }} %
          </p>
        </div>
        <span
          :class="
            props.whatIfActivo
              ? 'rounded-full px-2.5 py-0.5 font-mono text-[10px] font-bold bg-[#22C55E]/15 text-[#A3E635]'
              : 'rounded-full px-2.5 py-0.5 font-mono text-[10px] font-bold bg-[#EF4444]/15 text-[#F87171]'
          "
        >
          {{ props.whatIfActivo ? `+${delta} pts` : 'Base' }}
        </span>
      </div>
    </div>
  </div>
</template>
