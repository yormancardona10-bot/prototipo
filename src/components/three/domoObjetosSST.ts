import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import type { DomoTexturasPBR } from './domoTexturas'

export interface BibliotecaMaterialesDomo {
  titanioCepillado: THREE.MeshPhysicalMaterial
  aluminioOscuro: THREE.MeshPhysicalMaterial
  aleacionOrbital: THREE.MeshStandardMaterial
  cromoPulido: THREE.MeshPhysicalMaterial
  bronceMecanizado: THREE.MeshPhysicalMaterial
  cauchoMate: THREE.MeshStandardMaterial
  polimeroBlanco: THREE.MeshPhysicalMaterial
  lacaRoja: THREE.MeshPhysicalMaterial
  polimeroAmarillo: THREE.MeshPhysicalMaterial
  polimeroAmbar: THREE.MeshPhysicalMaterial
  acentoCian: THREE.MeshStandardMaterial
  acentoEsmeralda: THREE.MeshStandardMaterial
  acentoLima: THREE.MeshStandardMaterial
  lenteZafiro: THREE.MeshPhysicalMaterial
  cristalOptico: THREE.MeshPhysicalMaterial
}

export function crearMaterialesDomo(
  tex: DomoTexturasPBR,
  softwareGl: boolean,
): BibliotecaMaterialesDomo {
  const titanioCepillado = new THREE.MeshPhysicalMaterial({
    color: 0x94a3b8,
    normalMap: tex.titanioNormal,
    normalScale: new THREE.Vector2(0.22, 0.22),
    roughnessMap: tex.titanioRoughness,
    metalness: 0.82,
    roughness: 0.42,
    ...(softwareGl ? {} : { anisotropy: 0.45, clearcoat: 0.08, clearcoatRoughness: 0.32 }),
    envMapIntensity: 0.42,
  })

  const aluminioOscuro = new THREE.MeshPhysicalMaterial({
    color: 0x0d1713,
    normalMap: tex.titanioNormal,
    normalScale: new THREE.Vector2(0.2, 0.2),
    metalness: 0.72,
    roughness: 0.48,
    ...(softwareGl ? {} : { clearcoat: 0.06 }),
    envMapIntensity: 0.36,
  })

  const aleacionOrbital = new THREE.MeshStandardMaterial({
    color: 0x162e25,
    metalness: 0.78,
    roughness: 0.42,
    envMapIntensity: 0.38,
  })

  const cromoPulido = new THREE.MeshPhysicalMaterial({
    color: 0xcbd5e1,
    metalness: 0.88,
    roughness: 0.28,
    ...(softwareGl ? {} : { clearcoat: 0.14 }),
    envMapIntensity: 0.52,
  })

  const bronceMecanizado = new THREE.MeshPhysicalMaterial({
    color: 0xc28a2e,
    normalMap: tex.titanioNormal,
    normalScale: new THREE.Vector2(0.18, 0.18),
    metalness: 0.82,
    roughness: 0.38,
    ...(softwareGl ? {} : { anisotropy: 0.35 }),
    envMapIntensity: 0.45,
  })

  const cauchoMate = new THREE.MeshStandardMaterial({
    color: 0x181f1c,
    normalMap: tex.polimeroNormal,
    normalScale: new THREE.Vector2(0.42, 0.42),
    metalness: 0.04,
    roughness: 0.88,
  })

  const polimeroBlanco = new THREE.MeshPhysicalMaterial({
    color: 0xd1dbd7,
    normalMap: tex.polimeroNormal,
    normalScale: new THREE.Vector2(0.2, 0.2),
    metalness: 0.04,
    roughness: 0.48,
    ...(softwareGl ? {} : { clearcoat: 0.12, clearcoatRoughness: 0.35 }),
    envMapIntensity: 0.36,
  })

  const lacaRoja = new THREE.MeshPhysicalMaterial({
    color: 0xb91c1c,
    metalness: 0.12,
    roughness: 0.42,
    ...(softwareGl ? {} : { clearcoat: 0.18, clearcoatRoughness: 0.28 }),
    envMapIntensity: 0.42,
  })

  const polimeroAmarillo = new THREE.MeshPhysicalMaterial({
    color: 0xd9a916,
    normalMap: tex.polimeroNormal,
    normalScale: new THREE.Vector2(0.18, 0.18),
    metalness: 0.04,
    roughness: 0.44,
    ...(softwareGl ? {} : { clearcoat: 0.14, clearcoatRoughness: 0.3 }),
    envMapIntensity: 0.42,
  })

  const polimeroAmbar = new THREE.MeshPhysicalMaterial({
    color: 0xd96b18,
    normalMap: tex.polimeroNormal,
    normalScale: new THREE.Vector2(0.18, 0.18),
    metalness: 0.06,
    roughness: 0.44,
    ...(softwareGl ? {} : { clearcoat: 0.14, clearcoatRoughness: 0.3 }),
    envMapIntensity: 0.42,
  })

  const acentoCian = new THREE.MeshStandardMaterial({
    color: 0x2dd4bf,
    emissive: 0x0f766e,
    emissiveIntensity: 0.42,
    roughness: 0.32,
    metalness: 0.2,
  })

  const acentoEsmeralda = new THREE.MeshStandardMaterial({
    color: 0x22c55e,
    emissive: 0x15803d,
    emissiveIntensity: 0.4,
    roughness: 0.32,
    metalness: 0.18,
  })

  const acentoLima = new THREE.MeshStandardMaterial({
    color: 0x99d93a,
    emissive: 0x4d7c0f,
    emissiveIntensity: 0.4,
    roughness: 0.32,
    metalness: 0.18,
  })

  const lenteZafiro = new THREE.MeshPhysicalMaterial({
    color: 0x0b2e2a,
    metalness: 0.22,
    roughness: 0.14,
    ...(softwareGl
      ? {}
      : { clearcoat: 0.28, clearcoatRoughness: 0.12, iridescence: 0.35, iridescenceIOR: 1.35 }),
    envMapIntensity: 0.52,
  })

  const cristalOptico = new THREE.MeshPhysicalMaterial({
    color: 0xb7f3e4,
    roughness: 0.14,
    metalness: 0.02,
    transparent: true,
    opacity: 0.042,
    ...(softwareGl ? {} : { clearcoat: 0.14, clearcoatRoughness: 0.16 }),
    envMapIntensity: 0.2,
    side: THREE.FrontSide,
    depthWrite: false,
  })

  return {
    titanioCepillado,
    aluminioOscuro,
    aleacionOrbital,
    cromoPulido,
    bronceMecanizado,
    cauchoMate,
    polimeroBlanco,
    lacaRoja,
    polimeroAmarillo,
    polimeroAmbar,
    acentoCian,
    acentoEsmeralda,
    acentoLima,
    lenteZafiro,
    cristalOptico,
  }
}

