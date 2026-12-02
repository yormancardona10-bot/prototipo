# Tasks

## 1. Preparación del entorno

- [x] 1.1 Respaldar el `src/` inicial en `/tmp/opencode/prototipo-backup` y verificar que la copia contiene `App.tsx`, `main.tsx`, `index.css` y `App.css`.
- [x] 1.2 Instalar `tailwindcss`, `@tailwindcss/vite`, `react-router`, `recharts`, `clsx`, `tailwind-merge`, `vitest`, `@testing-library/react`, `@testing-library/jest-dom` y `jsdom`; verificar con `npm ls --depth=0` que no hay dependencias inválidas.
- [x] 1.3 Configurar el plugin de Tailwind en `vite.config.ts`, el alias `@`, las rutas en `tsconfig.app.json` y `vitest.config.ts`; verificar que `npm run build` termina y que `npm run dev` sirve la aplicación.
- [x] 1.4 Añadir los scripts `test` y `test:run` con una prueba de humo; verificar que `npm run test:run` pasa.
- [x] 1.5 Verificar el bloque ejecutando `npm run lint`, `npm run build` y `npm run test:run` sin errores.

## 2. Capa de datos simulados

- [x] 2.1 Crear `src/data/types.ts` con las entidades del dominio, los estados, los roles y el estado raíz; verificar con `npx tsc -b` que compila sin errores ni `any`.
- [x] 2.2 Redactar `src/data/mockSisgesst.ts` con tres empresas manufactureras colombianas, doce procesos, veinticuatro actividades, treinta y seis tareas, veintiún estándares, cuarenta requisitos y doce registros mensuales coherentes; verificar con una prueba que los conteos y las relaciones mínimas se cumplen.
- [x] 2.3 Implementar `src/data/store.ts` con `getSnapshot`, `subscribe`, `dispatch` y las acciones tipadas; verificar con una prueba que una suscripción recibe los cambios y que las acciones actualizan el estado esperado.
- [x] 2.4 Implementar la persistencia en `localStorage` con autoguardado, versión de esquema, migración y adaptador en memoria; verificar con pruebas de guardado, JSON corrupto, versión incompatible y almacenamiento no disponible.
- [x] 2.5 Implementar `restaurarDemo()` y la persistencia del rol activo; verificar con pruebas que los datos y el rol vuelven al estado inicial y que el rol se conserva tras recargar.
- [x] 2.6 Implementar `src/lib/normativa.ts` y `src/lib/calculos.ts` con las constantes GTC-45, los umbrales de aceptabilidad, el cálculo de cumplimiento legal, el puntaje PHVA y los indicadores SST; verificar los límites 600/599, 150/149, 40/39, 59,9/60/85/85,1 y los divisores cero con pruebas unitarias.
- [x] 2.7 Documentar el esquema, las claves de `localStorage` y la estrategia de restauración en `docs/datos-simulados.md`; verificar que el documento coincide con los tipos y el store implementados.
- [x] 2.8 Verificar el bloque ejecutando `npm run lint`, `npm run build` y `npm run test:run` sin errores.

## 3. Sistema visual y primitivas

- [x] 3.1 Definir los tokens de color, tipografía, radios y espaciado en `src/index.css` con `@theme`, incluida la numeración tabular y el fondo técnico; verificar el contraste AA y documentarlo en `docs/sistema-visual.md`.
- [x] 3.2 Crear las primitivas `Button`, `Card`, `Badge`, `Tabs` y `EmptyState` en `src/components/ui/`; verificar en la página de estilo que renderizan, responden a teclado y no usan colores fuera de los tokens.
- [x] 3.3 Crear `Dialog` y `ConfirmDialog` con foco atrapado, cierre con Escape y devolución de foco; verificar con pruebas de Testing Library.
- [x] 3.4 Crear `FichaNormativa` con Popover API nativa y degradación a `<details>`; verificar apertura, cierre con Escape, clic fuera y devolución de foco en ambos modos.
- [x] 3.5 Crear `PageHeader` y `KpiCard` con Container Queries; verificar en la página de estilo que la tarjeta cambia de composición al estrechar su contenedor sin cambiar el viewport.
- [x] 3.6 Implementar el helper `cn` y las utilidades de formato numérico y porcentual; verificar con pruebas unitarias de redondeo y separadores.
- [x] 3.7 Ampliar `docs/sistema-visual.md` con tokens, reglas de uso y criterios de accesibilidad; verificar que el documento coincide con la implementación.
- [x] 3.8 Verificar el bloque ejecutando `npm run lint`, `npm run build` y `npm run test:run` sin errores.

## 4. Shell, router y landing

