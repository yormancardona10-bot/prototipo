# Inventario Integral de Desarrollo, Stack Técnico, Skills y Arquitectura SDD — SISGESST

Este documento centraliza todas las tecnologías, frameworks, librerías, motores gráficos 3D, APIs nativas del navegador, metodologías **SDD (Spec-Driven Development)**, *skills* de ingeniería y herramientas de calidad que conforman el software **SISGESST — Centro de Mando Táctico SST**.

---

## 1. Arquitectura General y Reglas del Sistema

- **Modelo operativo:** Aplicación **100 % frontend y 100 % offline** (cero backend, cero peticiones HTTP externas, cero WebSockets externos).
- **Idioma único:** Español (interfaz, normativa, mensajes, bitácoras y documentación).
- **Patrón de estado:** Flujo unidireccional centralizado en **Pinia** con persistencia versionada en `localStorage` (`sisgesst.estado.v1`, `sisgesst.rol.v1`) y respaldo en memoria ante bloqueos de almacenamiento.
- **Restauración determinística:** Acción **«Restaurar datos demo»** que restablece la semilla tipada (`src/data/mockSisgesst.ts`), simulaciones 3D y pines de inspección ARL.
- **Dominio normativo implementado:**
  - **Resolución 0312 de 2019 (Colombia):** 21 estándares mínimos, ponderación oficial **PHVA** (`Planear 25 %`, `Hacer 60 %`, `Verificar 5 %`, `Actuar 10 %`) y semáforo normativo (`< 60 %` Crítico, `60 %–85 %` Moderadamente aceptable, `> 85 %` Aceptable).
  - **GTC-45:** Cálculo en vivo `NP = ND × NE` y `NR = NP × NC`, clasificación de niveles `I–IV` y jerarquía de controles (*Eliminación*, *Sustitución*, *Control de ingeniería*, *Controles administrativos*, *EPP*).

```text
src/
├── assets/css/        # Sistema visual Tailwind v4 (@theme OKLCH, pods, tablas, impresión)
├── components/
│   ├── dashboard/     # Telemetría Bento (BentoTelemetriaSst.vue)
│   ├── hero/          # Escena 3D de impacto y simulación What-If (HeroTresD.vue)
│   ├── landing/       # Monitor interactivo Guardián SST
│   ├── layout/        # AppShell, Sidebar, BarraTactica, CommandPalette, Modal QR, Drawer SDD
│   ├── three/         # Domo cristalino, escultura líquida, piso tecnológico y texturas PBR
│   └── ui/            # Primitivas accesibles, CursorNeon, WarpCarousel, RadarPhva, HyperText
├── composables/       # Carga interactiva, spotlight GPU, sonido, voz, tour ARL y transiciones
├── config/            # Configuración de compilación móvil y enlaces QR (mobileRelease.ts)
├── data/              # Tipos, semilla demo, persistencia versionada y catálogos maestros
├── features/          # Matriz GTC-45, autoevaluación 0312, gráficas SST y simulador 3D de peligro
├── lib/               # Normativa, cálculos, consultas, hover scramble, permisos y síntesis de audio
├── router/            # Hash routing (/ y /app/*), guardas por rol y transiciones de carga
├── stores/            # Store Pinia y guardado de emergencia
└── views/             # Vistas por ruta y suite de pruebas unitarias/componentes
```

---

## 2. Frameworks y Núcleo de Ejecución

| Tecnología | Versión | Rol en SISGESST |
|---|---|---|
| **Vue 3** | `^3.5.46` | Framework SPA reactivo con `<script setup lang="ts">` y Composition API. |
| **TypeScript** | `^6.0.3` | Tipado estático estricto (`strict: true`, `noUnusedLocals`, `noUnusedParameters`). |
| **Vite** | `^8.4.1` | Empaquetador y servidor de desarrollo ESM con división de chunks (`three`, `vue-vendor`, `ui-vendor`). |
| **@vitejs/plugin-vue** | `^6.1.1` | Compilación de Single File Components (`.vue`). |
| **Vue Router** | `^4.6.5` | Enrutamiento con `createWebHashHistory` compatible con despliegue estático, títulos dinámicos y guardas por rol. |
| **Pinia** | `^3.0.4` | Gestión centralizada de estado operativo, rol activo, simulaciones 3D y diagnósticos de almacenamiento. |

---

## 3. Librerías de Interfaz, Datos y Utilidades (Producción)

