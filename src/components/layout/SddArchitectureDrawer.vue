<script setup lang="ts">
import { computed, ref } from 'vue'
import { Braces, Database, FileCode2, Layers3, ShieldCheck } from '@lucide/vue'
import { DialogContent, DialogDescription, DialogOverlay, DialogPortal, DialogRoot, DialogTitle } from 'reka-ui'
import { useSisgesstStore } from '@/stores/useSisgesstStore'
import { CLAVE_ESTADO, CLAVE_ROL } from '@/data/persistencia'
import Boton from '@/components/ui/Boton.vue'
import Insignia from '@/components/ui/Insignia.vue'

const store = useSisgesstStore()
const abierto = ref(false)
const pestana = ref<'metodologia' | 'skills' | 'telemetria'>('metodologia')

const FASES = [
  { titulo: 'Familiarización y auditoría', detalle: 'Análisis del prototipo original y de la lógica normativa.' },
  { titulo: 'Especificación', detalle: 'Contrato de datos, permisos y criterios de aceptación.' },
  { titulo: 'Implementación', detalle: 'Vue 3, Tailwind v4 y Three.js, 100 % frontend.' },
  { titulo: 'Auditoría y calidad', detalle: 'vue-tsc, ESLint, Vitest y build de producción.' },
  { titulo: 'Gemelo 3D y GTC-45', detalle: 'Escenas procedurales offline y simulador volumétrico.' },
]

const SKILLS = [
  { nombre: 'frontend-design', detalle: 'Dirección visual y tipografía táctica.' },
  { nombre: 'modern-web-guidance', detalle: 'Patrones actuales de HTML, CSS y APIs del navegador.' },
  { nombre: 'chrome-extensions', detalle: 'No aplica a este prototipo; disponible en el entorno.' },
  { nombre: 'openspec', detalle: 'Flujo de especificación y archivo de cambios.' },
]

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
    title="Arquitectura y telemetría del prototipo"
    @click="abierto = true"
  >
    <Layers3 aria-hidden class="size-4" />
  </Boton>

  <DialogRoot v-model:open="abierto">
    <DialogPortal>
      <DialogOverlay class="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm" />
      <DialogContent
        class="fixed inset-y-0 right-0 z-50 flex w-[min(30rem,100vw)] flex-col border-l border-riesgo-acento/30 bg-[#08130D] shadow-2xl focus:outline-none"
      >
        <header class="flex items-start justify-between gap-3 border-b border-xbox-borde px-5 py-4">
          <div>
            <DialogTitle class="flex items-center gap-2 text-sm font-bold text-texto">
              <ShieldCheck aria-hidden class="size-4 text-riesgo-acento" />
              Arquitectura SISGESST
            </DialogTitle>
            <DialogDescription class="mt-1 text-[11px] leading-relaxed text-apagado">
              Frontend Vue 3 sin backend: estado en Pinia, persistencia local y escenas Three.js procedurales.
            </DialogDescription>
          </div>
          <Boton variante="fantasma" tamano="icono" aria-label="Cerrar arquitectura" @click="abierto = false">✕</Boton>
        </header>

        <div class="flex gap-1 border-b border-xbox-borde px-4 py-2">
          <button
            v-for="item in [
              { id: 'metodologia', texto: 'Metodología' },
              { id: 'skills', texto: 'Skills' },
              { id: 'telemetria', texto: 'Telemetría' },
            ]"
            :key="item.id"
            type="button"
            class="rounded-[6px] px-2.5 py-1 text-[11px] font-semibold transition-colors"
            :class="pestana === item.id ? 'bg-riesgo-acento/12 text-riesgo-acento' : 'text-apagado hover:text-texto'"
            @click="pestana = item.id as typeof pestana"
          >
            {{ item.texto }}
          </button>
        </div>

        <div class="scroll-fino flex-1 space-y-4 overflow-y-auto p-5">
          <section v-if="pestana === 'metodologia'" class="space-y-3">
            <Insignia tono="acento">Spec-driven development</Insignia>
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
                <Database aria-hidden class="size-3.5" /> Sin backend
              </p>
              <p class="mt-1">Todo el estado se guarda en <code class="font-mono text-[10px]">localStorage</code> con respaldo en memoria.</p>
            </div>
          </section>

          <section v-else-if="pestana === 'skills'" class="space-y-2">
            <p class="text-[11px] leading-relaxed text-tenue">Guías disponibles en el entorno para el desarrollo del prototipo.</p>
            <ul class="space-y-2">
              <li v-for="skill in SKILLS" :key="skill.nombre" class="rounded-[8px] border border-xbox-borde bg-[#0C1811]/70 p-3">
                <p class="flex items-center gap-1.5 font-mono text-[11px] font-semibold text-texto">
                  <FileCode2 aria-hidden class="size-3.5 text-riesgo-acento" />
                  {{ skill.nombre }}
                </p>
                <p class="mt-1 text-[10px] leading-relaxed text-apagado">{{ skill.detalle }}</p>
              </li>
            </ul>
          </section>

          <section v-else class="space-y-3">
            <p class="flex items-center gap-1.5 text-xs font-semibold text-texto">
              <Braces aria-hidden class="size-3.5 text-riesgo-acento" />
              Estado local en vivo
            </p>
            <dl class="grid grid-cols-2 gap-2">
              <div v-for="item in telemetria" :key="item.etiqueta" class="rounded-[8px] border border-xbox-borde bg-[#0C1811]/70 p-3">
                <dt class="text-[9px] uppercase tracking-[0.1em] text-apagado">{{ item.etiqueta }}</dt>
                <dd class="tabular mt-1 text-sm font-semibold text-texto">{{ item.valor }}</dd>
              </div>
            </dl>
            <p class="text-[10px] leading-relaxed text-apagado">
              La telemetría se calcula en el navegador y no se envía a ningún servicio externo.
            </p>
            <Boton variante="secundario" tamano="sm" @click="abierto = false">Cerrar panel</Boton>
          </section>
        </div>
      </DialogContent>
    </DialogPortal>
  </DialogRoot>
</template>
