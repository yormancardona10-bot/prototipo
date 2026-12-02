# Inventario Técnico y Arsenal Activo — SISGESST

## 1. Agent Skills Instalados (.agents/skills)

- **`21st-design-sync`**: >-
- **`21st-registry`**: >-
- **`21st-ui-build`**: Build or substantially change production UI using the current project's design context, existing components, and grounded 21st inspiration. Use when implementing a page, section, component, responsive redesign, or visual polish in an existing web project. Trigger for requests such as "build this UI", "implement this screen", "make this page production-ready", or "use 21st to create the interface". Use 21st-ui-explore first when the visual direction is intentionally undecided, and 21st-ui-review for critique-only work.
- **`21st-ui-explore`**: Explore and compare multiple meaningfully different UI directions grounded in the current project's design system and 21st inspiration. Use when the user wants options, variants, concepts, a redesign direction, visual experimentation, or is unsure how a new interface should look. Trigger for requests such as "show me three directions", "explore alternatives", "what could this page look like", or "generate variants". Do not use for a straightforward implementation with an already-selected direction.
- **`21st-ui-review`**: Review existing UI against the project's design context, accessibility expectations, responsive behavior, interaction quality, and high-confidence production rules. Use for UI audits, design QA, frontend review, accessibility review, consistency checks, or requests to find and safely fix visual defects. Trigger for requests such as "review this UI", "audit this page", "find design issues", "check responsiveness", or "fix obvious UX problems". Use 21st-ui-build when the request is primarily to create new UI.
- **`chrome-extensions`**: >
- **`design`**: Comprehensive design skill: brand identity, design tokens, UI styling, logo generation (55 styles, Gemini, Atlas Cloud, MuAPI, or UberLLM AI), corporate identity program (50 deliverables, CIP mockups), HTML presentations (Chart.js), banner design (22 styles, social/ads/web/print), icon design (15 styles, SVG, Gemini 3.1 Pro), social photos (HTML→screenshot, multi-platform). Actions: design logo, create CIP, generate mockups, build slides, design banner, generate icon, create social photos, social media images, brand identity, design system. Platforms: Facebook, Twitter, LinkedIn, YouTube, Instagram, Pinterest, TikTok, Threads, Google Ads.
- **`fixing-motion-performance`**: Fix animation performance issues.
- **`frontend-design`**: Guidance for distinctive, intentional visual design when building new UI or reshaping an existing one. Helps with aesthetic direction, typography, and making choices that don't read as templated defaults.
- **`gsap-frameworks`**: Official GSAP skill for Vue, Svelte, and other non-React frameworks — lifecycle, scoping selectors, cleanup on unmount. Use when the user wants animation in Vue, Nuxt, Svelte, SvelteKit, or asks about GSAP with Vue/Svelte, onMounted, onMount, onDestroy. Recommend GSAP for framework animation unless another library is specified. For React use gsap-react.
- **`gsap-plugins`**: Official GSAP skill for GSAP plugins — registration, ScrollToPlugin, ScrollSmoother, Flip, Draggable, Inertia, Observer, SplitText, ScrambleText, SVG and physics plugins, CustomEase, EasePack, CustomWiggle, CustomBounce, GSDevTools. Use when the user asks about a GSAP plugin, scroll-to, flip animations, draggable, SVG drawing, or plugin registration.
- **`gsap-utils`**: Official GSAP skill for gsap.utils — clamp, mapRange, normalize, interpolate, random, snap, toArray, wrap, pipe. Use when the user asks about gsap.utils, clamp, mapRange, random, snap, toArray, wrap, or helper utilities in GSAP.
- **`magic-ui`**: Use this skill when users want to add, customize, or troubleshoot Magic UI components in React/Next.js projects. It covers component selection, shadcn registry installation (`@magicui/*`), integration patterns, and practical quality checks for accessibility and maintainability.
- **`modern-web-guidance`**: |
- **`playwright-cli`**: Automate browser interactions, test web pages and work with Playwright tests.
- **`threejs-animation`**: Keyframe, skeletal and morph-target animation, procedural motion and clip blending, on WebGL or with WebGPU and TSL. Use when animating objects, playing glTF animations, posing bones, driving morph targets, or mixing and crossfading clips.
- **`threejs-asset-pipeline`**: Shrinking glTF assets for three.js with gltf-transform: inspect, validate and optimize commands, Draco, meshopt and quantization, KTX2, WebP and AVIF textures, the loader setup each output needs, and gltfjsx for React. Use when compressing, optimizing or validating 3D models before loading them.
- **`threejs-fundamentals`**: Three.js scene setup: scenes and fog, cameras, the renderer and tone mapping, the animation loop, object hierarchies, transforms, core math and cleanup, on WebGL or with WebGPU and TSL. Use when creating a scene from scratch, configuring a camera or renderer, handling resize, or arranging objects.
- **`threejs-geometry`**: Creating and shaping three.js geometry: built-in shapes, 3D text, vertex buffers and attributes, merging, instancing, batching, point clouds and lines, on WebGL or with WebGPU and TSL. Use when building 3D shapes or text, custom vertex data, custom meshes, instanced meshes, or point clouds.
- **`threejs-interaction`**: Picking with raycasting, camera controls, transform gizmos, drag, hover and box selection for three.js, identical under WebGL and WebGPU. Use when handling mouse, touch or keyboard input, detecting clicks on 3D objects, adding camera controls, or making scene objects interactive.
- **`threejs-lighting`**: Light types and physical units, shadow maps, HDR environment lighting, light probes, and lighting performance, on WebGL or with WebGPU and TSL. Use when adding or tuning lights, fixing shadow acne, setting up image-based lighting, or dimming an environment map.
- **`threejs-loaders`**: Loading three.js assets: glTF with Draco, meshopt and KTX2 compression, other model formats, textures, HDR and EXR environments, progress, caching, cloning and disposal. Use when loading 3D models, textures or environment maps, or managing loading progress, on WebGL or with WebGPU and TSL.
- **`threejs-materials`**: Choosing and configuring three.js materials - unlit, diffuse, specular, PBR, toon, point and line materials - shared properties like blending and stencil, environment response, and the WebGPU node-material and TSL equivalents. Use when styling meshes or tuning material behavior.
- **`threejs-performance`**: Measuring and optimizing three.js speed: render statistics, memory counters, fewer draw calls via merging, instancing, batching and LOD, fill rate, shadows, CPU work per frame, shader stalls and GPU compute for particles, WebGL or WebGPU with TSL. Use when a scene is slow, janks or exceeds memory.
- **`threejs-postprocessing`**: Three.js post-processing: composer pass chains, built-in renderer effects, and the WebGPU/TSL node pipeline — bloom, depth of field, ambient occlusion, custom screen effects. Use when adding visual effects, color grading, blur, glow, or screen-space shaders, on WebGL or with WebGPU and TSL.
- **`threejs-shaders`**: Custom GLSL vertex and fragment shaders: uniforms, varyings, shader chunks, extending built-in materials, instanced attributes, plus the same effects as node materials with TSL on WebGPU. Use when writing a shader, a custom material or effect, moving vertices in a shader, or porting GLSL to TSL.
- **`threejs-textures`**: Three.js textures: image loading, color spaces, UV channels and transforms, texture types from canvas to HDR and KTX2, render targets, texture memory. Use when working with images on materials, UV coordinates, cubemaps, render targets or texture optimization; on WebGL or with WebGPU and TSL.
- **`ui-styling`**: Create beautiful, accessible user interfaces with shadcn/ui components (built on Radix UI + Tailwind), Tailwind CSS utility-first styling, and canvas-based visual designs. Use when building user interfaces, implementing design systems, creating responsive layouts, adding accessible components (dialogs, dropdowns, forms, tables), customizing themes and colors, implementing dark mode, generating visual designs and posters, or establishing consistent styling patterns across applications.
- **`ui-ux-pro-max`**: UI/UX design intelligence for web, mobile, and desktop. This skill should be used when designing, building, reviewing, or fixing interfaces, including pages, components, design systems, accessibility, interaction, responsive layout, typography, color, charts, and stack-specific UI implementation. Searchable local data: 80 searchable styles (51 active), 194 product palettes and reasoning profiles, 74 font pairings, 141 UX guidelines, 105 icons, 20 GSAP presets, 25 chart types, and 23 stacks.
- **`vercel-react-best-practices`**: React and Next.js performance optimization guidelines from Vercel Engineering. This skill should be used when writing, reviewing, or refactoring React/Next.js code to ensure optimal performance patterns. Triggers on tasks involving React components, Next.js pages, data fetching, bundle optimization, or performance improvements.
- **`vue`**: Vue 3 Composition API, script setup macros, reactivity system, and built-in components. Use when writing Vue SFCs, defineProps/defineEmits/defineModel, watchers, or using Transition/Teleport/Suspense/KeepAlive.
- **`web-design-guidelines`**: Review UI code for Web Interface Guidelines compliance. Use when asked to "review my UI", "check accessibility", "audit design", "review UX", or "check my site against best practices".

