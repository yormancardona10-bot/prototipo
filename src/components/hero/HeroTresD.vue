<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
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
  nodo: THREE.Mesh<THREE.SphereGeometry, THREE.MeshStandardMaterial>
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
    /** Cuando true, activa la simulación What-If: guarda física y halo verde. */
    whatIfActivo?: boolean
    /** Callback que se dispara cuando el usuario alterna el What-If. */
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

  renderer.setPixelRatio(softwareGl ? 1 : Math.min(window.devicePixelRatio, 1.5))
  renderer.setSize(ancho, alto)
  renderer.setClearColor(0x000000, 0)
  renderer.domElement.style.display = 'block'
  renderer.domElement.style.touchAction = 'none'
  contenedor.appendChild(renderer.domElement)

  const controles = new OrbitControls(camara, renderer.domElement)
  controles.target.set(0, 1.1, 0)
  controles.enableDamping = true
  controles.dampingFactor = 0.075
  controles.enablePan = false
  controles.minDistance = 6.5
  controles.maxDistance = 22
  controles.maxPolarAngle = Math.PI / 2.15
  controles.autoRotateSpeed = 0.5
  controles.update()

  // Iluminación
  escena.add(new THREE.AmbientLight(0xcbd5e1, 0.55))

  const luzPrincipal = new THREE.DirectionalLight(0xf8fafc, 1.15)
  luzPrincipal.position.set(7, 12, 8)
  escena.add(luzPrincipal)

  const luzRelleno = new THREE.PointLight(COLOR_EDGES, 0.9, 30)
  luzRelleno.position.set(-7, 5, 6)
  escena.add(luzRelleno)

  const luzVerde = new THREE.PointLight(COLOR_HALO_SEGURO, 0.35, 26)
  luzVerde.position.set(7, 3.5, -5)
  escena.add(luzVerde)

  // El mundo rota en paralaje; la cámara queda libre para OrbitControls.
  const grupoMundo = new THREE.Group()
  escena.add(grupoMundo)

  // Piso tecnológico táctico y barrera invisible perimetral Fresnel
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

  // Línea de proceso entre estaciones
  const puntosProceso = [
    new THREE.Vector3(-4.4, 0.04, 0.2),
    new THREE.Vector3(-2.2, 0.04, -0.5),
    new THREE.Vector3(0, 0.04, -1.2),
    new THREE.Vector3(2.2, 0.04, -0.3),
    new THREE.Vector3(4.4, 0.04, 0.6),
  ]
  const lineaGeo = new THREE.BufferGeometry().setFromPoints(puntosProceso)
  const lineaMat = new THREE.LineBasicMaterial({ color: COLOR_EDGES, transparent: true, opacity: 0.3 })
  const lineaProceso = new THREE.Line(lineaGeo, lineaMat)
  grupoMundo.add(lineaProceso)

  /** Caja holográfica con aristas cian, reutilizable en las tres estaciones. */
  const crearCaja = (anchoCaja: number, altoCaja: number, fondoCaja: number, material: THREE.Material) => {
    const geo = new THREE.BoxGeometry(anchoCaja, altoCaja, fondoCaja)
    const caja = new THREE.Mesh(geo, material)
    const aristas = new THREE.LineSegments(
      new THREE.EdgesGeometry(geo),
      new THREE.LineBasicMaterial({ color: COLOR_EDGES, transparent: true, opacity: 0.5 }),
    )
    caja.add(aristas)
    return caja
  }

  const crearDetalleEstacion = (tipo: TipoEstacion, grupo: THREE.Group) => {
    const materialEstructura = new THREE.MeshStandardMaterial({ color: 0x1e352b, roughness: 0.4, metalness: 0.62 })
    const materialDetalle = new THREE.MeshStandardMaterial({ color: 0x3b5b4f, roughness: 0.34, metalness: 0.68 })
    const materialPantalla = new THREE.MeshStandardMaterial({
      color: 0x0b2a24,
      emissive: 0x2dd4bf,
      emissiveIntensity: 0.55,
      roughness: 0.25,
      metalness: 0.3,
    })
    const materialCruz = new THREE.MeshStandardMaterial({
      color: 0x22c55e,
      emissive: 0x22c55e,
      emissiveIntensity: 0.75,
      roughness: 0.25,
    })

    if (tipo === 'corte') {
      // Estación Ergonómica de Trabajo (mesa regulable + monitores + silla ergonómica + tapete antifatiga)
      const tapete = crearCaja(2.55, 0.05, 1.85, materialEstructura)
      tapete.position.y = 0.025
      grupo.add(tapete)

      const tablero = crearCaja(2.35, 0.1, 1.1, materialDetalle)
      tablero.position.set(0, 0.88, -0.22)
      grupo.add(tablero)

      for (const x of [-0.95, 0.95]) {
        const pata = crearCaja(0.1, 0.84, 0.12, materialEstructura)
        pata.position.set(x, 0.44, -0.22)
        grupo.add(pata)
      }

      // Monitores ergonómicos duales a la altura de los ojos
      for (const x of [-0.46, 0.46]) {
        const soporte = crearCaja(0.08, 0.24, 0.08, materialEstructura)
        soporte.position.set(x, 1.05, -0.45)
        const pantalla = crearCaja(0.76, 0.46, 0.05, materialPantalla)
        pantalla.position.set(x, 1.24, -0.42)
        grupo.add(soporte, pantalla)
      }

      // Silla ergonómica 3D frente al escritorio
      const baseSilla = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.34, 0.05, 16), materialEstructura)
      baseSilla.position.set(0, 0.07, 0.48)
      const vastago = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.42, 10), materialDetalle)
      vastago.position.set(0, 0.29, 0.48)
      const asiento = crearCaja(0.56, 0.08, 0.5, materialDetalle)
      asiento.position.set(0, 0.52, 0.48)
      const respaldo = crearCaja(0.52, 0.62, 0.08, materialEstructura)
      respaldo.position.set(0, 0.86, 0.72)
      respaldo.rotation.x = 0.12
      grupo.add(baseSilla, vastago, asiento, respaldo)
      return
    }

    if (tipo === 'subestacion') {
      // Módulo de Protección Eléctrica + Botiquín de Primeros Auxilios + Extintor + Casco EPP
      const gabinete = crearCaja(1.65, 1.68, 1.28, materialEstructura)
      gabinete.position.y = 0.84
      grupo.add(gabinete)

      const materialAislador = new THREE.MeshStandardMaterial({ color: 0xa7f3d0, roughness: 0.28, metalness: 0.75 })
      for (const x of [-0.46, 0, 0.46]) {
        const aislador = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 0.36, 12), materialAislador)
        aislador.position.set(x, 1.88, 0)
        grupo.add(aislador)
      }

      // Botiquín frontal en el gabinete con cruz luminosa de primeros auxilios
      const botiquinMat = new THREE.MeshStandardMaterial({ color: 0xe2f8ee, roughness: 0.35, metalness: 0.2 })
      const botiquin = crearCaja(0.56, 0.48, 0.12, botiquinMat)
      botiquin.position.set(0, 0.96, 0.68)
      const cruzH = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.08, 0.04), materialCruz)
      cruzH.position.set(0, 0.96, 0.76)
      const cruzV = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.28, 0.04), materialCruz)
      cruzV.position.set(0, 0.96, 0.76)
      grupo.add(botiquin, cruzH, cruzV)

      // Extintor de emergencia junto al gabinete
      const extintorMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.32, metalness: 0.45 })
      const cilindro = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.64, 14), extintorMat)
      cilindro.position.set(1.04, 0.36, 0.36)
      const valvula = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 0.12, 10), materialDetalle)
      valvula.position.set(1.04, 0.72, 0.36)
      grupo.add(cilindro, valvula)
      return
    }

    // Zona de Almacenamiento Seguro, Estación de Hidratación y Pausa Activa
    const materialRepisa = new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.45, metalness: 0.55 })
    const materialCaja = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.65, metalness: 0.2 })
    const materialAgua = new THREE.MeshStandardMaterial({
      color: 0x2dd4bf,
      emissive: 0x0d9488,
      emissiveIntensity: 0.45,
      transparent: true,
      opacity: 0.78,
      roughness: 0.18,
    })

    for (const y of [0.25, 0.9, 1.55]) {
      const repisa = crearCaja(2.1, 0.08, 1.15, materialRepisa)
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
      const caja = crearCaja(0.58, 0.48, 0.62, materialCaja)
      caja.position.set(x, y, z)
      grupo.add(caja)
    }

    // Dispensador de hidratación saludable + colchoneta de pausa activa
    const baseDispensador = crearCaja(0.42, 0.88, 0.42, materialDetalle)
    baseDispensador.position.set(1.18, 0.44, 0.2)
    const garrafon = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.18, 0.48, 14), materialAgua)
    garrafon.position.set(1.18, 1.12, 0.2)
    const tapetePausa = crearCaja(1.15, 0.05, 0.68, materialCruz)
    tapetePausa.position.set(-0.2, 0.025, 0.92)
    grupo.add(baseDispensador, garrafon, tapetePausa)
  }

  /** Guarda física de ingeniería: paneles y postes esmeralda alrededor de la zona crítica. */
  const crearGuardaSeguridad = (anchoGuarda: number, fondoGuarda: number, altoGuarda: number) => {
    const grupo = new THREE.Group()
    const materialPanel = new THREE.MeshStandardMaterial({
      color: 0x22c55e,
      emissive: 0x059669,
      emissiveIntensity: 0.45,
      transparent: true,
      opacity: 0.28,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
    const materialPoste = new THREE.MeshStandardMaterial({
      color: 0x34d399,
      emissive: 0x059669,
      emissiveIntensity: 0.55,
      metalness: 0.6,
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
      const poste = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, altoGuarda + 0.12, 8), materialPoste)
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

    crearDetalleEstacion(estacion.tipo, grupo)

    const haloGeo = new THREE.RingGeometry(estacion.radio * 0.82, estacion.radio, 48)
    const haloMat = new THREE.MeshBasicMaterial({
      color: estacion.color,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
    })
    const halo = new THREE.Mesh<THREE.RingGeometry, THREE.MeshBasicMaterial>(haloGeo, haloMat)
    halo.rotation.x = -Math.PI / 2
    halo.position.y = 0.035
    grupo.add(halo)

    const volumenGeo = new THREE.CylinderGeometry(estacion.radio * 0.92, estacion.radio * 0.92, 2.4, 32, 1, true)
    const volumenMat = new THREE.MeshBasicMaterial({
      color: estacion.color,
      transparent: true,
      opacity: 0.08,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
    const volumen = new THREE.Mesh<THREE.CylinderGeometry, THREE.MeshBasicMaterial>(volumenGeo, volumenMat)
    volumen.position.y = 1.2
    grupo.add(volumen)

    const nodoMat = new THREE.MeshStandardMaterial({
      color: 0x0e7490,
      emissive: COLOR_PARTICULA,
      emissiveIntensity: 1,
      roughness: 0.2,
      metalness: 0.4,
    })
    const nodo = new THREE.Mesh<THREE.SphereGeometry, THREE.MeshStandardMaterial>(
      new THREE.SphereGeometry(0.22, 20, 20),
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

  // Partículas ambientales que reaccionan al estado de riesgo
  const cantidadParticulas = 190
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
    size: 0.07,
    transparent: true,
    opacity: 0.45,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  })
  const particulas = new THREE.Points(particulasGeo, particulasMat)
  grupoMundo.add(particulas)

  // Interacción de puntero: paralaje suave con lerp
  const puntero = { x: 0, y: 0 }
  const onPointerMove = (evento: PointerEvent) => {
    const rect = contenedor.getBoundingClientRect()
    puntero.x = ((evento.clientX - rect.left) / rect.width) * 2 - 1
    puntero.y = -(((evento.clientY - rect.top) / rect.height) * 2 - 1)
  }
  const onPointerLeave = () => {
    puntero.x = 0
    puntero.y = 0
  }
  contenedor.addEventListener('pointermove', onPointerMove, { passive: true })
  contenedor.addEventListener('pointerleave', onPointerLeave)

  // Movimiento reducido: sin auto-rotación ni pulsos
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

    // Paralaje: el mundo se inclina levemente hacia el puntero.
    const rotacionYObjetivo = reducirMovimiento ? 0 : puntero.x * 0.16
    const rotacionXObjetivo = reducirMovimiento ? 0 : -puntero.y * 0.05
    grupoMundo.rotation.y += (rotacionYObjetivo - grupoMundo.rotation.y) * factorLerp
    grupoMundo.rotation.x += (rotacionXObjetivo - grupoMundo.rotation.x) * factorLerp

    for (const nave of naves) {
      const colorObjetivo = activo ? colorSeguro : nave.colorBase
      nave.halo.material.color.lerp(colorObjetivo, 0.07)
      nave.volumen.material.color.copy(nave.halo.material.color)
      nave.nodo.material.emissive.lerp(colorObjetivo, 0.07)
      nave.nodo.material.color.lerp(activo ? colorNodoSeguro : colorNodoBase, 0.07)

      const pulso = reducirMovimiento ? 1 : 1 + Math.sin(t * 2.3 + nave.fase) * 0.045
      nave.halo.scale.set(pulso, pulso, 1)

      const opacidadHalo = activo ? 0.68 : 0.42
      nave.halo.material.opacity += (opacidadHalo - nave.halo.material.opacity) * 0.08
      nave.volumen.material.opacity += ((activo ? 0.12 : 0.07) - nave.volumen.material.opacity) * 0.08

      if (nave.guarda) {
        const escalaObjetivo = activo ? 1 : 0.04
        nave.guarda.scale.y += (escalaObjetivo - nave.guarda.scale.y) * (reducirMovimiento ? 1 : 0.12)
        nave.guarda.visible = nave.guarda.scale.y > 0.06
      }
    }

    particulasMat.color.lerp(activo ? colorParticulaSeguro : colorParticulaBase, 0.05)
    const opacidadParticulas = reducirMovimiento ? 0.45 : 0.34 + Math.sin(t * 1.5) * 0.08
    particulasMat.opacity += (opacidadParticulas - particulasMat.opacity) * 0.05
    if (!reducirMovimiento) {
      particulas.rotation.y += 0.0009
    }

    luzRelleno.intensity = reducirMovimiento ? 1.05 : 1.05 + Math.sin(t * 2.4) * 0.35
    if (!reducirMovimiento) luzRelleno.position.x = -7 + puntero.x * 1.5
    lineaMat.opacity = reducirMovimiento ? 0.3 : 0.28 + Math.sin(t * 1.2) * 0.05 + (activo ? 0.1 : 0)

    barreraMat.uniforms.uTime.value = reducirMovimiento ? 0 : t
    barreraMat.uniforms.uColor.value.lerp(activo ? colorSeguro : colorParticulaBase, 0.06)

    controles.update()
    renderer.render(escena, camara)

    if (!activoBucle) return
    if (softwareGl) {
      temporizadorSoftware = window.setTimeout(() => {
        if (activoBucle) frameId = requestAnimationFrame(animar)
      }, 28)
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
    contenedor.removeEventListener('pointermove', onPointerMove)
    contenedor.removeEventListener('pointerleave', onPointerLeave)
    controles.dispose()

    // Limpieza explícita de geometrías, materiales y texturas GPU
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

    renderer.dispose()
    try {
      renderer.forceContextLoss()
    } catch {
      // Algunos navegadores no permiten forzar la pérdida de contexto.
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
      <p class="inline-flex items-center gap-1.5 rounded border border-xbox-borde/80 bg-[#050C08]/70 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-tenue">
        Gemelo digital · Three.js
      </p>
      <p
        :class="
          props.whatIfActivo
            ? 'inline-flex items-center gap-1.5 rounded border border-[#22C55E]/45 bg-[#05180E]/75 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-[#22C55E]'
            : 'inline-flex items-center gap-1.5 rounded border border-[#EF4444]/45 bg-[#190808]/75 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-[#EF4444]'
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
        class="pointer-events-auto inline-flex items-center gap-2.5 rounded-[9px] border px-3 py-2 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF]"
        :class="
          props.whatIfActivo
            ? 'border-[#22C55E]/45 bg-[#071A10]/94 hover:bg-[#0B2416]'
            : 'border-xbox-borde-fuerte bg-[#050C08]/94 hover:border-[#2DD4BF]/50'
        "
      >
        <span
          :class="
            props.whatIfActivo
              ? 'flex size-8 shrink-0 items-center justify-center rounded-[7px] bg-[#22C55E]/15 text-[#22C55E]'
              : 'flex size-8 shrink-0 items-center justify-center rounded-[7px] bg-[#EF4444]/10 text-[#EF4444]'
          "
        >
          <ShieldCheck v-if="props.whatIfActivo" aria-hidden class="size-4" />
          <ShieldAlert v-else aria-hidden class="size-4" />
        </span>
        <span>
          <span class="block text-xs font-bold text-texto">
            {{ props.whatIfActivo ? 'Control de Ingeniería activo' : 'Activar Control de Ingeniería' }}
          </span>
          <span class="block text-[10px] text-apagado">Barandillas y guarda física · What-If</span>
        </span>
      </button>

      <div class="pointer-events-auto flex items-center gap-3 rounded-[9px] border border-xbox-borde bg-[#050C08]/94 px-3 py-2">
        <div>
          <p class="text-[9px] uppercase tracking-[0.16em] text-apagado">Res. 0312</p>
          <p aria-live="polite" class="tabular text-2xl font-semibold leading-none text-texto">
            {{ puntaje }} %
          </p>
        </div>
        <span
          :class="
            props.whatIfActivo
              ? 'rounded px-2 py-0.5 text-[10px] font-bold bg-[#22C55E]/15 text-[#22C55E]'
              : 'rounded px-2 py-0.5 text-[10px] font-bold bg-[#EF4444]/10 text-[#EF4444]'
          "
        >
          {{ props.whatIfActivo ? `+${delta} pts` : 'Base' }}
        </span>
      </div>
    </div>
  </div>
</template>
