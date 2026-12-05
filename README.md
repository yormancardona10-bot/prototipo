# SISGESST — Centro de Mando Táctico (Vue 3 + Xbox Matrix)

Demostración **100 % frontend** del Sistema de Gestión de Seguridad y Salud en el Trabajo para empresas colombianas. Reúne la Resolución 0312 de 2019 (estándares mínimos y ciclo PHVA) y la GTC-45 (identificación de peligros y valoración de riesgos) en una interfaz operativa con datos simulados y estética «Classic Xbox (2001) 3D Matrix».

> **Modo demo.** No hay backend, API, autenticación ni envío de información. Todos los datos viven en el navegador y se guardan en `localStorage`. Los resultados no constituyen una autoevaluación oficial.

## Stack

- **Vue 3.5** con `<script setup lang="ts">` y TypeScript 6 en modo estricto.
- **Vite 8** y **Tailwind CSS 4** con tokens CSS-first en `src/assets/css/main.css`.
- **Vue Router 4** con `createWebHashHistory` para rutas profundas en hosting estático.
- **Pinia 3** como única fuente de estado, con persistencia versionada.
- **TanStack Table v9** para la matriz GTC-45 y la autoevaluación Res. 0312.
- **Three.js + WebGL2 + Cobe** para escenas 3D procedurales (escultura líquida, supernova orbital, gemelo digital, topografía GTC-45, globo interactivo y carrusel GLSL B-Spline).
- **motion-v**, **reka-ui**, **@lucide/vue**, **vue-sonner**, **@vueuse/core** y **qrcode** como base visual, interactiva y de generación QR offline.
- **Vitest 5** + `@vue/test-utils` + jsdom.

La implementación React anterior se conserva como respaldo en `../prototipo-respaldo-react`. El proyecto actual no contiene React, JSX, Zustand ni framer-motion.

## Inicio rápido

```bash
npm install
npm run dev
```

Abre la URL que imprime Vite (por defecto `http://localhost:5173`).

### Comandos

| Comando | Descripción |
|---|---|
| `npm run dev` | Servidor de desarrollo con recarga en caliente. |
| `npm run build` | Verifica tipos con `vue-tsc` y genera `dist/`. |
| `npm run preview` | Sirve el build de producción. |
| `npm run lint` | ESLint sobre todo el proyecto. |
| `npm run test` | Vitest en modo vigilancia. |
| `npm run test:run` | Vitest una vez, para CI. |
| `npm run typecheck` | `vue-tsc --noEmit`. |

### Despliegue en GitHub Pages

El repositorio incluye los workflows `.github/workflows/deploy-pages.yml` (publicación automática en cada push a `main`/`master` o manual desde la pestaña **Actions**) y `.github/workflows/ci.yml` (validación de Pull Requests):

1. Sube el proyecto a tu repositorio en GitHub.
2. En GitHub, entra a **Settings → Pages → Build and deployment → Source** y selecciona **GitHub Actions**.
3. Al hacer push a `main` (o ejecutar el workflow manualmente), GitHub verificará tipos, ESLint, pruebas y publicará `dist/` con rutas compatibles en subcarpeta.

## Rutas

| Ruta | Módulo |
|---|---|
| `/` | Portada 3D, comparador de modelos de trabajo, roles y capacidades. |
| `/app` | Panel de mando con KPI por rol, simulador volumétrico, riesgos priorizados y radar PHVA. |
| `/app/gemelo` | Gemelo digital 3D, modo térmico, What-If, tour ARL y pines de inspección. |
| `/app/procesos` | Explorador Proceso → Actividad → Tarea y matriz legal editable. |
| `/app/gtc45` | Laboratorio GTC-45 con matriz de calor, topografía 3D y controles. |
| `/app/autoevaluacion` | Estándares mínimos por fase PHVA y radar de cumplimiento. |
| `/app/autoevaluacion/informe` | Informe ejecutivo imprimible. |
| `/app/cronograma` | Matriz anual de doce meses con borrador y guardado explícito. |
| `/app/indicadores` | Frecuencia, severidad, ausentismo y cumplimiento PHVA con gráficas SVG. |
| `/app/catalogos` | Doce catálogos maestros con CRUD e integridad referencial. |
| `*` | Página 404. |

Las rutas usan hash (`/#/app/procesos`), por lo que funcionan al abrir el `index.html` desde cualquier hosting estático sin reglas de reescritura.

## Roles y permisos

| Rol | Alcance |
|---|---|
| **Coordinador SST** | Edita requisitos, estándares, cronograma y catálogos. |
| **Gerente de Planta** | Enfoque estratégico; solo edita el cronograma. |
| **Auditor ARL** | Consulta evidencias y cumplimiento en solo lectura. |

El rol se cambia desde la barra superior, se guarda en `sisgesst.rol.v1` y filtra las secciones del sidebar. Las rutas no permitidas redirigen al panel con un bloqueo explicativo.

## Funcionalidad

