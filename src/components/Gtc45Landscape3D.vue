<script setup lang="ts">
// Topografía 3D de la GTC-45: columnas biseladas PBR ND × NE con altura logarítmica según NR.
// Escena procedural offline con OrbitControls, entorno estudio PBR y selección por raycasting.

import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { NIVELES_DEFICIENCIA, NIVELES_EXPOSICION } from '@/lib/normativa'
import { calcularRiesgo } from '@/lib/calculos'
import { crearPisoTecnologico } from '@/components/three/pisoTecnologico'

const props = withDefaults(
  defineProps<{ nd: number; ne: number; nc: number; onSeleccionar?: (nd: number, ne: number) => void }>(),
  { onSeleccionar: undefined },
)

const contenedor = ref<HTMLDivElement | null>(null)
const errorWebgl = ref(false)

interface BarraInfo {
  mesh: THREE.Mesh<RoundedBoxGeometry, THREE.MeshPhysicalMaterial>
  nd: number
  ne: number
  objetivoAltura: number
  colorHex: number
  ultimoColor: number
  ultimaActiva: boolean
}

const COLORES_NIVEL: Record<string, number> = { I: 0xef4444, II: 0xf97316, III: 0xeab308, IV: 0x22c55e }

function alturaDesdeNr(nr: number): number {
  return 0.38 + Math.log10(Math.max(nr, 10)) * 0.95
}

function soportaWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas')
    return Boolean(window.WebGLRenderingContext && (canvas.getContext('webgl2') || canvas.getContext('webgl')))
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

let limpiar: (() => void) | null = null
const barras: BarraInfo[] = []
let radar: THREE.Mesh<THREE.RingGeometry, THREE.MeshBasicMaterial> | null = null
let estado = { nd: props.nd, ne: props.ne, nc: props.nc }

let ncCalculado = Number.NaN

function recalcularMetasBarras(): void {
  if (ncCalculado === estado.nc) return
  ncCalculado = estado.nc
  for (const barra of barras) {
    const calc = calcularRiesgo(barra.nd, barra.ne, estado.nc)
    barra.objetivoAltura = alturaDesdeNr(calc.nr)
    barra.colorHex = COLORES_NIVEL[calc.nivel.id] ?? 0x22c55e
  }
}

function actualizarEstado(): void {
  estado = { nd: props.nd, ne: props.ne, nc: props.nc }
  recalcularMetasBarras()
}

watch(() => [props.nd, props.ne, props.nc], actualizarEstado)

