import * as THREE from 'three'

export interface TexturasCoinFlip {
  relieveAlbedo: THREE.CanvasTexture
  relieveNormal: THREE.DataTexture
  relieveRoughness: THREE.CanvasTexture
  cantoNormal: THREE.DataTexture
  tokenAlbedo: THREE.CanvasTexture
  tokenEmissive: THREE.CanvasTexture
  tokenNormal: THREE.DataTexture
  tarjetaAlbedo: THREE.CanvasTexture
  tarjetaEmissive: THREE.CanvasTexture
  tarjetaNormal: THREE.DataTexture
  tarjetaRoughness: THREE.CanvasTexture
  atlasAscii: THREE.CanvasTexture
  disponer: () => void
}

function dibujarTextoCurvo(
  ctx: CanvasRenderingContext2D,
  texto: string,
  cx: number,
  cy: number,
  radio: number,
  anguloInicio: number,
  pasoAngulo: number,
): void {
  ctx.save()
  for (let i = 0; i < texto.length; i++) {
    const ang = anguloInicio + i * pasoAngulo
    ctx.save()
    ctx.translate(cx + Math.cos(ang) * radio, cy + Math.sin(ang) * radio)
    ctx.rotate(ang + Math.PI / 2)
    ctx.fillText(texto[i], 0, 0)
    ctx.restore()
  }
  ctx.restore()
}

function trazarEscudo(ctx: CanvasRenderingContext2D, cx: number, cy: number, escala: number): void {
  ctx.save()
  ctx.translate(cx, cy)
  ctx.scale(escala, escala)
  ctx.beginPath()
  ctx.moveTo(0, -155)
  ctx.lineTo(120, -108)
  ctx.lineTo(106, 26)
  ctx.quadraticCurveTo(84, 122, 0, 172)
  ctx.quadraticCurveTo(-84, 122, -106, 26)
  ctx.lineTo(-120, -108)
  ctx.closePath()
  ctx.restore()
}

function trazarCorazon(ctx: CanvasRenderingContext2D, cx: number, cy: number, escala: number): void {
  ctx.save()
  ctx.translate(cx, cy)
  ctx.scale(escala, escala)
  ctx.beginPath()
  ctx.moveTo(0, 34)
  ctx.bezierCurveTo(-58, -8, -56, -62, -16, -62)
  ctx.bezierCurveTo(-2, -62, 0, -44, 0, -40)
  ctx.bezierCurveTo(0, -44, 2, -62, 16, -62)
  ctx.bezierCurveTo(56, -62, 58, -8, 0, 34)
  ctx.closePath()
  ctx.restore()
}

function trazarCruzMedica(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  brazo: number,
  grosor: number,
): void {
  const m = grosor * 0.5
  const b = brazo
  ctx.beginPath()
  ctx.moveTo(cx - m, cy - b)
  ctx.lineTo(cx + m, cy - b)
  ctx.lineTo(cx + m, cy - m)
  ctx.lineTo(cx + b, cy - m)
  ctx.lineTo(cx + b, cy + m)
  ctx.lineTo(cx + m, cy + m)
  ctx.lineTo(cx + m, cy + b)
  ctx.lineTo(cx - m, cy + b)
  ctx.lineTo(cx - m, cy + m)
  ctx.lineTo(cx - b, cy + m)
  ctx.lineTo(cx - b, cy - m)
  ctx.lineTo(cx - m, cy - m)
  ctx.closePath()
}

function trazarCasco(ctx: CanvasRenderingContext2D, cx: number, cy: number, escala: number): void {
  ctx.save()
  ctx.translate(cx, cy)
  ctx.scale(escala, escala)
  // Cúpula ergonómica del casco de seguridad
  ctx.beginPath()
  ctx.arc(0, 8, 56, Math.PI, 0, false)
  ctx.lineTo(74, 18)
  ctx.quadraticCurveTo(0, 30, -74, 18)
  ctx.closePath()
  ctx.restore()
}

function trazarHexagono(ctx: CanvasRenderingContext2D, cx: number, cy: number, radio: number): void {
  ctx.beginPath()
  for (let i = 0; i < 6; i++) {
    const a = (Math.PI / 3) * i - Math.PI / 2
    const x = cx + Math.cos(a) * radio
    const y = cy + Math.sin(a) * radio
    if (i === 0) ctx.moveTo(x, y)
    else ctx.lineTo(x, y)
  }
  ctx.closePath()
}

