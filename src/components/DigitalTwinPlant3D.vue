<script setup lang="ts">
// Gemelo digital procedural: planta, tres zonas, volúmenes de riesgo, rutas de
// evacuación y pines de inspección. Todo se genera en el navegador con Three.js.

import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useIntersectionObserver } from '@vueuse/core'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import type { NivelRiesgoId } from '@/lib/normativa'
import type { PinInspeccion3D, ZonaPlantaId } from '@/data/types'
import type { EstadoZona3D } from './digitalTwinTypes'

const props = defineProps<{
  zonas: Record<ZonaPlantaId, EstadoZona3D>
  zonaActiva: ZonaPlantaId | null
  modoTermico: boolean
  mostrarCapas: boolean
  factorMes: number
  modoColocarPin: boolean
  pines: PinInspeccion3D[]
  pinActivoId: string | null
  pinEnfoque?: PinInspeccion3D | null
  onSeleccionarZona: (zonaId: ZonaPlantaId) => void
  onColocarPin: (zonaId: ZonaPlantaId, posicion: [number, number, number]) => void
  onSeleccionarPin: (pinId: string) => void
}>()

const contenedor = ref<HTMLDivElement | null>(null)
const errorWebgl = ref(false)

const COLOR_NIVEL: Record<NivelRiesgoId, number> = {
  I: 0xef4444,
  II: 0xf97316,
  III: 0xeab308,
  IV: 0x22c55e,
}
const COLOR_SEVERIDAD = { alta: 0xef4444, media: 0xf59e0b, baja: 0x22c55e }

const ZONA_POS: Record<ZonaPlantaId, [number, number, number]> = {
  corte: [-4.6, 0, -0.4],
  subestacion: [0, 0, -2.3],
  bodega: [4.7, 0, 0.2],
}
const CAMARA_ZONA: Record<ZonaPlantaId, { pos: [number, number, number]; target: [number, number, number] }> = {
  corte: { pos: [-4.5, 3.4, 4.4], target: [-4.6, 0.7, -0.4] },
  subestacion: { pos: [0.5, 3.2, 3.2], target: [0, 0.8, -2.3] },
  bodega: { pos: [4.5, 3.4, 4.2], target: [4.7, 0.7, 0.2] },
}
const CAMARA_GENERAL = { pos: [0, 6.4, 9.2], target: [0, 0.6, -0.4] }

function soportaWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas')
    return Boolean(window.WebGLRenderingContext && (canvas.getContext('webgl2') || canvas.getContext('webgl')))
  } catch {
    return false
  }
}

interface ZonaObjetos {
  grupo: THREE.Group
  halo: THREE.Mesh<THREE.RingGeometry, THREE.MeshBasicMaterial>
  volumen: THREE.Mesh<THREE.CylinderGeometry, THREE.MeshBasicMaterial>
  materiales: THREE.MeshStandardMaterial[]
  base: THREE.Color[]
  interactivos: THREE.Object3D[]
}

// Gestión de pines con InstancedMesh para reducir draw calls.
// Un solo InstancedMesh por tipo de parte (mástil, cabeza, anillo) en lugar de
// crear N grupos con 3 mallas cada uno.
class PinInstancedManager {
  mastil: THREE.InstancedMesh<THREE.CylinderGeometry, THREE.MeshStandardMaterial>
  cabeza: THREE.InstancedMesh<THREE.SphereGeometry, THREE.MeshStandardMaterial>
  anillo: THREE.InstancedMesh<THREE.RingGeometry, THREE.MeshBasicMaterial>
  private matriz = new THREE.Matrix4()
  private vector = new THREE.Vector3()
  private quaternion = new THREE.Quaternion()
  private escala = new THREE.Vector3()

