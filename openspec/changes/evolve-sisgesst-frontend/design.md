# Diseño técnico — SISGESST 100 % frontend

## Context

Ver `proposal.md` para la motivación y `specs/` para el contrato de comportamiento.

Estado actual: el workspace es una plantilla Vite + React 19 + TypeScript 6 sin Tailwind, sin router, sin capa de datos y sin componentes de SISGESST. El dominio funcional existe en el boceto Laravel/Livewire auditado en `~/Documentos/SISGESST` (204 vistas, 108 componentes, 40 modelos) y se usa únicamente como referencia de entidades, fórmulas y módulos; no se porta código PHP ni se conserva dependencia de servidor.

Restricciones que condicionan el diseño:

- Cero red en tiempo de ejecución: sin `fetch`, `axios`, WebSocket, CDNs obligatorios, fuentes remotas ni APIs.
- Persistencia exclusiva en `localStorage`, con restauración demo y funcionamiento degradado si el almacenamiento no está disponible.
- Dominio normativo colombiano: Resolución 0312 de 2019 y GTC-45.
- Dirección estética «Centro de Mando Táctico y Prevención Industrial».
- Skills de diseño disponibles en `.agents/skills/`; `21st-ui-*` no existe como skill instalada, por lo que su intención se cubre con los MCP `shadcn`/`stitch` y con los tokens del sistema visual.
- Prohibido `git commit`/`git push`; el proyecto ni siquiera es un repositorio Git.

## Goals / Non-Goals

**Goals:**

- Entregar una SPA estática que arranque sin configuración y funcione offline.
- Separar dominio, datos, estado y presentación para que las fórmulas sean testeables sin navegador.
- Mantener un único árbol de estado persistido, con versionado y migración.
- Conseguir una identidad visual reconocible y accesible, no una plantilla de dashboard.
- Usar APIs nativas del navegador (View Transitions, Container Queries, Popover) con degradación limpia.

**Non-Goals:**

- Autenticación real, autorización de servidor, sesiones, JWT o roles persistidos fuera del navegador.
- Backend, API REST, base de datos, generación de PDF en servidor o envío de correo.
- Modo claro, internacionalización, PWA instalable o sincronización entre dispositivos.
- Pruebas E2E automatizadas: `playwright` ya no está disponible en el entorno.

## Decisions

### 1. Stack y dependencias

| Decisión | Alternativas consideradas | Motivo |
|---|---|---|
| Tailwind CSS v4 con `@tailwindcss/vite` | Tailwind v3 + PostCSS; CSS Modules; vanilla-extract | Configuración mínima, tokens CSS-first y compatibilidad con Vite 8. Evita un `tailwind.config.js` extenso. |
| `react-router` 7 en modo `createHashRouter` | `BrowserRouter`; router propio; TanStack Router | El hash garantiza rutas profundas en cualquier hosting estático sin reglas de reescritura. Un router propio añadiría mantenimiento sin beneficio. |
| `recharts` para gráficas, cargado de forma diferida | Chart.js + wrapper; SVG propio; D3 | API declarativa, SVG accesible y composición sencilla. Se carga solo en el módulo de indicadores. |
| Estado con store externo propio + `useSyncExternalStore` | Zustand; Redux Toolkit; Context + `useReducer` | Menos dependencias, control explícito de suscripciones y persistencia centralizada. Context + reducer provocaría rerenders amplios; Zustand es válido pero innecesario para este tamaño. |
| Sin librería de animación | Framer Motion / Motion | Las transiciones se resuelven con CSS y View Transitions; menos peso y menos superficie de fallo. |
| `clsx` + `tailwind-merge` en un helper `cn` | `class-variance-authority`; strings manuales | Variantes legibles sin adoptar todo un sistema de componentes. |
| Iconos con `lucide-react` | FontAwesome; SVG inline | Ya está instalado y es tree-shakeable. |

**Convención de carpetas:**

