<script setup lang="ts">
// Gemelo digital procedural PBR de alta fidelidad: piso tecnológico, barrera
// perimetral Fresnel, tres zonas industriales detalladas, guardas What-If,
// rutas de evacuación animadas, partículas ambientales y pines ARL instanciados.

import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useIntersectionObserver } from '@vueuse/core'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import type { NivelRiesgoId } from '@/lib/normativa'
import type { PinInspeccion3D, ZonaPlantaId } from '@/data/types'
import { crearBarreraInvisible, crearPisoTecnologico } from '@/components/three/pisoTecnologico'
import {
  construirEstacionZona,
  crearInfraestructuraSeguridad,
  crearTexturasPlanta,
  type ConstruccionZona3D,
} from '@/components/three/gemeloPlantaBuilders'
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
  corte: { pos: [-4.4, 3.6, 4.7], target: [-4.6, 0.85, -0.4] },
  subestacion: { pos: [0.6, 3.4, 3.4], target: [0, 0.95, -2.3] },
  bodega: { pos: [4.5, 3.6, 4.6], target: [4.7, 0.85, 0.2] },
}
const CAMARA_GENERAL: { pos: [number, number, number]; target: [number, number, number] } = {
  pos: [0, 6.8, 10.2],
  target: [0, 0.7, -0.35],
}

function detectarWebGL(): { soportado: boolean; softwareGl: boolean } {
  try {
    const canvas = document.createElement('canvas')
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl')
    if (!gl) return { soportado: false, softwareGl: true }
    const ext = gl.getExtension('WEBGL_debug_renderer_info')
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER
    const gpu = String(gl.getParameter(param) || '')
    gl.getExtension('WEBGL_lose_context')?.loseContext()
    return {
      soportado: true,
      softwareGl: /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu),
    }
  } catch {
    return { soportado: false, softwareGl: true }
  }
}

