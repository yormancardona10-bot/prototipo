# Spec Delta

## Purpose

Presenta los indicadores clave del SG-SST —frecuencia, severidad, ausentismo y cumplimiento PHVA— con valores calculados, comparativos y visualizaciones dinámicas alimentadas por los datos simulados.

## ADDED Requirements

### Requirement: Panel de indicadores principales

El sistema DEBE (MUST) mostrar cuatro indicadores: Índice de Frecuencia, Índice de Severidad, Ausentismo y Cumplimiento PHVA, cada uno con su valor actual, su unidad y su variación frente al periodo anterior.

#### Scenario: Visualización del panel
- **WHEN** la persona abre el panel de indicadores
- **THEN** ve los cuatro indicadores con valor, unidad y variación

#### Scenario: Cifras tabulares
- **WHEN** se muestran valores numéricos de indicadores
- **THEN** las cifras usan numeración tabular y se alinean correctamente al actualizarse

### Requirement: Cálculo del índice de frecuencia

El sistema DEBE (MUST) calcular el Índice de Frecuencia como el número de accidentes multiplicado por 240 000 y dividido entre las horas-hombre trabajadas del periodo.

#### Scenario: Cálculo con datos de ejemplo
- **WHEN** el periodo registra 2 accidentes y 480 000 horas-hombre
- **THEN** el Índice de Frecuencia mostrado es 1,0

#### Scenario: Periodo sin horas registradas
- **WHEN** las horas-hombre del periodo son cero
- **THEN** el indicador muestra «Sin datos» en lugar de una división inválida

### Requirement: Cálculo del índice de severidad

El sistema DEBE (MUST) calcular el Índice de Severidad como los días perdidos por accidente multiplicados por 240 000 y divididos entre las horas-hombre trabajadas del periodo.

#### Scenario: Cálculo con datos de ejemplo
- **WHEN** el periodo registra 30 días perdidos y 480 000 horas-hombre
- **THEN** el Índice de Severidad mostrado es 15,0

### Requirement: Cálculo del ausentismo

El sistema DEBE (MUST) calcular el ausentismo como los días de ausencia divididos entre los días programados del periodo, multiplicado por cien y expresado como porcentaje.

#### Scenario: Cálculo con datos de ejemplo
- **WHEN** el periodo registra 15 días de ausencia sobre 300 días programados
- **THEN** el ausentismo mostrado es 5,0 %

### Requirement: Cumplimiento PHVA enlazado a la autoevaluación

El indicador de cumplimiento DEBE (MUST) tomar el puntaje vigente de la autoevaluación de la Resolución 0312 y actualizarse cuando ese puntaje cambie.

#### Scenario: Cambio en la autoevaluación
- **WHEN** la persona modifica un estándar y el puntaje PHVA cambia
- **THEN** el indicador de cumplimiento refleja el nuevo valor sin recargar

### Requirement: Visualizaciones dinámicas por periodo

El panel DEBE (MUST) incluir gráficas de la evolución mensual y DEBE permitir cambiar el periodo visible entre los últimos 12 meses, los últimos 6 meses y el año actual.

#### Scenario: Cambio de periodo
- **WHEN** la persona elige «Últimos 6 meses»
- **THEN** las gráficas y los comparativos se recalculan para ese rango

#### Scenario: Serie mensual
- **WHEN** se muestran los últimos 12 meses
- **THEN** cada indicador presenta doce puntos mensuales etiquetados de enero a diciembre

### Requirement: Estados vacíos y datos insuficientes

Cuando no existan datos para un periodo, el sistema DEBE (MUST) mostrar un estado vacío comprensible y NO DEBE mostrar valores como `NaN`, `Infinity` o cadenas vacías.

#### Scenario: Periodo sin registros
- **WHEN** el periodo seleccionado no tiene datos
- **THEN** se muestra «Sin datos para el periodo» y se desactivan los comparativos

### Requirement: Accesibilidad de las gráficas

Cada gráfica DEBE (MUST) ofrecer una alternativa textual con los valores del periodo, accesible para lectores de pantalla y navegación por teclado.

#### Scenario: Alternativa textual
- **WHEN** la persona enfoca una gráfica con el teclado
- **THEN** se anuncia el título, el periodo y los valores principales en texto
