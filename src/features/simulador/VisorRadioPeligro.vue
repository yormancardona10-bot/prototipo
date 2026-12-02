<script setup lang="ts">
// Visor volumétrico de radio de peligro: semiesfera, onda expansiva y puestos.

import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { ShieldAlert } from '@lucide/vue'
import type { OrigenPeligro, PuestoEvaluado } from '@/features/simulador/modeloRadioPeligro'

const props = defineProps<{ origen: OrigenPeligro; radio: number; puestos: PuestoEvaluado[] }>()

const COLOR_FONDO = 0x0a0f15
const COLOR_ACENTO = 0x2dd4bf
const COLOR_CRITICO = 0xef4444
const COLOR_INFO = 0x38bdf8
const ESCALA_VISUAL = 0.42

const contenedor = ref<HTMLDivElement | null>(null)
const errorWebgl = ref(false)

interface PuestoVisual {
  id: string
  material: THREE.MeshStandardMaterial
  anillo: THREE.MeshBasicMaterial
}

function soportaWebGL(): boolean {
  try {
    if (typeof document === 'undefined') return false
    const canvas = document.createElement('canvas')
    return Boolean(window.WebGLRenderingContext && (canvas.getContext('webgl2') || canvas.getContext('webgl')))
  } catch {
    return false
  }
}

let limpiar: (() => void) | null = null
const estado = {
  origen: props.origen,
  radio: props.radio,
  puestos: props.puestos,
}