```
src/
  app/            # shell, router, providers, layout
  components/ui/  # primitivas: Button, Card, Badge, Dialog, Popover, Tabs...
  components/     # componentes compartidos con dominio (KpiCard, RoleSwitcher...)
  features/
    demo-shell/
    process-explorer/
    gtc45/
    phva/
    schedule/
    indicators/
    catalogs/
  data/           # tipos, datos demo, store, persistencia, migraciones
  lib/            # fórmulas, formatos, cn
  pages/          # vistas de ruta (composición delgada)
  index.css       # tokens y capas de Tailwind
```

Regla de dependencia: `pages` → `features` → `components` → `lib`/`data`. Ningún componente de `components/ui` importa features. Sin prop drilling: el store se consume mediante contexto y hooks selectores.

### 2. Modelo de datos y persistencia

`src/data/types.ts` define el contrato; `src/data/mockSisgesst.ts` exporta `datosDemo` (semilla inmutable) y `crearEstadoDemo()` (clon profundo). Entidades principales:

| Entidad | Campos clave | Relaciones |
|---|---|---|
| `Empresa` | `id`, `nombre`, `nit`, `ciudad`, `sector`, `tamano`, `trabajadores` | 1→N procesos, requisitos, estándares evaluados, cronograma |
| `Proceso` | `id`, `empresaId`, `nombre`, `responsable` | 1→N actividades |
| `Actividad` | `id`, `procesoId`, `nombre` | 1→N tareas |
| `Tarea` | `id`, `actividadId`, `nombre`, `descripcion`, `frecuencia` | 1→N peligros |
| `Peligro` | `id`, `tareaId`, `categoria`, `descripcion`, `fuente`, `efectos`, `nd`, `ne`, `nc` | 1→N controles |
| `Control` | `id`, `peligroId`, `tipo`, `descripcion` | — |
| `Requisito` | `id`, `codigo`, `norma`, `descripcion`, `categoria` | 1→N `RequisitoEmpresa` |
| `RequisitoEmpresa` | `id`, `empresaId`, `requisitoId`, `estado` | pivote `company_requirement` |
| `Estandar` | `id`, `fase`, `nombre`, `peso` | 1→N `EvaluacionEstandar` |
| `EvaluacionEstandar` | `id`, `empresaId`, `estandarId`, `estado` | — |
| `FilaCronograma` | `id`, `empresaId`, `procesoId`, `nombre`, `meses: Record<Mes, EstadoCelda>` | 12 celdas |
| `RegistroMensual` | `mes`, `accidentes`, `diasPerdidos`, `horasHombre`, `diasAusencia`, `diasProgramados` | alimenta indicadores |
| `CatalogoItem` | `id`, `catalogo`, `nombre`, `activo` | catálogos maestros |

El estado raíz es:

```ts
interface EstadoSisgesst {
  version: 1;
  rol: 'coordinador' | 'gerente' | 'auditor';
  empresaActivaId: string;
  empresas: Empresa[];
  procesos: Proceso[];
  actividades: Actividad[];
  tareas: Tarea[];
  peligros: Peligro[];
  controles: Control[];
  requisitos: Requisito[];
  requisitosEmpresa: RequisitoEmpresa[];
  estandares: Estandar[];
  evaluaciones: EvaluacionEstandar[];
  cronograma: FilaCronograma[];
  registrosMensuales: RegistroMensual[];
  catalogos: CatalogoItem[];
}
```

**Claves de `localStorage`:**

| Clave | Contenido |
|---|---|
| `sisgesst.estado.v1` | Estado completo serializado, incluida `version` |
| `sisgesst.rol.v1` | Último rol activo, para restaurarlo antes del primer render |

El borrador del cronograma **no** se persiste: vive en el estado local de la feature hasta «Guardar cambios», como exige `specs/annual-schedule`.

**Escritura:** autoguardado con debounce de 150 ms; serialización JSON; `try/catch` para cuota y modo privado. Si falla, se activa un adaptador en memoria y se muestra el aviso de `specs/mock-data-repository`.

