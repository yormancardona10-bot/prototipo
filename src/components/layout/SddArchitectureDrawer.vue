<script setup lang="ts">
import { computed, ref } from 'vue'
import {
  Braces,
  Box,
  Cpu,
  Database,
  FileCode2,
  Layers3,
  ShieldCheck,
  Sparkles,
  Wrench,
} from '@lucide/vue'
import { DialogContent, DialogDescription, DialogOverlay, DialogPortal, DialogRoot, DialogTitle } from 'reka-ui'
import { useSisgesstStore } from '@/stores/useSisgesstStore'
import { CLAVE_ESTADO, CLAVE_ROL } from '@/data/persistencia'
import Boton from '@/components/ui/Boton.vue'
import Insignia from '@/components/ui/Insignia.vue'

type PestanaSdd = 'metodologia' | 'stack' | 'skills' | 'telemetria'

const store = useSisgesstStore()
const abierto = ref(false)
const pestana = ref<PestanaSdd>('metodologia')

const FASES = [
  {
    titulo: 'Auditoría y reglas maestras',
    detalle: 'Contrato offline sin backend, normativa colombiana Res. 0312 (PHVA 25/60/5/10) y GTC-45.',
  },
  {
    titulo: 'Especificación SDD (OpenSpec)',
    detalle: 'Modelo tipado en Pinia, persistencia versionada v1, permisos por rol y criterios verificables sin red.',
  },
  {
    titulo: 'Núcleo Vue 3.5 + Tailwind v4',
    detalle: 'Vistas modulares <script setup>, tokens OKLCH «Classic Xbox Matrix», Reka UI y TanStack Table v9.',
  },
  {
    titulo: 'Motor 3D procedural y UI GPU',
    detalle: 'Three.js PBR, shaders GLSL B-Spline, globo Cobe, QR offline PNG, CursorNeon 1:1 y spotlight GPU.',
  },
  {
    titulo: 'Calidad, depuración y navegador',
    detalle: 'Purga de paquetes sin uso, vue-tsc, ESLint 10, 92 pruebas Vitest y auditoría visual Playwright WebGL.',
  },
] as const

const GRUPOS_STACK = [
  {
    categoria: 'Frameworks y estado',
    icono: Cpu,
    items: [
      'Vue 3.5.46 (Composition API + <script setup>)',
      'TypeScript 6.0.3 (strict) · Vite 8.4.1',
      'Vue Router 4.6.5 (hash routing + guardas por rol)',
      'Pinia 3.0.4 (persistencia localStorage + respaldo memoria)',
    ],
  },
  {
    categoria: 'UI, tablas y accesibilidad',
    icono: Sparkles,
    items: [
      'Tailwind CSS 4.3.5 (@theme OKLCH + @media print)',
      'Reka UI 2.12.0 · @lucide/vue 1.86.0',
      '@tanstack/vue-table 9.3.1 · @vueuse/core 15.1.0',
      'motion-v 2.13.0 · vue-sonner 2.0.9 · clsx + tailwind-merge',
    ],
  },
  {
    categoria: 'Motor 3D, WebGL2 y APIs nativas',
    icono: Box,
    items: [
      'Three.js 0.187.0 (Domo PBR, Escultura líquida, Planta 3D, GTC-45)',
      'WebGL2 GLSL B-Spline (WarpCarousel) · Cobe 2.1.0 (Globo)',
      'qrcode 1.5.4 (QR PNG 100 % offline) · Canvas2D + SVG accesible',
      'Web Audio API · Web Speech es-CO · View Transitions API',
    ],
  },
  {
    categoria: 'Calidad y verificación',
    icono: Wrench,
    items: [
      'vue-tsc 3.3.14 · ESLint 10.16.0 (eslint-plugin-vue + tseslint)',
      'Vitest 5.1.2 + @vue/test-utils 2.6.0 + jsdom 31.0.1 (92 tests)',
      'Playwright Headless Chromium + SwiftShader WebGL QA',
    ],
  },
] as const