function crearShapeRectRedondeado(ancho: number, alto: number, radio: number): THREE.Shape {
  const s = new THREE.Shape()
  const x = -ancho / 2
  const y = -alto / 2
  const r = Math.min(radio, ancho * 0.45, alto * 0.45)
  s.moveTo(x + r, y)
  s.lineTo(x + ancho - r, y)
  s.quadraticCurveTo(x + ancho, y, x + ancho, y + r)
  s.lineTo(x + ancho, y + alto - r)
  s.quadraticCurveTo(x + ancho, y + alto, x + ancho - r, y + alto)
  s.lineTo(x + r, y + alto)
  s.quadraticCurveTo(x, y + alto, x, y + alto - r)
  s.lineTo(x, y + r)
  s.quadraticCurveTo(x, y, x + r, y)
  return s
}

/**
 * Envuelve un objeto 3D con un aura volumétrica radial y un halo suave del color
 * propio del objeto (sin encandilar ni quemar sus texturas).
 */
export function agregarAuraObjeto(
  objeto: THREE.Object3D,
  colorHex: number,
  tex: DomoTexturasPBR,
  radio = 0.44,
  intensidad = 0.52,
  centroY = 0,
): THREE.Group {
  const auraGrupo = new THREE.Group()
  auraGrupo.position.y = centroY
  auraGrupo.name = 'auraObjeto'

  const col = new THREE.Color(colorHex)

  // Halo interior concentrado en el color del objeto
  const spriteIntMat = new THREE.SpriteMaterial({
    map: tex.bokehParticula,
    color: col,
    transparent: true,
    opacity: intensidad * 0.66,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  })
  const spriteInt = new THREE.Sprite(spriteIntMat)
  spriteInt.scale.setScalar(radio * 2.15)
  spriteInt.renderOrder = 2

  // Halo exterior difuso para aura cromática perceptible
  const spriteExtMat = new THREE.SpriteMaterial({
    map: tex.bokehParticula,
    color: col,
    transparent: true,
    opacity: intensidad * 0.34,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  })
  const spriteExt = new THREE.Sprite(spriteExtMat)
  spriteExt.scale.setScalar(radio * 3.35)
  spriteExt.renderOrder = 1

  // Esfera envolvente de aura suave que se desvanece a 0 hacia los bordes (sin contorno duro)
  const envolventeMat = new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: col },
      uOpacity: { value: intensidad * 0.44 },
    },
    vertexShader: `
      varying vec3 vNormalView;
      varying vec3 vViewDir;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vViewDir = normalize(-mv.xyz);
        vNormalView = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      varying vec3 vNormalView;
      varying vec3 vViewDir;
      uniform vec3 uColor;
      uniform float uOpacity;
      void main() {
        float ndv = max(dot(normalize(vNormalView), normalize(vViewDir)), 0.0);
        float glow = pow(ndv, 2.35) * (1.0 - smoothstep(0.75, 1.0, ndv) * 0.25);
        gl_FragColor = vec4(uColor, glow * uOpacity);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  })
  const envolvente = new THREE.Mesh(new THREE.SphereGeometry(radio * 1.18, 22, 18), envolventeMat)
  envolvente.renderOrder = 2

  auraGrupo.add(spriteExt, spriteInt, envolvente)
  objeto.add(auraGrupo)
  return auraGrupo
}

/**
 * Construye los 6 objetos industriales SST multi-parte con alto realismo PBR
 * y aura cromática individual acorde al color de cada elemento.
 */
export function construirObjetosSSTRealistas(
  mats: BibliotecaMaterialesDomo,
  tex: DomoTexturasPBR,
): THREE.Group[] {
  // 1) CASCO DE SEGURIDAD INDUSTRIAL EN 8 PARTES
  const casco = new THREE.Group()
  const calota = new THREE.Mesh(
    new THREE.SphereGeometry(0.24, 32, 22, 0, Math.PI * 2, 0, Math.PI * 0.54),
    mats.polimeroAmarillo,
  )
  calota.scale.set(0.94, 0.92, 1.08)
  calota.position.y = -0.02

  const alaReborde = new THREE.Mesh(new THREE.TorusGeometry(0.236, 0.018, 12, 36), mats.polimeroAmarillo)
  alaReborde.rotation.x = Math.PI / 2
  alaReborde.scale.set(0.95, 1.09, 1)
  alaReborde.position.y = -0.02

  // Visera frontal biselada
  const shapeVisera = new THREE.Shape()
  shapeVisera.moveTo(-0.15, 0)
  shapeVisera.quadraticCurveTo(0, 0.14, 0.15, 0)
  shapeVisera.quadraticCurveTo(0, 0.04, -0.15, 0)
  const geoVisera = new THREE.ExtrudeGeometry(shapeVisera, {
    depth: 0.018,
    bevelEnabled: true,
    bevelSize: 0.008,
    bevelThickness: 0.008,
    bevelSegments: 2,
  })
  geoVisera.rotateX(Math.PI / 2 + 0.16)
  const visera = new THREE.Mesh(geoVisera, mats.polimeroAmarillo)
  visera.position.set(0, -0.018, 0.225)

  // Cresta dorsal aerodinámica + tiras reflectivas microprismáticas
  const shapeCresta = new THREE.Shape()
  shapeCresta.moveTo(-0.028, 0)
  shapeCresta.lineTo(0.028, 0)
  shapeCresta.lineTo(0.018, 0.048)
  shapeCresta.lineTo(-0.018, 0.048)
  shapeCresta.closePath()
  const geoCresta = new THREE.ExtrudeGeometry(shapeCresta, {
    depth: 0.34,
    bevelEnabled: true,
    bevelSize: 0.008,
    bevelThickness: 0.008,
    bevelSegments: 2,
  })
  geoCresta.translate(0, 0, -0.17)
  const cresta = new THREE.Mesh(geoCresta, mats.polimeroAmarillo)
  cresta.position.set(0, 0.175, 0.01)

  const bandaRefl = new THREE.Mesh(new THREE.TorusGeometry(0.229, 0.01, 10, 36), mats.acentoLima)
  bandaRefl.rotation.x = Math.PI / 2
  bandaRefl.scale.set(0.95, 1.09, 1)
  bandaRefl.position.y = 0.012

  const arnesInterior = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.19, 0.05, 24, 1, true), mats.cauchoMate)
  arnesInterior.scale.set(0.94, 1, 1.06)
  arnesInterior.position.y = -0.045

  for (const sx of [-1, 1]) {
    const remache = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.02, 12), mats.cromoPulido)
    remache.rotation.z = Math.PI / 2
    remache.position.set(sx * 0.224, -0.015, 0.02)
    casco.add(remache)
  }
  casco.add(calota, alaReborde, visera, cresta, bandaRefl, arnesInterior)

  // 2) CANDADO DE BLOQUEO LOTO EN 8 PARTES
  const candado = new THREE.Group()
  const geoCuerpoCandado = new THREE.ExtrudeGeometry(crearShapeRectRedondeado(0.34, 0.3, 0.055), {
    depth: 0.13,
    bevelEnabled: true,
    bevelSize: 0.016,
    bevelThickness: 0.016,
    bevelSegments: 3,
  })
  geoCuerpoCandado.translate(0, 0, -0.065)
  const cuerpoCandado = new THREE.Mesh(geoCuerpoCandado, mats.lacaRoja)

  // Agarres laterales de elastómero negro antideslizante
  for (const sx of [-1, 1]) {
    const grip = new THREE.Mesh(new RoundedBoxGeometry(0.032, 0.22, 0.145, 2, 0.008), mats.cauchoMate)
    grip.position.set(sx * 0.174, 0, 0)
    candado.add(grip)
  }

  // Arco metálico en U cromado con TubeGeometry + collarines
  const rutaArco = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.095, 0.15, 0),
    new THREE.Vector3(-0.095, 0.27, 0),
    new THREE.Vector3(-0.055, 0.345, 0),
    new THREE.Vector3(0, 0.365, 0),
    new THREE.Vector3(0.055, 0.345, 0),
    new THREE.Vector3(0.095, 0.27, 0),
    new THREE.Vector3(0.095, 0.15, 0),
  ])
  const arco = new THREE.Mesh(new THREE.TubeGeometry(rutaArco, 32, 0.028, 16, false), mats.cromoPulido)

  for (const sx of [-1, 1]) {
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.042, 0.028, 16), mats.titanioCepillado)
    collar.position.set(sx * 0.095, 0.172, 0)
    candado.add(collar)
  }

  const tamborBronce = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.172, 20), mats.bronceMecanizado)
  tamborBronce.rotation.x = Math.PI / 2
  tamborBronce.position.y = 0.015

  const ranuraLlave = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.044, 0.178), mats.cauchoMate)
  ranuraLlave.position.y = 0.015

  const bandaLoto = new THREE.Mesh(new RoundedBoxGeometry(0.24, 0.05, 0.168, 2, 0.006), mats.acentoCian)
  bandaLoto.position.y = -0.092

  candado.add(cuerpoCandado, arco, tamborBronce, ranuraLlave, bandaLoto)

  // 3) EXTINTOR INDUSTRIAL PRESURIZADO EN 10 PARTES
  const extintor = new THREE.Group()
  const perfilCilindro: THREE.Vector2[] = [
    new THREE.Vector2(0, -0.22),
    new THREE.Vector2(0.115, -0.22),
    new THREE.Vector2(0.128, -0.19),
    new THREE.Vector2(0.128, 0.12),
    new THREE.Vector2(0.116, 0.18),
    new THREE.Vector2(0.075, 0.225),
    new THREE.Vector2(0.04, 0.24),
    new THREE.Vector2(0, 0.24),
  ]
  const cuerpoExt = new THREE.Mesh(new THREE.LatheGeometry(perfilCilindro, 32), mats.lacaRoja)

  const botaBase = new THREE.Mesh(new THREE.CylinderGeometry(0.132, 0.138, 0.055, 28), mats.cauchoMate)
  botaBase.position.y = -0.205

  const matEtiqueta = new THREE.MeshStandardMaterial({
    map: tex.etiquetaExtintor,
    roughness: 0.38,
    metalness: 0.08,
  })
  const etiquetaExt = new THREE.Mesh(
    new THREE.CylinderGeometry(0.1305, 0.1305, 0.14, 28, 1, true, -Math.PI * 0.42, Math.PI * 0.84),
    matEtiqueta,
  )
  etiquetaExt.position.y = -0.02

  const bloqueValvula = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.044, 0.075, 20), mats.bronceMecanizado)
  bloqueValvula.position.y = 0.275

  const palancaSup = new THREE.Mesh(new RoundedBoxGeometry(0.15, 0.018, 0.028, 2, 0.004), mats.cromoPulido)
  palancaSup.position.set(-0.045, 0.335, 0)
  palancaSup.rotation.z = 0.22

  const palancaInf = new THREE.Mesh(new RoundedBoxGeometry(0.14, 0.018, 0.028, 2, 0.004), mats.cromoPulido)
  palancaInf.position.set(-0.045, 0.295, 0)

  const aroManometro = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.02, 20), mats.bronceMecanizado)
  aroManometro.rotation.x = Math.PI / 2
  aroManometro.position.set(0, 0.275, 0.042)

  const dialManometro = new THREE.Mesh(
    new THREE.CircleGeometry(0.026, 20),
    new THREE.MeshBasicMaterial({ map: tex.manometroAlbedo }),
  )
  dialManometro.position.set(0, 0.275, 0.053)

  const pasadorSeg = new THREE.Mesh(new THREE.TorusGeometry(0.024, 0.005, 8, 20), mats.cromoPulido)
  pasadorSeg.position.set(0.032, 0.312, 0.025)

  const rutaManguera = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.04, 0.275, 0),
    new THREE.Vector3(0.135, 0.24, 0.02),
    new THREE.Vector3(0.17, 0.08, 0.04),
    new THREE.Vector3(0.155, -0.09, 0.03),
  ])
  const manguera = new THREE.Mesh(new THREE.TubeGeometry(rutaManguera, 24, 0.015, 10, false), mats.cauchoMate)
  const boquilla = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.032, 0.085, 16), mats.cauchoMate)
  boquilla.position.set(0.15, -0.13, 0.028)
  boquilla.rotation.z = -0.14

  extintor.add(
    cuerpoExt,
    botaBase,
    etiquetaExt,
    bloqueValvula,
    palancaSup,
    palancaInf,
    aroManometro,
    dialManometro,
    pasadorSeg,
    manguera,
    boquilla,
  )

  // 4) BOTIQUÍN DE PRIMEROS AUXILIOS EN 8 PARTES
  const botiquin = new THREE.Group()
  const cajaBot = new THREE.Mesh(new RoundedBoxGeometry(0.42, 0.32, 0.16, 4, 0.026), mats.polimeroBlanco)
  const juntaBot = new THREE.Mesh(new RoundedBoxGeometry(0.428, 0.328, 0.022, 3, 0.01), mats.titanioCepillado)

  const asaCurva = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.08, 0.16, 0),
    new THREE.Vector3(-0.06, 0.225, 0),
    new THREE.Vector3(0.06, 0.225, 0),
    new THREE.Vector3(0.08, 0.16, 0),
  ])
  const asaBot = new THREE.Mesh(new THREE.TubeGeometry(asaCurva, 20, 0.016, 12, false), mats.cauchoMate)

  for (const sx of [-1, 1]) {
    const broche = new THREE.Mesh(new RoundedBoxGeometry(0.048, 0.038, 0.172, 2, 0.008), mats.aluminioOscuro)
    broche.position.set(sx * 0.125, 0.156, 0)
    botiquin.add(broche)
  }

  // Medallón frontal con cruz médica esmeralda luminosa y aro cromado
  const aroCruz = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.1, 0.022, 28), mats.cromoPulido)
  aroCruz.rotation.x = Math.PI / 2
  aroCruz.position.z = 0.082

  const cruzH = new THREE.Mesh(new RoundedBoxGeometry(0.135, 0.046, 0.026, 2, 0.008), mats.acentoEsmeralda)
  cruzH.position.z = 0.088
  const cruzV = new THREE.Mesh(new RoundedBoxGeometry(0.046, 0.135, 0.026, 2, 0.008), mats.acentoEsmeralda)
  cruzV.position.z = 0.088

  botiquin.add(cajaBot, juntaBot, asaBot, aroCruz, cruzH, cruzV)

  // 5) SEÑAL TRIANGULAR DE PREVENCIÓN GTC-45 CON BALIZA EN 7 PARTES
  const senalTri = new THREE.Group()
  const triExt = new THREE.Shape()
  triExt.moveTo(0, 0.25)
  triExt.quadraticCurveTo(0.028, 0.25, 0.042, 0.224)
  triExt.lineTo(0.245, -0.145)
  triExt.quadraticCurveTo(0.258, -0.175, 0.225, -0.185)
  triExt.lineTo(-0.225, -0.185)
  triExt.quadraticCurveTo(-0.258, -0.175, -0.245, -0.145)
  triExt.lineTo(-0.042, 0.224)
  triExt.quadraticCurveTo(-0.028, 0.25, 0, 0.25)

  const geoTri = new THREE.ExtrudeGeometry(triExt, {
    depth: 0.045,
    bevelEnabled: true,
    bevelSize: 0.015,
    bevelThickness: 0.015,
    bevelSegments: 3,
  })
  geoTri.translate(0, 0, -0.0225)
  const marcoTri = new THREE.Mesh(geoTri, mats.polimeroAmbar)

  const placaCentro = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.26, 3), mats.aluminioOscuro)
  placaCentro.rotation.x = Math.PI / 2
  placaCentro.scale.set(1, 0.14, 1)
  placaCentro.position.set(0, -0.03, 0)

  const barraAdm = new THREE.Mesh(new RoundedBoxGeometry(0.042, 0.13, 0.086, 2, 0.01), mats.acentoLima)
  barraAdm.position.y = 0.02
  const puntoAdm = new THREE.Mesh(new THREE.SphereGeometry(0.024, 16, 14), mats.acentoLima)
  puntoAdm.scale.set(1, 1, 1.55)
  puntoAdm.position.y = -0.09

  const baseTri = new THREE.Mesh(new RoundedBoxGeometry(0.32, 0.036, 0.12, 2, 0.01), mats.titanioCepillado)
  baseTri.position.y = -0.205

  const domoBaliza = new THREE.Mesh(new THREE.SphereGeometry(0.038, 16, 12), mats.acentoCian)
  domoBaliza.position.y = 0.27

  senalTri.add(marcoTri, placaCentro, barraAdm, puntoAdm, baseTri, domoBaliza)

  // 6) CÁMARA DE INSPECCIÓN INDUSTRIAL EN 9 PARTES
  const camaraSST = new THREE.Group()
  const cuerpoCamMat = new THREE.MeshPhysicalMaterial({
    color: 0x3b4958,
    normalMap: tex.polimeroNormal,
    normalScale: new THREE.Vector2(0.24, 0.24),
    metalness: 0.56,
    roughness: 0.46,
    envMapIntensity: 0.45,
  })
  const cuerpoCam = new THREE.Mesh(new RoundedBoxGeometry(0.42, 0.26, 0.16, 4, 0.025), cuerpoCamMat)
  const placaSupCam = new THREE.Mesh(new RoundedBoxGeometry(0.39, 0.042, 0.14, 3, 0.012), mats.titanioCepillado)
  placaSupCam.position.y = 0.12

  const gripCam = new THREE.Mesh(new RoundedBoxGeometry(0.09, 0.24, 0.18, 3, 0.022), mats.cauchoMate)
  gripCam.position.set(-0.165, -0.005, 0.018)

  const visorCam = new THREE.Mesh(new RoundedBoxGeometry(0.14, 0.055, 0.12, 2, 0.01), mats.titanioCepillado)
  visorCam.position.set(0.02, 0.16, -0.005)

  const disparador = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.024, 0.02, 16), mats.cromoPulido)
  disparador.position.set(-0.15, 0.15, 0.025)

  // Barril óptico torneado en LatheGeometry con anillo moleteado y lente recubierta
  const perfilBarril: THREE.Vector2[] = [
    new THREE.Vector2(0.095, 0),
    new THREE.Vector2(0.122, 0),
    new THREE.Vector2(0.122, 0.045),
    new THREE.Vector2(0.112, 0.052),
    new THREE.Vector2(0.112, 0.105),
    new THREE.Vector2(0.102, 0.125),
    new THREE.Vector2(0.082, 0.125),
    new THREE.Vector2(0.082, 0.09),
  ]
  const barrilGeo = new THREE.LatheGeometry(perfilBarril, 32)
  barrilGeo.rotateX(Math.PI / 2)
  const barril = new THREE.Mesh(barrilGeo, mats.titanioCepillado)
  barril.position.set(0.03, -0.01, 0.08)

  const anilloEnfoque = new THREE.Mesh(new THREE.CylinderGeometry(0.117, 0.117, 0.036, 28, 1, true), mats.cauchoMate)
  anilloEnfoque.rotation.x = Math.PI / 2
  anilloEnfoque.position.set(0.03, -0.01, 0.155)

  const aroOpticoCam = new THREE.Mesh(new THREE.TorusGeometry(0.104, 0.008, 10, 28), mats.acentoCian)
  aroOpticoCam.position.set(0.03, -0.01, 0.2)

  const lenteZafiro = new THREE.Mesh(new THREE.SphereGeometry(0.082, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.42), mats.lenteZafiro)
  lenteZafiro.rotation.x = Math.PI / 2
  lenteZafiro.scale.set(1, 0.45, 1)
  lenteZafiro.position.set(0.03, -0.01, 0.17)

  const ledRec = new THREE.Mesh(new THREE.SphereGeometry(0.018, 12, 10), mats.acentoLima)
  ledRec.position.set(0.165, 0.085, 0.082)

  camaraSST.add(cuerpoCam, placaSupCam, gripCam, visorCam, disparador, barril, anilloEnfoque, aroOpticoCam, lenteZafiro, ledRec)

  const coloresAura = [0xfacc15, 0xef4444, 0xdc2626, 0x22c55e, 0xf97316, 0x2dd4bf]
  const lista = [casco, candado, extintor, botiquin, senalTri, camaraSST]
  for (let i = 0; i < lista.length; i++) {
    const g = lista[i]
    g.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) {
        o.castShadow = true
        o.receiveShadow = true
      }
    })
    agregarAuraObjeto(g, coloresAura[i], tex, 0.46, 0.62, 0.04)
  }
  return lista
}