**Lectura y migración:** al arrancar se lee la clave, se valida la forma y se compara `version`. Versión desconocida → se intenta migrar con el mapa `migraciones[version]`; si falla o el JSON está corrupto → se restaura la semilla demo y se registra un aviso. Nunca se lanza una excepción a la interfaz.

**Restauración demo:** acción `restaurarDemo()` que reemplaza el estado por `crearEstadoDemo()`, fija el rol en `coordinador`, limpia el borrador del cronograma y persiste inmediatamente. El diálogo de confirmación vive en el shell.

### 3. Estado reactivo sin prop drilling

`src/data/store.ts` implementa un store mínimo:

- `getSnapshot(): EstadoSisgesst` inmutable.
- `subscribe(listener): () => void`.
- `dispatch(accion)` con acciones tipadas (`marcarRequisito`, `marcarEstandar`, `ciclarCelda`, `guardarCronograma`, `crearCatalogo`, `restaurarDemo`, `cambiarRol`, `cambiarEmpresa`...).
- `useSisgesst(selector)` sobre `useSyncExternalStore`; los selectores devuelven valores primitivos o referencias estables y se memoizan con `useMemo` cuando derivan colecciones.
- `StoreProvider` en `app/providers` entrega el store por contexto; ningún componente recibe callbacks o datos por props a más de un nivel.

Los cálculos derivados (porcentaje de cumplimiento, puntaje PHVA, indicadores, resumen del cronograma) son funciones puras en `src/lib/` que reciben el estado o el subconjunto necesario. Así se testean sin React y se evita duplicar fórmulas entre vistas.

### 4. Fórmulas y constantes normativas

Se centralizan en `src/lib/normativa.ts` y `src/lib/calculos.ts`:

- **GTC-45:** ND `{10, 6, 2, 0}`, NE `{4, 3, 2, 1}`, NC `{100, 60, 25, 10}`; `NP = ND × NE`; `NR = NP × NC`.
- **Aceptabilidad:** I `600–4000`; II `150–599`; III `40–149`; IV `0–39`.
- **Matriz de calor:** filas ND, columnas NE; color por NP: bajo `< 6`, medio `6–11`, alto `12–23`, muy alto `≥ 24`.
- **Cumplimiento legal:** `cumple / (total − noAplica) × 100`, redondeado; denominador 0 → «Sin requisitos aplicables».
- **PHVA:** `Σ peso(cumple) / Σ peso(aplicables) × 100`, un decimal; fases con pesos de referencia 25/60/5/10; umbrales `< 60` crítico, `60–85` moderado, `> 85` aceptable.
- **Indicadores:** `IF = accidentes × 240000 / horasHombre`; `IS = diasPerdidos × 240000 / horasHombre`; ausentismo `diasAusencia / diasProgramados × 100`; cumplimiento PHVA enlazado a la evaluación.
- **Jerarquía de controles:** eliminación → sustitución → ingeniería → administrativas → EPP. Las recomendaciones se generan por nivel de riesgo, no por texto libre.

Las tablas normativas y sus fuentes quedan comentadas en el código y cubiertas por pruebas unitarias de límites.

### 5. Rutas y carga diferida

`createHashRouter` con:

```
/                         LandingPage
/app                      AppShell
  index                   PanelPage
  procesos                ProcessExplorerPage
  gtc45                   Gtc45LabPage
  autoevaluacion          PhvaAssessmentPage
  autoevaluacion/informe  ReportPreviewPage (imprimible)
  cronograma              SchedulePage
  indicadores             IndicatorsPage
  catalogos               CatalogsPage
*                         NotFoundPage
```

- Landing y shell se cargan en el bundle inicial.
- `indicators` (Recharts), `catalogs`, `schedule` y `phva` se cargan con `React.lazy` + `Suspense`; se prefetchan al enfocar el enlace del sidebar.
- El shell valida el rol y redirige a `/app` si una ruta no está permitida, mostrando la explicación de solo lectura en lugar de un 404.