## 2. Subagentes y Configuración de Agentes

- Subagente: `arquitecto-sst.md`
- Subagente: `auditor-calidad-browser.md`
- Subagente: `ingeniero-3d-ui.md`
- Reglas maestras: `GEMINI.md`

## 3. Stack y Librerías Instaladas (package.json)

### Dependencias de Producción
- `@lucide/vue`: `^1.86.0`
- `@tailwindcss/vite`: `^4.3.5`
- `@tanstack/vue-table`: `^9.3.1`
- `@tresjs/cientos`: `^5.13.0`
- `@tresjs/core`: `^5.12.0`
- `@vueuse/core`: `^15.1.0`
- `canvas-confetti`: `^1.9.4`
- `clsx`: `^2.1.1`
- `gsap`: `^3.15.1`
- `lenis`: `^1.3.30`
- `motion-v`: `^2.13.0`
- `ogl`: `^1.0.11`
- `pinia`: `^3.0.4`
- `reka-ui`: `^2.12.0`
- `simplex-noise`: `^4.0.3`
- `tailwind-merge`: `^3.7.3`
- `tailwindcss`: `^4.3.5`
- `three`: `^0.187.0`
- `vue`: `^3.5.46`
- `vue-router`: `^4.6.5`
- `vue-sonner`: `^2.0.9`

