# Spec Delta

## Purpose

Permite gestionar en memoria los catálogos maestros que alimentan los módulos del sistema —estándares, requisitos, peligros, medidas, unidades y frecuencias— con validación, búsqueda e integridad referencial.

## ADDED Requirements

### Requirement: Catálogos maestros disponibles

El sistema DEBE (MUST) ofrecer gestión para los catálogos de estándares, subestándares, ítems, ciclos, resoluciones, requisitos legales, categorías, unidades, peligros, medidas de intervención, frecuencias de medición y tipos de indicador.

#### Scenario: Navegación entre catálogos
- **WHEN** la persona abre el módulo de catálogos
- **THEN** puede elegir cualquiera de los catálogos y ve su listado con los registros demo

### Requirement: Operaciones de creación, edición y eliminación

Cada catálogo DEBE (MUST) permitir crear, editar y eliminar registros, con validación de los campos obligatorios y de la unicidad del nombre dentro del catálogo.

#### Scenario: Creación válida
- **WHEN** la persona crea un registro con nombre único y campos obligatorios completos
- **THEN** el registro aparece en el listado y queda disponible en los selectores de los demás módulos

#### Scenario: Nombre duplicado
- **WHEN** la persona intenta guardar un nombre ya existente en el mismo catálogo
- **THEN** se bloquea el guardado y se explica el conflicto

#### Scenario: Campo obligatorio vacío
- **WHEN** la persona intenta guardar un registro sin un campo obligatorio
- **THEN** se muestra el error junto al campo y no se crea el registro

### Requirement: Integridad referencial al eliminar

El sistema DEBE (MUST) impedir la eliminación de un registro que esté siendo usado por otra entidad y DEBE indicar cuántas referencias lo utilizan.

#### Scenario: Registro en uso
- **WHEN** la persona intenta eliminar un estándar asociado a una autoevaluación
- **THEN** la eliminación se bloquea y se muestra el número de usos detectados

#### Scenario: Registro sin uso
- **WHEN** la persona elimina un registro sin referencias
- **THEN** se pide confirmación y, al aceptarla, el registro desaparece del catálogo

### Requirement: Confirmación de eliminación

Toda eliminación DEBE (MUST) requerir una confirmación explícita que identifique el registro afectado y advierta que la acción no se puede deshacer.

#### Scenario: Cancelación
- **WHEN** la persona abre la confirmación de borrado y cancela
- **THEN** el registro permanece sin cambios

### Requirement: Búsqueda y filtrado

Cada catálogo DEBE (MUST) permitir filtrar sus registros por texto en tiempo real, sin perder el orden ni la selección actual.

#### Scenario: Filtro por nombre
- **WHEN** la persona escribe parte de un nombre en el buscador
- **THEN** el listado muestra solo los registros coincidentes y el resto se conserva al limpiar el filtro

### Requirement: Persistencia de los catálogos

Los cambios en los catálogos DEBEN (MUST) guardarse en el repositorio local y conservarse al recargar la página.

#### Scenario: Recarga
- **WHEN** la persona crea o edita un registro y recarga el navegador
- **THEN** el cambio sigue presente en el catálogo y en los módulos que lo usan

### Requirement: Restauración conjunta con los datos demo

Al restaurar los datos demo, los catálogos DEBEN (MUST) volver a su estado inicial junto con el resto de entidades.

#### Scenario: Restauración
- **WHEN** la persona confirma «Restaurar datos demo»
- **THEN** los catálogos recuperan los registros originales y desaparecen los creados localmente
