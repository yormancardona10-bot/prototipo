import * as THREE from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'

export interface DomoTexturasPBR {
  pcbAlbedo: THREE.CanvasTexture
  pcbEmissive: THREE.CanvasTexture
  pcbNormal: THREE.DataTexture
  pcbRoughness: THREE.CanvasTexture
  titanioNormal: THREE.DataTexture
  titanioRoughness: THREE.CanvasTexture
  polimeroNormal: THREE.DataTexture
  libroAlbedo: THREE.CanvasTexture
  libroEmissive: THREE.CanvasTexture
  manometroAlbedo: THREE.CanvasTexture
  etiquetaExtintor: THREE.CanvasTexture
  aoContacto: THREE.CanvasTexture
  bokehParticula: THREE.CanvasTexture
  monitorEcg: {
    tex: THREE.CanvasTexture
    actualizar: (t: number) => void
  }
  disponer: () => void
}

function normalMapDesdeAlturas(
  canvasAlturas: HTMLCanvasElement,
  fuerza = 2.8,
  repetir = false,
): THREE.DataTexture {
  const w = canvasAlturas.width
  const h = canvasAlturas.height
  const ctx = canvasAlturas.getContext('2d')!
  const src = ctx.getImageData(0, 0, w, h).data
  const dst = new Uint8Array(w * h * 4)

  const leer = (x: number, y: number): number => {
    const cx = repetir ? ((x % w) + w) % w : Math.max(0, Math.min(w - 1, x))
    const cy = repetir ? ((y % h) + h) % h : Math.max(0, Math.min(h - 1, y))
    return src[(cy * w + cx) * 4] / 255
  }

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const tl = leer(x - 1, y - 1)
      const t = leer(x, y - 1)
      const tr = leer(x + 1, y - 1)
      const l = leer(x - 1, y)
      const r = leer(x + 1, y)
      const bl = leer(x - 1, y + 1)
      const b = leer(x, y + 1)
      const br = leer(x + 1, y + 1)

      const dx = tr + 2 * r + br - (tl + 2 * l + bl)
      const dy = bl + 2 * b + br - (tl + 2 * t + tr)

      let nx = -dx * fuerza
      let ny = -dy * fuerza
      let nz = 1.0
      const inv = 1 / Math.hypot(nx, ny, nz)
      nx *= inv
      ny *= inv
      nz *= inv

      const idx = (y * w + x) * 4
      dst[idx] = Math.round((nx * 0.5 + 0.5) * 255)
      dst[idx + 1] = Math.round((ny * 0.5 + 0.5) * 255)
      dst[idx + 2] = Math.round((nz * 0.5 + 0.5) * 255)
      dst[idx + 3] = 255
    }
  }

  const tex = new THREE.DataTexture(dst, w, h, THREE.RGBAFormat)
  tex.colorSpace = THREE.NoColorSpace
  tex.wrapS = repetir ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping
  tex.wrapT = repetir ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping
  tex.flipY = true
  tex.needsUpdate = true
  return tex
}

/**
 * Construye un mapa de entorno HDR sintético tipo estudio fotográfico (softboxes
 * blancos y tiras de acento cian/esmeralda) sobre RoomEnvironment para reflejos
 * realistas en cristal curvado, titanio cepillado y polímeros automotrices.
 */
