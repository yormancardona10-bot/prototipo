# Escenario 3D de Contención y Piso Tecnológico (SISGESST)

## Resumen de Elementos Integrados

La visualización volumétrica integra tres componentes clave renderizados de forma procedural:

1. **Semiesfera volumétrica de alta precisión:** Malla geodésica roja con núcleos internos de exposición iluminados y reflejo directo sobre la superficie.
2. **Piso tecnológico táctico:** Plataforma modular con retícula cibernética esmeralda/cian (`#22C55E` / `#2DD4BF`), trazados de circuito y anillos concéntricos de medición para el radio de afectación (`24 m`).
3. **Barrera invisible de contención:** Perímetro translúcido tipo *forcefield* con transparencia central total, refracción hexagonal sutil y borde *Fresnel* luminoso donde hace contacto con el piso.

---

## Implementación Procedural en Three.js (Vue 3)

Para replicar el piso tecnológico y la barrera invisible dentro de una escena de Three.js sin cargar texturas o modelos externos, utiliza los siguientes módulos en TypeScript:

```typescript
import * as THREE from 'three'

// 1. Piso tecnológico con retícula y plano reflectante oscuro
export function crearPisoTecnologico(): THREE.Group {
  const grupo = new THREE.Group()

  const baseGeo = new THREE.PlaneGeometry(18, 18)
  const baseMat = new THREE.MeshStandardMaterial({
    color: 0x030b07,
    roughness: 0.25,
    metalness: 0.85
  })
  const base = new THREE.Mesh(baseGeo, baseMat)
  base.rotation.x = -Math.PI / 2
  grupo.add(base)

  const grid = new THREE.GridHelper(18, 36, 0x2dd4bf, 0x10b981)
  const gridMat = grid.material as THREE.Material
  gridMat.transparent = true
  gridMat.opacity = 0.22
  grid.position.y = 0.005
  grupo.add(grid)

  return grupo
}

// 2. Barrera invisible con shader Fresnel (transparente al frente, luminosa en bordes y base)
export function crearBarreraInvisible(
  ancho = 8.5,
  alto = 3.2,
  profundo = 8.5
): THREE.Mesh {
  const geo = new THREE.BoxGeometry(ancho, alto, profundo)
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: new THREE.Color(0x2dd4bf) }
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
      void main() {
        // Invisible de frente, visible solo en ángulos rasantes (Fresnel) y línea del piso
        float fresnel = pow(1.0 - abs(dot(vNormalW, vViewDir)), 3.2);
        float lineaBase = smoothstep(0.08, 0.0, vUv.y) * 0.85;
        float pulso = 0.85 + 0.15 * sin(uTime * 2.5 + vUv.y * 12.0);
        float alpha = clamp((fresnel * 0.45 + lineaBase) * pulso, 0.0, 0.75);
        gl_FragColor = vec4(uColor, alpha);
      }
    `
  })

  const barrera = new THREE.Mesh(geo, mat)
  barrera.position.y = alto / 2
  return barrera
}
```

---

## Notas de Animación y Limpieza GPU

* **Animación en el loop (`requestAnimationFrame`):** Actualiza `mat.uniforms.uTime.value = clock.getElapsedTime()` en cada fotograma para mantener el pulso luminoso de la base de la barrera.
* **Liberación de memoria (`onBeforeUnmount`):** Recorre los objetos del grupo y ejecuta `.geometry.dispose()` y `.material.dispose()` al desmontar el componente Vue.