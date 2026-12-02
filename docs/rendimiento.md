# Rendimiento y empaquetado

Medición realizada con `npm run build` (Vite 8.4.0, Rolldown) el 1 de diciembre de 2026. La aplicación es estática: no hay SSR, backend, fuentes externas, imágenes remotas ni peticiones de red en tiempo de ejecución.

## 1. Resultado del build

| Archivo | Tamaño mínimo | gzip | Carga |
|---|---:|---:|---|
| `dist/index.html` | 0,72 kB | 0,43 kB | Inicial |
| `dist/assets/index-*.css` | 61,17 kB | 11,41 kB | Inicial |
| `dist/assets/index-*.js` | 572,94 kB | 163,61 kB | Inicial |
| `dist/assets/GraficasIndicadores-*.js` | 413,81 kB | 117,60 kB | Bajo demanda |

**Carga inicial total: ≈ 175,5 kB gzip** (HTML + CSS + JS principal), por debajo del presupuesto de 300 kB gzip definido en las tareas. El chunk de gráficas solo se descarga al entrar en `/app/indicadores`.

> El reporter de Vite advierte que un chunk supera los 500 kB **sin comprimir**. Es el chunk principal; en gzip queda en 163,61 kB. La advertencia es informativa y no incumple el presupuesto de la tarea.

## 2. Estrategia aplicada

### División de código

- `IndicadoresPage` importa `GraficasIndicadores` con `React.lazy` y `Suspense`. Recharts y sus dependencias quedan en un chunk independiente que no bloquea la portada, el panel ni el resto de módulos.
- El radar PHVA es un SVG propio (`RadarPhva.tsx`), sin librería de gráficas ni de animación, para evitar peso en el panel.
- El router usa `createHashRouter`: no requiere reescrituras del servidor y permite abrir rutas profundas en hosting estático.

### Dependencias

| Dependencia | Uso | Peso |
|---|---|---|
| React 19 + React DOM | Interfaz | Núcleo del chunk principal. |
| react-router 8 | Rutas hash y navegación | Parte del chunk principal. |
| lucide-react | Iconografía | Tree-shaking por icono. |
| recharts 3 | Gráficas de indicadores | Chunk diferido de 117,60 kB gzip. |
| tailwindcss 4 | Tokens y utilidades | CSS de 11,41 kB gzip. |
| clsx + tailwind-merge | Composición de clases | Utilidades mínimas. |

No se usan librerías de animación, estado global, internacionalización ni componentes de terceros adicionales.

### Renderizado

- Store externo con `useSyncExternalStore` y selectores memoizados por referencia de estado: cambiar el rol no re-renderiza a los consumidores de empresas, y las colecciones derivadas no provocan bucles.
- Cálculos (`calcularPuntajePhva`, `calcularIndicadores`, `resumirCronograma`, filtros) envueltos en `useMemo` donde el coste es proporcional al tamaño de la colección.
- El cronograma mantiene el borrador en estado local: escribir celdas no persiste hasta «Guardar cambios» y no reescribe `localStorage` en cada clic.
- El autoguardado agrupa ráfagas de cambios con un retardo de 150 ms y fuerza la escritura en `pagehide`/`visibilitychange`.

### CSS y fuentes

- Tailwind CSS v4 con tokens CSS-first; el CSS final se genera solo con las utilidades usadas.
- Tipografías del sistema (`ui-sans-serif`, `ui-monospace`): cero peticiones a Google Fonts ni a CDNs.
- Fondos y retículas con gradientes CSS; no hay imágenes de fondo.
- `prefers-reduced-motion` evita animaciones costosas y el desplazamiento suave.

### Interacción

- View Transitions nativas (`document.startViewTransition`) sin polyfill ni librería; si no existe o el usuario prefiere movimiento reducido, la navegación es inmediata.
- Popover API nativa para fichas normativas, con fallback `<details>`.
- `isAnimationActive={false}` en las líneas de Recharts para evitar trabajo de animación al cambiar de periodo.

## 3. Presupuesto y verificación

| Métrica | Presupuesto | Resultado |
|---|---:|---:|
| Carga inicial gzip | ≤ 300 kB | ≈ 175,5 kB ✅ |
| Chunk diferido de gráficas | No bloquear la carga inicial | 117,60 kB gzip, solo en indicadores ✅ |
| CSS gzip | ≤ 30 kB | 11,41 kB ✅ |
| Peticiones de red en runtime | 0 | 0 ✅ |
| Imágenes remotas / fuentes externas | 0 | 0 ✅ |

Verificación reproducible:

```bash
npm run build
du -h dist/assets/* | sort -h
```

## 4. Limitaciones de la medición

- No se ejecutó Lighthouse ni WebPageTest en este entorno; los datos son tamaños de bundle y decisiones de arquitectura, no métricas de campo (LCP, INP, CLS).
- El rendimiento percibido puede variar según el equipo y el navegador; la aplicación no depende de la red después de cargar el bundle.
- El chunk de Recharts es el mayor coste bajo demanda; si el panel de indicadores dejara de necesitar gráficas, podría eliminarse por completo.
