<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import * as THREE from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'

const props = withDefaults(
  defineProps<{
    pausado?: boolean
  }>(),
  { pausado: false },
)

function soportaWebGL(): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false
  try {
    const c = document.createElement('canvas')
    return Boolean(
      window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')),
    )
  } catch {
    return false
  }
}

function esWebGLSoftware(gl: WebGLRenderingContext | WebGL2RenderingContext): boolean {
  try {
    const ext = gl.getExtension('WEBGL_debug_renderer_info')
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER
    const gpu = String(gl.getParameter(param) || '')
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu)
  } catch {
    return false
  }
}

function crearEntornoLiquido(renderer: THREE.WebGLRenderer): THREE.Texture {
  const escenaEnv = new RoomEnvironment()

  const panelSuperior = new THREE.Mesh(
    new THREE.PlaneGeometry(10, 3.8),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(0.55, 0.65, 0.6), side: THREE.DoubleSide }),
  )
  panelSuperior.position.set(0, 8.2, 2.2)
  panelSuperior.rotation.x = Math.PI / 2.2
  escenaEnv.add(panelSuperior)

  const tiraCian = new THREE.Mesh(
    new THREE.PlaneGeometry(2.4, 9.5),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(0.16, 0.68, 0.62), side: THREE.DoubleSide }),
  )
  tiraCian.position.set(-8.2, 2.8, 3.4)
  tiraCian.lookAt(0, 0, 0)
  escenaEnv.add(tiraCian)

  const tiraLima = new THREE.Mesh(
    new THREE.PlaneGeometry(2.2, 8.5),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(0.42, 0.72, 0.2), side: THREE.DoubleSide }),
  )
  tiraLima.position.set(8.0, 3.2, -1.8)
  tiraLima.lookAt(0, 0, 0)
  escenaEnv.add(tiraLima)

  const pmrem = new THREE.PMREMGenerator(renderer)
  pmrem.compileEquirectangularShader()
  const envTarget = pmrem.fromScene(escenaEnv, 0.035)

  escenaEnv.traverse((obj) => {
    const malla = obj as THREE.Object3D & {
      geometry?: THREE.BufferGeometry
      material?: THREE.Material
    }
    malla.geometry?.dispose()
    malla.material?.dispose()
  })
  pmrem.dispose()

  return envTarget.texture
}

function crearTexturaParticulaSuave(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 64
  canvas.height = 64
  const ctx = canvas.getContext('2d')!
  const grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32)
  grad.addColorStop(0, 'rgba(255, 255, 255, 1)')
  grad.addColorStop(0.28, 'rgba(220, 255, 240, 0.75)')
  grad.addColorStop(0.65, 'rgba(45, 212, 191, 0.2)')
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, 64, 64)
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.needsUpdate = true
  return tex
}

const contenedorRef = ref<HTMLElement | null>(null)
const canvasHostRef = ref<HTMLElement | null>(null)
const errorWebgl = ref(!soportaWebGL())

let frameId = 0
let resizeObserver: ResizeObserver | null = null
let intersectionObserver: IntersectionObserver | null = null
let mqlMovimiento: MediaQueryList | null = null
let limpiarEscena: (() => void) | null = null
let actualizarPausaExterna: ((pausado: boolean) => void) | null = null

watch(
  () => props.pausado,
  (nuevo) => {
    actualizarPausaExterna?.(Boolean(nuevo))
  },
)