### 6. Sistema visual «Centro de Mando Táctico y Prevención Industrial»

**Tokens** en `src/index.css` con `@theme`:

| Token | Valor | Uso |
|---|---|---|
| `--color-bg` | `#0A0F15` | Fondo global |
| `--color-surface` | `#111A24` | Tarjetas y paneles |
| `--color-surface-2` | `#16222F` | Superficies elevadas |
| `--color-border` | `#243244` | Bordes y separadores |
| `--color-text` | `#E7EEF7` | Texto principal |
| `--color-muted` | `#93A4B8` | Texto secundario |
| `--color-accent` | `#2DD4BF` | Interacción y foco |
| `--color-safe` | `#22C55E` | Estado seguro / cumple |
| `--color-warn` | `#F59E0B` | Advertencia / moderado |
| `--color-critical` | `#EF4444` | Crítico / no cumple |
| `--color-info` | `#38BDF8` | Información y datos |

- Tipografía: pila del sistema (`ui-sans-serif, system-ui, ...`) para funcionar offline; cifras con `font-variant-numeric: tabular-nums`; códigos y NIT en `ui-monospace`.
- Fondo técnico: gradiente radial tenue + retícula de 1 px con `background-image` y opacidad baja, sin imágenes pesadas.
- Radios: 12 px tarjetas, 8 px controles. Bordes de 1 px. Sombras solo en superficies elevadas.
- Densidad: sidebar de 264 px, barra superior de 64 px, contenido máximo 1440 px, separación base de 4 px.
- Movimiento: 180–240 ms, `ease-out`; nada de animaciones de más de 400 ms en tareas operativas.
- Componentes: `KpiCard`, `StatusBadge`, `RiskMatrix`, `PhaseRadar`, `ScheduleGrid`, `RoleSwitcher`, `DataTable`, `ConfirmDialog`, `EmptyState`, `PopoverNormativo`.
- Sin plantilla genérica: cada módulo tiene un encabezado con contexto («Planta Norte · Matriz GTC-45»), no solo un título.

**Justificación de APIs nativas:**

- **View Transitions:** la entrada landing → panel y el cambio de módulo son los momentos donde el usuario pierde contexto. Una transición de 200 ms con `view-transition-name` en el encabezado compartido reduce el salto visual. Se detecta `document.startViewTransition` y `prefers-reduced-motion`; sin soporte, navegación directa.
- **Container Queries:** las tarjetas KPI se reutilizan en el panel, el sidebar de resumen y el informe. Su composición debe depender del panel que las contiene, no del viewport; se usa `@container` y variantes `@sm/@lg`, con un layout base apilado.
- **Popover API:** las fichas de la Resolución 0312 y la GTC-45 son ayudas contextuales, no páginas. El popover nativo evita una librería de tooltips, gestiona la capa superior y se cierra con Escape o clic fuera. Se implementa `FichaNormativa` con `popover`/`popoverTarget`; si el navegador no lo soporta, se degrada a un bloque `<details>`.

**Accesibilidad:** contraste AA, foco visible de 2 px con offset, enlace «Saltar al contenido», `aria-live="polite"` para puntajes recalculados, estados con texto e icono además de color, objetivos táctiles de 44 px, `prefers-reduced-motion` y estilos `@media print`.

### 7. Persistencia del cronograma y del informe

- El cronograma mantiene `borrador` en estado local de la feature. «Guardar cambios» hace `dispatch(guardarCronograma(borrador))`; «Descartar» reinicia desde el estado persistido. El resumen se calcula sobre el borrador visible.
- El informe ejecutivo es una ruta imprimible que lee el estado actual y aplica `@media print` (fondo blanco, texto negro, oculta sidebar/controles, `break-inside: avoid`). No genera PDF en servidor: usa `window.print()`.

### 8. Pruebas y calidad