export function crearEntornoEstudioDomo(renderer: THREE.WebGLRenderer): THREE.Texture {
  const escenaEnv = new RoomEnvironment()

  const panelSuperior = new THREE.Mesh(
    new THREE.PlaneGeometry(9, 3.6),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(0.38, 0.44, 0.42), side: THREE.DoubleSide }),
  )
  panelSuperior.position.set(0, 7.6, 2)
  panelSuperior.rotation.x = Math.PI / 2.3
  escenaEnv.add(panelSuperior)

  const tiraCian = new THREE.Mesh(
    new THREE.PlaneGeometry(2.0, 8.5),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(0.18, 0.52, 0.48), side: THREE.DoubleSide }),
  )
  tiraCian.position.set(-7.4, 3.2, 3.2)
  tiraCian.lookAt(0, 0, 0)
  escenaEnv.add(tiraCian)

  const tiraLima = new THREE.Mesh(
    new THREE.PlaneGeometry(2.0, 7.5),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(0.32, 0.48, 0.24), side: THREE.DoubleSide }),
  )
  tiraLima.position.set(7.4, 3.6, -2.5)
  tiraLima.lookAt(0, 0, 0)
  escenaEnv.add(tiraLima)

  const reflejoDomo = new THREE.Mesh(
    new THREE.PlaneGeometry(4.6, 0.9),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(0.35, 0.42, 0.4), side: THREE.DoubleSide }),
  )
  reflejoDomo.position.set(-2.8, 5.2, 5.4)
  reflejoDomo.lookAt(0, 0.4, 0)
  escenaEnv.add(reflejoDomo)

  const pmrem = new THREE.PMREMGenerator(renderer)
  pmrem.compileEquirectangularShader()
  const rt = pmrem.fromScene(escenaEnv, 0.045)
  pmrem.dispose()

  escenaEnv.traverse((obj) => {
    const m = obj as THREE.Mesh
    m.geometry?.dispose()
    if (Array.isArray(m.material)) m.material.forEach((mat) => mat.dispose())
    else m.material?.dispose()
  })

  return rt.texture
}

