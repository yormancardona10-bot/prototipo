# Sistema visual — Centro de Mando Táctico y Prevención Industrial

La identidad de SISGESST combina la densidad informativa de un centro de mando con la legibilidad de una herramienta operativa: superficies oscuras, retícula técnica sutil, acentos semánticos de riesgo y cifras tabulares. Todo el sistema se define en `src/index.css` con tokens CSS-first de Tailwind CSS v4.

## 1. Principios

1. **La información manda.** La jerarquía se construye con tamaño, peso y contraste; los adornos nunca compiten con las cifras.
2. **El color es semántico.** Verde, ámbar, rojo y azul significan seguro, aviso, crítico e informativo. No se usan como decoración.
3. **Densidad controlada.** Tablas, matrices y tarjetas KPI comparten radios pequeños, bordes finos y espaciado consistente.
4. **Números estables.** Todos los indicadores usan `font-variant-numeric: tabular-nums` para evitar saltos al actualizar.
5. **Movimiento discreto.** Las transiciones existen para orientar, no para llamar la atención; se desactivan con `prefers-reduced-motion`.

## 2. Tokens

Definidos en `@theme` (`src/index.css`):

| Token | Valor | Uso |
|---|---|---|
| `--color-fondo` | `#0a0f15` | Fondo global. |
| `--color-fondo-2` | `#0c141e` | Barras, cabeceras y zonas hundidas. |
| `--color-superficie` | `#111a24` | Tarjetas y paneles. |
| `--color-superficie-2` | `#16222f` | Tarjetas elevadas, hover y diálogos. |
| `--color-superficie-3` | `#1c2b3d` | Controles seleccionados y capas altas. |
| `--color-borde` | `#243244` | Bordes por defecto. |
| `--color-borde-fuerte` | `#36516e` | Bordes de controles y separadores relevantes. |
| `--color-texto` | `#e7eef8` | Texto principal. |
| `--color-tenue` | `#9aadc2` | Texto secundario. |
| `--color-apagado` | `#8299b0` | Metadatos y ayudas. |
| `--color-apagado-claro` | `#93a4b8` | Encabezados de tabla y énfasis terciario. |
| `--color-acento` | `#2dd4bf` | Acción principal y foco. |
| `--color-acento-2` | `#7ff5e3` | Hover del acento. |
| `--color-seguro` | `#22c55e` | Cumple, ejecutado, nivel IV. |
| `--color-aviso` | `#f59e0b` | Moderado, planeado, nivel III. |
| `--color-critico` | `#ef4444` | No cumple, atrasado, nivel I. |
| `--color-info` | `#38bdf8` | Información y nivel II. |
| `--color-naranja` | `#fb923c` | Acento auxiliar de riesgos altos. |

Radios: `--radius-tarjeta: 12px` y `--radius-control: 8px`. Tipografías: `--font-sans` del sistema y `--font-mono` para códigos, NIT y referencias normativas.

### Contraste verificado (WCAG 2.2)

| Combinación | Ratio | Nivel |
|---|---:|---|
| Texto `#e7eef8` sobre fondo `#0a0f15` | 16,47:1 | AAA |
| Texto `#e7eef8` sobre superficie `#111a24` | 15,02:1 | AAA |
| Tenue `#9aadc2` sobre fondo | 8,36:1 | AAA |
| Tenue `#9aadc2` sobre superficie | 7,63:1 | AAA |
| Apagado `#8299b0` sobre fondo | 6,53:1 | AA |
| Apagado `#8299b0` sobre superficie | 5,96:1 | AA |
| Apagado `#8299b0` sobre superficie 2 `#16222f` | 5,47:1 | AA |
| Acento `#2dd4bf` sobre fondo | 10,33:1 | AAA |
| Seguro `#22c55e` sobre fondo | 8,44:1 | AAA |
| Aviso `#f59e0b` sobre fondo | 8,95:1 | AAA |
| Crítico `#ef4444` sobre fondo | 5,11:1 | AA |
| Texto oscuro `#04241f` sobre acento | 8,83:1 | AAA |

Los textos sobre fondos translúcidos (`bg-seguro/10`, `bg-critico/15`) mantienen el color de texto claro del token correspondiente; el peor caso documentado (rojo sobre fondo) sigue superando AA para texto normal.

## 3. Tipografía y cifras

- Escala compacta: 9–11 px para metadatos, 12–14 px para contenido, 16–24 px para títulos y 24–36 px para cifras KPI.
- Títulos con `letter-spacing: -0.022em` y `text-wrap: balance`.
- Etiquetas de sección en mayúsculas con `letter-spacing: 0.14em` (`.etiqueta-seccion`).
- Clase `.tabular` para todas las cifras, incluidas tablas, matrices y gráficas.
- Códigos y referencias en `font-mono` con tamaño reducido.

## 4. Componentes y patrones

| Componente | Archivo | Patrón visual |
|---|---|---|
| Botón | `ui/Boton.tsx` | Cinco variantes, foco visible, icono opcional. |
| Botón táctico | `.btn-tactico-primario` / `.btn-tactico-secundario` | Gradiente cian, shimmer al hover, halo neón y vidrio translúcido; sin movimiento en alto contraste. |
| Slider de radio | `.slider-tactico` (`index.css`) | `<input type="range">` nativo con relleno, foco y pseudo-elementos separados para WebKit/Firefox. |
| Tarjeta | `ui/Tarjeta.tsx` | Panel con borde y cabecera opcional. |
| Insignia | `ui/Insignia.tsx` | Estado semántico con texto. |
| Tarjeta KPI | `ui/TarjetaKpi.tsx` | Container Query y variación con icono. |
| Bento | `.bento-tarjeta` (`index.css`) | Tarjeta con foco radial, elevación en hover y Container Query. |
| Barra de progreso | `ui/BarraProgreso.tsx` | Relleno semántico y valor textual. |
| Pestañas | `ui/Pestanas.tsx` | Navegación por teclado con `role="tab"`. |
| Diálogo | `ui/Dialogo.tsx` | `<dialog>` nativo con `showModal()`. |
| Ficha normativa | `ui/FichaNormativa.tsx` | Popover API con fallback `<details>`. |
| Estado vacío | `ui/EstadoVacio.tsx` | Icono, explicación y acción de recuperación. |
| Aviso | `ui/Aviso.tsx` | Cuatro tonos y cierre opcional. |