- **Vitest** para funciones puras: límites GTC-45 (600/599, 150/149, 40/39), matriz de calor, cumplimiento legal (incluido denominador cero), puntaje PHVA y umbrales (59,9/60/85/85,1), indicadores (incluido divisor cero), migración y restauración del store con `localStorage` simulado.
- **Testing Library** solo para los flujos críticos de estado (cambio de rol, marcar estándar, guardar cronograma); no se busca cobertura exhaustiva de UI.
- Puertas de calidad por bloque: `npm run lint`, `npm run build`, `npm run test`.
- Revisión manual de View Transitions, Popover, Container Queries y contraste en Chromium; sin Playwright no hay E2E automatizado.

## Risks / Trade-offs

- **[Precisión normativa]** Una fórmula o umbral equivocado invalida la demo → constantes centralizadas con fuente citada, pruebas de límites y descargo visible de que los datos son simulados con fines demostrativos.
- **[Compatibilidad de librerías con React 19]** `recharts` o `react-router` podrían no estar alineados → fijar versiones estables, verificar `npm run build` inmediatamente después de instalar y aislar las gráficas tras `React.lazy`.
- **[Soporte de APIs nativas]** View Transitions o Popover pueden faltar en navegadores antiguos → detección de características y degradación a navegación directa o `<details>`; nunca bloquear la tarea.
- **[Cuota o corrupción de `localStorage`]** El guardado puede fallar o quedar ilegible → `try/catch`, adaptador en memoria, validación de forma, migración y restauración demo avisada.
- **[Peso del bundle]** Recharts y el catálogo de iconos pueden inflar la carga inicial → rutas diferidas, imports específicos de iconos, sin librería de animación y presupuesto de 300 KB gzip para la carga inicial.
- **[Estética oscura]** El exceso de cromo reduce la legibilidad → contraste AA, jerarquía por superficie y no por saturación, revisión con `web-design-guidelines` y `frontend-design`.
- **[URLs con hash]** Menos limpias que rutas limpias → aceptable para un prototipo estático; se documenta en el README.
- **[Sin control de versiones]** No hay historial ni reversión → copia de seguridad del andamio inicial en `/tmp/opencode` antes de reemplazarlo; prohibido `git commit`/`git push`.
- **[Matriz de cronograma grande]** Muchas filas × 12 columnas pueden rerenderizar de más → filas memoizadas, actualización por celda y dataset demo acotado.
- **[Falta de E2E]** Los flujos de impresión y transiciones no se automatizan → checklist manual explícito en las tareas de QA.

## Migration Plan

1. **Respaldo y base:** copiar el `src/` inicial a `/tmp/opencode/prototipo-backup` (sin Git), instalar Tailwind v4, router, Recharts, Vitest y utilidades; verificar `npm run build`.
2. **Sistema visual:** tokens, capas CSS, primitivas `Button`, `Card`, `Badge`, `Dialog`, `Popover`, `Tabs`, `EmptyState` y layout responsive.
3. **Datos:** tipos, semilla demo, store, persistencia, migraciones y pruebas unitarias.
4. **Shell y landing:** router, AppShell, selector de rol, sidebar filtrado, transiciones y restauración demo.
5. **Módulos:** procesos → GTC-45 → PHVA/informe → cronograma → indicadores → catálogos, cada uno con su ruta diferida y sus pruebas de cálculo.
6. **Cierre:** accesibilidad, impresión, presupuesto de bundle, revisión visual y checklist manual.

**Rollback:** al no haber Git, se restaura la copia de `/tmp/opencode/prototipo-backup` sobre `src/`, se eliminan las dependencias añadidas y se vuelve a `npm install`. No se ejecuta ninguna operación de Git.

## Open Questions

Ninguna que cambie las especificaciones, el enfoque o el desglose de tareas. Las decisiones aplazables (modo claro, exportación JSON, PWA) quedan fuera de alcance y no bloquean la implementación.