export function generarDomoTexturasPBR(maxAnisotropia = 4): DomoTexturasPBR {
  const aniso = Math.max(1, maxAnisotropia)

  const preparar = (cv: HTMLCanvasElement, srgb: boolean, repetir = false): THREE.CanvasTexture => {
    const tex = new THREE.CanvasTexture(cv)
    tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace
    tex.anisotropy = aniso
    if (repetir) {
      tex.wrapS = THREE.RepeatWrapping
      tex.wrapT = THREE.RepeatWrapping
    }
    tex.needsUpdate = true
    return tex
  }

  // ---------------------------------------------------------------------------
  // 1. PLACA PCB MULTICAPA DE ALTA DENSIDAD (Albedo 1024, Normal/Rough 512)
  // ---------------------------------------------------------------------------
  const S = 1024
  const SH = 512
  const C = S * 0.5
  const cPcbA = document.createElement('canvas')
  const cPcbE = document.createElement('canvas')
  const cPcbH = document.createElement('canvas')
  const cPcbR = document.createElement('canvas')
  cPcbA.width = S
  cPcbA.height = S
  cPcbE.width = S
  cPcbE.height = S
  cPcbH.width = SH
  cPcbH.height = SH
  cPcbR.width = SH
  cPcbR.height = SH
  const cxA = cPcbA.getContext('2d')!
  const cxE = cPcbE.getContext('2d')!
  const cxH = cPcbH.getContext('2d')!
  const cxR = cPcbR.getContext('2d')!
  cxH.scale(0.5, 0.5)
  cxR.scale(0.5, 0.5)

  const radBase = cxA.createRadialGradient(C, C, 24, C, C, 512)
  radBase.addColorStop(0, '#04140d')
  radBase.addColorStop(0.5, '#020a06')
  radBase.addColorStop(1, '#010402')
  cxA.fillStyle = radBase
  cxA.fillRect(0, 0, S, S)

  cxE.fillStyle = '#000000'
  cxE.fillRect(0, 0, S, S)
  cxH.fillStyle = '#3c3c3c'
  cxH.fillRect(0, 0, S, S)
  cxR.fillStyle = '#a8a8a8'
  cxR.fillRect(0, 0, S, S)

  // Micro-grilla diagonal sutil de fibra FR-4
  cxA.strokeStyle = 'rgba(16, 185, 129, 0.06)'
  cxA.lineWidth = 1
  for (let p = 0; p <= S; p += 32) {
    cxA.beginPath()
    cxA.moveTo(p, 0)
    cxA.lineTo(p, S)
    cxA.moveTo(0, p)
    cxA.lineTo(S, p)
    cxA.stroke()
  }

  // Anillos concéntricos grabados en cobre / cian
  const radiosAnillos = [110, 178, 250, 336, 412, 464]
  for (const r of radiosAnillos) {
    const destacado = r === 336 || r === 464
    cxA.beginPath()
    cxA.arc(C, C, r, 0, Math.PI * 2)
    cxA.strokeStyle = destacado ? 'rgba(45, 212, 191, 0.65)' : 'rgba(52, 211, 153, 0.25)'
    cxA.lineWidth = destacado ? 3.5 : 1.8
    cxA.stroke()

    if (destacado) {
      cxE.beginPath()
      cxE.arc(C, C, r, 0, Math.PI * 2)
      cxE.strokeStyle = 'rgba(45, 212, 191, 0.72)'
      cxE.lineWidth = 3
      cxE.stroke()
    }

    cxH.beginPath()
    cxH.arc(C, C, r, 0, Math.PI * 2)
    cxH.strokeStyle = '#9a9a9a'
    cxH.lineWidth = destacado ? 5 : 2.5
    cxH.stroke()

    cxR.beginPath()
    cxR.arc(C, C, r, 0, Math.PI * 2)
    cxR.strokeStyle = '#383838'
    cxR.lineWidth = destacado ? 5 : 2.5
    cxR.stroke()
  }

  // Marcas de graduación angular perimetral (calibración de laboratorio)
  for (let i = 0; i < 120; i++) {
    const a = (i / 120) * Math.PI * 2
    const mayor = i % 10 === 0
    const r0 = 434
    const r1 = mayor ? 458 : 446
    cxA.beginPath()
    cxA.moveTo(C + Math.cos(a) * r0, C + Math.sin(a) * r0)
    cxA.lineTo(C + Math.cos(a) * r1, C + Math.sin(a) * r1)
    cxA.strokeStyle = mayor ? '#A3E635' : 'rgba(148, 163, 184, 0.35)'
    cxA.lineWidth = mayor ? 3 : 1.5
    cxA.stroke()

    if (mayor) {
      cxE.beginPath()
      cxE.moveTo(C + Math.cos(a) * r0, C + Math.sin(a) * r0)
      cxE.lineTo(C + Math.cos(a) * r1, C + Math.sin(a) * r1)
      cxE.strokeStyle = '#65a30d'
      cxE.lineWidth = 2.5
      cxE.stroke()
    }
  }

  // Trazas PCB enrutadas a 45° con pistas paralelas y pads de cobre dorado
  for (let i = 0; i < 36; i++) {
    const a0 = (i / 36) * Math.PI * 2
    const rIni = 98
    const rQuiebre = i % 2 === 0 ? 228 : 284
    const rFin = i % 3 === 0 ? 412 : 336
    const desvio = i % 2 === 0 ? 0.11 : -0.11
    const a1 = a0 + desvio

    const x0 = C + Math.cos(a0) * rIni
    const y0 = C + Math.sin(a0) * rIni
    const x1 = C + Math.cos(a0) * rQuiebre
    const y1 = C + Math.sin(a0) * rQuiebre
    const x2 = C + Math.cos(a1) * rFin
    const y2 = C + Math.sin(a1) * rFin

    const colorTraza =
      i % 4 === 0 ? '#2DD4BF' : i % 4 === 2 ? '#A3E635' : 'rgba(110, 231, 183, 0.55)'

    for (const [ctx, col, lw] of [
      [cxA, colorTraza, 3],
      [cxH, '#d0d0d0', 4],
      [cxR, '#2c2c2c', 4],
    ] as const) {
      ctx.beginPath()
      ctx.moveTo(x0, y0)
      ctx.lineTo(x1, y1)
      ctx.lineTo(x2, y2)
      ctx.strokeStyle = col
      ctx.lineWidth = lw
      ctx.lineCap = 'round'
      ctx.lineJoin = 'round'
      ctx.stroke()
    }

    if (i % 2 === 0) {
      cxE.beginPath()
      cxE.moveTo(x0, y0)
      cxE.lineTo(x1, y1)
      cxE.lineTo(x2, y2)
      cxE.strokeStyle = i % 4 === 0 ? '#0d9488' : '#3f6212'
      cxE.lineWidth = 2.0
      cxE.stroke()
    }

    // Pad metálico / vía con centro oscuro
    cxA.beginPath()
    cxA.arc(x2, y2, 7.5, 0, Math.PI * 2)
    cxA.fillStyle = i % 3 === 0 ? '#D97706' : '#0D9488'
    cxA.fill()
    cxA.beginPath()
    cxA.arc(x2, y2, 3, 0, Math.PI * 2)
    cxA.fillStyle = '#020b07'
    cxA.fill()

    cxH.beginPath()
    cxH.arc(x2, y2, 8.5, 0, Math.PI * 2)
    cxH.fillStyle = '#FFFFFF'
    cxH.fill()

    cxE.beginPath()
    cxE.arc(x2, y2, 5.0, 0, Math.PI * 2)
    cxE.fillStyle = i % 3 === 0 ? '#65a30d' : '#14b8a6'
    cxE.fill()
  }

  // ---------------------------------------------------------------------------
  // 2. MICROTEXTURAS DE TITANIO CEPILLADO Y POLÍMERO GRANULADO (256x256)
  // ---------------------------------------------------------------------------
  const M = 256
  const cTitH = document.createElement('canvas')
  const cTitR = document.createElement('canvas')
  const cPolH = document.createElement('canvas')
  cTitH.width = M
  cTitH.height = M
  cTitR.width = M
  cTitR.height = M
  cPolH.width = M
  cPolH.height = M

  const cxTH = cTitH.getContext('2d')!
  const cxTR = cTitR.getContext('2d')!
  const cxPH = cPolH.getContext('2d')!

  cxTH.fillStyle = '#808080'
  cxTH.fillRect(0, 0, M, M)
  cxTR.fillStyle = '#404040'
  cxTR.fillRect(0, 0, M, M)
  for (let y = 0; y < M; y++) {
    const v = 122 + Math.round(Math.sin(y * 0.48) * 5 + Math.cos(y * 1.15) * 3)
    cxTH.fillStyle = `rgb(${v},${v},${v})`
    cxTH.fillRect(0, y, M, 1)
    const r = 58 + Math.round(Math.sin(y * 0.62) * 12)
    cxTR.fillStyle = `rgb(${r},${r},${r})`
    cxTR.fillRect(0, y, M, 1)
  }

  // Grano fino determinista de polímero ABS moldeado
  const imgPol = cxPH.createImageData(M, M)
  for (let i = 0; i < M * M; i++) {
    const hash = Math.sin(i * 12.9898 + 78.233) * 43758.5453
    const n = hash - Math.floor(hash)
    const g = Math.round(108 + n * 42)
    imgPol.data[i * 4] = g
    imgPol.data[i * 4 + 1] = g
    imgPol.data[i * 4 + 2] = g
    imgPol.data[i * 4 + 3] = 255
  }
  cxPH.putImageData(imgPol, 0, 0)

  // ---------------------------------------------------------------------------
  // 3. PÁGINAS DE LIBRO NORMATIVO RES. 0312 / GTC-45 EN ALTA RESOLUCIÓN (512x384)
  // ---------------------------------------------------------------------------
  const cLibA = document.createElement('canvas')
  const cLibE = document.createElement('canvas')
  cLibA.width = 512
  cLibA.height = 384
  cLibE.width = 512
  cLibE.height = 384
  const cxLA = cLibA.getContext('2d')!
  const cxLE = cLibE.getContext('2d')!

  const gPapel = cxLA.createLinearGradient(0, 0, 512, 0)
  gPapel.addColorStop(0, '#D1D5DB')
  gPapel.addColorStop(0.12, '#F1F5F9')
  gPapel.addColorStop(0.88, '#F8FAFC')
  gPapel.addColorStop(1, '#CBD5E1')
  cxLA.fillStyle = gPapel
  cxLA.fillRect(0, 0, 512, 384)

  cxLE.fillStyle = '#000000'
  cxLE.fillRect(0, 0, 512, 384)

  // Encabezado técnico normativo
  cxLA.fillStyle = '#065F46'
  cxLA.fillRect(32, 28, 448, 42)
  cxLA.fillStyle = '#ECFDF5'
  cxLA.font = 'bold 20px "Segoe UI", ui-sans-serif, sans-serif'
  cxLA.fillText('RES. 0312 · MATRIZ GTC-45', 46, 56)

  cxLE.fillStyle = '#0d9488'
  cxLE.fillRect(32, 28, 448, 42)

  // Bloque gráfico PHVA y filas de verificación
  cxLA.fillStyle = '#22C55E'
  cxLA.fillRect(32, 88, 128, 72)
  cxLA.fillStyle = '#064E3B'
  cxLA.font = 'bold 28px ui-monospace, monospace'
  cxLA.fillText('89.4%', 48, 134)

  cxLE.fillStyle = '#22C55E'
  cxLE.fillRect(32, 88, 128, 72)

  cxLA.fillStyle = '#0F172A'
  for (let i = 0; i < 4; i++) {
    const y = 94 + i * 18
    cxLA.fillRect(178, y, i % 2 === 0 ? 290 : 240, 8)
  }

  for (let row = 0; row < 6; row++) {
    const y = 186 + row * 30
    cxLA.fillStyle = row % 2 === 0 ? '#E2E8F0' : '#F1F5F9'
    cxLA.fillRect(32, y, 448, 22)
    cxLA.fillStyle = row < 4 ? '#10B981' : '#F59E0B'
    cxLA.fillRect(36, y + 4, 14, 14)
    cxLA.fillStyle = 'rgba(15, 23, 42, 0.72)'
    cxLA.fillRect(62, y + 7, 250 + ((row * 47) % 140), 7)
  }

  // ---------------------------------------------------------------------------
  // 4. MONITOR HOLOGRÁFICO OLED ECG / PHVA (512x320)
  // ---------------------------------------------------------------------------
  const cvEcg = document.createElement('canvas')
  cvEcg.width = 512
  cvEcg.height = 320
  const cxEcg = cvEcg.getContext('2d')!
  const texEcg = preparar(cvEcg, true)

  const actualizarMonitor = (t: number) => {
    const bg = cxEcg.createLinearGradient(0, 0, 0, 320)
    bg.addColorStop(0, '#02160f')
    bg.addColorStop(1, '#010a06')
    cxEcg.fillStyle = bg
    cxEcg.fillRect(0, 0, 512, 320)

    cxEcg.strokeStyle = 'rgba(45, 212, 191, 0.16)'
    cxEcg.lineWidth = 1
    for (let x = 0; x <= 512; x += 32) {
      cxEcg.beginPath()
      cxEcg.moveTo(x, 0)
      cxEcg.lineTo(x, 320)
      cxEcg.stroke()
    }
    for (let y = 0; y <= 320; y += 32) {
      cxEcg.beginPath()
      cxEcg.moveTo(0, y)
      cxEcg.lineTo(512, y)
      cxEcg.stroke()
    }

    // Cabecera telemetría clínica SST
    cxEcg.fillStyle = 'rgba(16, 185, 129, 0.14)'
    cxEcg.fillRect(16, 14, 480, 42)
    cxEcg.strokeStyle = 'rgba(45, 212, 191, 0.45)'
    cxEcg.lineWidth = 1.5
    cxEcg.strokeRect(16, 14, 480, 42)

    cxEcg.fillStyle = '#5eead4'
    cxEcg.font = 'bold 20px ui-monospace, monospace'
    cxEcg.fillText('TELEMETRÍA PHVA · ACTIVA', 28, 42)
    cxEcg.fillStyle = '#bef264'
    cxEcg.fillText('89.4 %', 404, 42)

    // Trazo ECG principal con halo limpio
    cxEcg.beginPath()
    const fase = t * 1.65
    for (let x = 20; x <= 492; x += 3) {
      const u = ((x / 512) * 2.1 - (fase % 2.1) + 2.1) % 1
      let y = 176
      if (u > 0.34 && u < 0.42) y -= 22 * Math.sin(((u - 0.34) / 0.08) * Math.PI)
      else if (u >= 0.46 && u < 0.51) y += 20
      else if (u >= 0.51 && u < 0.57) y -= 88 * Math.sin(((u - 0.51) / 0.06) * Math.PI)
      else if (u >= 0.57 && u < 0.63) y += 26 * Math.sin(((u - 0.57) / 0.06) * Math.PI)
      else if (u > 0.7 && u < 0.83) y -= 18 * Math.sin(((u - 0.7) / 0.13) * Math.PI)
      if (x === 20) cxEcg.moveTo(x, y)
      else cxEcg.lineTo(x, y)
    }
    cxEcg.lineCap = 'round'
    cxEcg.lineJoin = 'round'
    cxEcg.strokeStyle = 'rgba(52, 211, 153, 0.28)'
    cxEcg.lineWidth = 10
    cxEcg.stroke()
    cxEcg.strokeStyle = '#6ee7b7'
    cxEcg.lineWidth = 4
    cxEcg.stroke()

    // Indicadores inferiores de control
    cxEcg.fillStyle = '#cbd5e1'
    cxEcg.font = '600 15px ui-monospace, monospace'
    cxEcg.fillText('0312: ÓPTIMO   |   GTC-45: NIVEL IV   |   EPP: 100 %', 26, 294)

    texEcg.needsUpdate = true
  }
  actualizarMonitor(0)

  // ---------------------------------------------------------------------------
  // 5. CARÁTULA DE MANÓMETRO PARA EXTINTOR (256x256)
  // ---------------------------------------------------------------------------
  const cvMan = document.createElement('canvas')
  cvMan.width = 256
  cvMan.height = 256
  const cxM = cvMan.getContext('2d')!
  cxM.fillStyle = '#F8FAFC'
  cxM.beginPath()
  cxM.arc(128, 128, 124, 0, Math.PI * 2)
  cxM.fill()
  cxM.lineWidth = 10
  cxM.strokeStyle = '#334155'
  cxM.stroke()

  cxM.beginPath()
  cxM.arc(128, 128, 92, Math.PI * 0.8, Math.PI * 1.35)
  cxM.strokeStyle = '#EF4444'
  cxM.lineWidth = 18
  cxM.stroke()

  cxM.beginPath()
  cxM.arc(128, 128, 92, Math.PI * 1.35, Math.PI * 1.85)
  cxM.strokeStyle = '#22C55E'
  cxM.lineWidth = 18
  cxM.stroke()

  cxM.beginPath()
  cxM.arc(128, 128, 92, Math.PI * 1.85, Math.PI * 2.2)
  cxM.strokeStyle = '#EF4444'
  cxM.lineWidth = 18
  cxM.stroke()

  // Aguja en zona verde segura
  cxM.beginPath()
  cxM.moveTo(128, 128)
  cxM.lineTo(128 + Math.cos(-Math.PI * 0.42) * 84, 128 + Math.sin(-Math.PI * 0.42) * 84)
  cxM.strokeStyle = '#0F172A'
  cxM.lineWidth = 8
  cxM.lineCap = 'round'
  cxM.stroke()
  cxM.beginPath()
  cxM.arc(128, 128, 14, 0, Math.PI * 2)
  cxM.fillStyle = '#B45309'
  cxM.fill()

  // ---------------------------------------------------------------------------
  // 5B. ETIQUETA TÉCNICA DE EXTINTOR INDUSTRIAL (256x192)
  // ---------------------------------------------------------------------------
  const cvEt = document.createElement('canvas')
  cvEt.width = 256
  cvEt.height = 192
  const cxEt = cvEt.getContext('2d')!
  cxEt.fillStyle = '#F8FAFC'
  cxEt.fillRect(0, 0, 256, 192)
  cxEt.fillStyle = '#0F172A'
  cxEt.fillRect(0, 0, 256, 44)
  cxEt.fillStyle = '#FACC15'
  cxEt.font = 'bold 24px "Segoe UI", ui-sans-serif, sans-serif'
  cxEt.fillText('EXTINTOR PQS', 28, 30)
  cxEt.fillStyle = '#DC2626'
  cxEt.fillRect(18, 60, 220, 28)
  cxEt.fillStyle = '#FFFFFF'
  cxEt.font = 'bold 18px ui-monospace, monospace'
  cxEt.fillText('CLASE A · B · C', 42, 80)
  cxEt.fillStyle = '#1E293B'
  for (let y = 104; y <= 146; y += 14) {
    cxEt.fillRect(22, y, 212 - (y % 28), 6)
  }
  cxEt.fillStyle = '#16A34A'
  cxEt.fillRect(18, 162, 220, 16)

  // ---------------------------------------------------------------------------
  // 6. SOMBRA DE CONTACTO AO & BOKEH PARTÍCULA SUAVE (256x256)
  // ---------------------------------------------------------------------------
  const cvAo = document.createElement('canvas')
  cvAo.width = 256
  cvAo.height = 256
  const cxAo = cvAo.getContext('2d')!
  const gAo = cxAo.createRadialGradient(128, 128, 8, 128, 128, 126)
  gAo.addColorStop(0, 'rgba(0, 0, 0, 0.72)')
  gAo.addColorStop(0.5, 'rgba(0, 0, 0, 0.28)')
  gAo.addColorStop(1, 'rgba(0, 0, 0, 0)')
  cxAo.fillStyle = gAo
  cxAo.fillRect(0, 0, 256, 256)

  const cvBokeh = document.createElement('canvas')
  cvBokeh.width = 128
  cvBokeh.height = 128
  const cxBk = cvBokeh.getContext('2d')!
  const gBk = cxBk.createRadialGradient(64, 64, 2, 64, 64, 62)
  gBk.addColorStop(0, 'rgba(255, 255, 255, 1)')
  gBk.addColorStop(0.28, 'rgba(255, 255, 255, 0.8)')
  gBk.addColorStop(0.65, 'rgba(255, 255, 255, 0.16)')
  gBk.addColorStop(1, 'rgba(255, 255, 255, 0)')
  cxBk.fillStyle = gBk
  cxBk.fillRect(0, 0, 128, 128)

  const pcbAlbedo = preparar(cPcbA, true)
  const pcbEmissive = preparar(cPcbE, true)
  const pcbNormal = normalMapDesdeAlturas(cPcbH, 3.2)
  const pcbRoughness = preparar(cPcbR, false)

  const titanioNormal = normalMapDesdeAlturas(cTitH, 1.4, true)
  titanioNormal.repeat.set(3, 3)
  const titanioRoughness = preparar(cTitR, false, true)
  titanioRoughness.repeat.set(3, 3)

  const polimeroNormal = normalMapDesdeAlturas(cPolH, 0.9, true)
  polimeroNormal.repeat.set(4, 4)

  const libroAlbedo = preparar(cLibA, true)
  const libroEmissive = preparar(cLibE, true)
  const manometroAlbedo = preparar(cvMan, true)
  const etiquetaExtintor = preparar(cvEt, true)
  const aoContacto = preparar(cvAo, false)
  const bokehParticula = preparar(cvBokeh, true)

  return {
    pcbAlbedo,
    pcbEmissive,
    pcbNormal,
    pcbRoughness,
    titanioNormal,
    titanioRoughness,
    polimeroNormal,
    libroAlbedo,
    libroEmissive,
    manometroAlbedo,
    etiquetaExtintor,
    aoContacto,
    bokehParticula,
    monitorEcg: {
      tex: texEcg,
      actualizar: actualizarMonitor,
    },
    disponer() {
      pcbAlbedo.dispose()
      pcbEmissive.dispose()
      pcbNormal.dispose()
      pcbRoughness.dispose()
      titanioNormal.dispose()
      titanioRoughness.dispose()
      polimeroNormal.dispose()
      libroAlbedo.dispose()
      libroEmissive.dispose()
      manometroAlbedo.dispose()
      etiquetaExtintor.dispose()
      aoContacto.dispose()
      bokehParticula.dispose()
      texEcg.dispose()
    },
  }
}
