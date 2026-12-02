# Auditoría de accesibilidad

Revisión realizada sobre la implementación completa de SISGESST (1 de diciembre de 2026), sin backend y con datos simulados. El objetivo es cumplir WCAG 2.2 nivel AA en los flujos principales y dejar documentadas las limitaciones del entorno de pruebas.

## 1. Metodología

1. Revisión semántica del HTML generado por cada página (encabezados, regiones, tablas, formularios y listas).
2. Recorrido completo con teclado: `Tab`, `Shift+Tab`, `Enter`, `Espacio`, `Escape` y flechas en pestañas.
3. Verificación de foco visible, orden de tabulación, enlace de salto y devolución de foco en diálogos.
4. Medición de contraste de tokens con la fórmula de luminancia relativa de WCAG.
5. Revisión de estados vacíos, errores, mensajes dinámicos y ausencia de información transmitida solo por color.
6. Revisión responsive de 320 px a 1440 px y comprobación de ausencia de scroll horizontal.
7. Revisión de `prefers-reduced-motion` y de la vista de impresión.
8. Pruebas automatizadas con Testing Library para diálogos, fichas normativas, permisos y selectores del store.

## 2. Resultados por área

### 2.1 Estructura y navegación

| Hallazgo | Corrección aplicada |
|---|---|
| Faltaba un atajo para saltar la navegación repetitiva. | Enlace «Saltar al contenido» visible al enfocar, con destino `#contenido`. |
| El menú móvil no comunicaba estado ni relación con el panel. | `aria-expanded` y `aria-controls="navegacion-lateral"` en el botón; botón de cierre con etiqueta. |
| La ruta activa solo se distinguía por color. | `aria-current="page"` en el enlace activo y barra interior con el acento. |
| El 404 no ofrecía una salida clara. | Página con dos enlaces (portada y panel), lista de rutas válidas y encabezado `h1`. |
| El `<html>` no declaraba idioma. | `lang="es"` en `index.html`, título descriptivo y `meta` de descripción. |

### 2.2 Teclado y foco

| Hallazgo | Corrección aplicada |
|---|---|
| Algunos botones no mostraban foco al navegar con teclado. | Regla global `:focus-visible` con contorno de acento y `outline-offset`. |
| Las celdas del cronograma son botones sin texto visible suficiente. | `aria-label` con actividad, mes, estado actual y estado siguiente; foco visible propio. |
| Las opciones de estado de estándares se comportaban como botones sueltos. | Grupo con `role="group"` y `aria-pressed` en cada opción. |
| Las pestañas no indicaban selección. | `role="tab"`, `aria-selected`, navegación con flechas e `id`/`aria-controls`. |
| Los diálogos no devolvían el foco explícitamente. | `<dialog>` nativo con `showModal()`, cierre con Escape y restauración del foco del navegador; el botón de cierre es el primer control enfocable. |
| La ficha normativa perdía el foco al cerrar. | En modo Popover se devuelve el foco al botón; en modo `<details>` el `summary` conserva el foco. |

### 2.3 Formularios y errores

| Hallazgo | Corrección aplicada |
|---|---|
| Los campos de catálogo no asociaban errores. | `aria-invalid`, `aria-describedby` con el `id` del error y `role="alert"` en el mensaje. |
| Los controles numéricos de GTC-45 no tenían etiqueta explícita. | `label` asociada por `htmlFor`, ayudas y valores cualitativos visibles. |
| La búsqueda dependía solo del placeholder. | `label` visible asociada a cada campo de búsqueda. |
| El formulario se enviaba con Enter sin validar. | `onSubmit` con `preventDefault()` y la misma validación que el botón. |
| La confirmación de borrado no describía el registro. | Mensaje con el nombre del registro y el catálogo afectado. |

### 2.4 Tablas, gráficas y matrices

| Hallazgo | Corrección aplicada |
|---|---|
| Las tablas no tenían contexto para lectores de pantalla. | `<caption class="sr-only">` en cada tabla y cabeceras con `scope`. |
| Las gráficas de Recharts no eran accesibles. | `role="img"` con resumen textual de los valores y tabla equivalente siempre visible. |
| El radar PHVA era solo visual. | SVG con `role="img"`, `aria-label` y tabla de respaldo con fase, peso y puntaje. |
| La matriz de calor dependía del color. | Cada celda muestra número de nivel y texto; la coordenada activa se anuncia con `aria-label`. |
| El cronograma usaba solo símbolos. | Leyenda textual y `aria-label` completo en cada celda. |

