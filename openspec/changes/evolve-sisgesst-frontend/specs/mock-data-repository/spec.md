# Spec Delta

## Purpose

Provee un repositorio local tipado con datos realistas del SG-SST colombiano, persistencia automática en el navegador y restauración de los datos demo, sin ninguna dependencia de red o servidor.

## ADDED Requirements

### Requirement: Datos demo realistas precargados

El sistema DEBE (MUST) arrancar con un conjunto coherente de datos simulados que incluya al menos tres empresas manufactureras colombianas, doce procesos, veinticuatro actividades, treinta y seis tareas, veintiún estándares mínimos y cuarenta requisitos legales relacionados.

#### Scenario: Primer arranque
- **WHEN** se abre la aplicación sin datos guardados en el navegador
- **THEN** el repositorio se llena con los datos demo y todos los módulos muestran información coherente

#### Scenario: Coherencia entre entidades
- **WHEN** se consulta una empresa demo
- **THEN** sus procesos, actividades, tareas, requisitos y estándares pertenecen a esa empresa y respetan las relaciones del dominio

### Requirement: Esquema tipado y versionado

El repositorio DEBE (MUST) exponer un esquema TypeScript estricto para todas las entidades y DEBE declarar una versión del esquema de datos, sin tipos `any` en el modelo.

#### Scenario: Verificación de tipos
- **WHEN** se ejecuta la comprobación de TypeScript del proyecto
- **THEN** el modelo de datos compila sin errores ni tipos `any`

#### Scenario: Versión declarada
- **WHEN** se inspecciona el estado persistido
- **THEN** incluye la versión del esquema con la que fue guardado

### Requirement: Persistencia automática de cambios

Toda modificación realizada sobre las entidades DEBE (MUST) guardarse de forma automática en el almacenamiento local del navegador y DEBE sobrevivir a una recarga.

#### Scenario: Edición y recarga
- **WHEN** la persona modifica una entidad y recarga la página
- **THEN** la modificación sigue presente

#### Scenario: Cambios en varios módulos
- **WHEN** se editan datos en dos módulos distintos y se recarga
- **THEN** ambos cambios se conservan

### Requirement: Restauración de los datos demo

El sistema DEBE (MUST) ofrecer una acción «Restaurar datos demo» que, tras confirmación, devuelva todas las entidades a su estado inicial y elimine las modificaciones locales.

#### Scenario: Restauración confirmada
- **WHEN** la persona confirma «Restaurar datos demo»
- **THEN** los datos vuelven al estado inicial y la restauración se mantiene tras recargar

#### Scenario: Cancelación de la restauración
- **WHEN** la persona cancela el diálogo de confirmación
- **THEN** los datos actuales no cambian

### Requirement: Recuperación ante datos inválidos o versión distinta

Si los datos guardados están corruptos o pertenecen a una versión de esquema distinta, el sistema DEBE (MUST) intentar migrarlos y, si no es posible, restaurar los datos demo mostrando un aviso comprensible.

#### Scenario: Datos corruptos
- **WHEN** el almacenamiento local contiene información ilegible
- **THEN** el sistema arranca con los datos demo y avisa que se restablecieron

#### Scenario: Versión incompatible
- **WHEN** la versión guardada no coincide con la esperada
- **THEN** el sistema migra los datos o los restaura sin bloquear la interfaz

### Requirement: Repositorio reactivo

Los cambios del repositorio DEBEN (MUST) reflejarse en todas las vistas suscritas en el momento, sin recargar la página ni volver a consultar un servidor.

#### Scenario: Actualización entre módulos
- **WHEN** se cambia el estado de un requisito legal
- **THEN** el porcentaje de cumplimiento y los indicadores que dependen de él se actualizan de inmediato

### Requirement: Funcionamiento sin red

La aplicación NO DEBE (MUST NOT) emitir peticiones HTTP de ningún tipo durante su uso normal y DEBE seguir siendo funcional con la red deshabilitada.

#### Scenario: Uso offline
- **WHEN** el navegador está sin conexión y se recorren todos los módulos
- **THEN** no aparece ningún error de red y todas las funciones operan con los datos locales

### Requirement: Almacenamiento no disponible

Si el navegador bloquea el almacenamiento local, el sistema DEBE (MUST) continuar operando en memoria y DEBE advertir que los cambios no se conservarán al cerrar.

#### Scenario: Modo privado o almacenamiento bloqueado
- **WHEN** el almacenamiento local no está disponible
- **THEN** la aplicación funciona con datos en memoria y muestra un aviso persistente sobre la falta de persistencia
