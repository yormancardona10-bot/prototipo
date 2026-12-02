<script setup lang="ts">
// Topografía 3D de la GTC-45: barras ND × NE con altura logarítmica según NR.
// Escena procedural offline con OrbitControls y selección por raycasting.

import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { NIVELES_DEFICIENCIA, NIVELES_EXPOSICION } from '@/lib/normativa'
import { calcularRiesgo } from '@/lib/calculos'

const props = withDefaults(
  defineProps<{ nd: number; ne: number; nc: number; onSeleccionar?: (nd: number, ne: number) => void }>(),
  { onSeleccionar: undefined },
)

const contenedor = ref<HTMLDivElement | null>(null)
const errorWebgl = ref(false)

interface BarraInfo {
  mesh: THREE.Mesh<THREE.BoxGeometry, THREE.MeshStandardMaterial>
  nd: number
  ne: number
}

const COLORES_NIVEL: Record<string, number> = { I: 0xef4444, II: 0xf97316, III: 0xeab308, IV: 0x22c55e }

function alturaDesdeNr(nr: number): number {
  return 0.35 + Math.log10(Math.max(nr, 10)) * 0.95
}

function soportaWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas')
    return Boolean(window.WebGLRenderingContext && (canvas.getContext('webgl2') || canvas.getContext('webgl')))
  } catch {
    return false
  }
}

let limpiar: (() => void) | null = null
const barras: BarraInfo[] = []
let radar: THREE.Mesh<THREE.RingGeometry, THREE.MeshBasicMaterial> | null = null
let estado = { nd: props.nd, ne: props.ne, nc: props.nc }

function actualizarEstado(): void {
  estado = { nd: props.nd, ne: props.ne, nc: props.nc }
}

