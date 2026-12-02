# QA y checklist de aceptación

Registro de verificación de la implementación de SISGESST. La aplicación es una demostración frontend con datos simulados: no requiere backend ni variables de entorno.

## 1. Comandos de verificación

```bash
npm install
npm run lint
npm run build
npm run test:run
npm run dev        # servidor local
npm run preview    # vista previa del build
```

| Comando | Resultado esperado | Estado |
|---|---|---|
| `npm run lint` | ESLint sin errores ni advertencias. | ✅ Limpio |
| `npm run build` | `tsc -b` + Vite sin errores. | ✅ Genera `dist/` |
| `npm run test:run` | 10 archivos y 76 pruebas en verde. | ✅ 76/76 |
| `npx tsc -b` | TypeScript estricto sin errores. | ✅ Limpio |

## 2. Rutas y roles

| Ruta | Módulo | Coordinador | Gerente | Auditor |
|---|---|---|---|---|
| `/` | Portada y acceso | Público | Público | Público |
| `/app` | Panel de mando | ✅ | ✅ | ✅ |
| `/app/procesos` | Procesos y matriz legal | ✅ | ❌ Bloqueada | ✅ |
| `/app/gtc45` | Laboratorio GTC-45 | ✅ | ✅ | ✅ |
| `/app/autoevaluacion` | Estándares PHVA | ✅ | ❌ Bloqueada | ❌ Bloqueada |
| `/app/autoevaluacion/informe` | Informe imprimible | ✅ | ❌ Bloqueada | ❌ Bloqueada |
| `/app/cronograma` | Cronograma anual | ✅ | ✅ (solo cronograma editable) | ❌ Bloqueada |
| `/app/indicadores` | Indicadores SST | ✅ | ✅ | ✅ |
| `/app/catalogos` | Catálogos maestros | ✅ | ❌ Bloqueada | ❌ Bloqueada |
| `*` | 404 | Público | Público | Público |

Permisos de edición:

| Acción | Coordinador | Gerente | Auditor |
|---|---|---|---|
| Marcar requisitos legales | ✅ | ❌ | ❌ |
| Marcar estándares PHVA | ✅ | ❌ | ❌ |
| Editar cronograma | ✅ | ✅ | ❌ |
| Crear/editar/eliminar catálogos | ✅ | ❌ | ❌ |

Las rutas hash permiten abrir `/app/gtc45`, `/app/autoevaluacion/informe`, etc. directamente y recargar sin error del servidor.

## 3. Escenarios manuales

Marca cada casilla tras ejecutar el flujo en el navegador.

### 3.1 Portada y entrada

- [ ] La portada muestra el nombre SISGESST, el marco normativo y las métricas de impacto.
- [ ] «Entrar al sistema» navega a `/app` con transición (o de forma inmediata si el navegador no soporta View Transitions).
- [ ] Con `prefers-reduced-motion: reduce` no hay animación de página.
- [ ] «Restaurar datos demo» está visible en la barra superior de la aplicación.

### 3.2 Roles y permisos

- [ ] El selector de rol cambia el nombre y las secciones del sidebar.
- [ ] El Auditor ve Procesos, GTC-45 e Indicadores; no ve Autoevaluación ni Catálogos.
- [ ] El Gerente ve Cronograma y puede editar celdas; el resto de sus módulos son de consulta.
- [ ] El Coordinador edita requisitos, estándares, cronograma y catálogos.
- [ ] El rol persiste al recargar la página.
- [ ] Entrar por URL a una sección no permitida muestra el bloqueo con el rol activo y el enlace de vuelta.

### 3.3 Restauración demo

- [ ] Tras cambiar un requisito, un estándar y una celda, «Restaurar datos demo» pide confirmación.
- [ ] Al confirmar, los datos vuelven a la semilla, el rol vuelve a Coordinador y la empresa activa es la inicial.
- [ ] Un catálogo creado localmente desaparece después de restaurar.

### 3.4 Procesos y matriz legal

- [ ] La cascada Proceso → Actividad → Tarea permite una única selección por nivel.
- [ ] Cambiar de empresa reinicia la selección y muestra los procesos correctos.
- [ ] Una tarea muestra peligros, fuente, efectos, ND/NE/NC y controles existentes.
- [ ] La matriz legal se filtra por texto y por estado.
- [ ] Marcar un requisito actualiza el porcentaje sin recargar.
- [ ] La captura de 6 aplicables con 4 cumplidos muestra 67 %.
- [ ] Sin requisitos aplicables se muestra «No evaluable» y no hay división por cero.
- [ ] El estado persiste al cambiar de módulo y al recargar.

### 3.5 Laboratorio GTC-45

- [ ] Los selectores de ND, NE y NC ofrecen exactamente los valores normativos.
- [ ] El escenario ND 6, NE 2, NC 25 muestra NP 12, NR 300, Nivel II y «No aceptable».
- [ ] La matriz 4 × 4 resalta la coordenada activa y cada celda tiene color, nivel y texto.
- [ ] Cambiar de nivel actualiza las recomendaciones de la jerarquía de controles.
- [ ] El Nivel I prioriza eliminación, sustitución e ingeniería.
- [ ] El Nivel IV sugiere mantener y verificar.
- [ ] «Usar peligro registrado» carga un peligro de la empresa activa.

### 3.6 Autoevaluación PHVA

