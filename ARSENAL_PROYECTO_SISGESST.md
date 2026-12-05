# Inventario Técnico y Arsenal Activo — SISGESST

> Documento resumido de inventario rápido. Para la especificación técnica completa, motores 3D, APIs nativas y arquitectura SDD detallada, consulta [`docs/INVENTARIO_STACK_SKILLS_Y_ARQUITECTURA.md`](docs/INVENTARIO_STACK_SKILLS_Y_ARQUITECTURA.md).

## 1. Frameworks y Librerías Activas (`package.json`)

### Dependencias de Producción
- `vue`: `^3.5.46` (Framework SPA con `<script setup lang="ts">`)
- `vue-router`: `^4.6.5` (Enrutamiento hash + guardas por rol)
- `pinia`: `^3.0.4` (Estado operativo centralizado + persistencia local)
- `tailwindcss`: `^4.3.5` y `@tailwindcss/vite`: `^4.3.5` (Tokens `oklch` «Classic Xbox Matrix»)
- `three`: `^0.187.0` (Motor 3D procedural PBR y shaders personalizados)
- `cobe`: `^2.1.0` (Globo orbital atmosférico en el fondo del panel)
- `@tanstack/vue-table`: `^9.3.1` (Tablas de alta densidad GTC-45 / Res. 0312)
- `reka-ui`: `^2.12.0` (Diálogos accesibles y paleta de comandos)
- `@lucide/vue`: `^1.86.0` (Iconografía técnica)
- `motion-v`: `^2.13.0` (Transiciones e interacciones fluidas)
- `@vueuse/core`: `^15.1.0` (Observadores reactivos del navegador)
- `vue-sonner`: `^2.0.9` (Notificaciones tácticas)
- `qrcode`: `^1.5.4` (Generación 100 % offline de QR para APK Android y Expo Go)
- `clsx`: `^2.1.1` y `tailwind-merge`: `^3.7.3` (Composición segura de utilidades CSS)

### Dependencias de Desarrollo y Calidad
- `typescript`: `^6.0.3` y `vue-tsc`: `^3.3.14`
- `vite`: `^8.4.1` y `@vitejs/plugin-vue`: `^6.1.1`
- `eslint`: `^10.16.0`, `@eslint/js`: `^10.0.1`, `eslint-plugin-vue`: `^10.13.0`, `typescript-eslint`: `^8.74.0`, `globals`: `^17.15.0`
- `vitest`: `^5.1.2`, `@vue/test-utils`: `^2.6.0`, `@vue/tsconfig`: `^0.9.1`, `jsdom`: `^31.0.1`
- `@types/node`: `^26.6.11`, `@types/three`: `^0.187.0`, `@types/qrcode`: `^1.5.6`

## 2. Agent Skills Instalados y Utilizados (`.agents/skills` y Sistema)

- **Vue y Web Moderna:** `vue`, `modern-web-guidance`, `web-design-guidelines`, `fixing-motion-performance`, `focus-mode`
- **Diseño UI/UX Industrial:** `frontend-design`, `ui-styling`, `ui-ux-pro-max`, `design`, `21st-ui-build`, `21st-ui-explore`, `21st-ui-review`, `21st-design-sync`, `21st-registry`, `magic-ui`
- **Three.js y WebGL:** `threejs`, `threejs-fundamentals`, `threejs-geometry`, `threejs-materials`, `threejs-lighting`, `threejs-textures`, `threejs-shaders`, `threejs-animation`, `threejs-interaction`, `threejs-performance`, `threejs-postprocessing`, `threejs-loaders`, `threejs-asset-pipeline`
- **Pruebas en Navegador:** `playwright-cli`

## 3. Reglas, SDD y Depuración

- **Metodología SDD:** `openspec/config.yaml` (`spec-driven`), con reglas maestras en `GEMINI.md` (100 % español, 0 backend, 0 peticiones HTTP, Three.js procedural con limpieza GPU).
- **Depuración aplicada:** Se eliminaron dependencias heredadas sin uso (`@tresjs/core`, `@tresjs/cientos`, `gsap`, `lenis`, `ogl`, `simplex-noise`, `canvas-confetti`).
