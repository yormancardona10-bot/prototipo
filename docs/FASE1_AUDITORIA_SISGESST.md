# Fase 1 — Auditoría del Boceto SISGESST y Herramientas Disponibles

> Documento de solo lectura. No se modificó, eliminó ni creó código del proyecto.
> Fecha: 01 de diciembre de 2026 · Espacio de trabajo: `/home/jorman/Documentos/prototipo`

---

## 0. Método y herramientas empleadas

| Herramienta | Uso concreto |
|---|---|
| `read` | Lectura de los dos `.md` de instrucciones, `package.json`, `opencode.json`, `README.md`, `src/App.tsx`, `src/main.tsx`, `src/index.css` |
| `shell` (`ls`, `find`, `grep`, `cat`, `head`, `sed`, `wc`) | Inventario de directorios, conteo de vistas/componentes, búsqueda de `fetch`/`axios`/tokens/env, verificación de dependencias instaladas y del CLI de OpenSpec |
| `write` | Creación de este informe y de `vitacora.md` |

No se usaron subagentes ni los MCP `context7`, `stitch` o `shadcn` en esta fase (solo se inventariaron).

---

## 1. Inventario de herramientas y skills

### 1.1 OpenSpec (SDD)

| Elemento | Estado | Detalle |
|---|---|---|
| Carpeta `openspec/` | ✅ Existe | `config.yaml` con `schema: spec-driven`; sin `context`, `rules` ni `operations` personalizados |
| `openspec/specs/` | ⚠️ Vacía | No hay especificaciones base del dominio |
| `openspec/changes/` | ⚠️ Solo `archive/` vacío | No hay cambios propuestos ni en curso |
| Skills `openspec-propose`, `openspec-apply-change`, `openspec-archive-change`, `openspec-explore`, `openspec-sync-specs`, `openspec-update-change` | ✅ Disponibles | Instaladas en `~/.config/opencode/skills/` |
| CLI `openspec` en PATH | ❌ No disponible | Los flujos deben ejecutarse mediante las skills, no con comandos de terminal |

### 1.2 Agent Skills solicitadas en `.agents/skills/`

**La carpeta `.agents/` no existe en el proyecto.** Ninguna de las nueve skills del brief está instalada:

| Skill solicitada | Estado |
|---|---|
| `frontend-design` | ❌ No instalada |
| `modern-web-guidance` | ❌ No instalada |
| `vercel-react-best-practices` | ❌ No instalada |
| `web-design-guidelines` | ❌ No instalada |
| `21st-ui-explore` | ❌ No instalada |
| `21st-ui-build` | ❌ No instalada |
| `21st-registry` | ❌ No instalada |
| `21st-design-sync` | ❌ No instalada |
| `21st-ui-review` | ❌ No instalada |

Skills realmente disponibles en el entorno: `find-skills` y la familia `openspec-*`.

**Alternativas activas para cubrir el hueco:** el MCP `shadcn` (registro de componentes), el MCP `stitch` (generación de UI) y `context7` (documentación actualizada de React/Vite/Tailwind). La skill `find-skills` permite localizar e instalar las que falten.

### 1.3 Dependencias instaladas (`package.json` del workspace)

| Categoría | Paquete | Versión | Observación |
|---|---|---|---|
| UI | `react` / `react-dom` | 19.3.1 | Base moderna con soporte para View Transitions vía API nativa |
| Iconos | `lucide-react` | 1.85.0 | Declarado e instalado; aún no se usa en código |
| Build | `vite` | 8.4.0 | Configuración mínima con `@vitejs/plugin-react` |
| Lenguaje | `typescript` | 6.0.3 | `tsconfig` estricto disponible |
| Lint | `eslint` 10 + `typescript-eslint` 8.73 | — | Configuración plana (flat config) |

**Ausentes y necesarias para el alcance:** Tailwind CSS (no hay `tailwind.config.*` ni `postcss.config.*`), router (`react-router` o similar), librería de gráficas (`recharts`, `chart.js`, `d3`…), animación (`motion`/`framer-motion`), gestión de estado (`zustand`/contexto propio) y testing (`vitest`, `testing-library`).

### 1.4 Servidores MCP (`opencode.json` y catálogo activo)

