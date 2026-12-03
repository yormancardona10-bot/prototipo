import * as THREE from 'three'
import type { ZonaPlantaId } from '@/data/types'

export interface TexturasPlanta {
  chevronSeguridad: THREE.CanvasTexture
  placaSalida: THREE.CanvasTexture
  placaElectrica: THREE.CanvasTexture
  pantallaHmi: THREE.CanvasTexture
  particulaSuave: THREE.CanvasTexture
  dispose: () => void
}

export interface GuardaSeguridad3D {
  grupo: THREE.Group
  paneles: THREE.MeshStandardMaterial[]
  postes: THREE.MeshStandardMaterial[]
  progreso: number
}

export interface ConstruccionZona3D {
  grupo: THREE.Group
  interactivos: THREE.Object3D[]
  materialesTinte: THREE.MeshStandardMaterial[]
  coloresBase: THREE.Color[]
  baliza: THREE.MeshStandardMaterial
  guarda: GuardaSeguridad3D
  cabezalAnimado?: THREE.Object3D
  escudoBrillo?: THREE.Mesh<THREE.RingGeometry, THREE.MeshBasicMaterial>
}

export function crearTexturasPlanta(maxAnisotropy: number): TexturasPlanta {
  // 1. Franjas diagonales de seguridad industrial (amarillo / grafito)
  const canvasChevron = document.createElement('canvas')
  canvasChevron.width = 256
  canvasChevron.height = 64
  const ctxC = canvasChevron.getContext('2d')!
  ctxC.fillStyle = '#111827'
  ctxC.fillRect(0, 0, 256, 64)
  ctxC.fillStyle = '#eab308'
  for (let x = -64; x < 320; x += 32) {
    ctxC.beginPath()
    ctxC.moveTo(x, 64)
    ctxC.lineTo(x + 16, 64)
    ctxC.lineTo(x + 48, 0)
    ctxC.lineTo(x + 32, 0)
    ctxC.closePath()
    ctxC.fill()
  }
  const chevronSeguridad = new THREE.CanvasTexture(canvasChevron)
  chevronSeguridad.colorSpace = THREE.SRGBColorSpace
  chevronSeguridad.wrapS = THREE.RepeatWrapping
  chevronSeguridad.wrapT = THREE.RepeatWrapping
  chevronSeguridad.repeat.set(6, 1)
  chevronSeguridad.anisotropy = maxAnisotropy

  // 2. Letrero iluminado SALIDA DE EMERGENCIA
  const canvasSalida = document.createElement('canvas')
  canvasSalida.width = 512
  canvasSalida.height = 128
  const ctxS = canvasSalida.getContext('2d')!
  ctxS.fillStyle = '#052e16'
  ctxS.fillRect(0, 0, 512, 128)
  ctxS.strokeStyle = '#4ade80'
  ctxS.lineWidth = 6
  ctxS.strokeRect(6, 6, 500, 116)
  ctxS.fillStyle = '#86efac'
  ctxS.font = 'bold 54px sans-serif'
  ctxS.textAlign = 'center'
  ctxS.textBaseline = 'middle'
  ctxS.fillText('SALIDA  ↗', 256, 66)
  const placaSalida = new THREE.CanvasTexture(canvasSalida)
  placaSalida.colorSpace = THREE.SRGBColorSpace
  placaSalida.anisotropy = maxAnisotropy

  // 3. Señal de advertencia eléctrica
  const canvasElec = document.createElement('canvas')
  canvasElec.width = 128
  canvasElec.height = 128
  const ctxE = canvasElec.getContext('2d')!
  ctxE.fillStyle = '#facc15'
  ctxE.fillRect(0, 0, 128, 128)
  ctxE.strokeStyle = '#09090b'
  ctxE.lineWidth = 8
  ctxE.strokeRect(8, 8, 112, 112)
  ctxE.fillStyle = '#09090b'
  ctxE.beginPath()
  ctxE.moveTo(74, 20)
  ctxE.lineTo(40, 70)
  ctxE.lineTo(64, 70)
  ctxE.lineTo(52, 108)
  ctxE.lineTo(90, 56)
  ctxE.lineTo(66, 56)
  ctxE.closePath()
  ctxE.fill()
  const placaElectrica = new THREE.CanvasTexture(canvasElec)
  placaElectrica.colorSpace = THREE.SRGBColorSpace
  placaElectrica.anisotropy = maxAnisotropy

  // 4. Pantalla HMI de telemetría operativa
  const canvasHmi = document.createElement('canvas')
  canvasHmi.width = 256
  canvasHmi.height = 160
  const ctxH = canvasHmi.getContext('2d')!
  ctxH.fillStyle = '#041a15'
  ctxH.fillRect(0, 0, 256, 160)
  ctxH.strokeStyle = '#2dd4bf'
  ctxH.lineWidth = 3
  ctxH.strokeRect(8, 8, 240, 144)
  ctxH.strokeStyle = 'rgba(45, 212, 191, 0.25)'
  ctxH.lineWidth = 1
  for (let y = 32; y < 140; y += 22) {
    ctxH.beginPath()
    ctxH.moveTo(18, y)
    ctxH.lineTo(238, y)
    ctxH.stroke()
  }
  ctxH.strokeStyle = '#34d399'
  ctxH.lineWidth = 3
  ctxH.beginPath()
  ctxH.moveTo(20, 108)
  ctxH.lineTo(58, 92)
  ctxH.lineTo(94, 102)
  ctxH.lineTo(132, 60)
  ctxH.lineTo(175, 72)
  ctxH.lineTo(234, 44)
  ctxH.stroke()
  ctxH.fillStyle = '#5eead4'
  ctxH.fillRect(20, 22, 68, 12)
  ctxH.fillStyle = '#22c55e'
  ctxH.fillRect(190, 22, 42, 12)
  const pantallaHmi = new THREE.CanvasTexture(canvasHmi)
  pantallaHmi.colorSpace = THREE.SRGBColorSpace
  pantallaHmi.anisotropy = maxAnisotropy

  // 5. Sprite circular suave para partículas ambientales
  const canvasPart = document.createElement('canvas')
  canvasPart.width = 64
  canvasPart.height = 64
  const ctxP = canvasPart.getContext('2d')!
  const grad = ctxP.createRadialGradient(32, 32, 2, 32, 32, 30)
  grad.addColorStop(0, 'rgba(209, 250, 229, 1)')
  grad.addColorStop(0.35, 'rgba(45, 212, 191, 0.65)')
  grad.addColorStop(1, 'rgba(45, 212, 191, 0)')
  ctxP.fillStyle = grad
  ctxP.fillRect(0, 0, 64, 64)
  const particulaSuave = new THREE.CanvasTexture(canvasPart)
  particulaSuave.colorSpace = THREE.SRGBColorSpace

  return {
    chevronSeguridad,
    placaSalida,
    placaElectrica,
    pantallaHmi,
    particulaSuave,
    dispose: () => {
      chevronSeguridad.dispose()
      placaSalida.dispose()
      placaElectrica.dispose()
      pantallaHmi.dispose()
      particulaSuave.dispose()
    },
  }
}

