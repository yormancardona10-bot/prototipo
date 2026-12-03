<script setup lang="ts">
// Visor volumétrico de radio de peligro: semiesfera, onda expansiva y puestos.

import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { ShieldAlert } from '@lucide/vue'
import { crearBarreraInvisible, crearPisoTecnologico } from '@/components/three/pisoTecnologico'
import type { OrigenPeligro, PuestoEvaluado } from '@/features/simulador/modeloRadioPeligro'

const props = defineProps<{ origen: OrigenPeligro; radio: number; puestos: PuestoEvaluado[] }>()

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
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' })
  } catch {
    errorWebgl.value = true
    return
  }

  const ancho = nodo.clientWidth || 720
  const alto = nodo.clientHeight || 380
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75))
  renderer.setSize(ancho, alto)
  renderer.setClearColor(0x000000, 0)
  renderer.domElement.style.display = 'block'
  renderer.domElement.setAttribute('role', 'img')
  renderer.domElement.setAttribute(
    'aria-label',
    'Planta industrial con una semiesfera de afectación y estaciones que cambian a rojo dentro del radio.',
  )
  nodo.replaceChildren(renderer.domElement)

  const escena = new THREE.Scene()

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

  const pisoAncho = 38 * ESCALA_VISUAL
  const pisoProfundo = 32 * ESCALA_VISUAL
  const pisoTecnologico = crearPisoTecnologico({
    ancho: pisoAncho,
    profundo: pisoProfundo,
    pasoCelda: 0.85,
    radiosMedicion: [20 * ESCALA_VISUAL * 0.35, 24 * ESCALA_VISUAL * 0.35, 30 * ESCALA_VISUAL * 0.35],
  })
  escena.add(pisoTecnologico)

  const { malla: barreraInvisible, material: barreraMat } = crearBarreraInvisible({
    ancho: 35.5 * ESCALA_VISUAL,
    alto: 4.2,
    profundo: 29.5 * ESCALA_VISUAL,
    color: COLOR_ACENTO,
  })
  escena.add(barreraInvisible)

  // Domo protector geodésico exterior cian luminoso (#2DD4BF)
  const geometriaDomoExterior = new THREE.SphereGeometry(1, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2)
  const materialDomoExterior = new THREE.MeshBasicMaterial({
    color: COLOR_ACENTO,
    transparent: true,
    opacity: 0.08,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  })
  const domoExterior = new THREE.Mesh(geometriaDomoExterior, materialDomoExterior)
  domoExterior.position.y = 0.02
  escena.add(domoExterior)

  const materialDomoAlambre = new THREE.MeshBasicMaterial({
    color: 0x5eead4,
    transparent: true,
    opacity: 0.28,
    wireframe: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  })
  const domoAlambre = new THREE.Mesh(geometriaDomoExterior, materialDomoAlambre)
  domoAlambre.position.y = 0.025
  escena.add(domoAlambre)

  const anilloExterior = new THREE.Mesh(
    new THREE.RingGeometry(0.975, 1, 64),
    new THREE.MeshBasicMaterial({
      color: 0x5eead4,
      transparent: true,
      opacity: 0.55,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  )
  anilloExterior.rotation.x = -Math.PI / 2
  anilloExterior.position.y = 0.04
  escena.add(anilloExterior)

  // Semiesfera roja interna de afectación por sobrepresión / onda térmica
  const geometriaSemiesfera = new THREE.SphereGeometry(1, 28, 16, 0, Math.PI * 2, 0, Math.PI / 2)
  const materialSemiesfera = new THREE.MeshBasicMaterial({
    color: COLOR_CRITICO,
    transparent: true,
    opacity: 0.16,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  })
  const semiesfera = new THREE.Mesh(geometriaSemiesfera, materialSemiesfera)
  semiesfera.position.y = 0.025
  escena.add(semiesfera)

  const materialAlambre = new THREE.MeshBasicMaterial({
    color: 0xff6b6b,
    transparent: true,
    opacity: 0.34,
    wireframe: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  })
  const alambre = new THREE.Mesh(geometriaSemiesfera, materialAlambre)
  alambre.position.y = 0.03
  escena.add(alambre)

  const materialOnda = new THREE.MeshBasicMaterial({
    color: 0xff8f8f,
    transparent: true,
    opacity: 0.8,
    side: THREE.DoubleSide,
    depthWrite: false,
  })
  const onda = new THREE.Mesh(new THREE.RingGeometry(0.95, 1, 64), materialOnda)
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
    materialSemiesfera.opacity = reducir ? 0.16 : 0.15 + Math.sin(segundos * 2.1) * 0.035

    const radioExterior = Math.max(0.001, radioVisual * 1.38)
    for (const mallaExt of [domoExterior, domoAlambre, anilloExterior]) {
      mallaExt.visible = estado.radio > 0
      mallaExt.position.x = x * ESCALA_VISUAL
      mallaExt.position.z = z * ESCALA_VISUAL
      mallaExt.scale.setScalar(radioExterior)
    }
    if (!reducir) {
      domoAlambre.rotation.y = segundos * 0.05
      alambre.rotation.y = -segundos * 0.08
    }

    onda.visible = estado.radio > 0
    onda.position.x = x * ESCALA_VISUAL
    onda.position.z = z * ESCALA_VISUAL
    onda.scale.setScalar(Math.max(0.001, radioVisual * (0.25 + progresoOnda * 0.75)))
    materialOnda.opacity = reducir ? 0.55 : (1 - progresoOnda) * 0.76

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

    barreraMat.uniforms.uTime.value = segundos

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
  <div
    v-else
    ref="contenedor"
    class="min-h-[340px] w-full [mask-image:radial-gradient(ellipse_at_center,black_70%,transparent_99%)] sm:min-h-[400px]"
  />
</template>