/**
 * Convierte un canvas de alturas en escala de grises a un mapa de normales tangente
 * usando filtro Sobel 3x3 para que el metal cepillado refleje luz direccional real.
 */
function normalMapDesdeAlturas(canvasAlturas: HTMLCanvasElement, fuerza = 3.0): THREE.DataTexture {
  const w = canvasAlturas.width
  const h = canvasAlturas.height
  const ctx = canvasAlturas.getContext('2d')!
  const src = ctx.getImageData(0, 0, w, h).data
  const dst = new Uint8Array(w * h * 4)

  const altura = (x: number, y: number): number => {
    const cx = Math.max(0, Math.min(w - 1, x))
    const cy = Math.max(0, Math.min(h - 1, y))
    return src[(cy * w + cx) * 4] / 255
  }

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const tl = altura(x - 1, y - 1)
      const t = altura(x, y - 1)
      const tr = altura(x + 1, y - 1)
      const l = altura(x - 1, y)
      const r = altura(x + 1, y)
      const bl = altura(x - 1, y + 1)
      const b = altura(x, y + 1)
      const br = altura(x + 1, y + 1)

      const dx = tr + 2 * r + br - (tl + 2 * l + bl)
      const dy = bl + 2 * b + br - (tl + 2 * t + tr)

      let nx = -dx * fuerza
      let ny = -dy * fuerza
      let nz = 1.0
      const invLen = 1 / Math.hypot(nx, ny, nz)
      nx *= invLen
      ny *= invLen
      nz *= invLen

      const idx = (y * w + x) * 4
      dst[idx] = Math.round((nx * 0.5 + 0.5) * 255)
      dst[idx + 1] = Math.round((ny * 0.5 + 0.5) * 255)
      dst[idx + 2] = Math.round((nz * 0.5 + 0.5) * 255)
      dst[idx + 3] = 255
    }
  }

  const tex = new THREE.DataTexture(dst, w, h, THREE.RGBAFormat)
  tex.colorSpace = THREE.NoColorSpace
  tex.wrapS = THREE.ClampToEdgeWrapping
  tex.wrapT = THREE.ClampToEdgeWrapping
  tex.flipY = true
  tex.needsUpdate = true
  return tex
}

function crearNormalMapCantoEstriado(ancho = 1024, alto = 64): THREE.DataTexture {
  const data = new Uint8Array(ancho * alto * 4)
  const dientes = 160
  for (let y = 0; y < alto; y++) {
    for (let x = 0; x < ancho; x++) {
      const fase = (x / ancho) * dientes * Math.PI * 2
      const nx = Math.cos(fase) * 0.72
      const nz = Math.sqrt(Math.max(0.05, 1 - nx * nx))
      const idx = (y * ancho + x) * 4
      data[idx] = Math.round((nx * 0.5 + 0.5) * 255)
      data[idx + 1] = 128
      data[idx + 2] = Math.round((nz * 0.5 + 0.5) * 255)
      data[idx + 3] = 255
    }
  }
  const tex = new THREE.DataTexture(data, ancho, alto, THREE.RGBAFormat)
  tex.colorSpace = THREE.NoColorSpace
  tex.wrapS = THREE.RepeatWrapping
  tex.wrapT = THREE.ClampToEdgeWrapping
  tex.needsUpdate = true
  return tex
}