function crearFormaBiselada(ancho: number, alto: number, fondo: number, bisel = 0.04): THREE.ExtrudeGeometry {
  const hw = Math.max(0.05, ancho * 0.5 - bisel)
  const hd = Math.max(0.05, fondo * 0.5 - bisel)
  const shape = new THREE.Shape()
  shape.moveTo(-hw, -hd)
  shape.lineTo(hw, -hd)
  shape.lineTo(hw, hd)
  shape.lineTo(-hw, hd)
  shape.closePath()
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.02, alto - bisel * 2),
    bevelEnabled: true,
    bevelThickness: bisel,
    bevelSize: bisel,
    bevelSegments: 2,
  })
  geo.rotateX(-Math.PI / 2)
  geo.computeBoundingBox()
  const minY = geo.boundingBox?.min.y ?? 0
  geo.translate(0, -minY, 0)
  return geo
}

function agregarAristas(malla: THREE.Mesh, color = 0x2dd4bf, opacidad = 0.35): void {
  const aristas = new THREE.LineSegments(
    new THREE.EdgesGeometry(malla.geometry, 24),
    new THREE.LineBasicMaterial({ color, transparent: true, opacity: opacidad, depthWrite: false }),
  )
  malla.add(aristas)
}

function crearGuardaWhatIf(ancho: number, fondo: number, alto: number): GuardaSeguridad3D {
  const grupo = new THREE.Group()
  const paneles: THREE.MeshStandardMaterial[] = []
  const postes: THREE.MeshStandardMaterial[] = []

  const matPanel = new THREE.MeshStandardMaterial({
    color: 0x22c55e,
    emissive: 0x10b981,
    emissiveIntensity: 0.45,
    roughness: 0.15,
    metalness: 0.1,
    transparent: true,
    opacity: 0.22,
    side: THREE.DoubleSide,
    depthWrite: false,
  })
  paneles.push(matPanel)

  const matPoste = new THREE.MeshStandardMaterial({
    color: 0x34d399,
    emissive: 0x059669,
    emissiveIntensity: 0.65,
    roughness: 0.25,
    metalness: 0.78,
  })
  postes.push(matPoste)

  const hw = ancho * 0.5
  const hd = fondo * 0.5

  const lados: ReadonlyArray<{ w: number; d: number; x: number; z: number }> = [
    { w: ancho, d: 0.03, x: 0, z: hd },
    { w: ancho, d: 0.03, x: 0, z: -hd },
    { w: 0.03, d: fondo, x: -hw, z: 0 },
    { w: 0.03, d: fondo, x: hw, z: 0 },
  ]
  for (const lado of lados) {
    const panel = new THREE.Mesh(new THREE.BoxGeometry(lado.w, alto, lado.d), matPanel)
    panel.position.set(lado.x, alto * 0.5, lado.z)
    agregarAristas(panel, 0x4ade80, 0.75)
    grupo.add(panel)
  }

  for (const [px, pz] of [
    [-hw, -hd],
    [hw, -hd],
    [-hw, hd],
    [hw, hd],
  ] as const) {
    const poste = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, alto + 0.12, 10), matPoste)
    poste.position.set(px, (alto + 0.12) * 0.5, pz)
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 10), matPoste)
    cap.position.set(px, alto + 0.14, pz)
    grupo.add(poste, cap)
  }

  grupo.scale.y = 0.001
  grupo.visible = false
  return { grupo, paneles, postes, progreso: 0 }
}

