# Spec Delta

## Purpose

Define la identidad visual «Centro de Mando Táctico y Prevención Industrial» y el comportamiento de las APIs nativas del navegador —View Transitions, Container Queries y Popover— para toda la aplicación.

## ADDED Requirements

### Requirement: Identidad visual táctica

El sistema DEBE (MUST) aplicar superficies oscuras de alto contraste, acentos semánticos de seguridad —verde para estado seguro, ámbar para advertencia y rojo para crítico— y tipografía con cifras tabulares en todos los indicadores numéricos.

#### Scenario: Indicador numérico
- **WHEN** se muestra un valor de KPI o de puntaje
- **THEN** las cifras usan numeración tabular y se alinean de forma estable al cambiar de valor

#### Scenario: Estado semántico
- **WHEN** se representa un estado de riesgo o cumplimiento
- **THEN** se combinan color, texto e icono, sin depender únicamente del color

### Requirement: Contraste y foco accesibles

La interfaz DEBE (MUST) cumplir contraste mínimo WCAG AA de 4,5:1 para texto normal y 3:1 para texto grande y componentes, y DEBE mostrar un foco visible en todos los elementos interactivos.

#### Scenario: Navegación por teclado
- **WHEN** la persona recorre la interfaz con la tecla Tab
- **THEN** cada elemento interactivo muestra un anillo de foco visible y recibe la acción de teclado esperada

#### Scenario: Texto sobre superficie oscura
- **WHEN** se muestra texto normal sobre cualquier superficie del tema
- **THEN** la relación de contraste cumple al menos 4,5:1

### Requirement: Transiciones de vista nativas

El sistema DEBE (MUST) usar la View Transitions API para la entrada desde la portada y para la navegación entre módulos cuando el navegador la soporte, y DEBE degradar a navegación directa sin errores cuando no esté disponible.

#### Scenario: Navegación con soporte
- **WHEN** el navegador soporta View Transitions y la persona entra a la demo
- **THEN** la portada y el panel se intercambian mediante una transición de vista

#### Scenario: Navegación sin soporte
- **WHEN** el navegador no soporta View Transitions
- **THEN** la navegación ocurre de forma directa, sin mensajes de error ni pantallas en blanco

### Requirement: Tarjetas adaptables con Container Queries

Las tarjetas de métricas DEBEN (MUST) adaptar su composición al ancho de su contenedor mediante Container Queries, no solo al ancho del viewport.

#### Scenario: Contenedor estrecho
- **WHEN** una tarjeta KPI se coloca en un panel cuyo ancho es menor que el umbral definido
- **THEN** la tarjeta cambia a una composición vertical y sigue mostrando valor, unidad y variación

#### Scenario: Contenedor amplio
- **WHEN** la misma tarjeta se coloca en un panel amplio
- **THEN** la composición horizontal se activa sin cambiar el tamaño de la ventana

### Requirement: Fichas normativas con Popover API

Las ayudas sobre artículos de la Resolución 0312 y criterios de la GTC-45 DEBEN (MUST) abrirse en un popover nativo, cerrable con Escape o con un clic fuera, y DEBEN devolver el foco al botón que lo abrió.

#### Scenario: Apertura y cierre
- **WHEN** la persona pulsa el botón de ayuda normativa
- **THEN** se abre el popover con la ficha y, al pulsar Escape o fuera, se cierra y el foco vuelve al botón

#### Scenario: Contenido de la ficha
- **WHEN** se abre una ficha de la GTC-45
- **THEN** muestra el criterio, su interpretación y la acción esperada sin salir de la página

### Requirement: Respeto al movimiento reducido

Cuando el sistema operativo indique preferencia por movimiento reducido, el sistema DEBE (MUST) desactivar transiciones y animaciones no esenciales sin ocultar información.

#### Scenario: Preferencia activa
- **WHEN** `prefers-reduced-motion` está activo
- **THEN** las transiciones de vista y las animaciones de entrada se sustituyen por cambios instantáneos

### Requirement: Adaptación responsive

La aplicación DEBE (MUST) ser usable desde 320 px de ancho hasta escritorio, con un sidebar que se convierte en panel deslizante en pantallas pequeñas y contenido que no genera desplazamiento horizontal.

#### Scenario: Pantalla pequeña
- **WHEN** se abre la aplicación en un ancho de 320 px
- **THEN** el sidebar se oculta tras un botón, el contenido es legible y no hay scroll horizontal

### Requirement: Impresión limpia

Las vistas imprimibles DEBEN (MUST) ocultar navegación, sidebar y controles, usar fondo claro con texto oscuro y evitar cortes de contenido entre páginas.

#### Scenario: Impresión del informe
- **WHEN** la persona imprime el informe ejecutivo
- **THEN** la salida contiene solo el informe, con fondo blanco y sin elementos de navegación