export function generarTexturasCoinFlip(maxAnisotropia = 4): TexturasCoinFlip {
  const S = 1024
  const C = S * 0.5

  const nuevoCanvas = (lado = S): HTMLCanvasElement => {
    const c = document.createElement('canvas')
    c.width = lado
    c.height = lado
    return c
  }

  // ---------------------------------------------------------------------------
  // 1. CARA A · MEDALLÓN DE BIENESTAR EN EL TRABAJO (Casco + Cruz Médica + Laureles)
  // ---------------------------------------------------------------------------
  const cRelieve = nuevoCanvas()
  const ctxA = cRelieve.getContext('2d')!
  const cAltA = nuevoCanvas()
  const ctxHA = cAltA.getContext('2d')!
  const cRoughA = nuevoCanvas()
  const ctxRA = cRoughA.getContext('2d')!

  const gradPlata = ctxA.createRadialGradient(C - 90, C - 110, 24, C, C, 512)
  gradPlata.addColorStop(0, '#ECFDF5')
  gradPlata.addColorStop(0.38, '#A7F3D0')
  gradPlata.addColorStop(0.72, '#346954')
  gradPlata.addColorStop(1, '#0F291E')
  ctxA.fillStyle = gradPlata
  ctxA.fillRect(0, 0, S, S)

  ctxHA.fillStyle = '#525252'
  ctxHA.fillRect(0, 0, S, S)
  ctxRA.fillStyle = '#363636'
  ctxRA.fillRect(0, 0, S, S)

  for (let r = 24; r < 498; r += 3) {
    ctxA.beginPath()
    ctxA.arc(C, C, r, 0, Math.PI * 2)
    ctxA.strokeStyle = r % 6 === 0 ? 'rgba(236, 253, 245, 0.11)' : 'rgba(4, 18, 12, 0.14)'
    ctxA.lineWidth = 1.2
    ctxA.stroke()

    if (r % 9 === 0) {
      ctxHA.beginPath()
      ctxHA.arc(C, C, r, 0, Math.PI * 2)
      ctxHA.strokeStyle = '#686868'
      ctxHA.lineWidth = 1
      ctxHA.stroke()
    }
  }

  for (let i = 0; i < 160; i++) {
    const a = (i / 160) * Math.PI * 2
    const acento = i % 10 === 0
    for (const [ctx, c1, c2] of [
      [ctxA, acento ? '#A3E635' : 'rgba(209, 250, 229, 0.85)', 'rgba(6, 24, 16, 0.7)'],
      [ctxHA, '#F6F6F6', '#1E1E1E'],
    ] as const) {
      ctx.beginPath()
      ctx.moveTo(C + Math.cos(a) * 454, C + Math.sin(a) * 454)
      ctx.lineTo(C + Math.cos(a) * 500, C + Math.sin(a) * 500)
      ctx.strokeStyle = i % 2 === 0 ? c1 : c2
      ctx.lineWidth = acento ? 4 : 2.8
      ctx.stroke()
    }
  }

  for (let i = 0; i < 72; i++) {
    const a = (i / 72) * Math.PI * 2
    const bx = C + Math.cos(a) * 440
    const by = C + Math.sin(a) * 440
    ctxA.beginPath()
    ctxA.arc(bx, by, 4.4, 0, Math.PI * 2)
    ctxA.fillStyle = i % 6 === 0 ? '#A3E635' : '#ECFDF5'
    ctxA.fill()

    ctxHA.beginPath()
    ctxHA.arc(bx, by, 4.6, 0, Math.PI * 2)
    ctxHA.fillStyle = '#FFFFFF'
    ctxHA.fill()
  }

  for (const [radio, col, lw, altCol] of [
    [358, '#2DD4BF', 4, '#EFEFEF'],
    [342, '#ECFDF5', 3, '#D8D8D8'],
  ] as const) {
    ctxA.beginPath()
    ctxA.arc(C, C, radio, 0, Math.PI * 2)
    ctxA.strokeStyle = col
    ctxA.lineWidth = lw
    ctxA.stroke()

    ctxHA.beginPath()
    ctxHA.arc(C, C, radio, 0, Math.PI * 2)
    ctxHA.strokeStyle = altCol
    ctxHA.lineWidth = lw + 3
    ctxHA.stroke()
  }

  // Inscripción perimetral centrada en bienestar y salud laboral
  for (const [ctx, col] of [
    [ctxA, '#062016'],
    [ctxHA, '#F2F2F2'],
  ] as const) {
    ctx.font = '800 28px "Segoe UI", ui-sans-serif, system-ui, sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillStyle = col
    dibujarTextoCurvo(
      ctx,
      'BIENESTAR LABORAL · ERGONOMÍA · SALUD EN EL TRABAJO · ',
      C,
      C,
      398,
      -Math.PI * 0.94,
      0.115,
    )
  }

  // Corona de hojas de bienestar en relieve
  for (let lado = -1; lado <= 1; lado += 2) {
    for (let i = 0; i < 12; i++) {
      const ang = Math.PI * 0.68 - i * 0.165
      const rx = C + lado * Math.sin(ang) * 252
      const ry = C + Math.cos(ang) * 252
      for (const [ctx, fill, stroke] of [
        [ctxA, i % 2 === 0 ? '#D1FAE5' : '#6EE7B7', '#064E3B'],
        [ctxHA, '#DFDFDF', '#FFFFFF'],
      ] as const) {
        ctx.save()
        ctx.translate(rx, ry)
        ctx.rotate(lado * (-ang + 0.55))
        ctx.beginPath()
        ctx.ellipse(0, 0, 14, 34, 0, 0, Math.PI * 2)
        ctx.fillStyle = fill
        ctx.fill()
        ctx.strokeStyle = stroke
        ctx.lineWidth = 2.2
        ctx.stroke()
        ctx.restore()
      }
    }
  }

  // Escudo central de protección laboral
  trazarEscudo(ctxA, C, C + 6, 1.18)
  const gEsc = ctxA.createLinearGradient(C - 130, C - 170, C + 130, C + 180)
  gEsc.addColorStop(0, '#FFFFFF')
  gEsc.addColorStop(0.45, '#A7F3D0')
  gEsc.addColorStop(1, '#115E59')
  ctxA.fillStyle = gEsc
  ctxA.fill()
  ctxA.lineWidth = 6
  ctxA.strokeStyle = '#A3E635'
  ctxA.stroke()

  trazarEscudo(ctxHA, C, C + 6, 1.18)
  ctxHA.fillStyle = '#E2E2E2'
  ctxHA.fill()
  ctxHA.lineWidth = 8
  ctxHA.strokeStyle = '#FFFFFF'
  ctxHA.stroke()

  trazarEscudo(ctxRA, C, C + 6, 1.18)
  ctxRA.fillStyle = '#202020'
  ctxRA.fill()

  // Casco de protección industrial grabado en la parte superior del escudo
  trazarCasco(ctxA, C, C - 84, 0.92)
  ctxA.fillStyle = '#064E3B'
  ctxA.fill()
  ctxA.lineWidth = 4
  ctxA.strokeStyle = '#ECFDF5'
  ctxA.stroke()

  trazarCasco(ctxHA, C, C - 84, 0.92)
  ctxHA.fillStyle = '#FFFFFF'
  ctxHA.fill()

  // Cruz médica + corazón vital en la mitad inferior del escudo
  trazarCorazon(ctxA, C, C + 104, 1.05)
  ctxA.fillStyle = '#065F46'
  ctxA.fill()
  trazarCruzMedica(ctxA, C, C + 92, 18, 8)
  ctxA.fillStyle = '#A3E635'
  ctxA.fill()

  trazarCorazon(ctxHA, C, C + 104, 1.05)
  ctxHA.fillStyle = '#FFFFFF'
  ctxHA.fill()

  // Barra censora / telemétrica de bienestar
  ctxA.fillStyle = '#030805'
  ctxA.fillRect(C - 218, C - 26, 436, 58)
  ctxA.strokeStyle = '#A3E635'
  ctxA.lineWidth = 3.5
  ctxA.strokeRect(C - 218, C - 26, 436, 58)
  ctxA.fillStyle = '#A3E635'
  ctxA.font = '700 26px ui-monospace, monospace'
  ctxA.textAlign = 'center'
  ctxA.textBaseline = 'middle'
  ctxA.fillText('[ BIENESTAR · SALUD · ACTIVO ]', C, C + 4)

  ctxRA.fillStyle = '#929292'
  ctxRA.fillRect(C - 218, C - 26, 436, 58)

  // ---------------------------------------------------------------------------
  // 2. CARA B · INSIGNIA VITAL DE SALUD LABORAL (Cruz Médica + Pulso ECG)
  // ---------------------------------------------------------------------------
  const cToken = nuevoCanvas()
  const ctxB = cToken.getContext('2d')!
  const cTokenE = nuevoCanvas()
  const ctxBE = cTokenE.getContext('2d')!
  const cAltB = nuevoCanvas()
  const ctxHB = cAltB.getContext('2d')!

  const gradObs = ctxB.createRadialGradient(C, C, 30, C, C, 512)
  gradObs.addColorStop(0, '#0E3828')
  gradObs.addColorStop(0.5, '#071B13')
  gradObs.addColorStop(1, '#020705')
  ctxB.fillStyle = gradObs
  ctxB.fillRect(0, 0, S, S)

  ctxBE.fillStyle = '#000000'
  ctxBE.fillRect(0, 0, S, S)
  ctxHB.fillStyle = '#505050'
  ctxHB.fillRect(0, 0, S, S)

  for (let r = 120; r <= 440; r += 80) {
    ctxB.beginPath()
    ctxB.arc(C, C, r, 0, Math.PI * 2)
    ctxB.strokeStyle = 'rgba(45, 212, 191, 0.14)'
    ctxB.lineWidth = 2
    ctxB.stroke()
  }

  const arcos: Array<[number, number, number, string, number]> = [
    [442, 0.14, Math.PI * 0.86, '#2DD4BF', 11],
    [442, Math.PI + 0.14, Math.PI * 1.86, '#2DD4BF', 11],
    [402, -0.32, 0.98, '#A3E635', 7],
    [402, Math.PI - 0.32, Math.PI + 0.98, '#A3E635', 7],
    [364, 0.65, 2.25, '#22C55E', 4],
    [364, Math.PI + 0.65, Math.PI + 2.25, '#22C55E', 4],
  ]
  for (const [r, i, f, col, lw] of arcos) {
    for (const ctx of [ctxB, ctxBE]) {
      ctx.beginPath()
      ctx.arc(C, C, r, i, f)
      ctx.strokeStyle = col
      ctx.lineWidth = lw
      ctx.stroke()
    }
    ctxHB.beginPath()
    ctxHB.arc(C, C, r, i, f)
    ctxHB.strokeStyle = '#DFDFDF'
    ctxHB.lineWidth = lw + 2
    ctxHB.stroke()
  }

  for (let i = 0; i < 72; i++) {
    const a = (i / 72) * Math.PI * 2
    const mayor = i % 6 === 0
    const largo = mayor ? 24 : 11
    ctxB.beginPath()
    ctxB.moveTo(C + Math.cos(a) * 334, C + Math.sin(a) * 334)
    ctxB.lineTo(C + Math.cos(a) * (334 + largo), C + Math.sin(a) * (334 + largo))
    ctxB.strokeStyle = mayor ? '#A3E635' : 'rgba(45, 212, 191, 0.45)'
    ctxB.lineWidth = mayor ? 4.5 : 2
    ctxB.stroke()

    if (mayor) {
      ctxBE.beginPath()
      ctxBE.moveTo(C + Math.cos(a) * 334, C + Math.sin(a) * 334)
      ctxBE.lineTo(C + Math.cos(a) * (334 + largo), C + Math.sin(a) * (334 + largo))
      ctxBE.strokeStyle = '#A3E635'
      ctxBE.lineWidth = 4.5
      ctxBE.stroke()
    }
  }

  trazarHexagono(ctxB, C, C, 250)
  ctxB.strokeStyle = '#D1FAE5'
  ctxB.lineWidth = 6
  ctxB.stroke()

  trazarHexagono(ctxHB, C, C, 250)
  ctxHB.strokeStyle = '#FFFFFF'
  ctxHB.lineWidth = 10
  ctxHB.stroke()

  trazarHexagono(ctxB, C, C, 214)
  ctxB.strokeStyle = '#2DD4BF'
  ctxB.lineWidth = 4.5
  ctxB.stroke()
  trazarHexagono(ctxBE, C, C, 214)
  ctxBE.strokeStyle = '#2DD4BF'
  ctxBE.lineWidth = 4.5
  ctxBE.stroke()

  // Cruz Médica de Primeros Auxilios + Latido Vital ECG en el centro del Token
  trazarCruzMedica(ctxB, C, C - 22, 102, 46)
  ctxB.fillStyle = '#ECFDF5'
  ctxB.fill()
  ctxB.lineWidth = 4
  ctxB.strokeStyle = '#2DD4BF'
  ctxB.stroke()

  trazarCruzMedica(ctxBE, C, C - 22, 102, 46)
  ctxBE.fillStyle = '#22C55E'
  ctxBE.fill()

  trazarCruzMedica(ctxHB, C, C - 22, 102, 46)
  ctxHB.fillStyle = '#FFFFFF'
  ctxHB.fill()

  // Trazo de pulso ECG atravesando la cruz
  for (const [ctx, col, lw] of [
    [ctxB, '#062016', 10],
    [ctxBE, '#A3E635', 7],
  ] as const) {
    ctx.beginPath()
    ctx.moveTo(C - 104, C - 22)
    ctx.lineTo(C - 48, C - 22)
    ctx.lineTo(C - 26, C - 64)
    ctx.lineTo(C - 2, C + 28)
    ctx.lineTo(C + 24, C - 48)
    ctx.lineTo(C + 46, C - 22)
    ctx.lineTo(C + 104, C - 22)
    ctx.strokeStyle = col
    ctx.lineWidth = lw
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    ctx.stroke()
  }

  ctxB.font = '700 22px ui-monospace, monospace'
  ctxB.textAlign = 'center'
  ctxB.textBaseline = 'middle'
  ctxB.fillStyle = '#2DD4BF'
  ctxB.fillText('ERGONOMÍA · PAUSAS · BOTIQUÍN', C, C + 148)
  ctxBE.font = '700 22px ui-monospace, monospace'
  ctxBE.textAlign = 'center'
  ctxBE.textBaseline = 'middle'
  ctxBE.fillStyle = '#2DD4BF'
  ctxBE.fillText('ERGONOMÍA · PAUSAS · BOTIQUÍN', C, C + 148)

  // ---------------------------------------------------------------------------
  // 3. CREDENCIAL / BOTIQUÍN DE BIENESTAR EN EL TRABAJO 3D
  // ---------------------------------------------------------------------------
  const cCard = nuevoCanvas()
  const ctxC = cCard.getContext('2d')!
  const cCardE = nuevoCanvas()
  const ctxCE = cCardE.getContext('2d')!
  const cCardH = nuevoCanvas()
  const ctxCH = cCardH.getContext('2d')!
  const cCardR = nuevoCanvas()
  const ctxCR = cCardR.getContext('2d')!

  const gCard = ctxC.createLinearGradient(0, 0, S, S)
  gCard.addColorStop(0, '#0D261A')
  gCard.addColorStop(0.48, '#05100B')
  gCard.addColorStop(1, '#020705')
  ctxC.fillStyle = gCard
  ctxC.fillRect(0, 0, S, S)

  ctxCE.fillStyle = '#000000'
  ctxCE.fillRect(0, 0, S, S)
  ctxCH.fillStyle = '#4A4A4A'
  ctxCH.fillRect(0, 0, S, S)
  ctxCR.fillStyle = '#525252'
  ctxCR.fillRect(0, 0, S, S)

  ctxC.strokeStyle = 'rgba(45, 212, 191, 0.08)'
  ctxC.lineWidth = 1.5
  ctxCH.strokeStyle = '#626262'
  ctxCH.lineWidth = 1.5
  for (let p = 64; p < S; p += 64) {
    ctxC.beginPath()
    ctxC.moveTo(p, 48)
    ctxC.lineTo(p, S - 48)
    ctxC.moveTo(48, p)
    ctxC.lineTo(S - 48, p)
    ctxC.stroke()

    ctxCH.beginPath()
    ctxCH.moveTo(p, 48)
    ctxCH.lineTo(p, S - 48)
    ctxCH.moveTo(48, p)
    ctxCH.lineTo(S - 48, p)
    ctxCH.stroke()
  }

  ctxC.strokeStyle = 'rgba(45, 212, 191, 0.48)'
  ctxC.lineWidth = 10
  ctxC.strokeRect(36, 36, S - 72, S - 72)
  ctxCE.strokeStyle = 'rgba(34, 197, 94, 0.42)'
  ctxCE.lineWidth = 8
  ctxCE.strokeRect(36, 36, S - 72, S - 72)
  ctxCH.strokeStyle = '#D8D8D8'
  ctxCH.lineWidth = 14
  ctxCH.strokeRect(36, 36, S - 72, S - 72)

  const gBarra = ctxC.createLinearGradient(72, 88, 952, 88)
  gBarra.addColorStop(0, '#2DD4BF')
  gBarra.addColorStop(1, '#A3E635')
  ctxC.fillStyle = gBarra
  ctxC.fillRect(72, 88, 880, 16)
  ctxCE.fillStyle = gBarra
  ctxCE.fillRect(72, 88, 880, 16)

  ctxC.textAlign = 'left'
  ctxC.textBaseline = 'alphabetic'
  ctxC.fillStyle = '#ECFDF5'
  ctxC.font = '800 84px "Segoe UI", ui-sans-serif, system-ui, sans-serif'
  ctxC.fillText('BIENESTAR', 86, 224)

  ctxCH.textAlign = 'left'
  ctxCH.textBaseline = 'alphabetic'
  ctxCH.fillStyle = '#E8E8E8'
  ctxCH.font = '800 84px "Segoe UI", ui-sans-serif, system-ui, sans-serif'
  ctxCH.fillText('BIENESTAR', 86, 224)

  // Emblema de cruz médica integrado en la esquina superior derecha de la tarjeta
  trazarCruzMedica(ctxC, 845, 212, 54, 24)
  ctxC.fillStyle = '#22C55E'
  ctxC.fill()
  trazarCruzMedica(ctxCE, 845, 212, 54, 24)
  ctxCE.fillStyle = '#22C55E'
  ctxCE.fill()
  trazarCruzMedica(ctxCH, 845, 212, 54, 24)
  ctxCH.fillStyle = '#FFFFFF'
  ctxCH.fill()

  ctxC.fillStyle = '#2DD4BF'
  ctxC.font = '700 40px ui-monospace, monospace'
  ctxC.fillText('SALUD EN EL TRABAJO // 0312', 88, 290)
  ctxCE.textAlign = 'left'
  ctxCE.textBaseline = 'alphabetic'
  ctxCE.fillStyle = '#2DD4BF'
  ctxCE.font = '700 40px ui-monospace, monospace'
  ctxCE.fillText('SALUD EN EL TRABAJO // 0312', 88, 290)

  ctxC.fillStyle = '#A3E635'
  ctxC.font = '800 205px "Segoe UI", ui-sans-serif, system-ui, sans-serif'
  ctxC.fillText('89.4', 82, 530)
  ctxC.fillStyle = '#D1FAE5'
  ctxC.font = '700 64px "Segoe UI", ui-sans-serif, system-ui, sans-serif'
  ctxC.fillText('% SALUD', 562, 530)

  ctxCE.fillStyle = '#A3E635'
  ctxCE.font = '800 205px "Segoe UI", ui-sans-serif, system-ui, sans-serif'
  ctxCE.fillText('89.4', 82, 530)
  ctxCH.fillStyle = '#FFFFFF'
  ctxCH.font = '800 205px "Segoe UI", ui-sans-serif, system-ui, sans-serif'
  ctxCH.fillText('89.4', 82, 530)

  ctxC.fillStyle = '#081B12'
  ctxC.fillRect(86, 610, 852, 132)
  ctxC.strokeStyle = '#22C55E'
  ctxC.lineWidth = 4
  ctxC.strokeRect(86, 610, 852, 132)
  ctxC.fillStyle = '#ECFDF5'
  ctxC.font = '700 38px ui-monospace, monospace'
  ctxC.fillText('ERGONOMÍA · PAUSAS ACTIVAS · EPP', 114, 690)

  // Ondas vitales + bloques de bienestar en la zona inferior
  ctxC.beginPath()
  ctxC.moveTo(88, 892)
  ctxC.lineTo(240, 892)
  ctxC.lineTo(285, 810)
  ctxC.lineTo(335, 956)
  ctxC.lineTo(388, 830)
  ctxC.lineTo(432, 892)
  ctxC.lineTo(936, 892)
  ctxC.strokeStyle = '#A3E635'
  ctxC.lineWidth = 10
  ctxC.lineCap = 'round'
  ctxC.lineJoin = 'round'
  ctxC.stroke()

  ctxCE.beginPath()
  ctxCE.moveTo(88, 892)
  ctxCE.lineTo(240, 892)
  ctxCE.lineTo(285, 810)
  ctxCE.lineTo(335, 956)
  ctxCE.lineTo(388, 830)
  ctxCE.lineTo(432, 892)
  ctxCE.lineTo(936, 892)
  ctxCE.strokeStyle = '#A3E635'
  ctxCE.lineWidth = 10
  ctxCE.lineCap = 'round'
  ctxCE.lineJoin = 'round'
  ctxCE.stroke()

  // ---------------------------------------------------------------------------
  // 4. ATLAS DE GLIFOS VECTORIALES DE BIENESTAR EN EL TRABAJO (1024x128)
  // ---------------------------------------------------------------------------
  const cAtlas = document.createElement('canvas')
  cAtlas.width = 1024
  cAtlas.height = 128
  const ctxG = cAtlas.getContext('2d')!
  ctxG.clearRect(0, 0, 1024, 128)
  ctxG.fillStyle = '#FFFFFF'
  ctxG.strokeStyle = '#FFFFFF'

  for (let i = 0; i < 8; i++) {
    const cx = i * 128 + 64
    const cy = 64
    if (i === 0) {
      ctxG.beginPath()
      ctxG.arc(cx, cy, 12, 0, Math.PI * 2)
      ctxG.fill()
    } else if (i === 1) {
      trazarCruzMedica(ctxG, cx, cy, 36, 16)
      ctxG.fill()
    } else if (i === 2) {
      trazarCorazon(ctxG, cx, cy + 12, 0.72)
      ctxG.fill()
    } else if (i === 3) {
      ctxG.beginPath()
      ctxG.arc(cx, cy, 32, 0, Math.PI * 2)
      ctxG.lineWidth = 11
      ctxG.stroke()
    } else if (i === 4) {
      ctxG.beginPath()
      ctxG.moveTo(cx - 38, cy)
      ctxG.lineTo(cx - 16, cy)
      ctxG.lineTo(cx - 6, cy - 26)
      ctxG.lineTo(cx + 6, cy + 28)
      ctxG.lineTo(cx + 18, cy - 18)
      ctxG.lineTo(cx + 38, cy)
      ctxG.lineWidth = 10
      ctxG.lineCap = 'round'
      ctxG.lineJoin = 'round'
      ctxG.stroke()
    } else if (i === 5) {
      trazarCasco(ctxG, cx, cy + 2, 0.52)
      ctxG.fill()
    } else if (i === 6) {
      trazarHexagono(ctxG, cx, cy, 32)
      ctxG.lineWidth = 10
      ctxG.stroke()
    } else {
      ctxG.font = '800 84px ui-monospace, monospace'
      ctxG.textAlign = 'center'
      ctxG.textBaseline = 'middle'
      ctxG.fillText('+', cx, cy + 2)
    }
  }

  const preparar = (canvas: HTMLCanvasElement, srgb: boolean): THREE.CanvasTexture => {
    const t = new THREE.CanvasTexture(canvas)
    t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace
    t.anisotropy = Math.max(1, maxAnisotropia)
    t.needsUpdate = true
    return t
  }

  const relieveAlbedo = preparar(cRelieve, true)
  const relieveNormal = normalMapDesdeAlturas(cAltA, 3.1)
  const relieveRoughness = preparar(cRoughA, false)
  const cantoNormal = crearNormalMapCantoEstriado()
  const tokenAlbedo = preparar(cToken, true)
  const tokenEmissive = preparar(cTokenE, true)
  const tokenNormal = normalMapDesdeAlturas(cAltB, 2.6)
  const tarjetaAlbedo = preparar(cCard, true)
  const tarjetaEmissive = preparar(cCardE, true)
  const tarjetaNormal = normalMapDesdeAlturas(cCardH, 2.2)
  const tarjetaRoughness = preparar(cCardR, false)
  const atlasAscii = preparar(cAtlas, true)
  atlasAscii.minFilter = THREE.LinearFilter
  atlasAscii.magFilter = THREE.LinearFilter
  atlasAscii.generateMipmaps = false

  return {
    relieveAlbedo,
    relieveNormal,
    relieveRoughness,
    cantoNormal,
    tokenAlbedo,
    tokenEmissive,
    tokenNormal,
    tarjetaAlbedo,
    tarjetaEmissive,
    tarjetaNormal,
    tarjetaRoughness,
    atlasAscii,
    disponer() {
      relieveAlbedo.dispose()
      relieveNormal.dispose()
      relieveRoughness.dispose()
      cantoNormal.dispose()
      tokenAlbedo.dispose()
      tokenEmissive.dispose()
      tokenNormal.dispose()
      tarjetaAlbedo.dispose()
      tarjetaEmissive.dispose()
      tarjetaNormal.dispose()
      tarjetaRoughness.dispose()
      atlasAscii.dispose()
    },
  }
}