| Servidor | Estado | Nota |
|---|---|---|
| `v0` | ⚠️ Configurado pero inoperativo | `V0_API_KEY` contiene el placeholder `PEGA_TU_API_KEY`; además el namespace `v0` ya no está en el catálogo actual |
| `context7` | ✅ Disponible | Documentación de librerías bajo demanda |
| `stitch` | ✅ Disponible | Generación y gestión de diseños/pantallas |
| `shadcn` | ✅ Disponible | Registro y componentes shadcn/ui |
| `playwright` | ❌ Ya no disponible | No se podrá usar para capturas o verificación visual automatizada en esta sesión |

### 1.5 Entorno

- El workspace **no es un repositorio Git** (`git rev-parse` falla). La regla de no ejecutar `git commit`/`git push` queda garantizada por partida doble.
- `src/` contiene únicamente el andamiaje de Vite: 1 componente (`App.tsx`), estilos (`App.css`, `index.css`) y 3 assets de demostración.

---

## 2. Análisis del boceto actual de SISGESST

### 2.1 Hallazgo principal: el boceto no está en este workspace

El directorio `prototipo` es una plantilla **Vite + React + TypeScript recién creada**. `src/App.tsx` es literalmente la pantalla de bienvenida de Vite («Get started», contador, enlaces a la documentación). **No existe ningún módulo, ruta, layout ni estilo de SISGESST aquí.**

El boceto funcional real se encuentra en:

```
/home/jorman/Documentos/SISGESST   (fuera del workspace)
```

Es una aplicación **Laravel 10 + Livewire 2.11 + Alpine.js + Tailwind 3 + Chart.js 4 + FontAwesome 6**, con Jetstream/Sanctum y `spatie/laravel-permission`. Por tanto, la evolución pedida en el segundo `.md` implica **portar la lógica de dominio a React y sustituir todo el backend por datos simulados**.

### 2.2 Mapa del boceto Laravel (`~/Documentos/SISGESST`)

Volumen: **204 vistas Blade**, **108 componentes Livewire**, **47 migraciones**, **40 modelos Eloquent**.

| Módulo funcional | Vistas / componentes | Ruta(s) |
|---|---|---|
| **Landing promocional** | `welcome` + `x-navbar-index`, `x-image-index`, `x-why-choose-index`, `x-cards-index`, `x-footer-home` | `/` |
| **Autenticación / perfil** | Jetstream: `auth/*`, `profile/*`, `layouts/guest` | `/login`, `/register`, `/user/profile` |
| **Dashboard** | `dashboard.blade.php` + `x-welcome` | `/dashboard` |
| **Empresas** | `companies/{index,create,edit,show}-company` + `navbar-company` | `/show-company/{id}` |
| **Procesos → Actividades → Tareas** | `processes/*`, `activities/*`, `tasks/*` (CRUD y detalle) | `/show-process`, etc. |
| **Evaluación de riesgos GTC-45** | `evaluation/{create,show,detail}`, 6 secciones (`section-one…six`), 6 opciones (`first…sixth`), 5 detalles | `/create-evaluation/{id}`, `/show-evaluation/{id}` |
| **Autoevaluación Res. 0312** | `self-assessment/{create-selfassessment,self-assessments,values-table}`, `CriterioValues` | `/create-self-assessment/{id}`, `/values-table/{id}` |
| **Plan de trabajo anual** | `work-plan/create-work-plan`, `schedules`, `activities-schedules`, `categories-activities-schedules`, `phases`, `frecuencies` | `/work-plan/{id}`, `/schedules` |
| **Indicadores SST** | `indicators/{show,check-list,graph}`, `GraphCheckList`, `SelfAppraisal` (Chart.js) | `/show-indicators/{company}`, `/graph-check-list/{id}` |
| **Catálogos maestros (20+ CRUD)** | `admin/{standards,substandards,items,cycles,resolutions,requirements,categories,units,dangers,intervention,frecuencies,parameter,indicator-types,indicators,roles,users,evaluators,managers,administrators,register,deactivated}` | Rutas protegidas con `can:Administrador` |
| **Informes PDF** | `PdfController@report` + `views/pdf` (dompdf) | `/administrators/report/{id}`, `/pdf-values-table/{id}` |