onMounted(() => {
  const nodo = contenedor.value
  if (!nodo) return
  if (!soportaWebGL()) {
    errorWebgl.value = true
    return
  }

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

  const escena = new THREE.Scene()
  const ancho = nodo.clientWidth || 420
  const alto = nodo.clientHeight || 280
  renderer.outputColorSpace = THREE.SRGBColorSpace
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 0.98
  renderer.setPixelRatio(softwareGl ? 1 : Math.min(window.devicePixelRatio, 1.5))
  renderer.setSize(ancho, alto)
  nodo.replaceChildren(renderer.domElement)

  const pmremGenerator = new THREE.PMREMGenerator(renderer)
  const entornoPbr = pmremGenerator.fromScene(new RoomEnvironment(), 0.04)
  escena.environment = entornoPbr.texture
  pmremGenerator.dispose()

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

  escena.add(new THREE.HemisphereLight(0xd1fae5, 0x05100a, 0.55))
  const luz = new THREE.DirectionalLight(0xf8fafc, 1.5)
  luz.position.set(6, 10, 5)
  escena.add(luz)
  const acento = new THREE.PointLight(0x2dd4bf, 1.1, 18)
  acento.position.set(-4, 4, 4)
  escena.add(acento)

  const pisoTecnologico = crearPisoTecnologico({
    ancho: 5.8,
    profundo: 5.8,
    pasoCelda: 0.725,
    radiosMedicion: [1.55, 2.65],
  })
  escena.add(pisoTecnologico)

  const radarGeo = new THREE.RingGeometry(0.42, 0.56, 36)
  const radarMat = new THREE.MeshBasicMaterial({ color: 0x2dd4bf, side: THREE.DoubleSide, transparent: true, opacity: 0.9 })
  radar = new THREE.Mesh(radarGeo, radarMat)
  radar.rotation.x = -Math.PI / 2
  radar.position.y = 0.025
  escena.add(radar)

  const baseGeo = new RoundedBoxGeometry(0.84, 0.06, 0.84, 2, 0.015)
  const baseMat = new THREE.MeshPhysicalMaterial({
    color: 0x0c1a14,
    roughness: 0.32,
    metalness: 0.85,
    clearcoat: 0.5,
  })

  const separacion = 1.15
  const offset = 1.5 * separacion
  NIVELES_DEFICIENCIA.forEach((def, fila) => {
    NIVELES_EXPOSICION.forEach((exp, columna) => {
      const px = columna * separacion - offset
      const pz = fila * separacion - offset

      const pedestal = new THREE.Mesh(baseGeo, baseMat)
      pedestal.position.set(px, 0.03, pz)
      escena.add(pedestal)

      const geo = new RoundedBoxGeometry(0.68, 1, 0.68, 2, 0.04)
      const mat = new THREE.MeshPhysicalMaterial({
        color: 0x22c55e,
        roughness: 0.24,
        metalness: 0.35,
        clearcoat: 0.78,
        clearcoatRoughness: 0.14,
        emissive: new THREE.Color(0x000000),
        emissiveIntensity: 0.2,
        envMapIntensity: 1.3,
      })
      const calc = calcularRiesgo(def.valor, exp.valor, estado.nc)
      const colorHex = COLORES_NIVEL[calc.nivel.id] ?? 0x22c55e
      const mesh = new THREE.Mesh(geo, mat)
      mat.color.setHex(colorHex)
      mesh.position.set(px, 0.54, pz)
      mesh.userData = { nd: def.valor, ne: exp.valor }
      escena.add(mesh)
      barras.push({
        mesh,
        nd: def.valor,
        ne: exp.valor,
        objetivoAltura: alturaDesdeNr(calc.nr),
        colorHex,
        ultimoColor: colorHex,
        ultimaActiva: false,
      })
    })
  })
  ncCalculado = estado.nc

  const raycaster = new THREE.Raycaster()
  const puntero = new THREE.Vector2()
  const meshesBarras = barras.map((b) => b.mesh)
  function alHacerClic(evento: MouseEvent): void {
    const rect = renderer.domElement.getBoundingClientRect()
    if (rect.width <= 0 || rect.height <= 0) return
    puntero.x = ((evento.clientX - rect.left) / rect.width) * 2 - 1
    puntero.y = -((evento.clientY - rect.top) / rect.height) * 2 + 1
    raycaster.setFromCamera(puntero, camara)
    const primera = raycaster.intersectObjects(meshesBarras, false)[0]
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
  let timerSoftware = 0
  let activoBucle = false
  let enViewport = true
  let paginaOculta = false

  function animar(): void {
    if (!activoBucle) return
    const t = reloj.getElapsedTime()
    recalcularMetasBarras()
    for (let i = 0; i < barras.length; i++) {
      const barra = barras[i]
      const activa = barra.nd === estado.nd && barra.ne === estado.ne
      if (barra.ultimoColor !== barra.colorHex) {
        barra.mesh.material.color.setHex(barra.colorHex)
        barra.ultimoColor = barra.colorHex
        if (activa) barra.mesh.material.emissive.setHex(barra.colorHex)
      }
      if (barra.ultimaActiva !== activa) {
        barra.mesh.material.emissive.setHex(activa ? barra.colorHex : 0x000000)
        if (!activa) barra.mesh.material.emissiveIntensity = 0.06
        barra.ultimaActiva = activa
      }
      if (activa) {
        barra.mesh.material.emissiveIntensity = reducir ? 0.55 : 0.45 + Math.sin(t * 3.6) * 0.18
      }
      if (Math.abs(barra.mesh.scale.y - barra.objetivoAltura) > 0.0015) {
        const escala = THREE.MathUtils.lerp(barra.mesh.scale.y, barra.objetivoAltura, reducir ? 1 : 0.16)
        barra.mesh.scale.y = escala
        barra.mesh.position.y = escala / 2 + 0.05
      }
      if (activa && radar) {
        radar.position.x = barra.mesh.position.x
        radar.position.z = barra.mesh.position.z
        const pulso = reducir ? 1 : 1 + Math.sin(t * 3.5) * 0.08
        radar.scale.set(pulso, pulso, 1)
      }
    }
    controles.update()
    renderer.render(escena, camara)

    if (!activoBucle) return
    if (softwareGl) {
      timerSoftware = window.setTimeout(() => {
        if (activoBucle) frame = requestAnimationFrame(animar)
      }, 36)
    } else {
      frame = requestAnimationFrame(animar)
    }
  }

  function iniciar(): void {
    if (activoBucle || !enViewport || paginaOculta) return
    activoBucle = true
    frame = requestAnimationFrame(animar)
  }

  function pausar(): void {
    activoBucle = false
    cancelAnimationFrame(frame)
    frame = 0
    if (timerSoftware) {
      clearTimeout(timerSoftware)
      timerSoftware = 0
    }
  }

  const obsVisibilidad = typeof IntersectionObserver !== 'undefined'
    ? new IntersectionObserver(
        (entradas) => {
          enViewport = Boolean(entradas[0]?.isIntersecting)
          if (enViewport && !paginaOculta) iniciar()
          else pausar()
        },
        { threshold: 0.05 },
      )
    : null
  obsVisibilidad?.observe(nodo)

  const alCambiarPagina = () => {
    paginaOculta = document.hidden
    if (paginaOculta) pausar()
    else if (enViewport) iniciar()
  }
  document.addEventListener('visibilitychange', alCambiarPagina)

  iniciar()

  limpiar = () => {
    pausar()
    observador.disconnect()
    obsVisibilidad?.disconnect()
    document.removeEventListener('visibilitychange', alCambiarPagina)
    renderer.domElement.removeEventListener('click', alHacerClic)
    controles.dispose()
    escena.traverse((obj) => {
      const mesh = obj as THREE.Mesh
      mesh.geometry?.dispose()
      if (Array.isArray(mesh.material)) mesh.material.forEach((m) => m.dispose())
      else mesh.material?.dispose()
    })
    barras.length = 0
    entornoPbr.dispose()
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
      class="h-[270px] w-full cursor-grab overflow-hidden [mask-image:radial-gradient(ellipse_at_center,black_70%,transparent_99%)] active:cursor-grabbing"
      :aria-label="`Topografía de riesgo 3D GTC-45 con coordenada activa ND ${nd}, NE ${ne}, NC ${nc}`"
      role="img"
    />
    <div class="pointer-events-none mt-2 flex flex-wrap items-center justify-between gap-2 text-[10px] text-apagado">
      <span>Arrastra para rotar · Rueda para zoom · Clic en columna para seleccionar ND × NE</span>
      <span class="font-mono text-riesgo-acento">Three.js WebGL · 100 % offline</span>
    </div>
  </div>
</template>