  constructor(maxPines: number) {
    // Mástil: cilindro delgado
    const geoMastil = new THREE.CylinderGeometry(0.035, 0.035, 0.7, 10)
    const matMastil = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 0.5, vertexColors: true })
    this.mastil = new THREE.InstancedMesh(geoMastil, matMastil, maxPines)
    this.mastil.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
    geoMastil.setAttribute('instanceColor', new THREE.InstancedBufferAttribute(new Float32Array(maxPines * 3), 3))

    // Cabeza: esfera
    const geoCabeza = new THREE.SphereGeometry(0.16, 16, 16)
    const matCabeza = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 0.5, vertexColors: true })
    this.cabeza = new THREE.InstancedMesh(geoCabeza, matCabeza, maxPines)
    this.cabeza.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
    geoCabeza.setAttribute('instanceColor', new THREE.InstancedBufferAttribute(new Float32Array(maxPines * 3), 3))

    // Anillo: aro en el suelo
    const geoAnillo = new THREE.RingGeometry(0.18, 0.28, 24)
    const matAnillo = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55, side: THREE.DoubleSide, vertexColors: true })
    this.anillo = new THREE.InstancedMesh(geoAnillo, matAnillo, maxPines)
    this.anillo.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
    this.anillo.rotation.x = -Math.PI / 2
    geoAnillo.setAttribute('instanceColor', new THREE.InstancedBufferAttribute(new Float32Array(maxPines * 3), 3))
  }

  actualizar(pines: Array<{ posicion: [number, number, number]; color: number; activo: boolean; id: string }>, _pinActivoId: string | null): Map<string, number> {
    const count = pines.length
    const mapaIds = new Map<string, number>()
    const colores = new Float32Array(count * 3)
    const matrizTmp = new THREE.Matrix4()

    for (let i = 0; i < count; i += 1) {
      const pin = pines[i]
      const [x, y, z] = pin.posicion
      const color = new THREE.Color(pin.color)
      color.toArray(colores, i * 3)

      // Matriz: posicionar en el suelo (y=0 para el anillo), luego desplazar partes
      matrizTmp.compose(
        new THREE.Vector3(x, y, z),
        new THREE.Quaternion(),
        new THREE.Vector3(1, 1, 1)
      )

      this.mastil.setMatrixAt(i, matrizTmp.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0.35, 0)))
      this.cabeza.setMatrixAt(i, matrizTmp.clone().multiply(new THREE.Matrix4().makeTranslation(0, pin.activo ? 0.78 : 0.62, 0)))
      this.anillo.setMatrixAt(i, matrizTmp.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0.03, 0)))

      // Color por instancia
      colores[i * 3] = color.r
      colores[i * 3 + 1] = color.g
      colores[i * 3 + 2] = color.b

      // Escala de cabeza cuando está activo
      const escalaCabeza = pin.activo ? 1.375 : 1.0
      this.cabeza.setMatrixAt(
        i,
        matrizTmp.clone()
          .multiply(new THREE.Matrix4().makeTranslation(0, pin.activo ? 0.78 : 0.62, 0))
          .multiply(new THREE.Matrix4().makeScale(escalaCabeza, escalaCabeza, escalaCabeza))
      )

      // Intensidad emissiva por instancia (simulada mediante opacidad/color)
      mapaIds.set(pin.id, i)
    }

    this.mastil.count = count
    this.cabeza.count = count
    this.anillo.count = count

    // Aplicar colores
    const attrMastil = this.mastil.geometry.attributes.instanceColor as THREE.InstancedBufferAttribute
    const attrCabeza = this.cabeza.geometry.attributes.instanceColor as THREE.InstancedBufferAttribute
    const attrAnillo = this.anillo.geometry.attributes.instanceColor as THREE.InstancedBufferAttribute

    if (attrMastil) attrMastil.set(colores)
    if (attrCabeza) attrCabeza.set(colores)
    if (attrAnillo) attrAnillo.set(colores)

    if (attrMastil) attrMastil.needsUpdate = true
    if (attrCabeza) attrCabeza.needsUpdate = true
    if (attrAnillo) attrAnillo.needsUpdate = true

    this.mastil.instanceMatrix.needsUpdate = true
    this.cabeza.instanceMatrix.needsUpdate = true
    this.anillo.instanceMatrix.needsUpdate = true

    return mapaIds
  }

  dispose(): void {
    this.mastil.geometry.dispose()
    this.mastil.material.dispose()
    this.cabeza.geometry.dispose()
    this.cabeza.material.dispose()
    this.anillo.geometry.dispose()
    this.anillo.material.dispose()
  }
}

