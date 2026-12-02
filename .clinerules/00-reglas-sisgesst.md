# Reglas del Proyecto SISGESST — Antigravity

Este documento define las reglas inviolables para trabajar en el workspace `~/Documentos/prototipo` (prototipo **SISGESST**).

## 1. Idioma
- **Todo en español:** interfaz de usuario, etiquetas, mensajes de error, documentación, comentarios nuevos, bitácora (`vitacora.md`) y respuestas al usuario.

## 2. Arquitectura 100 % Frontend / Cero Backend
- **Prohibido usar backend o red:** nunca introducir `fetch`, `axios`, `XMLHttpRequest`, WebSockets externos, Laravel, APIs externas ni autenticación de servidor.
- **Datos simulados y persistencia local:** toda la información operativa proviene de `src/data/mockSisgesst.ts` y se persiste en `localStorage` a través del store reactivo (`src/data/store.ts` + `useSyncExternalStore`).
- **Restauración:** el botón **«Restaurar datos demo»** debe devolver todo el estado (incluyendo simulaciones 3D y pines de inspección) a su estado inicial limpio.
- **Operación 100 % offline:** toda visualización 3D con Three.js debe ser **procedural** (geometrías, luces y materiales en código TypeScript/WebGL), sin descargar modelos `.glb`/`.gltf` ni texturas desde internet.

## 3. Dominio SST Colombia
- **Resolución 0312 de 2019:** evaluación de estándares mínimos por ciclo **PHVA** con ponderación oficial (`Planear 25 %`, `Hacer 60 %`, `Verificar 5 %`, `Actuar 10 %`) y semáforo normativo (`< 60 %` Crítico, `60 %–85 %` Moderadamente aceptable, `> 85 %` Aceptable).
- **Matriz de Riesgos GTC-45:** cálculo normativo `NP = ND × NE` y `NR = NP × NC`, con clasificación de aceptabilidad (*IV Aceptable*, *III Mejorable*, *II No aceptable o aceptable con control específico*, *I No aceptable*) y jerarquía de controles (*Eliminación*, *Sustitución*, *Control de ingeniería*, *Controles administrativos*, *EPP*).

## 4. Stack 3D y Visualización
- **Three.js puro:** usar `three` y `OrbitControls` desde `three/examples/jsm/controls/OrbitControls.js` dentro de componentes React encapsulados con `useRef` y limpieza explícita de recursos GPU (`dispose()` de geometrías, materiales, texturas y renderer al desmontar).
- **Cero conflictos con React 19:** no usar `@react-three/fiber` ni librerías wrapper incompatibles.

## 5. Control de Versiones (Git Guardrail)
- **Prohibido** ejecutar `git commit` o `git push` bajo ninguna circunstancia.