export function crearMaterialesZona(colorBaseHex: number): {
  estructura: THREE.MeshStandardMaterial
  cabezal: THREE.MeshStandardMaterial
  acero: THREE.MeshStandardMaterial
  baliza: THREE.MeshStandardMaterial
  interactivosBase: THREE.MeshStandardMaterial[]
} {
  const estructura = new THREE.MeshStandardMaterial({
    color: colorBaseHex,
    roughness: 0.42,
    metalness: 0.68,
  })
  const cabezal = new THREE.MeshStandardMaterial({
    color: 0x3b5266,
    roughness: 0.28,
    metalness: 0.82,
  })
  const acero = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    roughness: 0.22,
    metalness: 0.9,
  })
  const baliza = new THREE.MeshStandardMaterial({
    color: 0x22c55e,
    emissive: 0x22c55e,
    emissiveIntensity: 1.15,
    roughness: 0.2,
    metalness: 0.1,
  })
  return { estructura, cabezal, acero, baliza, interactivosBase: [estructura, cabezal] }
}

export function construirEstacionZona(
  id: ZonaPlantaId,
  texturas: TexturasPlanta,
  sombraActiva: boolean,
): ConstruccionZona3D {
  const grupo = new THREE.Group()
  const interactivos: THREE.Object3D[] = []
  const mats = crearMaterialesZona(id === 'subestacion' ? 0x1e2e36 : id === 'bodega' ? 0x1f332c : 0x22303d)

  const matChevron = new THREE.MeshStandardMaterial({
    map: texturas.chevronSeguridad,
    roughness: 0.65,
    metalness: 0.15,
  })
  const matHmi = new THREE.MeshStandardMaterial({
    map: texturas.pantallaHmi,
    emissive: 0x14b8a6,
    emissiveMap: texturas.pantallaHmi,
    emissiveIntensity: 0.85,
    roughness: 0.2,
    metalness: 0.3,
  })

  const registrar = (mesh: THREE.Object3D, interactivo = true) => {
    mesh.traverse((child) => {
      const m = child as THREE.Mesh
      if (m.isMesh) {
        m.castShadow = sombraActiva
        m.receiveShadow = sombraActiva
      }
    })
    if (interactivo) {
      mesh.userData = { tipo: 'zona', zonaId: id }
      interactivos.push(mesh)
    }
  }

  let cabezalAnimado: THREE.Object3D | undefined
  let guarda: GuardaSeguridad3D

  if (id === 'corte') {
    // Base biselada + franja perimetral amarilla/negra
    const plinto = new THREE.Mesh(crearFormaBiselada(2.85, 0.24, 1.85, 0.045), mats.estructura)
    agregarAristas(plinto, 0x2dd4bf, 0.35)
    registrar(plinto)
    grupo.add(plinto)

    const cinta = new THREE.Mesh(new THREE.BoxGeometry(2.88, 0.07, 1.88), matChevron)
    cinta.position.y = 0.045
    grupo.add(cinta)

    // Mesa de corte + línea láser cian
    const mesa = new THREE.Mesh(crearFormaBiselada(2.25, 0.56, 1.25, 0.03), mats.cabezal)
    mesa.position.set(-0.15, 0.24, -0.08)
    agregarAristas(mesa, 0x2dd4bf, 0.42)
    registrar(mesa)
    grupo.add(mesa)

    const lineaCorte = new THREE.Mesh(
      new THREE.BoxGeometry(1.85, 0.02, 0.05),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8 }),
    )
    lineaCorte.position.set(-0.15, 0.81, -0.08)
    grupo.add(lineaCorte)

    // Pórtico hidráulico (2 columnas laterales + puente superior)
    for (const sx of [-0.95, 0.65]) {
      const columna = new THREE.Mesh(crearFormaBiselada(0.24, 1.45, 0.44, 0.025), mats.estructura)
      columna.position.set(sx, 0.78, -0.08)
      agregarAristas(columna, 0x2dd4bf, 0.3)
      registrar(columna)
      grupo.add(columna)
    }

    const vigaSuperior = new THREE.Mesh(crearFormaBiselada(2.05, 0.32, 0.5, 0.03), mats.cabezal)
    vigaSuperior.position.set(-0.15, 2.08, -0.08)
    agregarAristas(vigaSuperior, 0x2dd4bf, 0.45)
    registrar(vigaSuperior)
    grupo.add(vigaSuperior)

    // Pistón hidráulico + cabezal animado de prensa/cizalla
    const grupoCabezal = new THREE.Group()
    grupoCabezal.position.set(-0.15, 1.55, -0.08)
    const cilindroHid = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.58, 16), mats.acero)
    cilindroHid.position.y = 0.22
    const matrizCuchilla = new THREE.Mesh(crearFormaBiselada(1.38, 0.2, 0.28, 0.02), mats.acero)
    matrizCuchilla.position.y = -0.18
    agregarAristas(matrizCuchilla, 0x38bdf8, 0.5)
    grupoCabezal.add(cilindroHid, matrizCuchilla)
    registrar(matrizCuchilla)
    grupo.add(grupoCabezal)
    cabezalAnimado = grupoCabezal

    // Consola ergonómica de operador con pantalla HMI + torre baliza de estado
    const consolaPedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 0.92, 12), mats.acero)
    consolaPedestal.position.set(1.12, 0.7, 0.5)
    const consolaCuerpo = new THREE.Mesh(crearFormaBiselada(0.54, 0.34, 0.14, 0.015), mats.cabezal)
    consolaCuerpo.position.set(1.12, 1.08, 0.5)
    consolaCuerpo.rotation.x = -0.32
    const pantalla = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.26), matHmi)
    pantalla.position.set(1.12, 1.24, 0.53)
    pantalla.rotation.x = -0.32
    registrar(consolaCuerpo)
    grupo.add(consolaPedestal, consolaCuerpo, pantalla)

    const mastilBaliza = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.32, 10), mats.acero)
    mastilBaliza.position.set(0.65, 2.52, -0.08)
    const domoBaliza = new THREE.Mesh(new THREE.SphereGeometry(0.09, 14, 14), mats.baliza)
    domoBaliza.position.set(0.65, 2.72, -0.08)
    grupo.add(mastilBaliza, domoBaliza)

    guarda = crearGuardaWhatIf(3.1, 2.15, 1.55)
    grupo.add(guarda.grupo)
  } else if (id === 'subestacion') {
    // Plataforma dieléctrica de subestación
    const plinto = new THREE.Mesh(crearFormaBiselada(2.4, 0.22, 1.75, 0.04), mats.estructura)
    agregarAristas(plinto, 0x2dd4bf, 0.35)
    registrar(plinto)
    grupo.add(plinto)

    const cinta = new THREE.Mesh(new THREE.BoxGeometry(2.43, 0.065, 1.78), matChevron)
    cinta.position.y = 0.04
    grupo.add(cinta)

    // Tanque principal del transformador de media tensión
    const tanque = new THREE.Mesh(crearFormaBiselada(1.22, 1.32, 0.96, 0.035), mats.cabezal)
    tanque.position.set(-0.34, 0.22, -0.04)
    agregarAristas(tanque, 0x2dd4bf, 0.45)
    registrar(tanque)
    grupo.add(tanque)

    // Aletas radiadoras de enfriamiento laterales (6 por lado)
    for (let i = 0; i < 6; i += 1) {
      const zAleta = -0.38 + i * 0.14
      const aletaIzq = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.96, 0.035), mats.acero)
      aletaIzq.position.set(-1.0, 0.85, zAleta)
      const aletaDer = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.96, 0.035), mats.acero)
      aletaDer.position.set(0.32, 0.85, zAleta)
      grupo.add(aletaIzq, aletaDer)
    }

    // Tanque conservador cilíndrico superior + soportes
    const conservador = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.92, 18), mats.acero)
    conservador.rotation.z = Math.PI / 2
    conservador.position.set(-0.34, 1.82, -0.26)
    registrar(conservador)
    grupo.add(conservador)

    // 3 Aisladores cerámicos estriados (LatheGeometry) + cables HV curvos hacia tablero
    const puntosAislador = [
      new THREE.Vector2(0.09, 0),
      new THREE.Vector2(0.09, 0.06),
      new THREE.Vector2(0.12, 0.1),
      new THREE.Vector2(0.06, 0.15),
      new THREE.Vector2(0.11, 0.2),
      new THREE.Vector2(0.055, 0.25),
      new THREE.Vector2(0.1, 0.3),
      new THREE.Vector2(0.045, 0.36),
      new THREE.Vector2(0.045, 0.42),
    ]
    const geoAislador = new THREE.LatheGeometry(puntosAislador, 16)
    const matCeramica = new THREE.MeshStandardMaterial({ color: 0xa7f3d0, roughness: 0.2, metalness: 0.65 })
    const matCobre = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.28, metalness: 0.88 })

    for (const bx of [-0.68, -0.34, 0]) {
      const aislador = new THREE.Mesh(geoAislador, matCeramica)
      aislador.position.set(bx, 1.54, 0.18)
      grupo.add(aislador)

      const curvaCable = new THREE.CatmullRomCurve3([
        new THREE.Vector3(bx, 1.96, 0.18),
        new THREE.Vector3(bx + 0.24, 2.15, 0.06),
        new THREE.Vector3(0.68, 1.72, -0.04),
      ])
      const cable = new THREE.Mesh(new THREE.TubeGeometry(curvaCable, 16, 0.022, 8, false), matCobre)
      grupo.add(cable)
    }

    // Gabinete de maniobra / tableros de control + señal de riesgo eléctrico + HMI
    const gabinete = new THREE.Mesh(crearFormaBiselada(0.68, 1.55, 0.92, 0.03), mats.estructura)
    gabinete.position.set(0.7, 0.22, -0.02)
    agregarAristas(gabinete, 0x2dd4bf, 0.42)
    registrar(gabinete)
    grupo.add(gabinete)

    const letreroElec = new THREE.Mesh(
      new THREE.PlaneGeometry(0.32, 0.32),
      new THREE.MeshStandardMaterial({ map: texturas.placaElectrica, roughness: 0.4 }),
    )
    letreroElec.position.set(0.7, 1.24, 0.45)
    const pantallaRel = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.24), matHmi)
    pantallaRel.position.set(0.7, 0.86, 0.45)
    grupo.add(letreroElec, pantallaRel)

    const domoBaliza = new THREE.Mesh(new THREE.SphereGeometry(0.1, 14, 14), mats.baliza)
    domoBaliza.position.set(0.7, 1.84, -0.02)
    grupo.add(domoBaliza)

    guarda = crearGuardaWhatIf(2.75, 2.05, 1.75)
    grupo.add(guarda.grupo)
  } else {
    // BODEGA LOGÍSTICA: Rack multinivel, montacargas eléctrico y punto de bienestar/hidratación
    const plinto = new THREE.Mesh(crearFormaBiselada(2.9, 0.18, 2.1, 0.035), mats.estructura)
    agregarAristas(plinto, 0x2dd4bf, 0.35)
    registrar(plinto)
    grupo.add(plinto)

    const cinta = new THREE.Mesh(new THREE.BoxGeometry(2.93, 0.06, 2.13), matChevron)
    cinta.position.y = 0.038
    grupo.add(cinta)

    // Estructura de estantería metálica (4 pilares + 3 niveles de vigas)
    const rackW = 1.95
    const rackD = 1.05
    const rackX = -0.25
    const rackZ = -0.22
    for (const px of [rackX - rackW / 2, rackX + rackW / 2]) {
      for (const pz of [rackZ - rackD / 2, rackZ + rackD / 2]) {
        const pilar = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.85, 0.08), mats.acero)
        pilar.position.set(px, 1.1, pz)
        registrar(pilar)
        grupo.add(pilar)
      }
    }
    for (const yNivel of [0.24, 0.88, 1.54]) {
      const nivel = new THREE.Mesh(crearFormaBiselada(rackW + 0.06, 0.07, rackD + 0.06, 0.015), mats.cabezal)
      nivel.position.set(rackX, yNivel, rackZ)
      agregarAristas(nivel, 0x2dd4bf, 0.45)
      registrar(nivel)
      grupo.add(nivel)
    }

    // Estibas y cajas logísticas con variación sutil
    const matCajaA = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.7, metalness: 0.15 })
    const matCajaB = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.62, metalness: 0.22 })
    const cajasPos: ReadonlyArray<{ x: number; y: number; z: number; w: number; h: number; d: number; alt?: boolean }> = [
      { x: -0.78, y: 0.54, z: -0.24, w: 0.56, h: 0.46, d: 0.58 },
      { x: -0.1, y: 0.56, z: -0.2, w: 0.62, h: 0.5, d: 0.62, alt: true },
      { x: 0.48, y: 0.51, z: -0.25, w: 0.48, h: 0.4, d: 0.52 },
      { x: -0.68, y: 1.18, z: -0.22, w: 0.6, h: 0.46, d: 0.56, alt: true },
      { x: 0.16, y: 1.16, z: -0.2, w: 0.54, h: 0.42, d: 0.54 },
      { x: -0.25, y: 1.82, z: -0.22, w: 0.72, h: 0.42, d: 0.6 },
    ]
    for (const c of cajasPos) {
      const caja = new THREE.Mesh(new THREE.BoxGeometry(c.w, c.h, c.d), c.alt ? matCajaA : matCajaB)
      caja.position.set(c.x, c.y, c.z)
      agregarAristas(caja, 0x94a3b8, 0.25)
      registrar(caja)
      grupo.add(caja)
    }

    // Apilador / carretilla eléctrica compacta en bahía de despacho
    const carroGrupo = new THREE.Group()
    carroGrupo.position.set(-0.6, 0.18, 0.62)
    const carroCuerpo = new THREE.Mesh(crearFormaBiselada(0.55, 0.34, 0.44, 0.025), mats.cabezal)
    carroCuerpo.position.y = 0.08
    const carroMastil = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.92, 0.34), mats.acero)
    carroMastil.position.set(0.28, 0.54, 0)
    for (const fz of [-0.12, 0.12]) {
      const horquilla = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.04, 0.08), mats.acero)
      horquilla.position.set(0.58, 0.12, fz)
      carroGrupo.add(horquilla)
    }
    for (const [wx, wz] of [
      [-0.18, -0.2],
      [-0.18, 0.2],
      [0.2, -0.2],
      [0.2, 0.2],
    ] as const) {
      const rueda = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.06, 12), matCajaB)
      rueda.rotation.x = Math.PI / 2
      rueda.position.set(wx, 0.08, wz)
      carroGrupo.add(rueda)
    }
    const balizaCarro = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 10), mats.baliza)
    balizaCarro.position.set(-0.18, 0.48, 0)
    carroGrupo.add(carroCuerpo, carroMastil, balizaCarro)
    registrar(carroCuerpo)
    grupo.add(carroGrupo)

    // Punto de Bienestar Laboral: Estación de hidratación + tapete ergonómico antifatiga
    const matAgua = new THREE.MeshStandardMaterial({
      color: 0x2dd4bf,
      emissive: 0x0d9488,
      emissiveIntensity: 0.45,
      transparent: true,
      opacity: 0.78,
      roughness: 0.15,
    })
    const dispensador = new THREE.Mesh(crearFormaBiselada(0.36, 0.78, 0.36, 0.02), mats.acero)
    dispensador.position.set(1.06, 0.18, 0.48)
    const botellon = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.15, 0.42, 14), matAgua)
    botellon.position.set(1.06, 1.18, 0.48)
    const tapeteErg = new THREE.Mesh(
      new THREE.BoxGeometry(0.95, 0.04, 0.56),
      new THREE.MeshStandardMaterial({ color: 0x059669, emissive: 0x10b981, emissiveIntensity: 0.28 }),
    )
    tapeteErg.position.set(0.68, 0.2, 0.55)
    registrar(dispensador)
    grupo.add(dispensador, botellon, tapeteErg)

    const domoBaliza = new THREE.Mesh(new THREE.SphereGeometry(0.09, 14, 14), mats.baliza)
    domoBaliza.position.set(rackX + rackW / 2, 2.12, rackZ + rackD / 2)
    grupo.add(domoBaliza)

    guarda = crearGuardaWhatIf(3.15, 2.35, 1.75)
    grupo.add(guarda.grupo)
  }

  return {
    grupo,
    interactivos,
    materialesTinte: mats.interactivosBase,
    coloresBase: mats.interactivosBase.map((m) => m.color.clone()),
    baliza: mats.baliza,
    guarda,
    cabezalAnimado,
  }
}