const SKILLS = [
  {
    nombre: 'vue · modern-web-guidance · focus-mode',
    detalle: 'Patrones Vue 3.5, View Transitions, observadores GPU y edición quirúrgica por elemento.',
  },
  {
    nombre: 'frontend-design · ui-ux-pro-max · ui-styling · 21st-ui-*',
    detalle: 'Identidad táctica industrial, tipografía tabular, contraste OKLCH y jerarquía limpia.',
  },
  {
    nombre: 'threejs (fundamentals, shaders, materials, performance)',
    detalle: 'PBR con RoomEnvironment, InstancedMesh, límites DPR/sombras, raycasting y dispose() GPU.',
  },
  {
    nombre: 'fixing-motion-performance · web-design-guidelines',
    detalle: 'Cursor 1:1 GPU sin latencia, cero repintados globales y cumplimiento de accesibilidad.',
  },
  {
    nombre: 'openspec · playwright-cli',
    detalle: 'Flujo SDD en openspec/ y verificación visual continua en navegador real.',
  },
] as const

const bytes = computed(() => {
  try {
    let total = 0
    for (const clave of [CLAVE_ESTADO, CLAVE_ROL]) {
      const valor = localStorage.getItem(clave) ?? ''
      total += new Blob([valor]).size
    }
    return total
  } catch {
    return 0
  }
})

const telemetria = computed(() => [
  {
    etiqueta: 'Operación',
    valor: store.diagnostico.modo === 'ok' ? 'Modo Offline Local' : 'Modo Memoria Local',
  },
  { etiqueta: 'Stack base', valor: 'Vue 3.5 + Vite 8' },
  { etiqueta: 'Motor 3D', valor: 'Three.js 0.187 · GLSL' },
  { etiqueta: 'Red', valor: '0 peticiones API' },
  { etiqueta: 'Almacenamiento', valor: `localStorage · ${(bytes.value / 1024).toFixed(1)} KB` },
  { etiqueta: 'Pines 3D', valor: String(store.estado.pines3d?.length ?? 0) },
  { etiqueta: 'Simulaciones', valor: String(Object.keys(store.estado.simulaciones3d ?? {}).length) },
  { etiqueta: 'Catálogos', valor: String(store.estado.catalogos.length) },
])
</script>