watch(() => [props.nd, props.ne, props.nc], actualizarEstado)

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

  const escena = new THREE.Scene()
  const ancho = nodo.clientWidth || 420
  const alto = nodo.clientHeight || 280
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  renderer.setSize(ancho, alto)
  nodo.replaceChildren(renderer.domElement)

  const camara = new THREE.PerspectiveCamera(42, ancho / alto, 0.1, 100)
  camara.position.set(5.4, 5.2, 6.2)
  const controles = new OrbitControls(camara, renderer.domElement)
  controles.enableDamping = true
  controles.dampingFactor = 0.08
  controles.maxPolarAngle = Math.PI / 2.15
  controles.minDistance = 4.5
  controles.maxDistance = 14
  controles.target.set(0, 1.1, 0)
  controles.update()

  escena.add(new THREE.AmbientLight(0xdbeafe, 0.85))
  const luz = new THREE.DirectionalLight(0xffffff, 1.35)
  luz.position.set(6, 10, 5)
  escena.add(luz)
  const acento = new THREE.PointLight(0x2dd4bf, 1.2, 18)
  acento.position.set(-4, 4, 4)
  escena.add(acento)

  const baseGeo = new THREE.BoxGeometry(5.2, 0.16, 5.2)
  const baseMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.75, metalness: 0.25 })
  const base = new THREE.Mesh(baseGeo, baseMat)
  base.position.y = -0.08
  escena.add(base)

  const rejilla = new THREE.GridHelper(5.2, 8, 0x1e293b, 0x1e293b)
  rejilla.position.y = 0.01
  escena.add(rejilla)

  const radarGeo = new THREE.RingGeometry(0.42, 0.56, 32)
  const radarMat = new THREE.MeshBasicMaterial({ color: 0x2dd4bf, side: THREE.DoubleSide, transparent: true, opacity: 0.9 })
  radar = new THREE.Mesh(radarGeo, radarMat)
  radar.rotation.x = -Math.PI / 2
  radar.position.y = 0.025
  escena.add(radar)

  const separacion = 1.15
  const offset = 1.5 * separacion
  NIVELES_DEFICIENCIA.forEach((def, fila) => {
    NIVELES_EXPOSICION.forEach((exp, columna) => {
      const geo = new THREE.BoxGeometry(0.72, 1, 0.72)
      const mat = new THREE.MeshStandardMaterial({
        color: 0x22c55e,
        roughness: 0.35,
        metalness: 0.2,
        emissive: new THREE.Color(0x000000),
        emissiveIntensity: 0.2,
      })
      const mesh = new THREE.Mesh(geo, mat)
      mesh.position.set(columna * separacion - offset, 0.5, fila * separacion - offset)
      mesh.userData = { nd: def.valor, ne: exp.valor }
      escena.add(mesh)
      barras.push({ mesh, nd: def.valor, ne: exp.valor })
    })
  })

  const raycaster = new THREE.Raycaster()
  const puntero = new THREE.Vector2()
  function alHacerClic(evento: MouseEvent): void {
    const rect = renderer.domElement.getBoundingClientRect()
    puntero.x = ((evento.clientX - rect.left) / rect.width) * 2 - 1
    puntero.y = -((evento.clientY - rect.top) / rect.height) * 2 + 1
    raycaster.setFromCamera(puntero, camara)
    const primera = raycaster.intersectObjects(barras.map((b) => b.mesh))[0]
    const datos = primera?.object.userData as { nd?: number; ne?: number } | undefined
    if (datos && typeof datos.nd === 'number' && typeof datos.ne === 'number') {
      props.onSeleccionar?.(datos.nd, datos.ne)
    }
  }
  renderer.domElement.addEventListener('click', alHacerClic)

  const observador = new ResizeObserver(() => {
    const w = nodo.clientWidth || 420
    const h = nodo.clientHeight || 280
    camara.aspect = w / h
    camara.updateProjectionMatrix()
    renderer.setSize(w, h)
  })
  observador.observe(nodo)

  const reducir = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const reloj = new THREE.Clock()
  let frame = 0
  function animar(): void {
    frame = requestAnimationFrame(animar)
    const t = reloj.getElapsedTime()
    for (const barra of barras) {
      const calc = calcularRiesgo(barra.nd, barra.ne, estado.nc)
      const objetivo = alturaDesdeNr(calc.nr)
      const activa = barra.nd === estado.nd && barra.ne === estado.ne
      const color = COLORES_NIVEL[calc.nivel.id] ?? 0x22c55e
      barra.mesh.material.color.setHex(color)
      barra.mesh.material.emissive.setHex(activa ? color : 0x000000)
      barra.mesh.material.emissiveIntensity = activa ? (reducir ? 0.65 : 0.55 + Math.sin(t * 4) * 0.25) : 0.08
      const escala = THREE.MathUtils.lerp(barra.mesh.scale.y, objetivo, reducir ? 1 : 0.16)
      barra.mesh.scale.y = escala
      barra.mesh.position.y = escala / 2
      if (activa && radar) {
        radar.position.x = barra.mesh.position.x
        radar.position.z = barra.mesh.position.z
        const pulso = reducir ? 1 : 1 + Math.sin(t * 3.5) * 0.08
        radar.scale.set(pulso, pulso, 1)
      }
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
    for (const barra of barras) {
      barra.mesh.geometry.dispose()
      barra.mesh.material.dispose()
    }
    barras.length = 0
    baseGeo.dispose()
    baseMat.dispose()
    radarGeo.dispose()
    radarMat.dispose()
    renderer.dispose()
    if (renderer.domElement.parentNode === nodo) nodo.removeChild(renderer.domElement)
  }
})

onBeforeUnmount(() => limpiar?.())
</script>

<template>
  <div v-if="errorWebgl" class="flex h-[270px] items-center justify-center rounded-[10px] border border-xbox-borde bg-[#0C1811] p-4 text-center text-xs text-tenue">
    WebGL no está disponible en este entorno; consulta la matriz 2D contigua para la topografía de riesgo.
  </div>
  <div v-else class="relative">
    <div
      ref="contenedor"
      class="h-[270px] w-full cursor-grab overflow-hidden rounded-[10px] border border-xbox-borde bg-[radial-gradient(circle_at_top,rgba(45,212,191,0.08),rgba(8,13,24,0.96))] active:cursor-grabbing"
      :aria-label="`Topografía de riesgo 3D GTC-45 con coordenada activa ND ${nd}, NE ${ne}, NC ${nc}`"
      role="img"
    />
    <div class="pointer-events-none mt-2 flex flex-wrap items-center justify-between gap-2 text-[10px] text-apagado">
      <span>Arrastra para rotar · Rueda para zoom · Clic en columna para seleccionar ND × NE</span>
      <span class="font-mono text-riesgo-acento">Three.js WebGL · 100 % offline</span>
    </div>
  </div>
</template>