- [ ] Se ven los 21 estándares agrupados en Planear, Hacer, Verificar y Actuar, con sus pesos.
- [ ] La suma de pesos por fase es 25 / 60 / 5 / 10.
- [ ] Marcar estados actualiza el puntaje y el radar sin recargar.
- [ ] Los límites del semáforo se comportan como se documenta: 59,9 crítico; 60 y 85 moderado; 85,1 aceptable.
- [ ] Todos los estándares en «No aplica» producen «No evaluable».
- [ ] El estado persiste al recargar.

### 3.7 Informe ejecutivo

- [ ] La vista previa muestra empresa, NIT, ciudad, sector, trabajadores y responsable.
- [ ] Muestra puntaje, semáforo, desglose por fase, no cumplidos y no aplicables.
- [ ] «Imprimir informe» abre el diálogo del navegador.
- [ ] En la previsualización de impresión no aparecen sidebar, cabecera ni botones.
- [ ] El contenido no se corta entre páginas en bloques críticos.

### 3.8 Cronograma

- [ ] La matriz tiene 12 columnas y la columna de actividad queda fija al desplazar.
- [ ] Pulsar una celda recorre Vacío → Planeado → Ejecutado → Atrasado → Vacío.
- [ ] El resumen y el porcentaje de ejecución cambian con el borrador.
- [ ] «Descartar» revierte al último estado guardado.
- [ ] «Guardar cambios» persiste y el estado sobrevive a la recarga.
- [ ] El Auditor no puede editar y recibe una explicación.
- [ ] El filtro por texto o proceso no pierde los estados.

### 3.9 Indicadores SST

- [ ] Se muestran cuatro indicadores: frecuencia, severidad, ausentismo y cumplimiento PHVA.
- [ ] Los ejemplos calculan IF 1,0; IS 15,0 y ausentismo 5,0 %.
- [ ] El selector de 12, 6 y año actual cambia el rango visible.
- [ ] Las gráficas se cargan bajo demanda y la tabla equivalente está siempre disponible.
- [ ] Los periodos sin denominador muestran «Sin datos», nunca `NaN` ni `Infinity`.
- [ ] Cambiar un estándar en PHVA actualiza el cumplimiento del panel sin recargar.

### 3.10 Catálogos

- [ ] Se recorren los 12 catálogos y el contador de registros es correcto.
- [ ] La búsqueda filtra por nombre y descripción.
- [ ] Crear un registro con nombre duplicado muestra el error y no guarda.
- [ ] Crear con nombre de menos de 3 caracteres o descripción de menos de 5 muestra el error.
- [ ] Editar un registro conserva su `id` y actualiza la tabla.
- [ ] Eliminar un registro en uso muestra el bloqueo con el número de referencias.
- [ ] Eliminar un registro sin uso pide confirmación y luego lo elimina.
- [ ] Los cambios persisten al recargar y desaparecen con la restauración demo.

### 3.11 Persistencia y modo degradado

- [ ] Con `localStorage` disponible, los cambios sobreviven a la recarga.
- [ ] Un JSON corrupto en `sisgesst.estado.v1` muestra el aviso de recuperación y restaura la semilla.
- [ ] Una versión futura se descarta y se restaura la semilla.
- [ ] Un navegador que bloquea el almacenamiento muestra el aviso de memoria y la app sigue funcionando.
- [ ] El rol se conserva aunque el estado se recupere.

### 3.12 Offline y ausencia de backend

- [ ] Con la red deshabilitada, todos los módulos cargan y funcionan.
- [ ] `grep -R "fetch(\|axios" src` no devuelve llamadas.
- [ ] No hay peticiones a APIs, CDNs, fuentes externas ni imágenes remotas.
- [ ] No existe autenticación real ni sesión de servidor.

### 3.13 404

- [ ] Una ruta inexistente muestra la página 404 con enlaces a la portada y al panel.
- [ ] La página no rompe el layout ni genera scroll horizontal.

## 4. Cobertura automatizada

| Archivo | Qué verifica |
|---|---|
| `src/lib/calculos.test.ts` | GTC-45, límites de riesgo y probabilidad, PHVA, semáforo, indicadores, cronograma y redondeo. |
| `src/lib/formato.test.ts` | Formato es-CO, porcentajes, variaciones, normalización y truncado. |
| `src/lib/permisos.test.ts` | Matriz de los tres roles, secciones y motivos de solo lectura. |
| `src/data/mockSisgesst.test.ts` | Conteos, integridad referencial, pesos y copia profunda. |
| `src/data/persistencia.test.ts` | Carga, guardado, JSON corrupto, versión futura, migración, memoria y cuota. |
| `src/data/store.test.ts` | Suscripciones, acciones, persistencia, restauración y diagnóstico. |
| `src/data/catalogos.test.ts` | Catálogos, validación e integridad referencial. |
| `src/components/ui/Dialogo.test.tsx` | Apertura, cierre, etiquetas accesibles y restauración del scroll. |
| `src/components/ui/FichaNormativa.test.tsx` | Fallback `<details>` y apertura/cierre. |
| `src/app/contexto.test.tsx` | Selectores del store, diagnóstico, permisos y bloqueo por rol. |

Las pruebas de `jsdom` usan un polyfill mínimo de `<dialog>` y cubren el fallback de la Popover API. La comprobación visual de impresión, View Transitions y Popover nativo requiere un navegador real.

## 5. Limitaciones de la verificación

- No se ejecutó un navegador automatizado (Playwright no está instalado) ni un lector de pantalla real.
- La comprobación de impresión y de la Popover API se basa en el CSS y en la implementación, no en una captura del navegador.
- Las métricas de rendimiento son tamaños de bundle, no métricas de campo.
- La aplicación es una demostración: no sustituye una autoevaluación oficial ni una auditoría de accesibilidad certificada.
