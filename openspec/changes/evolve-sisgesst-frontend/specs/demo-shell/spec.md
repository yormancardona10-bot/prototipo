# Spec Delta

## Purpose

Ofrece una portada promocional y un modo demo inmediato con selector de rol en vivo que adapta la navegación, los permisos de edición y el enfoque de los indicadores, sin autenticación ni servicios externos.

## ADDED Requirements

### Requirement: Acceso al modo demo sin autenticación

El sistema DEBE (MUST) permitir entrar al entorno operativo desde la portada con una sola acción, sin credenciales, sin sesión y sin efectuar peticiones HTTP.

#### Scenario: Entrada desde la portada
- **WHEN** la persona pulsa el botón «Entrar a la demo»
- **THEN** se muestra el panel operativo con el rol «Coordinador SST» activo

#### Scenario: Acceso directo por URL
- **WHEN** se abre directamente una ruta del entorno operativo
- **THEN** la vista carga en modo demo sin formulario de inicio de sesión

### Requirement: Selector de rol en vivo

El sistema DEBE (MUST) ofrecer los roles «Coordinador SST», «Gerente de Planta» y «Auditor ARL» en la barra superior y DEBE aplicar el cambio de inmediato, sin recargar la página.

#### Scenario: Cambio de rol
- **WHEN** la persona elige «Auditor ARL» en el selector
- **THEN** el sidebar, los permisos y los indicadores se actualizan en la misma vista y el rol activo queda identificado

#### Scenario: Conservación del rol
- **WHEN** la persona recarga el navegador después de elegir un rol
- **THEN** el rol elegido sigue activo

### Requirement: Adaptación de navegación y permisos por rol

El sistema DEBE (MUST) filtrar las secciones del sidebar y habilitar o deshabilitar las acciones de edición según el rol activo: Coordinador SST con edición completa, Gerente de Planta con edición limitada al cronograma y Auditor ARL en solo lectura.

#### Scenario: Auditor en solo lectura
- **WHEN** el rol activo es «Auditor ARL»
- **THEN** las acciones de crear, editar y eliminar aparecen deshabilitadas y explican el motivo

#### Scenario: Coordinador con edición completa
- **WHEN** el rol activo es «Coordinador SST»
- **THEN** todas las acciones de edición de los módulos operativos están habilitadas

#### Scenario: Gerente con edición acotada
- **WHEN** el rol activo es «Gerente de Planta»
- **THEN** puede editar el cronograma anual y el resto de módulos se muestra en lectura

### Requirement: Enfoque de indicadores por rol

El panel DEBE (MUST) priorizar un conjunto distinto de tarjetas KPI según el rol: estratégicas para Gerente de Planta, operativas para Coordinador SST y de evidencias para Auditor ARL.

#### Scenario: KPIs del gerente
- **WHEN** el rol activo es «Gerente de Planta»
- **THEN** el panel destaca cumplimiento global, ausentismo y severidad

#### Scenario: KPIs del auditor
- **WHEN** el rol activo es «Auditor ARL»
- **THEN** el panel destaca cumplimiento legal, evidencias y estado del informe

### Requirement: Portada con métricas de impacto

La portada DEBE (MUST) mostrar al menos tres métricas de impacto del SG-SST con datos demo, una vista previa del sistema y una llamada a la acción hacia la demo.

#### Scenario: Carga de la portada
- **WHEN** se abre la portada
- **THEN** se ven las métricas de impacto, la vista previa y el botón de entrada a la demo

#### Scenario: Movimiento reducido
- **WHEN** el sistema operativo indica preferencia por movimiento reducido
- **THEN** las métricas se muestran sin animación y con sus valores legibles

### Requirement: Reinicio del rol con la restauración demo

Al restaurar los datos demo, el sistema DEBE (MUST) volver al rol «Coordinador SST» y reflejarlo en la interfaz.

#### Scenario: Restauración de datos
- **WHEN** la persona confirma «Restaurar datos demo»
- **THEN** el rol activo vuelve a «Coordinador SST» y el sidebar se reconstruye con ese rol