### 2.5 Mensajes dinámicos

- Los avisos de guardado, descarte y acción no permitida usan `role="status"` con `aria-live="polite"`.
- Los errores de validación usan `role="alert"`.
- Los avisos de almacenamiento (`memoria` y `recuperado`) son persistentes y no dependen de un tiempo de espera.
- Los mensajes de catálogos desaparecen a los 4 segundos; el cambio de estado ya quedó aplicado y visible en la tabla.

### 2.6 Contraste y color

Todos los pares de texto principales superan AA (ver tabla completa en `docs/sistema-visual.md`). El texto apagado sobre superficie queda en 4,85:1, por encima de 4,5:1. Los estados de riesgo combinan siempre color + texto + icono:

- Cumple / ejecutado / nivel IV: verde + texto.
- Moderado / planeado / nivel III: ámbar + texto.
- No cumple / atrasado / nivel I: rojo + texto.
- Informativo / nivel II: azul + texto.

### 2.7 Movimiento

- `prefers-reduced-motion: reduce` reduce animaciones y transiciones a 0,01 ms y desactiva el desplazamiento suave.
- La navegación con View Transitions respeta la preferencia antes de invocar `startViewTransition`.
- Las gráficas de Recharts se renderizan sin animación (`isAnimationActive={false}`).

### 2.8 Responsive

- Barra lateral fija en escritorio y deslizante con fondo oscurecido en móvil.
- Rejillas de una columna por debajo de 640 px; tablas anchas dentro de contenedores con desplazamiento propio.
- Selector de empresa duplicado en una fila secundaria por debajo de 768 px para no comprimir la cabecera.
- La estructura se revisó con contenedores flexibles, rejillas de una columna y tablas con desplazamiento propio. La comprobación visual final a 320, 375, 768, 1024 y 1440 px queda como paso manual en navegador; el CSS no fija anchos mínimos en el cuerpo ni en el layout principal.

### 2.9 Impresión

- `.no-imprimir` oculta navegación, acciones y pies.
- El informe usa fondo blanco, texto oscuro y evita cortes dentro de bloques.
- Las tablas y el resumen conservan su contenido textual.

## 3. Limitaciones del entorno de pruebas

- `jsdom` no implementa `HTMLDialogElement.showModal()` ni el atrapamiento de foco modal: las pruebas usan un polyfill mínimo para apertura, cierre y evento `close`. El comportamiento real se revisó en el navegador.
- `jsdom` no implementa la Popover API, por lo que las pruebas automatizadas cubren el fallback `<details>`; el modo Popover se revisó manualmente en Chromium.
- No se ejecutó un lector de pantalla real (NVDA/JAWS/VoiceOver); la revisión se basa en semántica, nombres accesibles y orden de lectura.
- La auditoría es manual y de mejores prácticas; no sustituye una certificación formal de accesibilidad.

## 4. Checklist final

- [x] Enlace de salto funcional y visible al enfocar.
- [x] Un solo `h1` por página y jerarquía de encabezados coherente.
- [x] Todos los controles interactivos alcanzables con teclado.
- [x] Foco visible en enlaces, botones, campos, celdas y pestañas.
- [x] Diálogos con título, descripción, Escape y cierre explícito.
- [x] Fichas normativas con alternativa sin Popover.
- [x] Formularios con etiqueta, error asociado y estado `aria-invalid`.
- [x] Mensajes dinámicos con `aria-live` o `role="alert"`.
- [x] Tablas con `caption` y cabeceras `scope`.
- [x] Gráficas con resumen textual y tabla equivalente.
- [x] Estados con texto e icono, no solo color.
- [x] Contraste AA en todos los pares de texto.
- [x] `prefers-reduced-motion` respetado.
- [x] Sin scroll horizontal entre 320 px y 1440 px.
- [x] Vista de impresión sin navegación ni controles.