**Modelo de datos relevante para los mocks** (derivado de migraciones): `Company`, `Process`, `Activity`, `Task`, `Evaluation`, `DangerDescription`, `DeficiencyLevel`, `ExposureLevel`, `ProbabilityLevel`, `ConsequenceLevel`, `RiskAcceptability`, `InterventionMeasure`, `Resolution`, `Cycle`, `Standard`, `Substandard`, `Item`, `InitialEvaluation`, `MinimumStandardRating`, `CriterioValues`, `Requirement`, `CompanyRequirement` (pivote), `Schedule`, `CategoryActivitySchedule`, `ActivitySchedule`, `DetailSchedule`, `Phase`, `Frecuency`, `Indicator`, `IndicatorType`, `MeasurementFrequency`, `Unit`, `Category`.

### 2.3 Diagnóstico visual del boceto

- Tipografía **Figtree** (Bunny Fonts) sobre la paleta por defecto de Tailwind; el único acento corporativo visible es un verde `#50A44E` en el scrollbar de evaluación.
- Dependencia de imágenes de fondo (`bg-container`, `bg-nav`) y de **FontAwesome por CDN**; iconografía heterogénea.
- Navegación mediante `livewire('navigation-menu')`, sin jerarquía ni indicadores de estado.
- Tablas y formularios Blade genéricos; las gráficas usan **Chart.js con estilos por defecto**.
- Landing resuelta con cuatro componentes Blade estáticos (`image-index`, `why-choose-index`, `cards-index`, `footer-home`), sin métricas ni interacción.
- Resultado: interfaz **funcional pero genérica**, coherente con un panel administrativo clásico, sin identidad de «seguridad industrial».

---

## 3. Acoplamientos a backend detectados

### 3.1 En el workspace `prototipo`

**Ninguno.** La búsqueda de `fetch(`, `axios`, `laravel`, `api/`, `import.meta.env`, `VITE_*`, `jwt`, `token` solo devuelve enlaces externos de la plantilla de Vite (`vite.dev`, `react.dev`, GitHub, Discord, X, Bluesky). No hay variables de entorno ni capa de red. Punto de partida limpio.

### 3.2 En el boceto `~/Documentos/SISGESST` (a desconectar al portar)

| # | Acoplamiento | Ubicación exacta | Acción propuesta |
|---|---|---|---|
| 1 | Rutas y componentes Livewire (108) | `routes/web.php` (127 líneas) | Reemplazar por router de React + vistas mock |
| 2 | Autenticación Jetstream/Sanctum | `middleware(['auth:sanctum', ...])`, `/api/user` en `routes/api.php` | Selector de rol en vivo; sin login bloqueante |
| 3 | Autorización por permisos | `->middleware('can:Administrador')`, `spatie/laravel-permission`, tablas `permission_tables` | Matriz de permisos en cliente según rol activo |
| 4 | Endpoints de escritura Livewire | `app/Http/Livewire/**` (validación + `Model::create/update`) | Repositorio local reactivo + `localStorage` |
| 5 | Generación de PDF en servidor | `PdfController` + `barryvdh/laravel-dompdf` + `views/pdf` | `window.print()` con hoja de estilos de impresión |
| 6 | CSRF y sesión de Laravel | `<meta name="csrf-token">`, `@livewireScripts` | Eliminar; estado en cliente |
| 7 | Compilación Laravel | `@vite([...])`, `laravel-vite-plugin`, `vite.config.js` | Vite nativo de React ya presente |
| 8 | Datos semilla en MySQL | `database/seeders/*` (38 seeders) + migraciones | Volcar a `src/data/mockSisgesst.ts` |
| 9 | Dependencias CDN | SweetAlert2, FontAwesome 6, Bunny Fonts en `layouts/app.blade.php` | Sustituir por `lucide-react` y fuentes locales/sistema |
| 10 | Configuración de entorno | `.env`, `config/*.php`, Docker (`docker-compose.yml`, `Dockerfile`) | No se porta nada; el resultado es 100 % estático |
| 11 | Descarga de reportes | `/administrators/report/{id}`, `/pdf-values-table/{id}` | Informe ejecutivo imprimible en navegador |

> **Nota de alcance:** la instrucción de Fase 1 limita el análisis al workspace. El boceto Laravel se auditó en modo lectura porque allí reside la aplicación real; sin esa inspección el diagnóstico estaría vacío.