| Librería | Versión | Uso concreto |
|---|---|---|
| **Tailwind CSS** | `^4.3.5` | Sistema de diseño CSS-first con tokens `oklch` en `src/assets/css/main.css`. |
| **@tailwindcss/vite** | `^4.3.5` | Integración nativa de Tailwind CSS v4 en el pipeline de Vite. |
| **Reka UI** | `^2.12.0` | Primitivas accesibles para modales (`ModalDescargaApk`), paleta de comandos y cajón de **Arquitectura SDD** (`DialogRoot` / `DialogPortal`). |
| **@tanstack/vue-table** | `^9.3.1` | Tablas de alta densidad ordenables y filtrables en GTC-45 y Resolución 0312. |
| **@lucide/vue** | `^1.86.0` | Iconografía vectorial consistente de seguridad industrial, telemetría y navegación. |
| **motion-v** | `^2.13.0` | Coreografías y transiciones fluidas declarativas en componentes de interfaz. |
| **@vueuse/core** | `^15.1.0` | Utilidades reactivas y observadores (`useIntersectionObserver`) en escenas 3D. |
| **vue-sonner** | `^2.0.9` | Notificaciones tácticas accesibles (`Toaster`) en acciones de guardado, copia y restauración. |
| **qrcode** | `^1.5.4` | Generación 100 % offline de códigos QR en PNG (`toDataURL`) para descarga de la app móvil Android (`prototipo-app`) y descarga local en archivo. |
| **@types/qrcode** | `^1.5.6` | Definiciones TypeScript para `qrcode`. |
| **clsx** + **tailwind-merge** | `^2.1.1` / `^3.7.3` | Composición limpia y resolución sin colisiones de clases Tailwind (`src/lib/cn.ts`). |

---

## 4. Motores 3D, Shaders y Visualización Gráfica (100 % Procedural / Offline)

1. **Three.js (`^0.187.0` + `@types/three`) — Escenas 3D nativas sin wrappers externos:**
   - **`LiquidSculptureHero3D.vue`:** Escultura fluida en `TorusKnotGeometry` con desplazamiento armónico en vértices vía `onBeforeCompile`, material físico iridiscente (`MeshPhysicalMaterial`), entorno de estudio `PMREMGenerator` + `RoomEnvironment`, campo de partículas bokeh reactivo al puntero y pausa automática cuando el visor no está visible.
   - **`SupernovaOrbitalHero.vue` + `domoTexturas.ts` + `domoObjetosSST.ts`:** Domo cristalino industrial con chasis mecanizado (`LatheGeometry`), 24 pernos y SMD instanciados (`InstancedMesh`), pantalla OLED con electrocardiograma Canvas2D dinámico, libro normativo curvo, doble hélice, 6 objetos SST realistas en órbita, raycasting directo y proyección 3D→2D de 5 accesos orbitales con despeje automático.
   - **`HeroTresD.vue`:** Estaciones industriales en portada (corte, subestación, bodega), piso tecnológico, barrera Fresnel y simulación What-If en tiempo real (`65,9 %` → `89,4 %`).
   - **`DigitalTwinPlant3D.vue` + `gemeloPlantaBuilders.ts`:** Gemelo digital interactivo en `/app/gemelo` con 3 zonas industriales, modo térmico, guardas de seguridad, rutas de evacuación y pines de inspección ARL instanciados.
   - **`Gtc45Landscape3D.vue`:** Topografía 3D de 16 columnas `ND × NE` con altura logarítmica según `NR`, `OrbitControls` y selección por raycasting.
   - **`SimuladorRadioPeligro3D.vue`:** Simulador volumétrico de radio físico de afectación (0–50 m) en el panel principal.
   - *Guardrail WebGL:* Detección automática de renderizado por software (SwiftShader/llvmpipe), limitación de `devicePixelRatio` (`<= 1.5`), liberación explícita de recursos (`dispose()`) al desmontar y respaldo visual HTML/SVG sin WebGL.
2. **WebGL2 + GLSL personalizado (`WarpCarousel.vue`):**
   - Carrusel curvo por superficies **B-Spline** en shader fragment/vertex con tarjetas renderizadas en HTML5 Canvas2D, fallback automático a Canvas2D puro, control táctil/puntero y teclado accesible.
3. **Cobe (`^2.1.0`):**
   - Globo orbital atmosférico ligero integrado en el fondo del panel (`XboxMatrixBackground.vue` + `Globe.vue`).
4. **Gráficas SVG y Canvas2D Nativos:**
   - `RadarPhva.vue` y `GraficasIndicadores.vue` en SVG accesible con contraste industrial y `@media print`.

---

## 5. APIs del Navegador, Interacción y Rendimiento

