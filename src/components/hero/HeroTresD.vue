<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { ShieldAlert, ShieldCheck } from '@lucide/vue'

const COLOR_FONDO = 0x0a0f15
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

let frameId = 0

onMounted(() => {
  const contenedor = contenedorRef.value
  if (!contenedor || errorWebgl.value) return

  let renderer: THREE.WebGLRenderer
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' })
  } catch {
    errorWebgl.value = true
    return
  }

  const ancho = contenedor.clientWidth || 800
  const alto = contenedor.clientHeight || 460

  const escena = new THREE.Scene()
  escena.background = new THREE.Color(COLOR_FONDO)
  escena.fog = new THREE.FogExp2(COLOR_FONDO, 0.026)

  const camara = new THREE.PerspectiveCamera(42, ancho / alto, 0.1, 80)
  camara.position.set(0, 5.6, 12.4)

  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5))
  renderer.setSize(ancho, alto)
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

  // Piso y retícula técnica
  const pisoGeo = new THREE.BoxGeometry(28, 0.3, 18)
  const pisoMat = new THREE.MeshStandardMaterial({ color: 0x0a1320, roughness: 0.86, metalness: 0.2 })
  const piso = new THREE.Mesh(pisoGeo, pisoMat)
  piso.position.y = -0.16
  grupoMundo.add(piso)

  const rejilla = new THREE.GridHelper(28, 28, 0x173047, 0x0e2233)
  rejilla.position.y = 0.005
  grupoMundo.add(rejilla)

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
    const materialEstructura = new THREE.MeshStandardMaterial({ color: 0x2b3b4f, roughness: 0.42, metalness: 0.6 })
    const materialDetalle = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.35, metalness: 0.7 })

    if (tipo === 'corte') {
      const base = crearCaja(2.5, 0.95, 1.5, materialEstructura)
      base.position.y = 0.475
      grupo.add(base)

      const puente = crearCaja(1.9, 0.35, 0.5, materialDetalle)
      puente.position.set(0, 1.32, 0)
      grupo.add(puente)

      for (const x of [-0.72, 0.72]) {
        const columna = crearCaja(0.12, 0.72, 0.12, materialDetalle)
        columna.position.set(x, 0.98, 0)
        grupo.add(columna)
      }
      return
    }

    if (tipo === 'subestacion') {
      const gabinete = crearCaja(1.7, 1.75, 1.4, materialEstructura)
      gabinete.position.y = 0.875
      grupo.add(gabinete)

      const materialAislador = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.25, metalness: 0.85 })
      for (const x of [-0.5, 0, 0.5]) {
        const aislador = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.13, 0.42, 12), materialAislador)
        aislador.position.set(x, 1.98, 0)
        grupo.add(aislador)
      }
      return
    }

    const materialRepisa = new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.5, metalness: 0.5 })
    const materialCaja = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.75, metalness: 0.1 })

    for (const y of [0.25, 0.9, 1.55]) {
      const repisa = crearCaja(2.3, 0.08, 1.3, materialRepisa)
      repisa.position.y = y
      grupo.add(repisa)
    }

    const cajas: ReadonlyArray<readonly [number, number, number]> = [
      [-0.6, 0.55, 0.05],
      [0.5, 0.55, -0.1],
      [-0.35, 1.22, 0.08],
      [0.55, 1.22, 0],
      [-0.4, 1.87, -0.05],
    ]
    for (const [x, y, z] of cajas) {
      const caja = crearCaja(0.62, 0.5, 0.66, materialCaja)
      caja.position.set(x, y, z)
      grupo.add(caja)
    }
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

  const animar = (): void => {
    frameId = requestAnimationFrame(animar)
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

    controles.update()
    renderer.render(escena, camara)
  }

  animar()

  const redimensionar = () => {
    const nuevoAncho = contenedor.clientWidth || 800
    const nuevoAlto = contenedor.clientHeight || 460
    camara.aspect = nuevoAncho / nuevoAlto
    camara.updateProjectionMatrix()
    renderer.setSize(nuevoAncho, nuevoAlto)
  }
  const observador = new ResizeObserver(redimensionar)
  observador.observe(contenedor)

  onBeforeUnmount(() => {
    cancelAnimationFrame(frameId)
    observador.disconnect()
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

const puntaje = formatearPuntaje(props.whatIfActivo ? PUNTAJE_WHAT_IF : PUNTAJE_BASE)
const delta = formatearPuntaje(PUNTAJE_WHAT_IF - PUNTAJE_BASE)

</script>

<template>
  <div v-if="errorWebgl" class="flex h-[380px] w-full flex-col items-center justify-center gap-3 rounded-[12px] border border-borde bg-[#050C08] p-6 text-center sm:h-[440px] lg:h-[470px]">
    <ShieldCheck aria-hidden class="size-8 text-[#2DD4BF]" />
    <p class="text-sm font-semibold text-texto">Gemelo digital no disponible</p>
    <p class="max-w-sm text-xs leading-relaxed text-tenue">
      WebGL está deshabilitado en este entorno. La simulación What-If sigue disponible en el módulo GTC-45 con el
      puntaje de Resolución 0312: {{ puntaje }} %.
    </p>
    <button
      v-if="onWhatIfToggle"
      type="button"
      @click="emit('toggle')"
      :aria-pressed="props.whatIfActivo"
      class="mt-1 inline-flex h-9 items-center gap-2 rounded-[8px] border border-xbox-borde-fuerte bg-xbox-pod px-3.5 text-xs font-semibold text-texto transition-colors hover:border-riesgo-acento/50"
    >
      {{ props.whatIfActivo ? 'Desactivar simulación What-If' : 'Activar simulación What-If' }}
    </button>
  </div>

  <div v-else class="relative h-[380px] w-full overflow-hidden rounded-[12px] border border-xbox-borde bg-[#050C08] shadow-[0_30px_70px_-45px_rgba(0,0,0,0.95)] sm:h-[440px] lg:h-[470px]">
    <div
      ref="contenedorRef"
      role="img"
      aria-label="Gemelo digital 3D holográfico de planta industrial con tres estaciones y simulación What-If"
      class="absolute inset-0 h-full w-full cursor-grab active:cursor-grabbing"
    />

    <div
      aria-hidden
      class="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_32%,rgba(10,15,21,0.8)_100%)]"
    />

    <div class="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between gap-2 p-3.5">
      <p class="inline-flex items-center gap-1.5 rounded-full border border-xbox-borde/80 bg-[#050C08]/80 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-tenue backdrop-blur">
        <span aria-hidden class="size-1.5 rounded-full bg-[#2DD4BF]" />
        Gemelo digital · Three.js
      </p>
      <p
        :class="
          props.whatIfActivo
            ? 'inline-flex items-center gap-1.5 rounded-full border border-[#22C55E]/40 bg-[#22C55E]/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-[#22C55E] backdrop-blur'
            : 'inline-flex items-center gap-1.5 rounded-full border border-[#EF4444]/40 bg-[#EF4444]/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-[#EF4444] backdrop-blur'
        "
      >
        <span
          :aria-hidden="true"
          :class="
            props.whatIfActivo
              ? 'size-1.5 rounded-full bg-[#22C55E]'
              : 'size-1.5 rounded-full bg-[#EF4444] animate-pulso'
          "
        />
        {{ props.whatIfActivo ? 'Nivel IV · Aceptable' : 'Nivel I · Crítico' }}
      </p>
    </div>

    <div class="pointer-events-none absolute inset-x-0 bottom-0 flex flex-wrap items-end justify-between gap-3 bg-gradient-to-t from-[#050C08] via-[#050C08]/80 to-transparent p-3.5 pt-12">
      <button
        type="button"
        @click="emit('toggle')"
        :aria-pressed="props.whatIfActivo"
        :aria-label="
          props.whatIfActivo
            ? 'Desactivar simulación What-If'
            : 'Activar simulación Control de Ingeniería (What-If)'
        "
        class="pointer-events-auto inline-flex items-center gap-2.5 rounded-[9px] border px-3 py-2 text-left backdrop-blur transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF]"
        :class="
          props.whatIfActivo
            ? 'border-[#22C55E]/45 bg-[#22C55E]/10 hover:bg-[#22C55E]/15'
            : 'border-xbox-borde-fuerte bg-[#050C08]/85 hover:border-[#2DD4BF]/50'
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

      <div class="pointer-events-auto flex items-center gap-3 rounded-[9px] border border-xbox-borde bg-[#050C08]/90 px-3 py-2 backdrop-blur">
        <div>
          <p class="text-[9px] uppercase tracking-[0.16em] text-apagado">Res. 0312</p>
          <p aria-live="polite" class="tabular text-2xl font-semibold leading-none text-texto">
            {{ puntaje }} %
          </p>
        </div>
        <span
          :class="
            props.whatIfActivo
              ? 'rounded-full px-2 py-0.5 text-[10px] font-bold bg-[#22C55E]/15 text-[#22C55E]'
              : 'rounded-full px-2 py-0.5 text-[10px] font-bold bg-[#EF4444]/10 text-[#EF4444]'
          "
        >
          {{ props.whatIfActivo ? `+${delta} pts` : 'Base' }}
        </span>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* Pausa automática cuando el canvas sale del viewport o con movimiento reducido */
@media (prefers-reduced-motion: reduce) {
  .animate-pulso {
    animation: none;
  }
}
</style>
