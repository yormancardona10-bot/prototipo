# Datos simulados y persistencia local

SISGESST es una demostración **100 % frontend**. No existe backend, API, autenticación ni envío de información: todas las entidades viven en memoria y se serializan en `localStorage`. Este documento describe el esquema, los volúmenes de la semilla y las reglas de persistencia implementadas en `src/data/`.

## 1. Fuente de verdad

| Archivo | Responsabilidad |
|---|---|
| `src/data/types.ts` | Contrato tipado de todas las entidades y acciones. |
| `src/data/mockSisgesst.ts` | Semilla demo coherente y función `crearEstadoDemo()`. |
| `src/data/persistencia.ts` | Claves, validación, migración y adaptador en memoria. |
| `src/data/store.ts` | Store externo, reducción de acciones y autoguardado. |
| `src/data/catalogos.ts` | Metadatos, validación e integridad de catálogos. |

La semilla se copia en profundidad al crear el estado demo: modificar la aplicación nunca altera la constante original ni afecta a otra pestaña.

## 2. Entidades

| Entidad | Campos principales | Relación |
|---|---|---|
| `Empresa` | nombre, NIT, ciudad, sector, tamaño, trabajadores, responsable SST | Raíz de la mayoría de los datos. |
| `Proceso` | empresa, nombre, responsable, tipo | Pertenece a una empresa. |
| `Actividad` | proceso, nombre | Pertenece a un proceso. |
| `Tarea` | actividad, nombre, descripción, frecuencia | Pertenece a una actividad. |
| `Peligro` | tarea, categoría GTC-45, descripción, fuente, efectos, ND, NE, NC | Pertenece a una tarea. |
| `Control` | peligro, tipo de la jerarquía, descripción | Mitiga un peligro. |
| `Requisito` | código, norma, artículo, descripción, categoría | Catálogo legal global. |
| `RequisitoEmpresa` | empresa, requisito, estado | Pivote empresa ↔ requisito. |
| `Estandar` | fase PHVA, código, nombre, descripción, peso, referencia | Catálogo global de 21 estándares. |
| `EvaluacionEstandar` | empresa, estándar, estado | Pivote empresa ↔ estándar. |
| `FilaCronograma` | empresa, proceso, actividad, nombre, doce meses | Plan anual por empresa. |
| `RegistroMensual` | empresa, año, mes, accidentes, días perdidos, horas-hombre, ausencias, días programados | Serie mensual de indicadores. |
| `CatalogoItem` | catálogo, nombre, descripción, activo | Registro de uno de los 12 catálogos. |
| `EstadoSisgesst` | versión, rol, empresa activa y las colecciones anteriores | Estado raíz persistido. |

Los estados cerrados usan uniones de literales, nunca `enum`:

- `EstadoRequisito` y `EstadoEstandar`: `cumple | no-cumple | no-aplica`.
- `EstadoCelda`: `vacio | planeado | ejecutado | atrasado`.
- `FasePhva`: `planear | hacer | verificar | actuar`.
- `Rol`: `coordinador | gerente | auditor`.

## 3. Volumen de la semilla

| Colección | Cantidad | Detalle |
|---|---:|---|
| Empresas | 3 | Metalistería, alimentos y servicios; tamaños y ciudades distintas. |
| Procesos | 12 | Cuatro por empresa. |
| Actividades | 24 | Dos por proceso. |
| Tareas | 36 | Tres por actividad. |
| Peligros | 36 | Uno por tarea, con ND, NE y NC válidos. |
| Controles | 80 | Entre dos y tres controles por peligro. |
| Requisitos legales | 40 | Decreto 1072, Ley 1562, Resolución 0312 y normas asociadas. |
| Requisitos por empresa | 120 | 40 requisitos × 3 empresas. |
| Estándares mínimos | 21 | Pesos: Planear 25, Hacer 60, Verificar 5, Actuar 10. |
| Evaluaciones | 63 | 21 estándares × 3 empresas. |
| Filas de cronograma | 24 | Ocho por empresa, con doce meses cada una. |
| Registros mensuales | 36 | Doce meses × 3 empresas. |
| Registros de catálogo | 54 | Repartidos en 12 catálogos. |

La suma de pesos de los 21 estándares es exactamente 100 y se verifica en `src/data/mockSisgesst.test.ts`, junto con los conteos y la integridad de las relaciones Proceso → Actividad → Tarea → Peligro → Control.