<template>
  <Boton
    variante="fantasma"
    tamano="icono"
    class="border border-xbox-borde bg-[#0F1E14]/70 text-tenue hover:text-texto"
    aria-label="Ver arquitectura de la solución"
    title="Arquitectura SDD, stack y telemetría"
    @click="abierto = true"
  >
    <Layers3 aria-hidden class="size-4" />
  </Boton>

  <DialogRoot v-model:open="abierto">
    <DialogPortal>
      <DialogOverlay class="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm" />
      <DialogContent
        class="fixed inset-y-0 right-0 z-50 flex w-[min(32rem,100vw)] flex-col border-l border-riesgo-acento/30 bg-[#08130D] shadow-2xl focus:outline-none"
      >
        <header class="flex items-start justify-between gap-3 border-b border-xbox-borde px-5 py-4">
          <div>
            <DialogTitle class="flex items-center gap-2 text-sm font-bold text-texto">
              <ShieldCheck aria-hidden class="size-4 text-riesgo-acento" />
              Arquitectura SDD · SISGESST
            </DialogTitle>
            <DialogDescription class="mt-1 text-[11px] leading-relaxed text-apagado">
              Vue 3.5 + Pinia 3 + Three.js 100 % offline · Documentado en <code class="font-mono text-[10px]">docs/INVENTARIO_STACK_SKILLS_Y_ARQUITECTURA.md</code>.
            </DialogDescription>
          </div>
          <Boton variante="fantasma" tamano="icono" aria-label="Cerrar arquitectura" @click="abierto = false">✕</Boton>
        </header>

        <div class="flex flex-wrap gap-1 border-b border-xbox-borde px-4 py-2" role="tablist" aria-label="Secciones de Arquitectura SDD">
          <button
            v-for="item in [
              { id: 'metodologia', texto: 'Metodología' },
              { id: 'stack', texto: 'Stack' },
              { id: 'skills', texto: 'Skills' },
              { id: 'telemetria', texto: 'Telemetría' },
            ]"
            :key="item.id"
            type="button"
            role="tab"
            :aria-selected="pestana === item.id"
            class="rounded-[6px] px-2.5 py-1 text-[11px] font-semibold transition-colors"
            :class="pestana === item.id ? 'bg-riesgo-acento/15 text-riesgo-acento' : 'text-apagado hover:text-texto'"
            @click="pestana = item.id as PestanaSdd"
          >
            {{ item.texto }}
          </button>
        </div>

        <div class="scroll-fino flex-1 space-y-4 overflow-y-auto p-5">
          <section v-if="pestana === 'metodologia'" class="space-y-3">
            <Insignia tono="acento">Spec-driven development · OpenSpec</Insignia>
            <ol class="space-y-2">
              <li v-for="(fase, indice) in FASES" :key="fase.titulo" class="flex gap-3 rounded-[8px] border border-xbox-borde bg-[#0C1811]/70 p-3">
                <span class="tabular flex size-6 shrink-0 items-center justify-center rounded-full border border-riesgo-acento/40 text-[10px] font-bold text-riesgo-acento">
                  {{ indice + 1 }}
                </span>
                <div>
                  <p class="text-xs font-semibold text-texto">{{ fase.titulo }}</p>
                  <p class="mt-0.5 text-[11px] leading-relaxed text-tenue">{{ fase.detalle }}</p>
                </div>
              </li>
            </ol>
            <div class="rounded-[8px] border border-riesgo-info/30 bg-riesgo-info/8 p-3 text-[11px] leading-relaxed text-tenue">
              <p class="flex items-center gap-1.5 font-semibold text-[#9BD9FF]">
                <Database aria-hidden class="size-3.5" /> Arquitectura Zero-Network
              </p>
              <p class="mt-1">
                Cero APIs externas; persistencia local en <code class="font-mono text-[10px]">localStorage</code> con respaldo en memoria y exportación QR PNG offline.
              </p>
            </div>
          </section>

          <section v-else-if="pestana === 'stack'" class="space-y-3">
            <p class="text-[11px] leading-relaxed text-tenue">
              Frameworks, librerías, motores gráficos 3D y herramientas de calidad activas en producción.
            </p>
            <div class="space-y-2.5">
              <div
                v-for="grupo in GRUPOS_STACK"
                :key="grupo.categoria"
                class="rounded-[8px] border border-xbox-borde bg-[#0C1811]/70 p-3"
              >
                <p class="flex items-center gap-1.5 text-xs font-semibold text-riesgo-acento">
                  <component :is="grupo.icono" aria-hidden class="size-3.5" />
                  {{ grupo.categoria }}
                </p>
                <ul class="mt-2 space-y-1 text-[11px] text-tenue">
                  <li v-for="item in grupo.items" :key="item" class="flex items-start gap-1.5">
                    <span aria-hidden class="mt-1.5 size-1 shrink-0 rounded-full bg-riesgo-seguro" />
                    <span>{{ item }}</span>
                  </li>
                </ul>
              </div>
            </div>
          </section>

          <section v-else-if="pestana === 'skills'" class="space-y-2.5">
            <p class="text-[11px] leading-relaxed text-tenue">
              Skills y estándares de ingeniería empleados en el diseño, rendimiento 3D, accesibilidad y pruebas.
            </p>
            <ul class="space-y-2">
              <li v-for="skill in SKILLS" :key="skill.nombre" class="rounded-[8px] border border-xbox-borde bg-[#0C1811]/70 p-3">
                <p class="flex items-center gap-1.5 font-mono text-[11px] font-semibold text-texto">
                  <FileCode2 aria-hidden class="size-3.5 shrink-0 text-riesgo-acento" />
                  <span>{{ skill.nombre }}</span>
                </p>
                <p class="mt-1 text-[10px] leading-relaxed text-apagado">{{ skill.detalle }}</p>
              </li>
            </ul>
          </section>

          <section v-else class="space-y-3">
            <p class="flex items-center gap-1.5 text-xs font-semibold text-texto">
              <Braces aria-hidden class="size-3.5 text-riesgo-acento" />
              Estado local y entorno en vivo
            </p>
            <dl class="grid grid-cols-2 gap-2">
              <div v-for="item in telemetria" :key="item.etiqueta" class="rounded-[8px] border border-xbox-borde bg-[#0C1811]/70 p-3">
                <dt class="text-[9px] uppercase tracking-[0.1em] text-apagado">{{ item.etiqueta }}</dt>
                <dd class="tabular mt-1 text-sm font-semibold text-texto">{{ item.valor }}</dd>
              </div>
            </dl>
            <p class="text-[10px] leading-relaxed text-apagado">
              La telemetría se calcula localmente en el navegador y no se transmite a servicios externos.
            </p>
            <Boton variante="secundario" tamano="sm" @click="abierto = false">Cerrar panel</Boton>
          </section>
        </div>
      </DialogContent>
    </DialogPortal>
  </DialogRoot>
</template>