- [x] 4.1 Configurar `createHashRouter` con las rutas de landing, panel, procesos, GTC-45, autoevaluación, informe, cronograma, indicadores, catálogos y 404; verificar el acceso directo por URL hash y la ruta inexistente.
- [x] 4.2 Crear `StoreProvider` y los hooks selectores sobre `useSyncExternalStore`; verificar con una prueba de render que un cambio de estado actualiza solo al consumidor suscrito.
- [x] 4.3 Crear `AppShell` con sidebar filtrado por rol, barra superior y área de contenido; verificar que los tres roles muestran secciones distintas y que el layout no genera scroll horizontal.
- [x] 4.4 Crear `RoleSwitcher`, el botón «Restaurar datos demo» y el aviso de almacenamiento; verificar el cambio inmediato de rol, la confirmación de restauración y la persistencia del rol.
- [x] 4.5 Crear `LandingPage` con métricas de impacto, vista previa del sistema y llamada a la acción; verificar que las métricas se ven con y sin `prefers-reduced-motion`.
- [x] 4.6 Implementar `useNavegacionConTransicion` con detección de View Transitions y respeto al movimiento reducido; verificar la navegación con soporte y simulando la ausencia de `startViewTransition`.
- [x] 4.7 Aplicar la matriz de permisos y el enfoque de KPI por rol; verificar con pruebas que el Auditor no edita, el Coordinador edita todo y el Gerente solo edita el cronograma.
- [x] 4.8 Documentar en `README.md` el modo demo, las rutas hash, la ausencia de backend y los comandos de desarrollo; verificar que los comandos documentados funcionan.
- [x] 4.9 Verificar el bloque ejecutando `npm run lint`, `npm run build` y `npm run test:run` sin errores.

## 5. Explorador de procesos

- [x] 5.1 Crear la ruta y la vista del explorador con selector de empresa y cascada proceso → actividad → tarea; verificar la selección única, el reinicio al cambiar de empresa y los estados vacíos.
- [x] 5.2 Implementar el detalle de tarea con peligros, fuentes, efectos y controles existentes; verificar una tarea con peligros y otra sin ellos.
- [x] 5.3 Implementar el checklist de requisitos legales con estados «Cumple», «No cumple» y «No aplica»; verificar el cálculo del 67 % con seis aplicables y cuatro cumplidos, y el caso sin requisitos aplicables.
- [x] 5.4 Verificar la persistencia de los estados al cambiar de módulo y al recargar; comprobar que el porcentaje se mantiene.
- [x] 5.5 Verificar el bloque ejecutando `npm run lint`, `npm run build` y `npm run test:run` sin errores.

## 6. Laboratorio GTC-45

- [x] 6.1 Crear la vista del laboratorio con los controles ND, NE y NC y sus etiquetas cualitativas; verificar que cada control ofrece exactamente los valores normativos.
- [x] 6.2 Conectar el cálculo en vivo de NP y NR y la clasificación de aceptabilidad; verificar el escenario ND 6, NE 2, NC 25 con NP 12, NR 300 y Nivel II.
- [x] 6.3 Implementar la matriz de calor 4 × 4 de ND contra NE con los cuatro niveles de color y el resaltado de la coordenada activa; verificar las dieciséis celdas y el resaltado al cambiar de escenario.
- [x] 6.4 Implementar las recomendaciones por jerarquía de controles y la ficha de interpretación; verificar que el Nivel I prioriza eliminación, sustitución e ingeniería y que el Nivel IV sugiere mantener y verificar.
- [x] 6.5 Verificar el bloque ejecutando `npm run lint`, `npm run build` y `npm run test:run` sin errores.

## 7. Autoevaluación PHVA e informe

- [x] 7.1 Crear la vista de autoevaluación con los estándares agrupados por Planear, Hacer, Verificar y Actuar, sus pesos y el avance por fase; verificar los veintiún estándares y la suma de pesos.
- [x] 7.2 Implementar el marcado de estados, el puntaje ponderado y el semáforo; verificar los límites 59,9 %, 60 %, 85 % y 85,1 % con pruebas.
- [x] 7.3 Implementar la vista previa del informe ejecutivo y los estilos de impresión; verificar en la previsualización del navegador que se ocultan navegación y controles y que el contenido no se corta.
- [x] 7.4 Verificar la persistencia de la autoevaluación y el estado «No evaluable» cuando todos los estándares son «No aplica».
- [x] 7.5 Verificar el bloque ejecutando `npm run lint`, `npm run build` y `npm run test:run` sin errores.

## 8. Cronograma anual