let limpiar: (() => void) | null = null
const zonasObjetos = new Map<ZonaPlantaId, ZonaObjetos>()
const pinesGrupo: { grupo: THREE.Group | null } = { grupo: null }
let pinManager: PinInstancedManager | null = null
let pinIdAIndice: Map<string, number> = new Map()
let zonaActivaInterna: ZonaPlantaId | null = null
let camaraRef: THREE.PerspectiveCamera | null = null
let controlesRef: OrbitControls | null = null
let vuelo: { desde: THREE.Vector3; hasta: THREE.Vector3; objetivoDesde: THREE.Vector3; objetivoHasta: THREE.Vector3; t: number } | null = null
let estadoAnimacion = {
  zonas: props.zonas,
  modoTermico: props.modoTermico,
  mostrarCapas: props.mostrarCapas,
  factorMes: props.factorMes,
  pines: props.pines,
  pinActivoId: props.pinActivoId,
  modoColocarPin: props.modoColocarPin,
}

watch(
  () => [props.zonas, props.modoTermico, props.mostrarCapas, props.factorMes, props.modoColocarPin] as const,
  ([zonas, modoTermico, mostrarCapas, factorMes, modoColocarPin]) => {
    estadoAnimacion.zonas = zonas
    estadoAnimacion.modoTermico = modoTermico
    estadoAnimacion.mostrarCapas = mostrarCapas
    estadoAnimacion.factorMes = factorMes
    estadoAnimacion.modoColocarPin = modoColocarPin
  },
)

function volar(destino: { pos: [number, number, number]; target: [number, number, number] }): void {
  if (!camaraRef || !controlesRef) return
  vuelo = {
    desde: camaraRef.position.clone(),
    hasta: new THREE.Vector3(...destino.pos),
    objetivoDesde: controlesRef.target.clone(),
    objetivoHasta: new THREE.Vector3(...destino.target),
    t: 0,
  }
}

watch(
  () => [props.zonaActiva, props.pinEnfoque] as const,
  ([zona, pin]) => {
    zonaActivaInterna = zona
    if (pin) {
      const [x, y, z] = pin.posicion
      volar({ pos: [x + 1.8, y + 2.2, z + 2.6], target: [x, y + 0.3, z] })
      return
    }
    volar(zona ? CAMARA_ZONA[zona] : CAMARA_GENERAL)
  },
)

function reconstruirPines(): void {
  if (!pinesGrupo.grupo || !pinManager) return
  const grupo = pinesGrupo.grupo
  grupo.clear()

  const pines = props.pines.map((pin) => ({
    posicion: pin.posicion,
    color: COLOR_SEVERIDAD[pin.severidad] ?? 0xf59e0b,
    activo: pin.id === props.pinActivoId,
    id: pin.id,
  }))

  // Limpiar instancias previas
  pinManager.mastil.count = 0
  pinManager.cabeza.count = 0
  pinManager.anillo.count = 0

  pinIdAIndice = pinManager.actualizar(pines, props.pinActivoId)
}

watch(() => [props.pines, props.pinActivoId] as const, reconstruirPines, { deep: true })