### Container Queries

`.kpi-tarjeta` declara `container-type: inline-size` y `container-name: kpi`. La tarjeta KPI mantiene la misma composición vertical en cualquier ancho —icono y etiqueta, cifra con unidad, comparativo y nota— y solo escala la cifra de `1.75rem` a `2rem` cuando el contenedor supera `17rem`. Así la lectura no cambia entre la barra lateral, el panel y el informe, y ninguna etiqueta queda comprimida a cuatro columnas. `.bento-tarjeta` sigue el mismo principio con `container-name: bento`.

### View Transitions

`useNavegacionConTransicion` usa `document.startViewTransition` cuando existe y respeta `prefers-reduced-motion`. Si la API no está disponible, la navegación ocurre directamente. Los enlaces internos usan `EnlaceTransicion`; el cambio de ruta no bloquea la interacción.

### Popover y diálogos

- La ficha normativa usa `popover="auto"`, Escape y clic fuera. Si `showPopover` no existe, se renderiza un `<details>` accesible con el mismo contenido.
- Los diálogos usan `<dialog>` nativo, `aria-labelledby`, `aria-describedby`, cierre con Escape y devolución del scroll al desmontarse.
- Los formularios de catálogos muestran errores con `role="alert"` y `aria-invalid`.

### Matriz de calor y cronograma

- La matriz GTC-45 usa celdas con color por nivel y coordenada activa resaltada; cada celda incluye texto, no solo color.
- Las celdas del cronograma muestran símbolo (`·`, `P`, `✓`, `!`) y color, con `aria-label` que describe el estado actual y el siguiente.
- La columna de actividad es `sticky` en tablas anchas; el contenedor permite desplazamiento horizontal sin desbordar la página.

## 5. Fondo y atmósfera

- `body` combina una aurora multicapa con cian al 13 %, azul industrial `#3B82F6` al 12 % y verde al 6 %. `aurora-flow` desplaza lentamente sus posiciones durante 18 s sin alterar el layout.
- `.reticula-tactica` dibuja una retícula fija de 32 px y un spotlight radial que sigue el puntero mediante una sola actualización por `requestAnimationFrame`, sin estado React.
- La portada mantiene `.fondo-tecnico` con máscara radial y halos locales; el bento añade un borde cónico animado solo durante hover o foco.
- El hero 3D usa fondo `#0a0f15`, niebla exponencial y tres luces frías; el `PointLight` cian pulsa y responde al puntero sin modificar la cámara.
- Sin imágenes, fuentes externas ni peticiones de red: todo el efecto es CSS y Three.js procedural.
- Alto contraste elimina aurora, retícula, shimmer y bordes animados. `prefers-reduced-motion` reduce globalmente animación y transición a 0,01 ms; el puntero deja de actualizar la retícula.

## 6. Impresión

En `@media print`:

- Se ocultan `.no-imprimir` (sidebar, cabecera, acciones y pies).
- Se muestra `.solo-imprimir`.
- El informe usa fondo blanco, texto oscuro, sin sombras y con `break-inside: avoid` en bloques (`.evitar-corte`).
- Los enlaces no se imprimen como URL y las tablas conservan su contenido textual.

## 7. Reglas de uso

1. No introducir colores fuera de los tokens; los semánticos solo representan su significado.
2. Todo estado debe incluir texto además de color.
3. Las cifras siempre llevan `.tabular` o la clase `cifra`.
4. Los controles interactivos conservan el foco visible global (`:focus-visible`).
5. Las tarjetas nuevas deben reutilizar `Tarjeta`/`TarjetaKpi` antes de crear variantes.
6. Cualquier animación nueva debe respetar `prefers-reduced-motion`.
7. Las vistas imprimibles deben probarse con contenido largo y tablas anchas.

## 8. Simulación volumétrica y voz local

- `SimuladorRadioPeligro3D` usa coordenadas demostrativas en metros y distancia euclídea sobre el plano. La semiesfera es una `SphereGeometry` unitaria escalada; no se reconstruye la escena al mover el slider.
- La dotación se reparte por pesos con el algoritmo de mayor resto: la suma siempre coincide con los trabajadores de la empresa. El resultado es una representación espacial demo, no un cálculo normativo de explosión ni una ubicación personal en tiempo real.
- La configuración origen/radio se guarda por empresa en la tienda y vuelve a Caldera Principal / 12 m con «Restaurar datos demo». Los estados «Dentro» y «Fuera» siempre aparecen como texto además del color.
- `useVozTacticaSST` exige `processLocally = true` y disponibilidad previa del paquete `es-CO`. No instala idiomas ni utiliza reconocimiento remoto. Si la API, el paquete o el permiso no están disponibles, la alternativa es `Ctrl+K`.
- Comandos admitidos: «Modo Térmico», «Modo normal», «Activar Tour», «Filtrar Riesgo Crítico» y «Ver Resolución 0312». La lista cerrada impide ejecutar frases arbitrarias.
- El asistente anuncia transcripción y resultado mediante una región `role="status"`, permite cancelar la comprobación/escucha y emite tonos procedurales solo cuando el audio táctico no está silenciado.