onMounted(() => {
  const contenedor = contenedorRef.value
  const host = canvasHostRef.value
  if (!contenedor || !host || errorWebgl.value) return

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
    renderer = new THREE.WebGLRenderer({
      antialias: !softwareGl,
      alpha: true,
      powerPreference: 'high-performance',
    })
  } catch {
    errorWebgl.value = true
    return
  }

  let ancho = contenedor.clientWidth || 1280
  let alto = contenedor.clientHeight || 760

  renderer.outputColorSpace = THREE.SRGBColorSpace
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 0.94
  renderer.setPixelRatio(softwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 1.5))
  renderer.setSize(ancho, alto)
  renderer.setClearColor(0x020503, 0)
  renderer.domElement.style.display = 'block'
  renderer.domElement.style.width = '100%'
  renderer.domElement.style.height = '100%'
  host.appendChild(renderer.domElement)

  const escena = new THREE.Scene()
  escena.fog = new THREE.FogExp2(0x020503, 0.042)

  const camara = new THREE.PerspectiveCamera(40, ancho / alto, 0.1, 60)
  camara.position.set(0, 0.12, 7.6)
  camara.lookAt(0, 0, 0)

  const entornoPbr = crearEntornoLiquido(renderer)
  escena.environment = entornoPbr
  const texBokeh = crearTexturaParticulaSuave()

  // Iluminación de estudio contrastada para reflejos líquidos metálicos
  escena.add(new THREE.HemisphereLight(0xbbf7d0, 0x020503, 0.48))

  const luzClave = new THREE.DirectionalLight(0xecfdf5, 1.2)
  luzClave.position.set(5.2, 6.8, 5.6)
  escena.add(luzClave)

  const luzRecorteCian = new THREE.DirectionalLight(0x2dd4bf, 0.85)
  luzRecorteCian.position.set(-6.4, -1.8, 4.2)
  escena.add(luzRecorteCian)

  const luzContraLima = new THREE.DirectionalLight(0xa3e635, 0.62)
  luzContraLima.position.set(4.8, -3.2, -4.5)
  escena.add(luzContraLima)

  const luzCursor = new THREE.PointLight(0x2dd4bf, 1.15, 9.5)
  luzCursor.position.set(0, 0.4, 3.2)
  escena.add(luzCursor)

  const grupoEscultura = new THREE.Group()
  grupoEscultura.position.set(0, -0.14, 0)
  grupoEscultura.scale.set(1.16, 0.88, 0.92)
  escena.add(grupoEscultura)

  // Uniforms compartidos del shader líquido orgánico
  const uniformsLiquido = {
    uTime: { value: 0 },
    uPointer: { value: new THREE.Vector2(0, 0) },
    uPulse: { value: 0.14 },
  }

  // Escultura líquida central (TorusKnot fluido con deformación armónica en GPU)
  const geoLiquida = new THREE.TorusKnotGeometry(
    1.42,
    0.29,
    softwareGl ? 108 : 196,
    softwareGl ? 24 : 38,
    2,
    3,
  )

  const matLiquido = new THREE.MeshPhysicalMaterial({
    color: 0x245843,
    emissive: 0x062316,
    emissiveIntensity: 0.44,
    metalness: 0.92,
    roughness: 0.11,
    envMapIntensity: 1.72,
    ...(softwareGl
      ? {}
      : {
          clearcoat: 1.0,
          clearcoatRoughness: 0.08,
          iridescence: 0.78,
          iridescenceIOR: 1.36,
          iridescenceThicknessRange: [140, 420] as [number, number],
        }),
  })

  matLiquido.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = uniformsLiquido.uTime
    shader.uniforms.uPointer = uniformsLiquido.uPointer
    shader.uniforms.uPulse = uniformsLiquido.uPulse

    shader.vertexShader = `
      uniform float uTime;
      uniform vec2 uPointer;
      uniform float uPulse;
    ` + shader.vertexShader

    shader.vertexShader = shader.vertexShader.replace(
      '#include <begin_vertex>',
      `
      #include <begin_vertex>
      float ondaA = sin(transformed.x * 2.2 + uTime * 1.4 + uPointer.x * 1.6);
      float ondaB = cos(transformed.y * 2.6 - uTime * 1.15 + uPointer.y * 1.6);
      float ondaC = sin((transformed.z + transformed.x) * 1.9 + uTime * 0.95);
      float disp = (ondaA * ondaB + ondaC * 0.5) * uPulse;
      transformed += normalize(objectNormal) * disp;
      `,
    )
  }

  const mallaLiquida = new THREE.Mesh(geoLiquida, matLiquido)
  mallaLiquida.rotation.set(0.32, 0.12, -0.22)
  grupoEscultura.add(mallaLiquida)

  // Filamento interior luminoso que entrelaza el flujo líquido
  const geoFilamento = new THREE.TorusKnotGeometry(
    1.46,
    0.028,
    softwareGl ? 96 : 168,
    10,
    2,
    3,
  )
  const matFilamento = new THREE.MeshStandardMaterial({
    color: 0x2dd4bf,
    emissive: 0x22c55e,
    emissiveIntensity: 0.95,
    metalness: 0.35,
    roughness: 0.22,
  })
  const mallaFilamento = new THREE.Mesh(geoFilamento, matFilamento)
  mallaFilamento.rotation.set(0.32, 0.12, -0.22)
  mallaFilamento.scale.setScalar(1.03)
  grupoEscultura.add(mallaFilamento)

  // Anillo envolvente fino para equilibrar composición horizontal
  const geoAnillo = new THREE.TorusGeometry(2.42, 0.011, 10, 128)
  const matAnillo = new THREE.MeshBasicMaterial({
    color: 0xa3e635,
    transparent: true,
    opacity: 0.22,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  })
  const mallaAnillo = new THREE.Mesh(geoAnillo, matAnillo)
  mallaAnillo.rotation.set(1.22, 0.26, -0.15)
  grupoEscultura.add(mallaAnillo)

  // Campo fluido de partículas bokeh en corriente horizontal reactiva al cursor
  const totalParticulas = softwareGl ? 240 : 520
  const basePos = new Float32Array(totalParticulas * 3)
  const posDinamica = new Float32Array(totalParticulas * 3)
  const colParticulas = new Float32Array(totalParticulas * 3)
  const fases = new Float32Array(totalParticulas)
  const paleta = [
    new THREE.Color(0x2dd4bf),
    new THREE.Color(0x22c55e),
    new THREE.Color(0xa3e635),
    new THREE.Color(0xd1fae5),
  ]

  for (let i = 0; i < totalParticulas; i++) {
    const u = i / totalParticulas
    const x = (u - 0.5) * 10.6
    const ang = u * Math.PI * 10.0 + (i % 7) * 0.45
    const amp = 0.55 + ((i * 29) % 100) / 85
    const y = Math.sin(ang) * amp * 0.82 + (((i * 19) % 100) / 100 - 0.5) * 0.65
    const z = Math.cos(ang) * amp * 0.9 - 0.3

    basePos[i * 3] = x
    basePos[i * 3 + 1] = y
    basePos[i * 3 + 2] = z

    posDinamica[i * 3] = x
    posDinamica[i * 3 + 1] = y
    posDinamica[i * 3 + 2] = z

    fases[i] = (i * 1.618) % (Math.PI * 2)

    const c = paleta[i % paleta.length]
    colParticulas[i * 3] = c.r
    colParticulas[i * 3 + 1] = c.g
    colParticulas[i * 3 + 2] = c.b
  }

  const geoParticulas = new THREE.BufferGeometry()
  const attrPosicion = new THREE.BufferAttribute(posDinamica, 3)
  geoParticulas.setAttribute('position', attrPosicion)
  geoParticulas.setAttribute('color', new THREE.BufferAttribute(colParticulas, 3))

  const matParticulas = new THREE.PointsMaterial({
    size: softwareGl ? 0.14 : 0.11,
    map: texBokeh,
    vertexColors: true,
    transparent: true,
    opacity: 0.68,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  })
  const campoParticulas = new THREE.Points(geoParticulas, matParticulas)
  escena.add(campoParticulas)

  renderer.compile(escena, camara)

  // Seguimiento suave del cursor sin generar basura en GC
  let targetX = 0
  let targetY = 0
  let smoothX = 0
  let smoothY = 0
  let winW = Math.max(1, window.innerWidth)
  let winH = Math.max(1, window.innerHeight)
  const alMoverPuntero = (ev: PointerEvent) => {
    targetX = ((ev.clientX / winW) - 0.5) * 2
    targetY = -((ev.clientY / winH) - 0.5) * 2
  }
  window.addEventListener('pointermove', alMoverPuntero, { passive: true })

  mqlMovimiento = window.matchMedia('(prefers-reduced-motion: reduce)')
  let reducirMovimiento = mqlMovimiento.matches
  const alCambiarMovimiento = (ev: MediaQueryListEvent) => {
    reducirMovimiento = ev.matches
  }
  mqlMovimiento.addEventListener('change', alCambiarMovimiento)

  let enViewport = true
  let paginaOculta = false
  let pausadoExterno = Boolean(props.pausado)
  let contextoPerdido = false
  let activoBucle = false
  let ultimoMs = performance.now()
  let tiempoAcumulado = 0
  let timerSoftware = 0

  function actualizarEscena(t: number, dt: number): void {
    const factorDamp = Math.min(1, dt * 4.5)
    smoothX += (targetX - smoothX) * factorDamp
    smoothY += (targetY - smoothY) * factorDamp

    const tAnim = reducirMovimiento ? 0 : t
    uniformsLiquido.uTime.value = tAnim
    uniformsLiquido.uPointer.value.set(smoothX, smoothY)
    uniformsLiquido.uPulse.value = reducirMovimiento
      ? 0.08
      : 0.12 + Math.min(0.08, (Math.abs(targetX - smoothX) + Math.abs(targetY - smoothY)) * 0.12)

    luzCursor.position.set(smoothX * 2.6, smoothY * 1.7 + 0.25, 3.3)

    if (!reducirMovimiento) {
      grupoEscultura.rotation.y = tAnim * 0.22 + smoothX * 0.42
      grupoEscultura.rotation.x = 0.08 + Math.sin(tAnim * 0.35) * 0.09 - smoothY * 0.28
      mallaFilamento.rotation.y = Math.sin(tAnim * 0.3) * 0.12
      mallaAnillo.rotation.z = -0.15 + tAnim * 0.18

      const cursorWorldX = smoothX * 3.8
      const cursorWorldY = smoothY * 1.9
      const arr = attrPosicion.array as Float32Array
      for (let i = 0; i < totalParticulas; i++) {
        const idx = i * 3
        const bx = basePos[idx]
        const by = basePos[idx + 1]
        const bz = basePos[idx + 2]
        const f = fases[i]

        const px = bx + Math.sin(tAnim * 0.65 + f) * 0.16
        const py = by + Math.cos(tAnim * 0.8 + bx * 0.6 + f) * 0.18
        const pz = bz + Math.sin(tAnim * 0.55 + by * 0.9) * 0.16

        const dx = px - cursorWorldX
        const dy = py - cursorWorldY
        const distSq = dx * dx + dy * dy
        if (distSq < 2.8 && distSq > 0.001) {
          const fuerza = (1 - distSq / 2.8) * 0.42
          arr[idx] = px + dx * fuerza
          arr[idx + 1] = py + dy * fuerza
        } else {
          arr[idx] = px
          arr[idx + 1] = py
        }
        arr[idx + 2] = pz
      }
      attrPosicion.needsUpdate = true
    }
  }

  function renderizar(): void {
    renderer.render(escena, camara)
  }

  function despuesDeDibujar(cb: () => void): void {
    const gl = renderer.getContext()
    if (typeof WebGL2RenderingContext !== 'undefined' && gl instanceof WebGL2RenderingContext) {
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0)
      gl.flush()
      const sondeo = () => {
        if (!activoBucle) {
          if (sync) gl.deleteSync(sync)
          return
        }
        const estado = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED
        if (estado === gl.UNSIGNALED) {
          timerSoftware = window.setTimeout(sondeo, 5)
        } else {
          if (sync) gl.deleteSync(sync)
          timerSoftware = window.setTimeout(cb, 70)
        }
      }
      timerSoftware = window.setTimeout(sondeo, 5)
    } else {
      timerSoftware = window.setTimeout(cb, 70)
    }
  }

  function ejecutarCuadro(ahoraMs: number): void {
    if (!activoBucle || contextoPerdido) return
    const dt = Math.min(0.05, Math.max(0.001, (ahoraMs - ultimoMs) / 1000))
    ultimoMs = ahoraMs
    if (!reducirMovimiento) {
      tiempoAcumulado += dt
    }
    actualizarEscena(tiempoAcumulado, dt)
    renderizar()

    if (!activoBucle) return
    if (softwareGl) {
      despuesDeDibujar(() => {
        if (activoBucle) frameId = window.requestAnimationFrame(ejecutarCuadro)
      })
    } else {
      frameId = window.requestAnimationFrame(ejecutarCuadro)
    }
  }

  function iniciarBucle(): void {
    if (activoBucle || !enViewport || paginaOculta || contextoPerdido || pausadoExterno) return
    activoBucle = true
    ultimoMs = performance.now()
    frameId = window.requestAnimationFrame(ejecutarCuadro)
  }

  function pausarBucle(): void {
    activoBucle = false
    if (frameId) {
      window.cancelAnimationFrame(frameId)
      frameId = 0
    }
    if (timerSoftware) {
      window.clearTimeout(timerSoftware)
      timerSoftware = 0
    }
  }

  actualizarPausaExterna = (pausado: boolean) => {
    if (pausado === pausadoExterno) return
    pausadoExterno = pausado
    if (pausadoExterno) pausarBucle()
    else iniciarBucle()
  }

  actualizarEscena(0, 0.016)
  renderizar()
  iniciarBucle()

  if (typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver(() => {
      ancho = contenedor.clientWidth || 1280
      alto = contenedor.clientHeight || 760
      winW = Math.max(1, window.innerWidth)
      winH = Math.max(1, window.innerHeight)
      camara.aspect = ancho / alto
      camara.updateProjectionMatrix()
      renderer.setSize(ancho, alto)
    })
    resizeObserver.observe(contenedor)
  }

  if (typeof IntersectionObserver !== 'undefined') {
    intersectionObserver = new IntersectionObserver(
      (entradas) => {
        enViewport = Boolean(entradas[0]?.isIntersecting)
        if (enViewport && !paginaOculta && !pausadoExterno) iniciarBucle()
        else pausarBucle()
      },
      { threshold: 0.02 },
    )
    intersectionObserver.observe(contenedor)
  }

  const alCambiarVisibilidad = (): void => {
    paginaOculta = document.hidden
    if (paginaOculta) pausarBucle()
    else if (enViewport && !pausadoExterno) iniciarBucle()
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

  limpiarEscena = () => {
    actualizarPausaExterna = null
    pausarBucle()
    window.removeEventListener('pointermove', alMoverPuntero)
    document.removeEventListener('visibilitychange', alCambiarVisibilidad)
    resizeObserver?.disconnect()
    resizeObserver = null
    intersectionObserver?.disconnect()
    intersectionObserver = null
    mqlMovimiento?.removeEventListener('change', alCambiarMovimiento)
    mqlMovimiento = null
    renderer.domElement.removeEventListener('webglcontextlost', alPerderContexto)
    renderer.domElement.removeEventListener('webglcontextrestored', alRestaurarContexto)

    escena.traverse((objeto) => {
      const recurso = objeto as THREE.Object3D & {
        geometry?: THREE.BufferGeometry
        material?: THREE.Material | THREE.Material[]
      }
      recurso.geometry?.dispose()
      if (Array.isArray(recurso.material)) {
        recurso.material.forEach((m) => m.dispose())
      } else {
        recurso.material?.dispose()
      }
    })

    texBokeh.dispose()
    entornoPbr.dispose()
    renderer.dispose()
    try {
      renderer.forceContextLoss()
    } catch {
      // Ignorar si no está disponible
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
    class="pointer-events-none relative h-full w-full select-none"
    aria-hidden="true"
  >
    <div
      v-if="!errorWebgl"
      ref="canvasHostRef"
      class="h-full w-full"
    />
  </div>
</template>