- **Cursor Neón GPU (`CursorNeon.vue`):** Seguimiento 1:1 instantáneo en el núcleo (`translate3d` directo en `pointermove`) y halo exterior con amortiguación exponencial independiente de Hz (`1 - exp(-k * dt)`), caché de objetivo DOM y cero transiciones costosas de `box-shadow`.
- **Spotlight Atmosférico GPU (`useMouseSpotlight.ts`):** Desplazamiento directo por `translate3d` sobre capa dedicada sin mutar variables en `:root` ni repintar gradientes de pantalla completa.
- **Efecto Matrix en Textos (`efectoTextoHover.ts` + `HyperText.vue`):** Delegación de eventos `mouseover` optimizada sin asignaciones repetidas ni consultas repetidas a `matchMedia`.
- **Audio Táctico (`sonidoTactico.ts`):** Síntesis procedural offline mediante **Web Audio API** (osciladores suaves con modo silencio persistente).
- **Control por Voz Local (`useVozTacticaSST.ts` + `VozTactica.vue`):** Reconocimiento local `es-CO` mediante **Web Speech API** (`SpeechRecognition`) con degradación controlada.
- **Transiciones y Carga Interactiva (`useNavegacionConTransicion.ts` + `PantallaCargaInteractiva.vue`):** Uso de **View Transitions API** cuando está disponible y pantalla interactiva durante transiciones hacia `/app`, `/app/gemelo` y `/app/gtc45`.
- **Impresión Normativa:** Hoja `@media print` dedicada para el informe ejecutivo de Resolución 0312 (`/app/autoevaluacion/informe`).

---

## 6. Herramientas de Calidad, Pruebas y Compilación

| Herramienta | Versión | Función |
|---|---|---|
| **ESLint** | `^10.16.0` | Análisis estático con `@eslint/js`, `eslint-plugin-vue`, `typescript-eslint` y `globals`. |
| **vue-tsc** | `^3.3.14` | Verificación completa de tipos en archivos `.ts` y `.vue` (`npm run typecheck`). |
| **Vitest** | `^5.1.2` | Suite de pruebas unitarias y de integración (`@vue/test-utils` `^2.6.0` + `jsdom` `^31.0.1`), con 8 archivos y 92 pruebas en verde. |
| **Playwright + Chromium Headless** | Verificación E2E | Validación real de renderizado WebGL (SwiftShader), captura de pantalla, verificación de QR y cero errores de consola. |

---

## 7. Metodología SDD (OpenSpec) y Skills de Desarrollo

El ciclo de ingeniería se rige por **Spec-Driven Development (SDD)** configurado en `openspec/config.yaml` y estructurado en cuatro fases trazables:
1. **Auditoría y familiarización:** Inventario de módulos normativos, datos simulados y reglas (`GEMINI.md`, `vitacora.md`).
2. **Especificación OpenSpec:** Definición de contratos de datos, permisos por rol y criterios verificables offline (`Given/When/Then`).
3. **Implementación guiada por Skills:** Construcción modular en Vue 3, Tailwind v4, Pinia y Three.js procedural.
4. **Verificación y endurecimiento:** Tipado `vue-tsc`, linting ESLint, 92 pruebas Vitest, build Vite y validación visual en navegador real.

### Catálogo de Skills Aplicados (`.agents/skills`, `skills-lock.json` y skills de sistema)

- **Arquitectura Frontend y Vue:** `vue`, `modern-web-guidance`, `web-design-guidelines`, `focus-mode`, `fixing-motion-performance`.
- **Diseño e Interfaz Táctica:** `frontend-design`, `ui-styling`, `ui-ux-pro-max`, `design`, `21st-ui-build`, `21st-ui-explore`, `21st-ui-review`, `21st-design-sync`, `21st-registry`, `magic-ui` (patrones adaptados a Vue 3 + Tailwind CSS v4).
- **Motor 3D y Gráficos WebGL:** `threejs` y su conjunto modular completo (`threejs-fundamentals`, `threejs-geometry`, `threejs-materials`, `threejs-lighting`, `threejs-textures`, `threejs-shaders`, `threejs-animation`, `threejs-interaction`, `threejs-performance`, `threejs-postprocessing`, `threejs-loaders`, `threejs-asset-pipeline`).
- **Automatización y QA en Navegador:** `playwright-cli`.

### Depuración de Dependencias Realizada

Para reducir el tamaño del paquete final, eliminar código muerto y acelerar la respuesta de interfaz, se purgaron dependencias y archivos heredados sin uso en producción: `@tresjs/core`, `@tresjs/cientos`, `gsap`, `lenis`, `ogl`, `simplex-noise`, `canvas-confetti`, además de composables obsoletos y recursos multimedia estáticos innecesarios.