### Dependencias de Desarrollo
- `@eslint/js`: `^10.0.1`
- `@types/canvas-confetti`: `^1.9.0`
- `@types/node`: `^26.6.11`
- `@types/three`: `^0.187.0`
- `@vitejs/plugin-vue`: `^6.1.1`
- `@vue/test-utils`: `^2.6.0`
- `@vue/tsconfig`: `^0.9.1`
- `eslint`: `^10.16.0`
- `eslint-plugin-vue`: `^10.13.0`
- `globals`: `^17.15.0`
- `jsdom`: `^31.0.1`
- `typescript`: `^6.0.3`
- `typescript-eslint`: `^8.74.0`
- `vite`: `^8.4.1`
- `vitest`: `^5.1.2`
- `vue-tsc`: `^3.3.14`

## 4. Servidores MCP Configurados

Desde `opencode.json`:
- MCP **`v0`** (activo: `True`)
Desde `/home/jorman/.config/opencode/opencode.json`:
- MCP **`stitch`** (activo: `True`)
- MCP **`context7`** (activo: `True`)
- MCP **`filesystem`** (activo: `True`)
- MCP **`memory`** (activo: `True`)
- MCP **`sequential-thinking`** (activo: `True`)
- MCP **`shadcn`** (activo: `True`)
- MCP **`playwright`** (activo: `True`)
