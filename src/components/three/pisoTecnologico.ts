import * as THREE from 'three'

export interface OpcionesPisoTecnologico {
  ancho?: number
  profundo?: number
  pasoCelda?: number
  radiosMedicion?: readonly number[]
}

export interface OpcionesBarreraInvisible {
  ancho?: number
  alto?: number
  profundo?: number
  color?: number
}

/**
 * Plataforma modular procedural con superficie oscura reflectante, retícula cian/esmeralda,
 * trazados tipo circuito y anillos concéntricos de medición táctica.
 */
export function crearPisoTecnologico(opciones: OpcionesPisoTecnologico = {}): THREE.Group {
  const ancho = opciones.ancho ?? 18
  const profundo = opciones.profundo ?? 18
  const paso = opciones.pasoCelda ?? 0.75
  const radios = opciones.radiosMedicion ?? [2.4, 4.4, 6.4]

  const grupo = new THREE.Group()

  // 1. Base metálica oscura semirreflectante
  const baseGeo = new THREE.PlaneGeometry(ancho, profundo)
  const baseMat = new THREE.MeshStandardMaterial({
    color: 0x030b07,
    roughness: 0.25,
    metalness: 0.85,
    transparent: true,
    opacity: 0.88,
  })
  const base = new THREE.Mesh(baseGeo, baseMat)
  base.rotation.x = -Math.PI / 2
  base.position.y = -0.015
  grupo.add(base)

  // 2. Retícula cibernética exacta al perímetro del piso
  const mitadX = ancho * 0.5
  const mitadZ = profundo * 0.5
  const verticesRet: number[] = []
  const verticesAcento: number[] = []

  const cols = Math.max(4, Math.round(ancho / paso))
  for (let i = 0; i <= cols; i++) {
    const x = -mitadX + (ancho * i) / cols
    const destino = i % 4 === 0 ? verticesAcento : verticesRet
    destino.push(x, 0.004, -mitadZ, x, 0.004, mitadZ)
  }

  const filas = Math.max(4, Math.round(profundo / paso))
  for (let j = 0; j <= filas; j++) {
    const z = -mitadZ + (profundo * j) / filas
    const destino = j % 4 === 0 ? verticesAcento : verticesRet
    destino.push(-mitadX, 0.004, z, mitadX, 0.004, z)
  }

  const retGeo = new THREE.BufferGeometry()
  retGeo.setAttribute('position', new THREE.Float32BufferAttribute(verticesRet, 3))
  const retMat = new THREE.LineBasicMaterial({
    color: 0x10b981,
    transparent: true,
    opacity: 0.22,
    depthWrite: false,
  })
  grupo.add(new THREE.LineSegments(retGeo, retMat))

  const acentoGeo = new THREE.BufferGeometry()
  acentoGeo.setAttribute('position', new THREE.Float32BufferAttribute(verticesAcento, 3))
  const acentoMat = new THREE.LineBasicMaterial({
    color: 0x2dd4bf,
    transparent: true,
    opacity: 0.34,
    depthWrite: false,
  })
  grupo.add(new THREE.LineSegments(acentoGeo, acentoMat))

  // 3. Marco perimetral luminoso
  const marcoGeo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(-mitadX, 0.008, -mitadZ),
    new THREE.Vector3(mitadX, 0.008, -mitadZ),
    new THREE.Vector3(mitadX, 0.008, mitadZ),
    new THREE.Vector3(-mitadX, 0.008, mitadZ),
  ])
  const marcoMat = new THREE.LineBasicMaterial({
    color: 0x2dd4bf,
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
  })
  grupo.add(new THREE.LineLoop(marcoGeo, marcoMat))

  // 4. Trazados de circuito táctico sobre el suelo
  const trazos: number[] = [
    -mitadX * 0.78, 0.009, -mitadZ * 0.62, -mitadX * 0.42, 0.009, -mitadZ * 0.62,
    -mitadX * 0.42, 0.009, -mitadZ * 0.62, -mitadX * 0.25, 0.009, -mitadZ * 0.32,
    mitadX * 0.78, 0.009, mitadZ * 0.62, mitadX * 0.42, 0.009, mitadZ * 0.62,
    mitadX * 0.42, 0.009, mitadZ * 0.62, mitadX * 0.25, 0.009, mitadZ * 0.32,
    -mitadX * 0.72, 0.009, mitadZ * 0.52, -mitadX * 0.35, 0.009, mitadZ * 0.52,
    mitadX * 0.72, 0.009, -mitadZ * 0.52, mitadX * 0.35, 0.009, -mitadZ * 0.52,
  ]
  const trazosGeo = new THREE.BufferGeometry()
  trazosGeo.setAttribute('position', new THREE.Float32BufferAttribute(trazos, 3))
  const trazosMat = new THREE.LineBasicMaterial({
    color: 0x22c55e,
    transparent: true,
    opacity: 0.38,
    depthWrite: false,
  })
  grupo.add(new THREE.LineSegments(trazosGeo, trazosMat))

  // 5. Anillos concéntricos de medición
  radios.forEach((radio, indice) => {
    if (radio <= 0.1 || radio > Math.min(mitadX, mitadZ) * 0.96) return
    const anillo = new THREE.Mesh(
      new THREE.RingGeometry(Math.max(0.05, radio - 0.03), radio, 64),
      new THREE.MeshBasicMaterial({
        color: indice % 2 === 0 ? 0x2dd4bf : 0x22c55e,
        transparent: true,
        opacity: 0.26,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    )
    anillo.rotation.x = -Math.PI / 2
    anillo.position.y = 0.011
    grupo.add(anillo)
  })

  return grupo
}

/**
 * Barrera invisible perimetral tipo forcefield con shader Fresnel:
 * transparencia total de frente, refracción hexagonal sutil en ángulos rasantes
 * y línea luminosa en contacto con el piso tecnológico.
 */
export function crearBarreraInvisible(opciones: OpcionesBarreraInvisible = {}): {
  malla: THREE.Mesh<THREE.BoxGeometry, THREE.ShaderMaterial>
  material: THREE.ShaderMaterial
} {
  const ancho = opciones.ancho ?? 8.5
  const alto = opciones.alto ?? 3.2
  const profundo = opciones.profundo ?? 8.5
  const color = opciones.color ?? 0x2dd4bf

  const geo = new THREE.BoxGeometry(ancho, alto, profundo)
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: new THREE.Color(color) },
    },
    vertexShader: `
      varying vec3 vNormalW;
      varying vec3 vViewDir;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vNormalW = normalize(mat3(modelMatrix) * normal);
        vViewDir = normalize(cameraPosition - worldPos.xyz);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uColor;
      varying vec3 vNormalW;
      varying vec3 vViewDir;
      varying vec2 vUv;

      float patronHex(vec2 p) {
        vec2 q = vec2(p.x * 2.0 * 1.1547, p.y + p.x * 0.57735);
        vec2 pi = floor(q);
        vec2 pf = q - pi;
        float v = mod(pi.x + pi.y, 3.0);
        float ca = step(1.0, v);
        float cb = step(2.0, v);
        vec2 ma = step(pf.xy, pf.yx);
        float e = dot(ma, 1.0 - pf.yx + ca * (pf.x + pf.y - 1.0) + cb * (pf.yx - 2.0 * pf.xy));
        return smoothstep(0.08, 0.22, e);
      }

      void main() {
        // Invisible de frente, visible solo en ángulos rasantes (Fresnel) y línea de contacto con el piso
        float fresnel = pow(1.0 - abs(dot(vNormalW, vViewDir)), 3.0);
        float lineaBase = smoothstep(0.09, 0.0, vUv.y) * 0.88;
        float bordeSup = smoothstep(0.94, 1.0, vUv.y) * 0.22;
        float hex = 1.0 - patronHex(vUv * vec2(18.0, 9.0) + vec2(0.0, uTime * 0.12));
        float pulso = 0.86 + 0.14 * sin(uTime * 2.5 + vUv.y * 12.0);
        float alpha = clamp((fresnel * (0.38 + hex * 0.18) + lineaBase + bordeSup) * pulso, 0.0, 0.78);
        if (alpha < 0.01) discard;
        gl_FragColor = vec4(uColor, alpha);
      }
    `,
  })

  const malla = new THREE.Mesh(geo, mat)
  malla.position.y = alto * 0.5
  return { malla, material: mat }
}