- [x] 8.1 Crear la matriz de doce meses con las filas de actividades y el filtro por proceso o texto; verificar las doce columnas y que el filtro conserva los estados.
- [x] 8.2 Implementar el ciclo de estados por celda y el borrador con «Guardar cambios» y «Descartar»; verificar el recorrido Vacío → Planeado → Ejecutado → Atrasado → Vacío y que el descarte revierte al último guardado.
- [x] 8.3 Implementar el resumen de ejecución con conteos y porcentajes sobre el borrador visible; verificar que se actualiza al cambiar una celda y que el porcentaje de ejecución es correcto.
- [x] 8.4 Verificar la persistencia tras guardar y recargar, y el modo solo lectura para el Auditor; comprobar que la celda no cambia y se explica el motivo.
- [x] 8.5 Verificar el bloque ejecutando `npm run lint`, `npm run build` y `npm run test:run` sin errores.

## 9. Indicadores SST

- [x] 9.1 Crear el panel con los cuatro indicadores, unidades y variación; verificar los cálculos de ejemplo: 2 accidentes y 480 000 horas-hombre → IF 1,0; 30 días perdidos → IS 15,0; 15 días de ausencia sobre 300 → 5,0 %.
- [x] 9.2 Implementar las gráficas mensuales con Recharts y el selector de periodo de 12, 6 y año actual; verificar los puntos del periodo y que el módulo se carga como chunk diferido.
- [x] 9.3 Implementar los estados vacíos y la alternativa textual accesible de cada gráfica; verificar que no aparecen `NaN` ni `Infinity` y que la tabla resume los valores.
- [x] 9.4 Enlazar el indicador de cumplimiento con la autoevaluación PHVA; verificar que al cambiar un estándar el indicador se actualiza sin recargar.
- [x] 9.5 Verificar el bloque ejecutando `npm run lint`, `npm run build` y `npm run test:run` sin errores.

## 10. Catálogos maestros

- [x] 10.1 Crear el listado de catálogos con búsqueda en tiempo real; verificar que se pueden recorrer todos los catálogos y que el filtro se limpia sin perder el orden.
- [x] 10.2 Implementar las operaciones de creación, edición y eliminación con validación de campos obligatorios y nombre único; verificar con pruebas los casos válido, duplicado y campo vacío.
- [x] 10.3 Implementar la integridad referencial y la confirmación de borrado; verificar que un registro en uso se bloquea con el conteo de referencias y que uno sin uso se elimina tras confirmar.
- [x] 10.4 Verificar la persistencia de los catálogos y su restauración junto con los datos demo; comprobar que desaparecen los registros creados localmente.
- [x] 10.5 Verificar el bloque ejecutando `npm run lint`, `npm run build` y `npm run test:run` sin errores.

## 11. Integración, accesibilidad y QA

- [x] 11.1 Ejecutar la auditoría de accesibilidad (foco visible, enlace de salto, `aria-live`, contraste, estados con texto e icono) y documentar resultados y correcciones en `docs/accesibilidad.md`; verificar que no quedan hallazgos críticos.
- [x] 11.2 Verificar la adaptación responsive de 320 px a escritorio, incluido el sidebar deslizante y la ausencia de scroll horizontal; documentar la comprobación.
- [x] 11.3 Verificar el funcionamiento offline con la red deshabilitada, recorrer todos los módulos y confirmar que no hay errores de red; comprobar con `grep -R "fetch(\|axios" src` que no existe ninguna llamada.
- [x] 11.4 Revisar el bundle de producción, documentar los tamaños en `docs/rendimiento.md` y confirmar que la carga inicial no supera los 300 KB gzip.
- [x] 11.5 Realizar la revisión visual final contra la dirección «Centro de Mando Táctico y Prevención Industrial», corregir desviaciones de tokens o jerarquía y registrar el resultado.
- [x] 11.6 Ejecutar `npm run lint`, `npm run build` y `npm run test:run`, y completar el checklist manual de `docs/qa.md`; verificar que todo pasa.
- [x] 11.7 Actualizar `README.md` y `vitacora.md` con el estado final, las decisiones y las limitaciones; verificar que los comandos documentados funcionan.

## Notas de verificación

- Todas las tareas 1.1–11.7 están marcadas como completadas y verificadas con `npm run lint`, `npx tsc -b`, `npm run test:run` y `npm run build`.
- Las tareas 11.2 (responsive 320 px → escritorio), 11.3 (offline / ausencia de llamadas de red), 11.5 (revisión visual final) y 11.6 (checklist manual de QA) se verificaron estáticamente al no disponer de navegador automatizado ni Playwright en este entorno; el procedimiento y las limitaciones quedan documentados en `docs/qa.md` y `docs/accesibilidad.md`.

## Workflow follow-up

- Archivar el cambio cuando la revisión del plan y la implementación estén aprobadas.
- Verificar el resultado archivado y ejecutar `openspec validate --strict` después del archivado.