watch(
  () => [props.origen, props.radio, props.puestos] as const,
  ([origen, radio, puestos]) => {
    estado.origen = origen
    estado.radio = radio
    estado.puestos = puestos
  },
)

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
  const alto = nodo.clientHeight || 380
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75))
  renderer.setSize(ancho, alto)
  renderer.setClearColor(COLOR_FONDO, 1)
  renderer.domElement.style.display = 'block'
  renderer.domElement.setAttribute('role', 'img')
  renderer.domElement.setAttribute(
    'aria-label',
    'Planta industrial con una semiesfera de afectación y estaciones que cambian a rojo dentro del radio.',
  )
  nodo.replaceChildren(renderer.domElement)

  const escena = new THREE.Scene()
  escena.background = new THREE.Color(COLOR_FONDO)
  escena.fog = new THREE.FogExp2(COLOR_FONDO, 0.017)

  const camara = new THREE.PerspectiveCamera(45, ancho / alto, 0.1, 180)
  camara.position.set(22, 20, 25)

  const controles = new OrbitControls(camara, renderer.domElement)
  controles.target.set(0, 0, 0)
  controles.enableDamping = true
  controles.dampingFactor = 0.07
  controles.minDistance = 8
  controles.maxDistance = 70
  controles.maxPolarAngle = Math.PI / 2.08
  controles.update()

  escena.add(new THREE.AmbientLight(0xb8cce2, 0.8))
  const luzPrincipal = new THREE.DirectionalLight(0xd9f7ff, 1.4)
  luzPrincipal.position.set(10, 18, 12)
  escena.add(luzPrincipal)
  const luzOrigen = new THREE.PointLight(COLOR_CRITICO, 3, 22, 1.6)
  escena.add(luzOrigen)

  const piso = new THREE.Mesh(
    new THREE.PlaneGeometry(38 * ESCALA_VISUAL, 32 * ESCALA_VISUAL),
    new THREE.MeshStandardMaterial({ color: 0x101c28, roughness: 0.88, metalness: 0.18 }),
  )
  piso.rotation.x = -Math.PI / 2
  piso.position.y = -0.035
  escena.add(piso)

  const reticula = new THREE.GridHelper(38 * ESCALA_VISUAL, 19, COLOR_ACENTO, 0x243244)
  const materialReticula = reticula.material as THREE.Material
  materialReticula.transparent = true
  materialReticula.opacity = 0.36
  escena.add(reticula)

  const geometriaSemiesfera = new THREE.SphereGeometry(1, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2)
  const materialSemiesfera = new THREE.MeshBasicMaterial({
    color: COLOR_CRITICO,
    transparent: true,
    opacity: 0.15,
    side: THREE.DoubleSide,
    depthWrite: false,
  })
  const semiesfera = new THREE.Mesh(geometriaSemiesfera, materialSemiesfera)
  semiesfera.position.y = 0.025
  escena.add(semiesfera)

  const materialAlambre = new THREE.MeshBasicMaterial({
    color: 0xff8b8b,
    transparent: true,
    opacity: 0.13,
    wireframe: true,
    depthWrite: false,
  })
  const alambre = new THREE.Mesh(geometriaSemiesfera, materialAlambre)
  alambre.position.y = 0.03
  escena.add(alambre)

  const materialOnda = new THREE.MeshBasicMaterial({
    color: 0xffa0a0,
    transparent: true,
    opacity: 0.75,
    side: THREE.DoubleSide,
    depthWrite: false,
  })
  const onda = new THREE.Mesh(new THREE.RingGeometry(0.93, 1, 64), materialOnda)
  onda.rotation.x = -Math.PI / 2
  onda.position.y = 0.06
  escena.add(onda)

  const origenGrupo = new THREE.Group()
  const fuente = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.48, 1.25, 18),
    new THREE.MeshStandardMaterial({
      color: 0x51242a,
      emissive: COLOR_CRITICO,
      emissiveIntensity: 0.85,
      roughness: 0.35,
      metalness: 0.55,
    }),
  )
  fuente.position.y = 0.625
  origenGrupo.add(fuente)
  const haloOrigen = new THREE.Mesh(
    new THREE.RingGeometry(0.58, 0.72, 40),
    new THREE.MeshBasicMaterial({ color: COLOR_CRITICO, transparent: true, opacity: 0.85, side: THREE.DoubleSide }),
  )
  haloOrigen.rotation.x = -Math.PI / 2
  haloOrigen.position.y = 0.04
  origenGrupo.add(haloOrigen)
  escena.add(origenGrupo)

  const visualesPuestos: PuestoVisual[] = []
  for (const puesto of estado.puestos) {
    const grupo = new THREE.Group()
    grupo.position.set(puesto.coordenadas[0] * ESCALA_VISUAL, 0, puesto.coordenadas[1] * ESCALA_VISUAL)
    const material = new THREE.MeshStandardMaterial({
      color: COLOR_INFO,
      emissive: COLOR_INFO,
      emissiveIntensity: 0.28,
      roughness: 0.48,
      metalness: 0.45,
    })
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.68, 0.95), material)
    base.position.y = 0.34
    grupo.add(base)
    const anillo = new THREE.MeshBasicMaterial({
      color: COLOR_ACENTO,
      transparent: true,
      opacity: 0.65,
      side: THREE.DoubleSide,
    })
    const marca = new THREE.Mesh(new THREE.RingGeometry(0.65, 0.73, 28), anillo)
    marca.rotation.x = -Math.PI / 2
    marca.position.y = 0.025
    grupo.add(marca)
    escena.add(grupo)
    visualesPuestos.push({ id: puesto.id, material, anillo })
  }

  const movimiento = window.matchMedia('(prefers-reduced-motion: reduce)')
  let reducir = movimiento.matches
  const alCambiarMovimiento = (evento: MediaQueryListEvent) => {
    reducir = evento.matches
  }
  movimiento.addEventListener('change', alCambiarMovimiento)

  const observador = new ResizeObserver((entradas) => {
    const caja = entradas[0]?.contentRect
    if (!caja || caja.width === 0 || caja.height === 0) return
    camara.aspect = caja.width / caja.height
    camara.updateProjectionMatrix()
    renderer.setSize(caja.width, caja.height, false)
  })
  observador.observe(nodo)

  let frame = 0
  function animar(tiempo: number): void {
    const [x, z] = estado.origen.coordenadas
    const radioVisual = estado.radio * ESCALA_VISUAL
    const segundos = reducir ? 0 : tiempo * 0.001
    const progresoOnda = reducir ? 0.65 : (segundos * 0.42) % 1

    origenGrupo.position.set(x * ESCALA_VISUAL, 0, z * ESCALA_VISUAL)
    luzOrigen.position.set(x * ESCALA_VISUAL, 2.2, z * ESCALA_VISUAL)
    luzOrigen.intensity = reducir ? 2.5 : 2.5 + Math.sin(segundos * 3.2) * 0.8

    for (const malla of [semiesfera, alambre]) {
      malla.visible = estado.radio > 0
      malla.position.x = x * ESCALA_VISUAL
      malla.position.z = z * ESCALA_VISUAL
      malla.scale.setScalar(Math.max(0.001, radioVisual))
    }
    materialSemiesfera.opacity = reducir ? 0.15 : 0.14 + Math.sin(segundos * 2.1) * 0.035

    onda.visible = estado.radio > 0
    onda.position.x = x * ESCALA_VISUAL
    onda.position.z = z * ESCALA_VISUAL
    onda.scale.setScalar(Math.max(0.001, radioVisual * (0.25 + progresoOnda * 0.75)))
    materialOnda.opacity = reducir ? 0.55 : (1 - progresoOnda) * 0.72

    for (const visual of visualesPuestos) {
      const puesto = estado.puestos.find((item) => item.id === visual.id)
      const afectado = puesto?.afectado ?? false
      const color = afectado ? COLOR_CRITICO : COLOR_INFO
      visual.material.color.setHex(color)
      visual.material.emissive.setHex(color)
      visual.material.emissiveIntensity = afectado ? 0.85 : 0.28
      visual.anillo.color.setHex(afectado ? COLOR_CRITICO : COLOR_ACENTO)
      visual.anillo.opacity = afectado ? 0.95 : 0.55
    }

    controles.update()
    renderer.render(escena, camara)
    frame = requestAnimationFrame(animar)
  }
  frame = requestAnimationFrame(animar)

  limpiar = () => {
    cancelAnimationFrame(frame)
    observador.disconnect()
    movimiento.removeEventListener('change', alCambiarMovimiento)
    controles.dispose()
    escena.traverse((objeto) => {
      const recurso = objeto as THREE.Mesh
      recurso.geometry?.dispose()
      if (Array.isArray(recurso.material)) recurso.material.forEach((mat) => mat.dispose())
      else recurso.material?.dispose()
    })
    renderer.dispose()
    renderer.domElement.remove()
  }
})

onBeforeUnmount(() => limpiar?.())
</script>

<template>
  <div v-if="errorWebgl" class="flex min-h-[320px] flex-col items-center justify-center gap-3 p-6 text-center">
    <ShieldAlert aria-hidden class="size-7 text-riesgo-medio" />
    <p class="text-sm font-semibold text-texto">Vista volumétrica no disponible</p>
    <p class="max-w-sm text-xs leading-relaxed text-tenue">
      El navegador no pudo iniciar WebGL. El cálculo de distancias, puestos y trabajadores sigue disponible.
    </p>
  </div>
  <div v-else ref="contenedor" class="min-h-[320px] w-full sm:min-h-[380px]" />
</template>
