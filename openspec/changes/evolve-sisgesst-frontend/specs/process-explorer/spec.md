# Spec Delta

## Purpose

Permite explorar la jerarquía proceso → actividad → tarea de cada empresa y consultar, en el mismo flujo, los peligros asociados y el estado de los requisitos legales con su porcentaje de cumplimiento.

## ADDED Requirements

### Requirement: Selección en cascada

El sistema DEBE (MUST) presentar la jerarquía Proceso → Actividad → Tarea y DEBE mantener una única ruta activa: al elegir un proceso se habilitan sus actividades y al elegir una actividad se listan sus tareas.

#### Scenario: Selección de proceso
- **WHEN** la persona elige un proceso
- **THEN** se muestran sus actividades y se limpia la tarea previamente seleccionada

#### Scenario: Selección de actividad
- **WHEN** la persona elige una actividad del proceso activo
- **THEN** se listan las tareas de esa actividad y se destaca la ruta completa

#### Scenario: Actividad sin tareas
- **WHEN** la actividad elegida no tiene tareas asociadas
- **THEN** se muestra un estado vacío explicativo en lugar de una lista en blanco

### Requirement: Detalle de la tarea y sus peligros

Al seleccionar una tarea, el sistema DEBE (MUST) mostrar su descripción, los peligros asociados con su fuente y efectos, y los controles existentes registrados.

#### Scenario: Detalle completo
- **WHEN** la persona selecciona una tarea con peligros registrados
- **THEN** ve la descripción de la tarea, cada peligro con fuente y efectos, y los controles existentes

#### Scenario: Tarea sin peligros
- **WHEN** la tarea seleccionada no tiene peligros asociados
- **THEN** se informa que no hay peligros identificados y se sugiere evaluarla en el laboratorio GTC-45

### Requirement: Checklist de requisitos legales

El sistema DEBE (MUST) mostrar los requisitos legales aplicables a la empresa activa y DEBE permitir marcar cada uno como «Cumple», «No cumple» o «No aplica».

#### Scenario: Cambio de estado de un requisito
- **WHEN** la persona cambia el estado de un requisito
- **THEN** el estado se guarda y el porcentaje de cumplimiento se recalcula al instante

#### Scenario: Requisito no aplicable
- **WHEN** un requisito se marca como «No aplica»
- **THEN** deja de contar en el denominador del cumplimiento y se identifica visualmente como excluido

### Requirement: Cálculo del porcentaje de cumplimiento

El porcentaje DEBE (MUST) calcularse como el número de requisitos en «Cumple» dividido entre el total de requisitos aplicables, multiplicado por cien y redondeado al entero más cercano. Los requisitos «No aplica» se excluyen del denominador.

#### Scenario: Cálculo con requisitos aplicables
- **WHEN** hay seis requisitos aplicables y cuatro marcados como «Cumple»
- **THEN** el porcentaje mostrado es 67 %

#### Scenario: Sin requisitos aplicables
- **WHEN** todos los requisitos están marcados como «No aplica»
- **THEN** se muestra el mensaje «Sin requisitos aplicables» y no un porcentaje

### Requirement: Contexto por empresa

El explorador DEBE (MUST) operar sobre la empresa activa y DEBE actualizar procesos, tareas, peligros y requisitos cuando se cambia de empresa.

#### Scenario: Cambio de empresa
- **WHEN** la persona cambia la empresa activa
- **THEN** la cascada se reinicia y muestra los procesos y requisitos de la nueva empresa

### Requirement: Persistencia del avance

Los estados marcados en el checklist DEBEN (MUST) conservarse al navegar entre módulos y al recargar la página.

#### Scenario: Navegación y recarga
- **WHEN** la persona marca requisitos, visita otro módulo y recarga
- **THEN** los estados marcados siguen vigentes
