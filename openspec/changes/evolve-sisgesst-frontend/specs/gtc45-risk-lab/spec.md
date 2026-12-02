# Spec Delta

## Purpose

Simula en vivo la valoración de riesgos de la GTC-45 con controles para deficiencia, exposición y consecuencia, cálculo de probabilidad y nivel de riesgo, matriz de calor interactiva y recomendaciones por jerarquía de controles.

## ADDED Requirements

### Requirement: Controles de valoración GTC-45

El sistema DEBE (MUST) ofrecer selectores para Nivel de Deficiencia (ND), Nivel de Exposición (NE) y Nivel de Consecuencia (NC) con los valores normativos: ND 10, 6, 2 y 0; NE 4, 3, 2 y 1; NC 100, 60, 25 y 10.

#### Scenario: Valores disponibles
- **WHEN** la persona abre el laboratorio
- **THEN** cada control muestra sus opciones con la etiqueta cualitativa y el valor numérico correspondiente

#### Scenario: Escenario inicial
- **WHEN** se carga el laboratorio por primera vez
- **THEN** aparece un escenario demo precargado y la opción de volver a él

### Requirement: Cálculo en vivo de NP y NR

El sistema DEBE (MUST) calcular y mostrar `NP = ND × NE` y `NR = NP × NC` de forma inmediata cada vez que cambia un control, sin requerir un botón de cálculo.

#### Scenario: Cálculo de ejemplo
- **WHEN** ND es 6, NE es 2 y NC es 25
- **THEN** se muestran NP = 12 y NR = 300

#### Scenario: Actualización inmediata
- **WHEN** la persona modifica cualquier control
- **THEN** NP, NR, el nivel de aceptabilidad y la matriz se actualizan en el mismo instante

### Requirement: Clasificación de aceptabilidad

El sistema DEBE (MUST) clasificar el nivel de riesgo con los rangos de la GTC-45: Nivel I de 600 a 4000, Nivel II de 150 a 599, Nivel III de 40 a 149 y Nivel IV de 0 a 39, mostrando la etiqueta «No aceptable» o «Aceptable» según corresponda.

#### Scenario: Nivel I
- **WHEN** NR es 600
- **THEN** se muestra Nivel I con la indicación «No aceptable»

#### Scenario: Límite entre II y III
- **WHEN** NR es 150
- **THEN** se muestra Nivel II, y con NR 149 se muestra Nivel III

#### Scenario: Límite entre III y IV
- **WHEN** NR es 40
- **THEN** se muestra Nivel III, y con NR 39 se muestra Nivel IV

### Requirement: Matriz de calor interactiva

El sistema DEBE (MUST) mostrar una matriz 2D con ND en las filas y NE en las columnas, colorear cada celda según el NP resultante y resaltar la coordenada del escenario activo.

#### Scenario: Resaltado de la coordenada
- **WHEN** el escenario tiene ND 6 y NE 2
- **THEN** la celda correspondiente queda resaltada y anuncia su NP y su nivel de probabilidad

#### Scenario: Escala de color
- **WHEN** se recorre la matriz
- **THEN** las celdas usan cuatro niveles de color: bajo para NP menor que 6, medio de 6 a 11, alto de 12 a 23 y muy alto desde 24

### Requirement: Recomendaciones por jerarquía de controles

El sistema DEBE (MUST) generar recomendaciones ordenadas por jerarquía: eliminación, sustitución, controles de ingeniería, controles administrativos y elementos de protección personal, priorizando las medidas de mayor jerarquía según el nivel de riesgo.

#### Scenario: Riesgo nivel I
- **WHEN** el resultado es Nivel I
- **THEN** la recomendación indica no iniciar la actividad hasta controlar el riesgo y prioriza eliminación, sustitución e ingeniería

#### Scenario: Riesgo nivel IV
- **WHEN** el resultado es Nivel IV
- **THEN** la recomendación sugiere mantener los controles existentes, verificar su eficacia y aplicar medidas administrativas o EPP de refuerzo

#### Scenario: Orden de la jerarquía
- **WHEN** se muestran las medidas recomendadas
- **THEN** aparecen siempre en el orden eliminación, sustitución, ingeniería, administrativas y EPP

### Requirement: Interpretación del resultado

El laboratorio DEBE (MUST) explicar en lenguaje claro qué significa el nivel obtenido y qué acción inmediata exige, sin depender de documentación externa.

#### Scenario: Explicación visible
- **WHEN** se calcula un nivel de riesgo
- **THEN** se muestra una ficha con la interpretación, la acción requerida y el plazo de intervención sugerido