- **Panel:** cuatro KPI que cambian según el rol, simulador de radio de peligro 0–50 m, riesgos priorizados, radar PHVA en SVG accesible, matriz legal y accesos rápidos.
- **Gemelo digital:** planta procedural con tres zonas interactivas, volúmenes de riesgo, rutas de evacuación, termografía, simulador What-If por jerarquía de controles, tour ARL y pines persistidos con `?termico=1` y `?tour=1`.
- **Procesos:** cascada empresa → proceso → actividad → tarea, detalle de peligros y controles, y checklist legal filtrable.
- **GTC-45:** cálculo en vivo de NP = ND × NE y NR = NP × NC, clasificación I–IV, matriz 4 × 4 de ND × NE, topografía 3D, recomendaciones por jerarquía y carga de peligros registrados.
- **PHVA:** 21 estándares con pesos 25/60/5/10, estados Cumple / No cumple / No aplica, puntaje ponderado, semáforo e informe imprimible.
- **Cronograma:** doce meses, ciclo Vacío → Planeado → Ejecutado → Atrasado, borrador por empresa con guardar/descartar, filtros y resumen de ejecución.
- **Indicadores:** IF, IS y ausentismo con factor 240 000, selector de periodo, gráficas SVG nativas y tabla equivalente.
- **Catálogos:** doce catálogos con búsqueda, validación de nombre único y bloqueo de eliminación por referencias.
- **Restauración demo:** botón visible en la barra superior que reinicia datos y rol en un clic.

## Arquitectura

```
src/
├── assets/css/     # Tokens oklch, pods, botones, tablas, impresión
├── components/     # Layout, escenas 3D, HUD y primitivas UI
│   └── ui/         # Botón, tarjeta, insignia, diálogos, radar, campos
├── composables/    # Spotlight GPU, sonido Web Audio, voz es-CO, tour ARL y View Transitions
├── data/           # Tipos, semilla demo, reductor, persistencia y catálogos
├── features/       # Matriz GTC-45, autoevaluación, gráficas y simulador
├── lib/            # Normativa, cálculos, consultas, formato, permisos
├── router/         # Rutas hash, guardas por rol y títulos
├── stores/         # Pinia: estado, rol, diagnóstico y persistencia
├── views/          # Una vista por ruta
├── App.vue         # Fondo WebGL + RouterView + toasts
└── main.ts         # Punto de entrada
```

Decisiones clave:

- **Pinia** conserva el reductor puro y las claves `sisgesst.estado.v1` y `sisgesst.rol.v1`; no hay estado distribuido en componentes.
- **Persistencia versionada** (`version: 1`) con migración desde la versión 0, validación de forma, fallback en memoria y aviso persistente.
- **Fórmulas centralizadas** en `src/lib/calculos.ts` y constantes normativas en `src/lib/normativa.ts`.
- **Escenas 3D procedurales** generadas en el navegador: sin `.glb`, texturas ni descargas.
- **TypeScript estricto** con `noUncheckedIndexedAccess`, `verbatimModuleSyntax` y `erasableSyntaxOnly`.

## Persistencia

| Clave | Contenido |
|---|---|
| `sisgesst.estado.v1` | Estado completo serializado. |
| `sisgesst.rol.v1` | Rol activo. |

Cada acción se persiste de inmediato; la pestaña también sincroniza al ocultarse o cerrarse. Si el navegador bloquea `localStorage`, la aplicación opera en memoria y lo advierte. «Restaurar datos demo» reemplaza todo por la semilla y vuelve al rol Coordinador.

## Normativa representada

- **Resolución 0312 de 2019:** 21 estándares mínimos para empresas de 11 a 50 trabajadores, pesos 25/60/5/10, puntaje ponderado y semáforo (crítico < 60 %, moderado 60–85 %, aceptable > 85 %).
- **GTC-45:** ND × NE = NP; NP × NC = NR; niveles I (600–4000), II (150–599), III (40–149) e IV (0–39); jerarquía de controles.
- **Indicadores:** IF e IS por 240 000 horas-hombre; ausentismo sobre días programados; los denominadores cero producen «Sin datos».

## Accesibilidad y rendimiento

- Foco visible, enlace de salto, navegación por teclado, diálogos reka-ui con foco atrapado, `aria-live`, tablas con `caption` y estados con texto e icono.
- `prefers-reduced-motion` respetado por el rig espacial, las transiciones de vista y las animaciones CSS.
- Fondo WebGL con `aria-hidden`, densidad de píxeles acotada y degradación elegante cuando no hay WebGL.
- Rutas con carga diferida; el paquete base queda en ~207 kB gzip y Three.js se descarga solo en las vistas 3D.

## Pruebas

| Comprobación | Resultado |
|---|---|
| `npm run lint` | 0 errores y 0 advertencias. |
| `npx vue-tsc --noEmit` | TypeScript estricto sin errores. |
| `npm run test:run` | 8 archivos y 92 pruebas en verde (lógica normativa, persistencia, voz y montaje de vistas). |
| `npm run build` | `dist/` generado correctamente. |

## Documentación

| Documento | Contenido |
|---|---|
| [`docs/INVENTARIO_STACK_SKILLS_Y_ARQUITECTURA.md`](docs/INVENTARIO_STACK_SKILLS_Y_ARQUITECTURA.md) | Inventario maestro de frameworks, librerías, motores 3D/WebGL2, APIs nativas, metodología SDD y skills usadas. |
| [`ARSENAL_PROYECTO_SISGESST.md`](ARSENAL_PROYECTO_SISGESST.md) | Mapa de skills instaladas, dependencias activas y flujo SDD OpenSpec. |
| [`vitacora.md`](vitacora.md) | Bitácora cronológica del proyecto, incluida la migración a Vue. |

## Limitaciones

- Datos ficticios, tres empresas y tres roles; no se crean usuarios ni empresas.
- Sin backend, autenticación, PDF en servidor ni sincronización entre dispositivos.
- `localStorage` es por navegador y origen; en modo privado los cambios duran la sesión.
- La simulación de radio es geométrica y demostrativa; no modela explosiones, dosimetría ni evacuación real.
- La comprobación visual de impresión, WebGL y View Transitions requiere un navegador real con aceleración.

## Licencia y uso

Prototipo de demostración con fines académicos y de validación de experiencia. No usar como evidencia legal ni como sustituto de una autoevaluación oficial del SG-SST.
