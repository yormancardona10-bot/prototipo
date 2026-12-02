# Propuesta: evolución de SISGESST a plataforma 100 % frontend

## Why

El boceto actual de SISGESST vive en Laravel 10 + Livewire (204 vistas Blade, 108 componentes, 40 modelos) y exige base de datos, sesión, permisos y servidor para poder demostrarse. Eso impide enseñarlo offline, compartirlo con stakeholders sin infraestructura y convertirlo en una pieza de portafolio. La oportunidad es conservar el dominio normativo colombiano (Resolución 0312 de 2019 y GTC-45) y reemplazar todo el backend por un prototipo React + TypeScript con datos simulados realistas y persistencia en `localStorage`, de modo que cualquier persona pueda explorar el sistema completo desde el navegador en segundos.

## What Changes

- **Landing promocional + modo demo instantáneo:** portada con métricas animadas de impacto SST, vista previa del sistema y entrada directa sin login, con transición de vista hacia el entorno operativo.
- **Selector de rol en vivo:** *Coordinador SST*, *Gerente de Planta* y *Auditor ARL* ajustan al instante el sidebar, los permisos de edición y el enfoque de los KPI.
- **Motor de datos simulados:** repositorio local tipado en `src/data/mockSisgesst.ts` con empresas manufactureras colombianas, persistencia automática en `localStorage`, versionado de esquema y botón «Restaurar datos demo».
- **Explorador `Proceso → Actividad → Tarea`:** navegación en cascada con peligros asociados y checklist de requisitos legales (`company_requirement`) que calcula el porcentaje de cumplimiento en vivo.
- **Laboratorio GTC-45:** simulador con ND, NE y NC, cálculo inmediato de `NP = ND × NE` y `NR = NP × NC`, aceptabilidad I–IV, matriz de calor 2D interactiva y generación de medidas por jerarquía de controles.
- **Radar de autoevaluación Resolución 0312:** estándares agrupados por PHVA, recálculo instantáneo del puntaje, semáforo normativo e informe ejecutivo imprimible con `window.print()`.
- **Cronograma anual de 12 meses:** matriz interactiva con estados cíclicos, guardado masivo en memoria y resumen de ejecución.
- **Panel de indicadores SST:** frecuencia, severidad, ausentismo y cumplimiento PHVA con gráficas dinámicas.
- **Catálogos maestros CRUD:** gestión completa en memoria de estándares, subestándares, ítems, ciclos, requisitos, categorías, unidades, peligros, medidas, frecuencias e indicadores.
- **Sistema visual «Centro de Mando Táctico y Prevención Industrial»:** alto contraste, cifras tabulares, acentos semánticos de seguridad, View Transitions API, Container Queries y Popover API nativa.
- **BREAKING:** se elimina toda dependencia de Laravel, Livewire, Sanctum/Jetstream, CSRF, sesiones y generación de PDF en servidor. La aplicación deja de requerir cualquier servicio externo.

## Capabilities

### New Capabilities

- `demo-shell`: landing promocional, entrada al modo demo sin autenticación, selector de rol en vivo y adaptación dinámica de navegación, permisos y enfoque de KPI.
- `mock-data-repository`: modelo de datos simulados tipados, repositorio local reactivo, persistencia en `localStorage`, versionado de esquema y restauración de datos demo sin ninguna petición de red.
- `process-explorer`: exploración en cascada proceso → actividad → tarea, visualización de peligros y checklist de requisitos legales con porcentaje de cumplimiento calculado en vivo.
- `gtc45-risk-lab`: simulador de valoración de riesgos GTC-45 con controles ND/NE/NC, cálculos NP/NR, aceptabilidad I–IV, matriz de calor interactiva y recomendaciones por jerarquía de controles.
- `phva-assessment`: autoevaluación de estándares mínimos de la Resolución 0312 agrupada por ciclo PHVA, puntaje global, semáforo normativo e informe ejecutivo imprimible.
- `annual-schedule`: cronograma anual de 12 meses con estados conmutables por celda, guardado masivo y resumen de ejecución.
- `sst-indicators`: panel de indicadores de frecuencia, severidad, ausentismo y cumplimiento PHVA con visualizaciones dinámicas.
- `master-catalogs`: operaciones CRUD en memoria sobre los catálogos maestros que alimentan el resto de módulos.
- `tactical-ui-foundation`: identidad visual táctica, tipografía con cifras tabulares, acentos semánticos de seguridad y uso de APIs nativas del navegador (View Transitions, Container Queries, Popover) con accesibilidad y movimiento reducido.

### Modified Capabilities

Ninguna: el proyecto no tiene especificaciones previas en `openspec/specs/`.

## Impact

- **Código afectado:** se construye sobre `src/` (hoy solo contiene la plantilla de Vite) con `src/data/mockSisgesst.ts`, `src/lib/`, `src/components/`, `src/features/` y `src/pages/`. `src/App.tsx` y los estilos base se reemplazan por el shell de la aplicación.
- **Dependencias:** React 19, Vite 8, TypeScript 6 y `lucide-react` ya instalados. Se incorporarán Tailwind CSS, un router cliente, una librería de gráficas y utilidades de animación/clases; ninguna dependencia de red en tiempo de ejecución.
- **Sistemas externos:** ninguno. Sin backend, sin APIs, sin autenticación real, sin CDNs obligatorios y sin variables de entorno de servicio.
- **Datos:** el dominio se deriva de los modelos auditados del boceto Laravel (`Company`, `Process`, `Activity`, `Task`, `Evaluation`, `Requirement`, `CompanyRequirement`, `Standard`, `Substandard`, `Item`, `Cycle`, `Schedule`, `DetailSchedule`, `Indicator`, entre otros).
- **Fuera de alcance:** backend Laravel, APIs REST, JWT, generación de PDF en servidor, autenticación real, correo, notificaciones push y despliegue en infraestructura.