export function crearInfraestructuraSeguridad(
  escena: THREE.Scene,
  texturas: TexturasPlanta,
  sombraActiva: boolean,
): { flechasEvacuacion: THREE.MeshBasicMaterial[]; limpiarInstanced: () => void } {
  // Corredores de evacuación con base translúcida esmeralda
  const matCorredor = new THREE.MeshBasicMaterial({
    color: 0x10b981,
    transparent: true,
    opacity: 0.18,
    depthWrite: false,
  })
  const rutaHorizontal = new THREE.Mesh(new THREE.PlaneGeometry(14.6, 0.72), matCorredor)
  rutaHorizontal.rotation.x = -Math.PI / 2
  rutaHorizontal.position.set(0, 0.012, 3.6)
  const rutaVertical = new THREE.Mesh(new THREE.PlaneGeometry(0.68, 7.2), matCorredor)
  rutaVertical.rotation.x = -Math.PI / 2
  rutaVertical.position.set(-6.4, 0.012, 0.4)
  escena.add(rutaHorizontal, rutaVertical)

  // Flechas direccionales animadas hacia la salida
  const flechasEvacuacion: THREE.MeshBasicMaterial[] = []
  const formaFlecha = new THREE.Shape()
  formaFlecha.moveTo(0, 0.18)
  formaFlecha.lineTo(0.18, 0)
  formaFlecha.lineTo(0.08, 0)
  formaFlecha.lineTo(0.18, -0.14)
  formaFlecha.lineTo(0, 0.04)
  formaFlecha.lineTo(-0.18, -0.14)
  formaFlecha.lineTo(-0.08, 0)
  formaFlecha.lineTo(-0.18, 0)
  formaFlecha.closePath()
  const geoFlecha = new THREE.ShapeGeometry(formaFlecha)

  for (let i = 0; i < 6; i += 1) {
    const matF = new THREE.MeshBasicMaterial({
      color: 0x4ade80,
      transparent: true,
      opacity: 0.7,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
    const flecha = new THREE.Mesh(geoFlecha, matF)
    flecha.rotation.x = -Math.PI / 2
    flecha.rotation.z = -Math.PI / 2
    flecha.position.set(-5.6 + i * 1.05, 0.018, 3.6)
    escena.add(flecha)
    flechasEvacuacion.push(matF)
  }

  // Pórtico iluminado SALIDA DE EMERGENCIA
  const matPosteSalida = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.3, metalness: 0.85 })
  for (const sx of [-1.05, 1.05]) {
    const poste = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 1.75, 12), matPosteSalida)
    poste.position.set(sx, 0.875, 4.95)
    poste.castShadow = sombraActiva
    escena.add(poste)
  }
  const cajaSalida = new THREE.Mesh(
    new THREE.BoxGeometry(2.25, 0.48, 0.14),
    new THREE.MeshStandardMaterial({
      map: texturas.placaSalida,
      emissive: 0x22c55e,
      emissiveMap: texturas.placaSalida,
      emissiveIntensity: 0.85,
      roughness: 0.25,
    }),
  )
  cajaSalida.position.set(0, 1.72, 4.95)
  escena.add(cajaSalida)

  // 3 Estaciones de Extintor detalladas (cilindro + válvula + manguera + aro en piso)
  const matExtintor = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.28, metalness: 0.42 })
  const matBronce = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.3, metalness: 0.85 })
  const matManguera = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.85 })
  for (const [ex, ez] of [
    [-7.5, 3.85],
    [7.2, 3.85],
    [7.2, -3.95],
  ] as const) {
    const extGrupo = new THREE.Group()
    extGrupo.position.set(ex, 0, ez)
    const cuerpo = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.56, 16), matExtintor)
    cuerpo.position.y = 0.3
    cuerpo.castShadow = sombraActiva
    const cupula = new THREE.Mesh(new THREE.SphereGeometry(0.12, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), matExtintor)
    cupula.position.y = 0.58
    const valvula = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 0.1, 10), matBronce)
    valvula.position.y = 0.72
    const curva = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.04, 0.7, 0),
      new THREE.Vector3(0.17, 0.55, 0.04),
      new THREE.Vector3(0.16, 0.28, 0.05),
    ])
    const manguera = new THREE.Mesh(new THREE.TubeGeometry(curva, 10, 0.018, 6, false), matManguera)
    const aro = new THREE.Mesh(
      new THREE.RingGeometry(0.19, 0.24, 24),
      new THREE.MeshBasicMaterial({ color: 0xef4444, transparent: true, opacity: 0.65, side: THREE.DoubleSide }),
    )
    aro.rotation.x = -Math.PI / 2
    aro.position.y = 0.016
    extGrupo.add(cuerpo, cupula, valvula, manguera, aro)
    escena.add(extGrupo)
  }

  // Bahía de Primeros Auxilios: Camilla médica + Botiquín con cruz verde luminosa
  const camillaGrupo = new THREE.Group()
  camillaGrupo.position.set(-7.5, 0, -3.95)
  const matAluminio = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.28, metalness: 0.82 })
  const matColchon = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.55 })
  const matCruz = new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x22c55e, emissiveIntensity: 0.8 })
  for (const [lx, lz] of [
    [-0.5, -0.22],
    [0.5, -0.22],
    [-0.5, 0.22],
    [0.5, 0.22],
  ] as const) {
    const pata = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.36, 8), matAluminio)
    pata.position.set(lx, 0.18, lz)
    camillaGrupo.add(pata)
  }
  const colchon = new THREE.Mesh(crearFormaBiselada(1.22, 0.12, 0.58, 0.02), matColchon)
  colchon.position.y = 0.36
  colchon.castShadow = sombraActiva
  const botiquin = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.44, 0.16), matColchon)
  botiquin.position.set(0, 0.92, -0.45)
  const cruzH = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.07, 0.03), matCruz)
  cruzH.position.set(0, 0.92, -0.36)
  const cruzV = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.24, 0.03), matCruz)
  cruzV.position.set(0, 0.92, -0.36)
  camillaGrupo.add(colchon, botiquin, cruzH, cruzV)
  escena.add(camillaGrupo)

  // Bolardos de protección peatonal con InstancedMesh
  const bolardosCoords: ReadonlyArray<readonly [number, number]> = [
    [-6.6, 2.7],
    [-4.4, 2.7],
    [-2.2, 2.7],
    [0, 2.7],
    [2.2, 2.7],
    [4.4, 2.7],
    [6.6, 2.7],
  ]
  const geoBolardo = new THREE.CylinderGeometry(0.06, 0.07, 0.52, 12)
  const matBolardo = new THREE.MeshStandardMaterial({
    map: texturas.chevronSeguridad,
    roughness: 0.45,
    metalness: 0.35,
  })
  const bolardos = new THREE.InstancedMesh(geoBolardo, matBolardo, bolardosCoords.length)
  bolardos.castShadow = sombraActiva
  const dummy = new THREE.Object3D()
  bolardosCoords.forEach(([bx, bz], i) => {
    dummy.position.set(bx, 0.26, bz)
    dummy.updateMatrix()
    bolardos.setMatrixAt(i, dummy.matrix)
  })
  bolardos.instanceMatrix.needsUpdate = true
  bolardos.computeBoundingSphere()
  escena.add(bolardos)

  return {
    flechasEvacuacion,
    limpiarInstanced: () => {
      geoBolardo.dispose()
      matBolardo.dispose()
    },
  }
}
