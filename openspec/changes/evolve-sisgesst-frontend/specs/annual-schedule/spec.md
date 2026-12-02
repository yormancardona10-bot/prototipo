# Spec Delta

## Purpose

Gestiona el cronograma anual de actividades del SG-SST en una matriz de doce meses, con estados conmutables por celda, guardado masivo y resumen de ejecución.

## ADDED Requirements

### Requirement: Matriz anual de doce meses

El sistema DEBE (MUST) mostrar las actividades del plan en filas y los meses de enero a diciembre en columnas, con una celda editable por combinación de actividad y mes.

#### Scenario: Visualización completa
- **WHEN** la persona abre el cronograma
- **THEN** ve las doce columnas mensuales y las actividades del plan con sus celdas de estado

#### Scenario: Actividad sin programación
- **WHEN** una actividad no tiene ningún mes programado
- **THEN** todas sus celdas aparecen en estado «Vacío»

### Requirement: Ciclo de estados por celda

Al pulsar una celda, el sistema DEBE (MUST) recorrer en orden los estados «Vacío», «Planeado», «Ejecutado» y «Atrasado», volviendo a «Vacío» después de «Atrasado».

#### Scenario: Recorrido completo
- **WHEN** la persona pulsa cuatro veces la misma celda
- **THEN** la celda pasa por «Planeado», «Ejecutado», «Atrasado» y regresa a «Vacío»

#### Scenario: Distinción visual
- **WHEN** una celda tiene estado distinto de «Vacío»
- **THEN** se distingue por color, texto y un indicador accesible, no solo por color

### Requirement: Edición sujeta al rol activo

Solo los roles con permiso de edición del cronograma DEBEN (MUST) poder cambiar celdas; el resto DEBE ver la matriz en solo lectura con una explicación.

#### Scenario: Rol sin permiso
- **WHEN** el rol activo es «Auditor ARL» y se pulsa una celda
- **THEN** el estado no cambia y se informa que el rol es de solo lectura

### Requirement: Guardado masivo de cambios

Los cambios de celdas DEBEN (MUST) acumularse como borrador con un indicador de cambios sin guardar, y DEBEN persistirse al pulsar «Guardar cambios»; la persona DEBE poder descartar el borrador.

#### Scenario: Indicador de cambios
- **WHEN** se modifica al menos una celda
- **THEN** se muestra que hay cambios sin guardar y se habilitan «Guardar cambios» y «Descartar»

#### Scenario: Guardado
- **WHEN** la persona pulsa «Guardar cambios»
- **THEN** el borrador se persiste y el indicador de cambios pendientes desaparece

#### Scenario: Descarte
- **WHEN** la persona pulsa «Descartar»
- **THEN** las celdas vuelven al último estado guardado

### Requirement: Resumen de ejecución anual

El sistema DEBE (MUST) mostrar, para el borrador visible, el conteo y el porcentaje de celdas planeadas, ejecutadas, atrasadas y vacías, y DEBE actualizarlo con cada cambio.

#### Scenario: Actualización del resumen
- **WHEN** se cambia una celda de «Planeado» a «Ejecutado»
- **THEN** los conteos y porcentajes del resumen se actualizan de inmediato

#### Scenario: Porcentaje de ejecución
- **WHEN** hay celdas planeadas y ejecutadas
- **THEN** se muestra el porcentaje de ejecución sobre el total programado

### Requirement: Filtro por proceso o actividad

El sistema DEBE (MUST) permitir filtrar las filas del cronograma por proceso o por texto de actividad sin perder los estados ya registrados.

#### Scenario: Filtro aplicado
- **WHEN** la persona escribe el nombre de un proceso
- **THEN** solo se muestran sus actividades y el resumen se recalcula sobre las filas visibles

### Requirement: Persistencia del cronograma

Los estados guardados DEBEN (MUST) conservarse al cambiar de módulo, al cambiar de rol y al recargar la página.

#### Scenario: Recarga tras guardar
- **WHEN** la persona guarda cambios y recarga el navegador
- **THEN** la matriz muestra los mismos estados guardados