function crearMaterialVolumenRiesgo(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uColor: { value: new THREE.Color(0x22c55e) },
      uTime: { value: 0 },
      uOpacity: { value: 0.22 },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uTime;
      uniform float uOpacity;
      varying vec2 vUv;
      void main() {
        float gradY = pow(1.0 - vUv.y, 1.45);
        float anilloBase = smoothstep(0.08, 0.0, vUv.y) * 0.75;
        float bandaScan = smoothstep(0.04, 0.0, abs(fract(vUv.y * 2.5 - uTime * 0.35) - 0.5)) * 0.32;
        float alpha = clamp((gradY * 0.55 + anilloBase + bandaScan) * uOpacity, 0.0, 0.72);
        if (alpha < 0.01) discard;
        gl_FragColor = vec4(uColor, alpha);
      }
    `,
  })
}

interface ZonaObjetos extends ConstruccionZona3D {
  haloExterior: THREE.Mesh<THREE.RingGeometry, THREE.MeshBasicMaterial>
  haloInterior: THREE.Mesh<THREE.RingGeometry, THREE.MeshBasicMaterial>
  volumen: THREE.Mesh<THREE.CylinderGeometry, THREE.ShaderMaterial>
  luzZona: THREE.PointLight
}

// Reutilizables sin asignaciones dentro del loop de renderizado
const _vec3 = new THREE.Vector3()
const _ejeY = new THREE.Vector3(0, 1, 0)
const _quat = new THREE.Quaternion()
const _scale = new THREE.Vector3()
const _matOffset = new THREE.Matrix4()
const _colorTmp = new THREE.Color()
const _colorCalor = new THREE.Color()

interface DatosPinRender {
  id: string
  posicion: [number, number, number]
  color: number
  activo: boolean
}

// Gestión de pines ARL con InstancedMesh para minimizar draw calls y permitir raycasting rápido.
class PinInstancedManager {
  mastil: THREE.InstancedMesh<THREE.CylinderGeometry, THREE.MeshStandardMaterial>
  cabeza: THREE.InstancedMesh<THREE.OctahedronGeometry, THREE.MeshStandardMaterial>
  anillo: THREE.InstancedMesh<THREE.RingGeometry, THREE.MeshBasicMaterial>
  private pinesActuales: DatosPinRender[] = []

  constructor(maxPines: number) {
    const geoMastil = new THREE.CylinderGeometry(0.02, 0.036, 1, 12)
    const matMastil = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xffffff,
      emissiveIntensity: 0.45,
      roughness: 0.25,
      metalness: 0.8,
      vertexColors: true,
    })
    this.mastil = new THREE.InstancedMesh(geoMastil, matMastil, maxPines)
    this.mastil.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
    geoMastil.setAttribute('instanceColor', new THREE.InstancedBufferAttribute(new Float32Array(maxPines * 3), 3))

    const geoCabeza = new THREE.OctahedronGeometry(0.16, 0)
    const matCabeza = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xffffff,
      emissiveIntensity: 0.8,
      roughness: 0.18,
      metalness: 0.5,
      vertexColors: true,
    })
    this.cabeza = new THREE.InstancedMesh(geoCabeza, matCabeza, maxPines)
    this.cabeza.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
    geoCabeza.setAttribute('instanceColor', new THREE.InstancedBufferAttribute(new Float32Array(maxPines * 3), 3))

    const geoAnillo = new THREE.RingGeometry(0.18, 0.29, 28)
    const matAnillo = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.65,
      side: THREE.DoubleSide,
      depthWrite: false,
      vertexColors: true,
    })
    this.anillo = new THREE.InstancedMesh(geoAnillo, matAnillo, maxPines)
    this.anillo.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
    this.anillo.rotation.x = -Math.PI / 2
    geoAnillo.setAttribute('instanceColor', new THREE.InstancedBufferAttribute(new Float32Array(maxPines * 3), 3))
  }

  actualizar(pines: DatosPinRender[]): Map<string, number> {
    this.pinesActuales = pines
    const count = pines.length
    const mapaIds = new Map<string, number>()
    const colores = new Float32Array(count * 3)

    for (let i = 0; i < count; i += 1) {
      const pin = pines[i]
      _colorTmp.setHex(pin.color)
      _colorTmp.toArray(colores, i * 3)
      mapaIds.set(pin.id, i)
    }

    this.mastil.count = count
    this.cabeza.count = count
    this.anillo.count = count

    const attrMastil = this.mastil.geometry.attributes.instanceColor as THREE.InstancedBufferAttribute
    const attrCabeza = this.cabeza.geometry.attributes.instanceColor as THREE.InstancedBufferAttribute
    const attrAnillo = this.anillo.geometry.attributes.instanceColor as THREE.InstancedBufferAttribute

    if (attrMastil) {
      attrMastil.set(colores)
      attrMastil.needsUpdate = true
    }
    if (attrCabeza) {
      attrCabeza.set(colores)
      attrCabeza.needsUpdate = true
    }
    if (attrAnillo) {
      attrAnillo.set(colores)
      attrAnillo.needsUpdate = true
    }

    this.animarPines(0, true)
    return mapaIds
  }

  animarPines(tiempo: number, reducir: boolean): void {
    const count = this.pinesActuales.length
    for (let i = 0; i < count; i += 1) {
      const pin = this.pinesActuales[i]
      const [x, y, z] = pin.posicion
      const flotacion = reducir ? 0 : Math.sin(tiempo * 2.8 + i * 1.1) * 0.055
      const alturaCabeza = Math.max(0.78, y) + (pin.activo ? 0.12 : 0) + flotacion
      const alturaMastil = Math.max(0.5, alturaCabeza - 0.12)
      const rotY = reducir ? 0.35 : tiempo * 1.3 + i

      _vec3.set(x, 0.02 + alturaMastil * 0.5, z)
      _quat.identity()
      _scale.set(1, alturaMastil, 1)
      _matOffset.compose(_vec3, _quat, _scale)
      this.mastil.setMatrixAt(i, _matOffset)

      const escalaCabeza = pin.activo ? 1.38 : 1.0
      _vec3.set(x, alturaCabeza, z)
      _quat.setFromAxisAngle(_ejeY, rotY)
      _scale.setScalar(escalaCabeza)
      _matOffset.compose(_vec3, _quat, _scale)
      this.cabeza.setMatrixAt(i, _matOffset)

      _vec3.set(x, 0.032, z)
      _quat.identity()
      const escalaAnillo = pin.activo ? 1.25 + (reducir ? 0 : Math.sin(tiempo * 4) * 0.1) : 1.0
      _scale.setScalar(escalaAnillo)
      _matOffset.compose(_vec3, _quat, _scale)
      this.anillo.setMatrixAt(i, _matOffset)
    }

    if (count > 0) {
      this.mastil.instanceMatrix.needsUpdate = true
      this.cabeza.instanceMatrix.needsUpdate = true
      this.anillo.instanceMatrix.needsUpdate = true
      this.cabeza.computeBoundingSphere()
      this.mastil.computeBoundingSphere()
      this.anillo.computeBoundingSphere()
    }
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
let pinManager: PinInstancedManager | null = null
let pinIdAIndice: Map<string, number> = new Map()
let zonaActivaInterna: ZonaPlantaId | null = props.zonaActiva
let camaraRef: THREE.PerspectiveCamera | null = null
let controlesRef: OrbitControls | null = null
let vuelo: { posDestino: THREE.Vector3; targetDestino: THREE.Vector3 } | null = null
const estadoAnimacion = {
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
    posDestino: new THREE.Vector3(...destino.pos),
    targetDestino: new THREE.Vector3(...destino.target),
  }
}

watch(
  () => [props.zonaActiva, props.pinEnfoque] as const,
  ([zona, pin]) => {
    zonaActivaInterna = zona
    if (pin) {
      const [x, y, z] = pin.posicion
      volar({ pos: [x + 2.0, Math.max(1.2, y) + 1.8, z + 2.8], target: [x, Math.max(0.5, y * 0.65), z] })
      return
    }
    volar(zona ? CAMARA_ZONA[zona] : CAMARA_GENERAL)
  },
)

function reconstruirPines(): void {
  if (!pinManager) return
  const pines: DatosPinRender[] = props.pines.map((pin) => ({
    id: pin.id,
    posicion: pin.posicion,
    color: COLOR_SEVERIDAD[pin.severidad] ?? 0xf59e0b,
    activo: pin.id === props.pinActivoId,
  }))
  pinIdAIndice = pinManager.actualizar(pines)
}

watch(() => [props.pines, props.pinActivoId] as const, reconstruirPines, { deep: true })

onMounted(() => {
  const nodo = contenedor.value
  if (!nodo) return
  const { soportado, softwareGl } = detectarWebGL()
  if (!soportado) {
    errorWebgl.value = true
    return
  }

  let renderer: THREE.WebGLRenderer
  try {
    renderer = new THREE.WebGLRenderer({ antialias: !softwareGl, alpha: true, powerPreference: 'high-performance' })
  } catch {
    errorWebgl.value = true
    return
  }

  const ancho = nodo.clientWidth || 720
  const alto = nodo.clientHeight || 480
  renderer.outputColorSpace = THREE.SRGBColorSpace
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.15
  renderer.setPixelRatio(softwareGl ? 1 : Math.min(window.devicePixelRatio, 2))
  renderer.setSize(ancho, alto)
  renderer.setClearColor(0x000000, 0)
  renderer.shadowMap.enabled = !softwareGl
  renderer.shadowMap.type = THREE.PCFSoftShadowMap
  renderer.domElement.style.display = 'block'
  nodo.replaceChildren(renderer.domElement)

  const escena = new THREE.Scene()

  // Entorno PBR procedural obligatorio (RoomEnvironment) para brillos metálicos realistas
  const pmremGenerator = new THREE.PMREMGenerator(renderer)
  const entornoTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture
  escena.environment = entornoTex
  escena.environmentIntensity = 0.65
  pmremGenerator.dispose()

  const camara = new THREE.PerspectiveCamera(42, ancho / alto, 0.1, 140)
  camara.position.set(...(props.zonaActiva ? CAMARA_ZONA[props.zonaActiva].pos : CAMARA_GENERAL.pos))
  camaraRef = camara

  const controles = new OrbitControls(camara, renderer.domElement)
  controles.enableDamping = !softwareGl
  controles.dampingFactor = 0.075
  controles.target.set(...(props.zonaActiva ? CAMARA_ZONA[props.zonaActiva].target : CAMARA_GENERAL.target))
  controles.minDistance = 3.5
  controles.maxDistance = 19
  controles.maxPolarAngle = Math.PI / 2.05
  controles.update()
  controlesRef = controles

  const cancelarVueloUsuario = () => {
    vuelo = null
  }
  controles.addEventListener('start', cancelarVueloUsuario)

  // Iluminación de estudio de 3 puntos (Key cálida + Hemisphere fría + Rim cian)
  const hemisferio = new THREE.HemisphereLight(0xa7f3d0, 0x06130d, 0.85)
  escena.add(hemisferio)

  const keyLight = new THREE.DirectionalLight(0xf8fafc, 1.55)
  keyLight.position.set(8, 14, 7)
  if (!softwareGl) {
    keyLight.castShadow = true
    keyLight.shadow.mapSize.set(1024, 1024)
    keyLight.shadow.camera.near = 1
    keyLight.shadow.camera.far = 36
    const d = 10
    keyLight.shadow.camera.left = -d
    keyLight.shadow.camera.right = d
    keyLight.shadow.camera.top = d
    keyLight.shadow.camera.bottom = -d
    keyLight.shadow.bias = -0.0005
    keyLight.shadow.normalBias = 0.025
  }
  escena.add(keyLight)

  const rimLight = new THREE.DirectionalLight(0x2dd4bf, 0.9)
  rimLight.position.set(-9, 6, -7)
  escena.add(rimLight)

  // Texturas canvas procedurales
  const maxAniso = renderer.capabilities.getMaxAnisotropy()
  const texturas = crearTexturasPlanta(maxAniso)

  // Piso tecnológico táctico + barrera invisible perimetral Fresnel
  const pisoTecnologico = crearPisoTecnologico({
    ancho: 17.6,
    profundo: 11.4,
    pasoCelda: 0.733,
    radiosMedicion: [2.2, 4.1, 5.5],
  })
  pisoTecnologico.traverse((obj) => {
    const m = obj as THREE.Mesh
    if (m.isMesh) m.receiveShadow = !softwareGl
  })
  escena.add(pisoTecnologico)

  const { malla: barreraInvisible, material: barreraMat } = crearBarreraInvisible({
    ancho: 15.8,
    alto: 3.4,
    profundo: 9.6,
    color: 0x2dd4bf,
  })
  escena.add(barreraInvisible)

  // Infraestructura SST: corredores iluminados, flechas animadas, pórtico SALIDA, extintores, camilla y bolardos
  const { flechasEvacuacion, limpiarInstanced } = crearInfraestructuraSeguridad(escena, texturas, !softwareGl)

  // Construcción de las 3 zonas industriales con sus campos volumétricos y luces de estado
  function registrarZona(id: ZonaPlantaId, radioCampo: number): ZonaObjetos {
    const construida = construirEstacionZona(id, texturas, !softwareGl)
    const [zx, , zz] = ZONA_POS[id]
    construida.grupo.position.set(zx, 0, zz)

    const haloExterior = new THREE.Mesh(
      new THREE.RingGeometry(radioCampo * 0.88, radioCampo * 0.96, 56),
      new THREE.MeshBasicMaterial({
        color: 0x22c55e,
        transparent: true,
        opacity: 0.65,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    )
    haloExterior.rotation.x = -Math.PI / 2
    haloExterior.position.y = 0.022
    construida.grupo.add(haloExterior)

    const haloInterior = new THREE.Mesh(
      new THREE.RingGeometry(radioCampo * 0.66, radioCampo * 0.72, 48),
      new THREE.MeshBasicMaterial({
        color: 0x2dd4bf,
        transparent: true,
        opacity: 0.35,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    )
    haloInterior.rotation.x = -Math.PI / 2
    haloInterior.position.y = 0.02
    construida.grupo.add(haloInterior)

    const matVolumen = crearMaterialVolumenRiesgo()
    const volumen = new THREE.Mesh(new THREE.CylinderGeometry(radioCampo, radioCampo, 2.75, 40, 1, true), matVolumen)
    volumen.position.y = 1.38
    construida.grupo.add(volumen)

    const luzZona = new THREE.PointLight(0x22c55e, 1.3, 6.5, 1.8)
    luzZona.position.set(0, 2.55, 0)
    construida.grupo.add(luzZona)

    escena.add(construida.grupo)
    return { ...construida, haloExterior, haloInterior, volumen, luzZona }
  }

  zonasObjetos.set('corte', registrarZona('corte', 1.95))
  zonasObjetos.set('subestacion', registrarZona('subestacion', 1.75))
  zonasObjetos.set('bodega', registrarZona('bodega', 2.05))

  // Partículas sutiles flotantes de telemetría ambiental
  const totalParticulas = 110
  const posParticulas = new Float32Array(totalParticulas * 3)
  const velParticulas = new Float32Array(totalParticulas)
  for (let i = 0; i < totalParticulas; i += 1) {
    posParticulas[i * 3] = (Math.random() - 0.5) * 16
    posParticulas[i * 3 + 1] = 0.25 + Math.random() * 3.4
    posParticulas[i * 3 + 2] = (Math.random() - 0.5) * 10
    velParticulas[i] = 0.12 + Math.random() * 0.22
  }
  const geoParticulas = new THREE.BufferGeometry()
  geoParticulas.setAttribute('position', new THREE.BufferAttribute(posParticulas, 3))
  const matParticulas = new THREE.PointsMaterial({
    map: texturas.particulaSuave,
    color: 0x5eead4,
    size: 0.14,
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  })
  const particulas = new THREE.Points(geoParticulas, matParticulas)
  escena.add(particulas)

  // InstancedMesh para pines ARL
  pinManager = new PinInstancedManager(50)
  escena.add(pinManager.mastil)
  escena.add(pinManager.cabeza)
  escena.add(pinManager.anillo)
  reconstruirPines()

  if (!softwareGl) renderer.compile(escena, camara)

  // Raycasting e interacción de clic
  const raycaster = new THREE.Raycaster()
  const puntero = new THREE.Vector2()
  const plano = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0)
  const interseccion = new THREE.Vector3()

  function alHacerClic(evento: MouseEvent): void {
    const rect = renderer.domElement.getBoundingClientRect()
    puntero.x = ((evento.clientX - rect.left) / rect.width) * 2 - 1
    puntero.y = -((evento.clientY - rect.top) / rect.height) * 2 + 1
    raycaster.setFromCamera(puntero, camara)

    const pinHit = pinManager ? raycaster.intersectObject(pinManager.cabeza, false)[0] : undefined
    if (pinHit && pinHit.instanceId !== null && pinHit.instanceId !== undefined) {
      const indice = pinHit.instanceId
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
          props.onColocarPin(zonaId, [
            Number(impacto.point.x.toFixed(2)),
            Number(Math.max(0.75, impacto.point.y + 0.15).toFixed(2)),
            Number(impacto.point.z.toFixed(2)),
          ])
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
      props.onColocarPin(mejor, [
        Number(interseccion.x.toFixed(2)),
        0.78,
        Number(interseccion.z.toFixed(2)),
      ])
    }
  }
  renderer.domElement.addEventListener('click', alHacerClic)

  const alPerderContexto = (e: Event) => {
    e.preventDefault()
    pausado = true
  }
  const alRestaurarContexto = () => {
    pausado = false
  }
  renderer.domElement.addEventListener('webglcontextlost', alPerderContexto)
  renderer.domElement.addEventListener('webglcontextrestored', alRestaurarContexto)

  const observador = new ResizeObserver(() => {
    const w = nodo.clientWidth || 720
    const h = nodo.clientHeight || 480
    camara.aspect = w / h
    camara.updateProjectionMatrix()
    renderer.setSize(w, h)
  })
  observador.observe(nodo)

  useIntersectionObserver(
    contenedor,
    ([entry]) => {
      pausado = !entry.isIntersecting
    },
    { threshold: 0.08 },
  )

  const reducir = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const reloj = new THREE.Clock()
  let frame = 0
  let pausado = false

  function afterDraw(cb: () => void): void {
    const gl = renderer.getContext() as WebGL2RenderingContext
    const sync = gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null
    if (!sync) {
      frame = window.setTimeout(cb, 80)
      return
    }
    gl.flush()
    const poll = () => {
      const state = gl.getSyncParameter(sync, gl.SYNC_STATUS)
      if (state === gl.UNSIGNALED) {
        frame = window.setTimeout(poll, 5)
      } else {
        gl.deleteSync(sync)
        frame = window.setTimeout(cb, 80)
      }
    }
    frame = window.setTimeout(poll, 5)
  }

  function animar(): void {
    if (!pausado) {
      const delta = Math.min(reloj.getDelta(), 0.08)
      const t = reloj.getElapsedTime()
      const factor = estadoAnimacion.factorMes

      barreraMat.uniforms.uTime.value = reducir ? 0 : t

      // Flechas de evacuación direccionales en secuencia
      flechasEvacuacion.forEach((mat, i) => {
        if (reducir) {
          mat.opacity = 0.65
          return
        }
        const onda = Math.sin(t * 4.2 - i * 0.85)
        mat.opacity = 0.25 + Math.max(0, onda) * 0.72
      })

      // Partículas ambientales flotando suavemente
      if (!reducir) {
        const attrPos = geoParticulas.attributes.position as THREE.BufferAttribute
        for (let i = 0; i < totalParticulas; i += 1) {
          let y = attrPos.getY(i) + velParticulas[i] * delta
          if (y > 3.7) y = 0.25
          attrPos.setY(i, y)
        }
        attrPos.needsUpdate = true
      }

      // Actualización de zonas, guardas What-If y modo térmico
      zonasObjetos.forEach((zona, id) => {
        const estado = estadoAnimacion.zonas[id]
        const activa = zonaActivaInterna === id
        const protegida = Boolean(estado?.controlSimulado)
        const nivel = protegida ? 'IV' : (estado?.nivelRiesgo ?? 'IV')
        _colorTmp.setHex(COLOR_NIVEL[nivel])
        const pulso = reducir ? 1 : 0.88 + Math.sin(t * 2.5 + ZONA_POS[id][0]) * 0.12 * factor

        zona.haloExterior.material.color.copy(_colorTmp)
        zona.haloExterior.material.opacity = activa ? 0.92 : 0.48
        zona.haloExterior.scale.setScalar(activa ? 1 + (pulso - 1) * 0.35 : 1)

        zona.haloInterior.material.color.copy(_colorTmp)
        zona.haloInterior.material.opacity = activa ? 0.55 : 0.25
        zona.haloInterior.scale.setScalar(pulso)

        zona.luzZona.color.copy(_colorTmp)
        zona.luzZona.intensity = activa ? 2.1 : 1.05

        zona.baliza.color.copy(_colorTmp)
        zona.baliza.emissive.copy(_colorTmp)
        zona.baliza.emissiveIntensity = activa ? 1.5 : 0.9

        // Cilindro volumétrico con shader
        zona.volumen.visible = estadoAnimacion.mostrarCapas
        zona.volumen.material.uniforms.uColor.value.copy(_colorTmp)
        zona.volumen.material.uniforms.uTime.value = reducir ? 0 : t
        zona.volumen.material.uniforms.uOpacity.value = estadoAnimacion.mostrarCapas
          ? (activa ? 0.52 : 0.24) * pulso
          : 0

        // Guarda física What-If desplegable suavemente con amortiguación exponencial
        const objetivoGuarda = protegida ? 1 : 0
        zona.guarda.progreso = THREE.MathUtils.damp(zona.guarda.progreso, objetivoGuarda, 6.5, delta)
        if (zona.guarda.progreso > 0.01) {
          zona.guarda.grupo.visible = true
          zona.guarda.grupo.scale.y = Math.max(0.01, zona.guarda.progreso)
          zona.guarda.paneles.forEach((p) => {
            p.opacity = 0.22 * zona.guarda.progreso
          })
        } else {
          zona.guarda.grupo.visible = false
        }

        // Animación sutil del cabezal de prensa en Corte cuando no está en pausa ni reducido
        if (zona.cabezalAnimado && !reducir) {
          zona.cabezalAnimado.position.y = 1.52 + Math.sin(t * 2.2) * 0.11
        }

        // Modo Térmico PBR vs color operativo
        zona.materialesTinte.forEach((material, indice) => {
          if (estadoAnimacion.modoTermico) {
            const calor = Math.min(0.62, ((estado?.nr ?? 20) * factor) / 3600)
            _colorCalor.setHSL(0.62 - calor, 0.92, 0.44)
            material.color.copy(_colorCalor)
            material.emissive.copy(_colorCalor)
            material.emissiveIntensity = 0.65 + (reducir ? 0 : Math.sin(t * 1.8 + indice) * 0.18)
          } else {
            material.color.copy(zona.coloresBase[indice] ?? _colorTmp)
            material.emissive.copy(_colorTmp)
            material.emissiveIntensity = activa ? 0.22 : 0.04
          }
        })
      })

      pinManager?.animarPines(t, reducir)

      // Vuelo suave exponencial hacia zona o pin enfocado
      if (vuelo && camaraRef && controlesRef) {
        const lambda = reducir ? 40 : 4.5
        camaraRef.position.x = THREE.MathUtils.damp(camaraRef.position.x, vuelo.posDestino.x, lambda, delta)
        camaraRef.position.y = THREE.MathUtils.damp(camaraRef.position.y, vuelo.posDestino.y, lambda, delta)
        camaraRef.position.z = THREE.MathUtils.damp(camaraRef.position.z, vuelo.posDestino.z, lambda, delta)
        controlesRef.target.x = THREE.MathUtils.damp(controlesRef.target.x, vuelo.targetDestino.x, lambda, delta)
        controlesRef.target.y = THREE.MathUtils.damp(controlesRef.target.y, vuelo.targetDestino.y, lambda, delta)
        controlesRef.target.z = THREE.MathUtils.damp(controlesRef.target.z, vuelo.targetDestino.z, lambda, delta)
        if (
          camaraRef.position.distanceToSquared(vuelo.posDestino) < 0.002 &&
          controlesRef.target.distanceToSquared(vuelo.targetDestino) < 0.002
        ) {
          camaraRef.position.copy(vuelo.posDestino)
          controlesRef.target.copy(vuelo.targetDestino)
          vuelo = null
        }
      }

      controles.update()
      renderer.render(escena, camara)
    }

    if (softwareGl) afterDraw(animar)
    else frame = requestAnimationFrame(animar)
  }
  animar()

  limpiar = () => {
    cancelAnimationFrame(frame)
    clearTimeout(frame)
    observador.disconnect()
    controles.removeEventListener('start', cancelarVueloUsuario)
    renderer.domElement.removeEventListener('click', alHacerClic)
    renderer.domElement.removeEventListener('webglcontextlost', alPerderContexto)
    renderer.domElement.removeEventListener('webglcontextrestored', alRestaurarContexto)
    controles.dispose()
    limpiarInstanced()
    texturas.dispose()
    entornoTex.dispose()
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
      class="flex h-[420px] flex-col items-center justify-center gap-2 rounded-[10px] border border-xbox-borde bg-[#0C1811]/70 p-6 text-center"
    >
      <p class="text-sm font-semibold text-texto">Gemelo 3D no disponible</p>
      <p class="max-w-sm text-xs leading-relaxed text-tenue">
        El navegador no pudo iniciar WebGL. Puedes seguir usando el panel lateral de zonas, What-If y pines.
      </p>
    </div>
    <div
      v-else
      ref="contenedor"
      class="relative h-[430px] w-full cursor-grab overflow-hidden [mask-image:radial-gradient(ellipse_at_center,black_68%,transparent_99%)] active:cursor-grabbing sm:h-[500px]"
    />
    <slot />
  </div>
</template>