---

## 4. Oportunidades de innovación visual

Dirección propuesta (según el brief): **«Centro de Mando Táctico y Prevención Industrial»** — superficies oscuras técnico-industriales, alto contraste, acentos semánticos de seguridad (verde/ámbar/rojo), tipografía limpia con `tabular-nums` y cero plantillas genéricas.

| Zona del boceto | Estado actual | Elevación propuesta |
|---|---|---|
| **Landing** | 4 secciones Blade estáticas | Hero con métricas animadas de impacto SST, malla técnica sutil, CTA a demo instantánea y **selector de rol en vivo** en la barra superior |
| **Navegación** | `navigation-menu` plano | `Sidebar` filtrado por rol con estados activos, badges de alertas y transición de vista (View Transitions API) |
| **Tarjetas KPI** | No existen | Tarjetas con micro-indicadores, sparklines y `Container Queries` para adaptarse a su contenedor |
| **Procesos / Actividades / Tareas** | Tablas y formularios separados | Explorador en cascada `Proceso → Actividad → Tarea → Peligro → Requisito legal`, con panel de detalle iluminado y porcentaje de cumplimiento instantáneo |
| **GTC-45** | Formulario de 6 secciones con selects | **Laboratorio simulador**: sliders ND/NE/NC, cálculo en vivo `NP = ND × NE`, `NR = NP × NC`, nivel I–IV y **matriz de calor 2D interactiva** con coordenada activa |
| **Res. 0312** | Tabla `values-table` + PDF servidor | Radar PHVA (Planear 25 / Hacer 60 / Verificar 5 / Actuar 10), semáforo normativo y vista previa de informe imprimible |
| **Cronograma anual** | `detail_schedule` en BD | Matriz 12 meses × actividades con celdas conmutables y guardado masivo local |
| **Indicadores** | Chart.js por defecto | Panel con frecuencia, severidad, ausentismo y cumplimiento; gráficas con paleta semántica |
| **Catálogos** | 20+ CRUD Livewire | CRUD en memoria unificado con búsqueda, edición en línea y «Restaurar datos demo» |
| **Tooltips normativos** | Inexistentes | `Popover API` nativa para citar artículos de la Resolución 0312 y criterios GTC-45 |

**Riesgos visuales a evitar:** exceso de cromo oscuro sin jerarquía, animaciones que retrasen tareas operativas y `localStorage` sin control de versión del esquema de datos.

---

## 5. Brechas y decisiones pendientes

1. **Skills de diseño ausentes.** Sin `frontend-design`, `21st-*`, `modern-web-guidance` ni `vercel-react-best-practices`, la dirección estética deberá ejecutarse con criterio propio + MCP `shadcn`/`stitch`, o instalarlas antes de la Fase 2.
2. **Dos proyectos, un destino.** Hay que decidir si el prototipo React se construye desde cero en `prototipo/` (recomendado, ya es Vite+React+TS) reutilizando el modelo de datos del Laravel, o si se migra el Laravel completo. El brief apunta a lo primero.
3. **Stack de UI sin definir.** Falta Tailwind, router, gráficas y animación; deben instalarse en la fase de implementación, no en esta.
4. **MCP `v0` inutilizable** por API key placeholder; conviene eliminarlo o completar la clave.
5. **OpenSpec sin contexto.** `config.yaml` no declara reglas del proyecto (idioma español, cero backend). Conviene añadirlas para que las propuestas futuras las respeten.
6. **Sin Git.** No hay historial ni posibilidad de revertir; si se va a iterar mucho, conviene `git init` (sin commits, según la regla) o al menos copias de seguridad.

---

## 6. Conclusión y siguiente paso

La Fase 1 queda completa: el workspace es un lienzo limpio de Vite/React/TS, el dominio real vive en un Laravel/Livewire con 204 vistas y 40 modelos, y no existe ningún acoplamiento a backend que desmontar *en el workspace* (sí en el origen a portar).

**Siguiente paso natural:** ejecutar `/openspec-propose` con el brief de evolución para generar propuesta, diseño, especificaciones y tareas de la plataforma 100 % frontend, dejando constancia de las brechas anteriores (skills ausentes, stack por instalar y decisión de migración).