onMounted(() => {
  const nodo = contenedor.value
  if (!nodo) return
  if (!soportaWebGL()) {
    errorWebgl.value = true
    return
  }

  let renderer: THREE.WebGLRenderer
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' })
  } catch {
    errorWebgl.value = true
    return
  }

  const ancho = nodo.clientWidth || 720
  const alto = nodo.clientHeight || 440
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5))
  renderer.setSize(ancho, alto)
  renderer.setClearColor(0x080f14, 1)
  nodo.replaceChildren(renderer.domElement)

  const escena = new THREE.Scene()
  escena.background = new THREE.Color(0x080f14)
  escena.fog = new THREE.FogExp2(0x080f14, 0.021)

  const camara = new THREE.PerspectiveCamera(44, ancho / alto, 0.1, 120)
  camara.position.set(...CAMARA_GENERAL.pos)
  camaraRef = camara

  const controles = new OrbitControls(camara, renderer.domElement)
  controles.enableDamping = true
  controles.dampingFactor = 0.07
  controles.target.set(...CAMARA_GENERAL.target)
  controles.minDistance = 3.5
  controles.maxDistance = 18
  controles.maxPolarAngle = Math.PI / 2.05
  controles.update()
  controlesRef = controles

  escena.add(new THREE.AmbientLight(0xcbd5e1, 0.7))
  const principal = new THREE.DirectionalLight(0xf8fafc, 1.35)
  principal.position.set(8, 12, 6)
  escena.add(principal)
  const relleno = new THREE.PointLight(0x2dd4bf, 0.9, 25)
  relleno.position.set(-5, 4, 5)
  escena.add(relleno)

  const piso = new THREE.Mesh(
    new THREE.BoxGeometry(17, 0.2, 10.5),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.85, metalness: 0.15 }),
  )
  piso.position.y = -0.12
  piso.userData = { tipo: 'piso' }
  escena.add(piso)

  const rejilla = new THREE.GridHelper(17, 34, 0x1e293b, 0x152033)
  rejilla.position.y = -0.01
  escena.add(rejilla)

  // Rutas de evacuación y equipos de emergencia.
  const rutaMat = new THREE.MeshBasicMaterial({ color: 0x22c55e, transparent: true, opacity: 0.24 })
  const ruta1 = new THREE.Mesh(new THREE.BoxGeometry(14.5, 0.02, 0.55), rutaMat)
  ruta1.position.set(0, 0.01, 3.6)
  escena.add(ruta1)
  const ruta2 = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.02, 7), rutaMat)
  ruta2.position.set(-6.2, 0.01, 0.8)
  escena.add(ruta2)
  const salida = new THREE.Mesh(
    new THREE.BoxGeometry(1.8, 0.32, 0.16),
    new THREE.MeshStandardMaterial({ color: 0x14532d, emissive: 0x22c55e, emissiveIntensity: 0.65 }),
  )
  salida.position.set(0, 1.2, 4.9)
  escena.add(salida)

  const extintorMat = new THREE.MeshStandardMaterial({ color: 0x7f1d1d, emissive: 0xef4444, emissiveIntensity: 0.5 })
  for (const [x, z] of [[-7.4, 3.9], [7.2, 3.9], [7.2, -3.9]] as const) {
    const extintor = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.55, 14), extintorMat)
    extintor.position.set(x, 0.28, z)
    escena.add(extintor)
  }

  const camilla = new THREE.Mesh(
    new THREE.BoxGeometry(1.1, 0.14, 0.55),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, emissive: 0x38bdf8, emissiveIntensity: 0.18 }),
  )
  camilla.position.set(-7.6, 0.45, -3.9)
  escena.add(camilla)

  function crearZona(id: ZonaPlantaId, ancho: number, fondo: number, altoMaquina: number): ZonaObjetos {
    const grupo = new THREE.Group()
    const [x, , z] = ZONA_POS[id]
    grupo.position.set(x, 0, z)

    const materiales: THREE.MeshStandardMaterial[] = []
    const interactivos: THREE.Object3D[] = []
    const metal = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.45, metalness: 0.6 })
    materiales.push(metal)
    const cabezal = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.35, metalness: 0.7 })
    materiales.push(cabezal)

    const bancada = new THREE.Mesh(new THREE.BoxGeometry(ancho, 0.85, fondo), metal)
    bancada.position.y = 0.425
    bancada.userData = { tipo: 'zona', zonaId: id }
    grupo.add(bancada)
    interactivos.push(bancada)

    for (let i = 0; i < 3; i += 1) {
      const modulo = new THREE.Mesh(new THREE.BoxGeometry(ancho * 0.26, altoMaquina, fondo * 0.7), cabezal)
      modulo.position.set((i - 1) * ancho * 0.32, 0.85 + altoMaquina / 2, 0)
      modulo.userData = { tipo: 'zona', zonaId: id }
      grupo.add(modulo)
      interactivos.push(modulo)
    }

    const halo = new THREE.Mesh(
      new THREE.RingGeometry(ancho * 0.62, ancho * 0.74, 48),
      new THREE.MeshBasicMaterial({ color: 0x22c55e, transparent: true, opacity: 0.55, side: THREE.DoubleSide }),
    )
    halo.rotation.x = -Math.PI / 2
    halo.position.y = 0.02
    grupo.add(halo)

    const volumen = new THREE.Mesh(
      new THREE.CylinderGeometry(ancho * 0.8, ancho * 0.8, 2.6, 32, 1, true),
      new THREE.MeshBasicMaterial({ color: 0x22c55e, transparent: true, opacity: 0.06, side: THREE.DoubleSide, depthWrite: false }),
    )
    volumen.position.y = 1.3
    grupo.add(volumen)

    escena.add(grupo)
    return { grupo, halo, volumen, materiales, base: materiales.map(() => new THREE.Color(0x334155)), interactivos }
  }

  zonasObjetos.set('corte', crearZona('corte', 2.6, 1.5, 0.7))
  zonasObjetos.set('subestacion', crearZona('subestacion', 1.8, 1.3, 1.1))
  zonasObjetos.set('bodega', crearZona('bodega', 2.4, 1.8, 0.95))

  // InstancedMesh para pines: reduce draw calls de N*3 a 3
  pinManager = new PinInstancedManager(50)
  escena.add(pinManager.mastil)
  escena.add(pinManager.cabeza)
  escena.add(pinManager.anillo)

  const grupoPines = new THREE.Group()
  escena.add(grupoPines)
  pinesGrupo.grupo = grupoPines
  reconstruirPines()

  const raycaster = new THREE.Raycaster()
  const puntero = new THREE.Vector2()
  const plano = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0)
  const interseccion = new THREE.Vector3()

  function alHacerClic(evento: MouseEvent): void {
    const rect = renderer.domElement.getBoundingClientRect()
    puntero.x = ((evento.clientX - rect.left) / rect.width) * 2 - 1
    puntero.y = -((evento.clientY - rect.top) / rect.height) * 2 + 1
    raycaster.setFromCamera(puntero, camara)

    const pinManagerHit = raycaster.intersectObject(pinManager.cabeza, false)[0]
    if (pinManagerHit && pinManagerHit.instanceId !== null && pinManagerHit.instanceId !== undefined) {
      const indice = pinManagerHit.instanceId
      const pinId = [...pinIdAIndice.entries()].find(([, i]) => i === indice)?.[0]
      if (pinId) {
        props.onSeleccionarPin(pinId)
        return
      }
    }

    const objetos: THREE.Object3D[] = []
    zonasObjetos.forEach((zona) => objetos.push(...zona.interactivos))
    const impacto = raycaster.intersectObjects(objetos, false)[0]
    if (impacto) {
      const zonaId = impacto.object.userData.zonaId as ZonaPlantaId | undefined
      if (zonaId) {
        if (estadoAnimacion.modoColocarPin) {
          const [gx, , gz] = ZONA_POS[zonaId]
          props.onColocarPin(zonaId, [impacto.point.x - gx, 0.12, impacto.point.z - gz])
        } else {
          props.onSeleccionarZona(zonaId)
        }
        return
      }
    }

    if (estadoAnimacion.modoColocarPin && raycaster.ray.intersectPlane(plano, interseccion)) {
      let mejor: ZonaPlantaId = 'corte'
      let distancia = Infinity
      ;(Object.keys(ZONA_POS) as ZonaPlantaId[]).forEach((id) => {
        const [zx, , zz] = ZONA_POS[id]
        const d = Math.hypot(interseccion.x - zx, interseccion.z - zz)
        if (d < distancia) {
          distancia = d
          mejor = id
        }
      })
      const [zx, , zz] = ZONA_POS[mejor]
      props.onColocarPin(mejor, [interseccion.x - zx, 0.12, interseccion.z - zz])
    }
  }
  renderer.domElement.addEventListener('click', alHacerClic)

  const observador = new ResizeObserver(() => {
    const w = nodo.clientWidth || 720
    const h = nodo.clientHeight || 440
    camara.aspect = w / h
    camara.updateProjectionMatrix()
    renderer.setSize(w, h)
  })
  observador.observe(nodo)

  // Pausa el loop de animación cuando el canvas 3D sale del viewport (ahorra GPU).
  useIntersectionObserver(
    contenedor,
    ([entry]) => {
      if (entry.isIntersecting) reanudarLoop()
      else pausarLoop()
    },
    { threshold: 0.1 },
  )

  const reducir = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const reloj = new THREE.Clock()
  let frame = 0
  let pausado = false

  function pausarLoop(): void {
    pausado = true
  }

  function reanudarLoop(): void {
    pausado = false
  }

  function animar(): void {
    frame = requestAnimationFrame(animar)
    if (pausado) return
    const t = reloj.getElapsedTime()
    const factor = estadoAnimacion.factorMes

    zonasObjetos.forEach((zona, id) => {
      const estado = estadoAnimacion.zonas[id]
      const activa = zonaActivaInterna === id
      const nivel = estado?.controlSimulado ? 'IV' : (estado?.nivelRiesgo ?? 'IV')
      const color = new THREE.Color(COLOR_NIVEL[nivel])
      const pulso = reducir ? 1 : 0.86 + Math.sin(t * 2.4 + ZONA_POS[id][0]) * 0.12 * factor

      zona.halo.material.color.copy(color)
      zona.halo.material.opacity = activa ? 0.9 : 0.42
      zona.halo.scale.setScalar(activa ? pulso * 1.04 : 1)

      zona.volumen.material.color.copy(color)
      zona.volumen.visible = estadoAnimacion.mostrarCapas
      zona.volumen.material.opacity = estadoAnimacion.mostrarCapas ? (activa ? 0.16 : 0.07) : 0
      zona.volumen.material.opacity *= pulso

      zona.materiales.forEach((material, indice) => {
        if (estadoAnimacion.modoTermico) {
          const calor = new THREE.Color().setHSL(0.62 - Math.min(0.62, (estado?.nr ?? 20) / 4000), 0.9, 0.45)
          material.color.copy(calor)
          material.emissive.copy(calor)
          material.emissiveIntensity = 0.55 + Math.sin(t * 1.6 + indice) * 0.15
        } else {
          material.color.copy(zona.base[indice] ?? new THREE.Color(0x334155))
          material.emissive.copy(color)
          material.emissiveIntensity = activa ? 0.3 : 0.05
        }
      })
    })

    if (vuelo && camaraRef && controlesRef) {
      vuelo.t = Math.min(1, vuelo.t + 0.035)
      const suave = vuelo.t * vuelo.t * (3 - 2 * vuelo.t)
      camaraRef.position.lerpVectors(vuelo.desde, vuelo.hasta, suave)
      controlesRef.target.lerpVectors(vuelo.objetivoDesde, vuelo.objetivoHasta, suave)
      if (vuelo.t >= 1) vuelo = null
    }

    controles.update()
    renderer.render(escena, camara)
  }
  animar()

  limpiar = () => {
    cancelAnimationFrame(frame)
    observador.disconnect()
    renderer.domElement.removeEventListener('click', alHacerClic)
    controles.dispose()
    escena.traverse((objeto) => {
      const recurso = objeto as THREE.Mesh
      recurso.geometry?.dispose()
      if (Array.isArray(recurso.material)) recurso.material.forEach((mat) => mat.dispose())
      else recurso.material?.dispose()
    })
    renderer.dispose()
    zonasObjetos.clear()
    pinManager?.dispose()
    pinIdAIndice = new Map()
    pinesGrupo.grupo = null
    camaraRef = null
    controlesRef = null
    if (renderer.domElement.parentNode === nodo) nodo.removeChild(renderer.domElement)
  }
})

onBeforeUnmount(() => limpiar?.())
</script>

<template>
  <div class="relative">
    <div
      v-if="errorWebgl"
      class="flex h-[420px] flex-col items-center justify-center gap-2 rounded-[10px] border border-xbox-borde bg-[#0C1811] p-6 text-center"
    >
      <p class="text-sm font-semibold text-texto">Gemelo 3D no disponible</p>
      <p class="max-w-sm text-xs leading-relaxed text-tenue">
        El navegador no pudo iniciar WebGL. Puedes seguir usando el panel lateral de zonas, What-If y pines.
      </p>
    </div>
    <div v-else ref="contenedor" class="relative h-[420px] w-full cursor-grab overflow-hidden rounded-[10px] border border-xbox-borde active:cursor-grabbing sm:h-[480px]" />
    <slot />
  </div>
</template>