## 4. Reglas de negocio representadas

### GTC-45

- `NP = ND × NE`, con ND ∈ {10, 6, 2, 0} y NE ∈ {4, 3, 2, 1}.
- `NR = NP × NC`, con NC ∈ {100, 60, 25, 10}.
- Niveles de riesgo: I (600–4000), II (150–599), III (40–149) y IV (0–39).
- Los límites se prueban en 600/599, 150/149 y 40/39.

### Resolución 0312 de 2019

- Puntaje = peso de los estándares en «Cumple» ÷ peso de los estándares aplicables × 100.
- «No aplica» se excluye del numerador y del denominador.
- Si el peso aplicable es cero, el puntaje es `null` y la interfaz muestra «No evaluable».
- Semáforo: crítico < 60 %, moderadamente aceptable de 60 % a 85 % inclusive, aceptable > 85 %.
- El puntaje se redondea a un decimal.

### Indicadores SST

- `IF = (accidentes × 240 000) / horas-hombre`.
- `IS = (días perdidos × 240 000) / horas-hombre`.
- `Ausentismo = (días de ausencia / días programados) × 100`.
- Cualquier denominador cero o valor no finito produce `null`; la UI muestra «Sin datos» y nunca `NaN` ni `Infinity`.

### Cronograma

- Ciclo por celda: Vacío → Planeado → Ejecutado → Atrasado → Vacío.
- Los cambios se acumulan en un borrador local; solo «Guardar cambios» los lleva al store y a `localStorage`.
- «Descartar» revierte al último estado guardado.
- El resumen se calcula sobre las filas visibles: porcentaje de ejecución y de atraso sobre lo programado.

## 5. Persistencia

### Claves y versión

| Clave | Contenido |
|---|---|
| `sisgesst.estado.v1` | JSON completo de `EstadoSisgesst` con `version: 1`. |
| `sisgesst.rol.v1` | Rol activo (`coordinador`, `gerente` o `auditor`). |

El rol se guarda de inmediato al cambiarlo; el resto del estado se guarda con un retardo de **150 ms** para agrupar ráfagas de cambios. `pagehide` y `visibilitychange` fuerzan la escritura pendiente.

### Carga

1. Sin almacén disponible → semilla demo y diagnóstico `memoria`.
2. Sin datos guardados → semilla demo y diagnóstico `ok`.
3. JSON válido con versión 1 → se usa tal cual.
4. Versión 0 → se migra conservando rol, empresa y colecciones reconocidas; se completan catálogos y campos faltantes.
5. Versión futura, JSON corrupto o forma inválida → semilla demo y diagnóstico `recuperado`.

La interfaz avisa mediante `AvisoAlmacenamiento` cuando el modo es `memoria` o `recuperado`. La aplicación nunca lanza una excepción hacia React por un fallo de almacenamiento.

### Restauración demo

«Restaurar datos demo» ejecuta la acción `restaurarDemo`, que reemplaza el estado por una copia profunda de la semilla, vuelve al rol `coordinador`, persiste de inmediato y conserva la empresa activa de la semilla. Los registros creados localmente en catálogos desaparecen.

## 6. Integridad referencial de catálogos

Antes de eliminar un registro se cuentan sus referencias:

| Catálogo | Referencias contadas |
|---|---|
| Estándares | `Estandar.nombre`. |
| Resoluciones y requisitos legales | `Requisito.norma`. |
| Categorías de peligro | `Peligro.categoria`. |
| Tipos de peligro | `Peligro.descripcion`. |
| Medidas de intervención | `Control.tipo`. |
| Frecuencias | `Tarea.frecuencia`. |
| Tipos de indicador | Nombres canónicos del panel. |

Si el conteo es mayor que cero, la eliminación se bloquea y se explica el número de referencias. El nombre es único por catálogo (comparación normalizada sin tildes ni mayúsculas); la descripción exige al menos cinco caracteres.

## 7. Limitaciones conocidas

- Los datos son ficticios y no representan empresas reales.
- Solo hay tres empresas y tres roles; no se pueden crear empresas ni usuarios.
- `localStorage` es por navegador y por origen: no se sincroniza entre dispositivos ni pestañas.
- En modo privado o con cuota agotada, los cambios viven solo durante la sesión.
- No hay migraciones de datos reales ni cifrado: el contenido es visible desde las herramientas del navegador.
