# Spec Delta

## Purpose

Evalúa los estándares mínimos de la Resolución 0312 de 2019 agrupados por ciclo PHVA, calcula el puntaje ponderado, muestra el semáforo normativo y genera un informe ejecutivo imprimible.

## ADDED Requirements

### Requirement: Agrupación por ciclo PHVA

El sistema DEBE (MUST) agrupar los estándares mínimos en las fases Planear, Hacer, Verificar y Actuar, con pesos de referencia de 25 %, 60 %, 5 % y 10 % respectivamente, y DEBE mostrar el avance de cada fase.

#### Scenario: Visualización por fases
- **WHEN** la persona abre la autoevaluación
- **THEN** ve los estándares agrupados en las cuatro fases con su peso y su avance parcial

#### Scenario: Empresa de referencia
- **WHEN** se carga una empresa demo de 11 a 50 trabajadores
- **THEN** se presentan veintiún estándares mínimos distribuidos entre las cuatro fases

### Requirement: Estados de evaluación por estándar

Cada estándar DEBE (MUST) poder marcarse como «Cumple», «No cumple» o «No aplica», y el cambio DEBE reflejarse de inmediato en el puntaje y en el semáforo.

#### Scenario: Cambio de estado
- **WHEN** la persona marca un estándar como «Cumple»
- **THEN** su peso se suma al puntaje y el indicador global se actualiza sin recargar

#### Scenario: Exclusión de no aplicables
- **WHEN** un estándar se marca como «No aplica»
- **THEN** su peso se excluye del numerador y del denominador del puntaje

### Requirement: Puntaje global ponderado

El puntaje DEBE (MUST) calcularse como la suma de los pesos de los estándares en «Cumple» dividida entre la suma de los pesos de los estándares aplicables, multiplicada por cien y redondeada a un decimal.

#### Scenario: Cálculo ponderado
- **WHEN** los estándares en «Cumple» suman 70 puntos de peso y los aplicables suman 100
- **THEN** el puntaje global mostrado es 70,0 %

#### Scenario: Actualización en vivo
- **WHEN** se modifica cualquier estándar
- **THEN** el puntaje global y el desglose por fase cambian en el mismo instante

### Requirement: Semáforo normativo

El sistema DEBE (MUST) clasificar el puntaje en tres estados: «Crítico» por debajo de 60 %, «Moderadamente aceptable» de 60 % a 85 % inclusive y «Aceptable» por encima de 85 %, con color y texto asociados.

#### Scenario: Límite inferior
- **WHEN** el puntaje es 59,9 %
- **THEN** el semáforo muestra «Crítico»

#### Scenario: Límite intermedio
- **WHEN** el puntaje es 60,0 % u 85,0 %
- **THEN** el semáforo muestra «Moderadamente aceptable»

#### Scenario: Límite superior
- **WHEN** el puntaje es 85,1 %
- **THEN** el semáforo muestra «Aceptable»

### Requirement: Vista previa del informe ejecutivo

El sistema DEBE (MUST) ofrecer una vista previa del informe con empresa, fecha, puntaje, semáforo, desglose por fase y listado de estándares no cumplidos, y DEBE permitir imprimirlo desde el navegador.

#### Scenario: Apertura del informe
- **WHEN** la persona pulsa «Vista previa del informe»
- **THEN** se muestra el informe con los datos actuales de la autoevaluación

#### Scenario: Impresión limpia
- **WHEN** la persona pulsa «Imprimir»
- **THEN** se abre el diálogo de impresión del navegador y la vista de impresión oculta la navegación y los controles

### Requirement: Persistencia de la autoevaluación

Los estados marcados DEBEN (MUST) conservarse al cambiar de módulo y al recargar la página.

#### Scenario: Recarga
- **WHEN** la persona evalúa estándares y recarga el navegador
- **THEN** los estados y el puntaje calculado se mantienen

### Requirement: Caso sin estándares aplicables

Si todos los estándares están marcados como «No aplica», el sistema DEBE (MUST) mostrar el estado «No evaluable» en lugar de un puntaje o un semáforo.

#### Scenario: Evaluación sin aplicables
- **WHEN** todos los estándares están en «No aplica»
- **THEN** se muestra «No evaluable», se explica el motivo y el informe indica que no hay estándares aplicables
