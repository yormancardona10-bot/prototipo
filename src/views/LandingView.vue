<script setup lang="ts">
import { ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import { useSisgesstStore } from '@/stores/useSisgesstStore'
import { ShieldCheck, Cpu, Sparkles, ArrowRight, Layers, Activity, FileCheck2 } from '@lucide/vue'

const router = useRouter()
const store = useSisgesstStore()

const pestanaComparador = ref<'caos' | 'mando'>('mando')

const modulos = [
  { titulo: 'Centro de Mando', valor: '01 HUB', desc: 'KPIs por rol, alertas y radio de peligro', ruta: '/app', acento: '#A3E635' },
  { titulo: 'Gemelo Digital 3D', valor: '3D LIVE', desc: 'Planta procedural, modo térmico y pines ARL', ruta: '/app/gemelo', acento: '#2DD4BF' },
  { titulo: 'Matriz GTC-45', valor: '36 RIESGOS', desc: 'Cálculo ND·NE·NC, niveles I–IV y topografía', ruta: '/app/gtc45', acento: '#F59E0B' },
  { titulo: 'Resolución 0312', valor: '21 EST.', desc: 'Ciclo PHVA (25/60/5/10%) e informe imprimible', ruta: '/app/autoevaluacion', acento: '#22C55E' },
  { titulo: 'Informe Ejecutivo', valor: '65.9 %', desc: 'Autoevaluación normativa y acta ejecutiva PDF', ruta: '/app/informe', acento: '#38BDF8' },
]

const roles = [
  { id: 'coordinador' as const, nombre: 'Coordinador SST', detalle: 'Gestión integral de riesgos GTC-45, estándares 0312 y simulaciones.' },
  { id: 'gerente' as const, nombre: 'Gerente de Planta', detalle: 'Tablero ejecutivo PHVA, presupuesto preventivo y exposición crítica.' },
  { id: 'auditor' as const, nombre: 'Auditor ARL', detalle: 'Verificación normativa, trazabilidad documental y emisión de acta.' },
]
</script>

<template>
  <div class="min-h-screen w-full bg-[#040906] text-[#E7EEF8] selection:bg-[#A3E635] selection:text-[#040906]">
    <header class="sticky top-0 z-30 border-b border-[#22C55E]/20 bg-[#040906]/90">
      <div class="mx-auto flex h-16 w-full max-w-[1400px] items-center justify-between px-6 sm:px-10 lg:px-14">
        <div class="flex items-center gap-3">
          <div class="flex h-9 w-9 items-center justify-center rounded border border-[#A3E635]/50 bg-[#0B1710] text-[#A3E635]">
            <ShieldCheck class="h-5 w-5" />
          </div>
          <div>
            <span class="font-bold tracking-wider text-white">SISGESST</span>
            <span class="ml-2 hidden text-xs text-[#2DD4BF] sm:inline">RES. 0312 · GTC-45</span>
          </div>
        </div>
        <nav class="hidden items-center gap-8 text-sm text-[#9FB3C8] md:flex">
          <a href="#modulos" class="transition hover:text-[#A3E635]">Módulos</a>
          <a href="#roles" class="transition hover:text-[#A3E635]">Roles Operativos</a>
          <a href="#comparador" class="transition hover:text-[#A3E635]">Comparador</a>
        </nav>
        <button type="button" class="inline-flex items-center gap-2 rounded border border-[#A3E635]/60 bg-[#132A1C] px-4 py-2 text-sm font-semibold text-[#A3E635] transition hover:bg-[#A3E635] hover:text-[#040906]" @click="router.push('/app')">
          Ir al Dashboard →
          <ArrowRight class="h-4 w-4" />
        </button>
      </div>
    </header>
    <main class="mx-auto w-full max-w-[1400px] space-y-24 px-6 sm:px-10 lg:px-14">
      <section class="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
        <div class="space-y-6 lg:col-span-6">
          <div class="inline-flex items-center gap-2 rounded-full border border-[#22C55E]/40 bg-[#0B1710] px-3.5 py-1 text-xs font-medium text-[#A3E635]">
            <Sparkles class="h-3.5 w-3.5" /> Plataforma Integral SST · 100 % Frontend Offline
          </div>
          <h1 class="text-4xl font-bold tracking-tight text-white sm:text-5xl lg:text-6xl">Gestión de Seguridad y Salud en el Trabajo en <span class="text-[#A3E635]">Tiempo Real</span></h1>
          <p class="max-w-2xl text-base leading-relaxed text-[#9FB3C8] sm:text-lg">Evalúa los estándares mínimos de la Resolución 0312 de 2019, matriz de peligros GTC-45 y gemelo digital industrial 3D sin depender de servidores externos.</p>
          <div class="flex flex-wrap gap-4 pt-2">
            <button type="button" class="inline-flex items-center gap-2 rounded bg-[#A3E635] px-6 py-3 text-sm font-bold text-[#040906] transition hover:bg-[#bef264]" @click="router.push('/app')">Abrir Centro de Mando <ArrowRight class="h-4 w-4" /></button>
            <button type="button" class="inline-flex items-center gap-2 rounded border border-[#2DD4BF]/50 bg-[#0B1710] px-6 py-3 text-sm font-semibold text-[#2DD4BF] transition hover:bg-[#132A1C]" @click="router.push('/app/gemelo')"><Cpu class="h-4 w-4" /> Explorar Gemelo 3D</button>
          </div>
          <div class="grid grid-cols-2 gap-4 pt-4 sm:grid-cols-4">
            <div class="rounded border border-[#22C55E]/25 bg-[#08120C] p-3"><div class="text-2xl font-bold tabular-nums text-[#A3E635]">21</div><div class="text-xs text-[#9FB3C8]">Estándares 0312</div></div>
            <div class="rounded border border-[#22C55E]/25 bg-[#08120C] p-3"><div class="text-2xl font-bold tabular-nums text-[#F59E0B]">36</div><div class="text-xs text-[#9FB3C8]">Peligros GTC-45</div></div>
            <div class="rounded border border-[#22C55E]/25 bg-[#08120C] p-3"><div class="text-2xl font-bold tabular-nums text-[#2DD4BF]">40</div><div class="text-xs text-[#9FB3C8]">Requisitos Legales</div></div>
            <div class="rounded border border-[#22C55E]/25 bg-[#08120C] p-3"><div class="text-2xl font-bold tabular-nums text-[#22C55E]">0</div><div class="text-xs text-[#9FB3C8]">Peticiones HTTP</div></div>
          </div>
        </div>
      </section>
      <!-- Sección Módulos -->
      <section id="modulos" class="space-y-6">
        <div class="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
          <div>
            <p class="text-xs font-semibold uppercase tracking-widest text-[#2DD4BF]">Arquitectura Modular</p>
            <h2 class="text-2xl font-bold text-white sm:text-3xl">Módulos Tácticos de SISGESST</h2>
          </div>
          <p class="text-sm text-[#9FB3C8]">Selecciona cualquier tarjeta para ingresar directamente al entorno.</p>
        </div>
        <div class="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          <button v-for="mod in modulos" :key="mod.titulo" type="button" class="group flex flex-col justify-between rounded-xl border border-[#22C55E]/25 bg-[#08120C] p-6 text-left transition hover:-translate-y-1 hover:border-[#A3E635]/70 hover:bg-[#0D1E14]" @click="router.push(mod.ruta)">
            <div class="space-y-3">
              <div class="flex items-center justify-between"><span class="text-xs font-bold tracking-wider uppercase" :style="{ color: mod.acento }">{{ mod.valor }}</span><Layers class="h-4 w-4 text-[#9FB3C8] transition group-hover:text-[#A3E635]" /></div>
              <h3 class="text-xl font-bold text-white">{{ mod.titulo }}</h3>
              <p class="text-sm leading-relaxed text-[#9FB3C8]">{{ mod.desc }}</p>
            </div>
            <div class="mt-6 inline-flex items-center gap-1.5 text-xs font-semibold text-[#A3E635]">Abrir módulo <ArrowRight class="h-3.5 w-3.5 transition group-hover:translate-x-1" /></div>
          </button>
        </div>
      </section>

      <!-- Sección Roles Operativos -->
      <section id="roles" class="space-y-6">
        <div>
          <p class="text-xs font-semibold uppercase tracking-widest text-[#A3E635]">Acceso Inmediato Sin Credenciales</p>
          <h2 class="text-2xl font-bold text-white sm:text-3xl">Selecciona tu Perfil Operativo</h2>
        </div>
        <div class="grid grid-cols-1 gap-5 md:grid-cols-3">
          <button v-for="rol in roles" :key="rol.id" type="button" class="flex flex-col justify-between rounded-xl border border-[#2DD4BF]/25 bg-[#08120C] p-6 text-left transition hover:border-[#2DD4BF] hover:bg-[#0D1E14]" @click="activarRol(rol.id)">
            <div class="space-y-2"><Activity class="h-5 w-5 text-[#2DD4BF]"/><h3 class="text-lg font-bold text-white">{{ rol.nombre }}</h3><p class="text-sm text-[#9FB3C8]">{{ rol.detalle }}</p></div>
            <span class="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-[#2DD4BF]">Ingresar como {{ rol.nombre }} →</span>
          </button>
        </div>
      </section>

      <!-- Sección Comparador -->
      <section id="comparador" class="rounded-xl border border-[#22C55E]/25 bg-[#08120C] p-6 sm:p-10">
        <div class="flex flex-col justify-between gap-4 border-b border-[#22C55E]/20 pb-6 sm:flex-row sm:items-center">
          <div>
            <h2 class="text-2xl font-bold text-white">Caos en Excel vs. Centro de Mando Táctico</h2>
            <p class="text-sm text-[#9FB3C8]">Comparativa operativa frente a auditorías ARL y Ministerio del Trabajo.</p>
          </div>
          <div class="inline-flex rounded-lg border border-[#22C55E]/30 bg-[#040906] p-1">
            <button type="button" :aria-pressed="pestanaComparador === 'caos'" class="rounded-md px-4 py-1.5 text-xs font-semibold transition" :class="pestanaComparador === 'caos' ? 'bg-[#F59E0B] text-[#040906]' : 'text-[#9FB3C8]'" @click="pestanaComparador = 'caos'">Hojas Dispersas</button>
            <button type="button" :aria-pressed="pestanaComparador === 'mando'" class="rounded-md px-4 py-1.5 text-xs font-semibold transition" :class="pestanaComparador === 'mando' ? 'bg-[#A3E635] text-[#040906]' : 'text-[#9FB3C8]'" @click="pestanaComparador = 'mando'">SISGESST Unificado</button>
          </div>
        </div>
        <div v-if="pestanaComparador === 'mando'" class="mt-6 grid grid-cols-1 gap-6 md:grid-cols-3">
          <div class="rounded-lg border border-[#22C55E]/20 bg-[#040906] p-4"><FileCheck2 class="mb-2 h-5 w-5 text-[#A3E635]"/><h3 class="font-semibold text-white">1 Planilla Unificada</h3><p class="mt-1 text-xs text-[#9FB3C8]">Sincronización instantánea entre matriz GTC-45, estándares 0312 y plano 3D.</p></div>
          <div class="rounded-lg border border-[#22C55E]/20 bg-[#040906] p-4"><ShieldCheck class="mb-2 h-5 w-5 text-[#2DD4BF]"/><h3 class="font-semibold text-white">100 % Trazabilidad</h3><p class="mt-1 text-xs text-[#9FB3C8]">Cálculo automático deponderaciones PHVA y generación de acta lista para imprimir.</p></div>
          <div class="rounded-lg border border-[#22C55E]/20 bg-[#040906] p-4"><Cpu class="mb-2 h-5 w-5 text-[#22C55E]"/><h3 class="font-semibold text-white">Cero Latencia de Red</h3><p class="mt-1 text-xs text-[#9FB3C8]">Ejecución local a 60 FPS con persistencia automática en el navegador.</p></div>
        </div>
        <div v-else class="mt-6 grid grid-cols-1 gap-6 md:grid-cols-3">
          <div class="rounded-lg border border-[#F59E0B]/30 bg-[#040906] p-4"><h3 class="font-semibold text-[#F59E0B]">Versiones Duplicadas</h3><p class="mt-1 text-xs text-[#9FB3C8]">Archivos sueltos sin control de cambios ni vinculación entre peligros y controles.</p></div>
          <div class="rounded-lg border border-[#F59E0B]/30 bg-[#040906] p-4"><h3 class="font-semibold text-[#F59E0B]">Cálculos Manuales Frágiles</h3><p class="mt-1 text-xs text-[#9FB3C8]">Fórmulas rotas al actualizar ND, NE o NC y retrasos al consolidar porcentajes PHVA.</p></div>
          <div class="rounded-lg border border-[#F59E0B]/30 bg-[#040906] p-4"><h3 class="font-semibold text-[#F59E0B]">Sin Visualización Espacial</h3><p class="mt-1 text-xs text-[#9FB3C8]">Imposibilidad de ubicar zonas críticas de planta o radios de peligro en tiempo real.</p></div>
        </div>
      </section>
    </main>
  </div>
</template>

<script>
export default {
  methods: {
    activarRol(rol: 'coordinador' | 'gerente' | 'auditor') {
      store.cambiarRol(rol)
      router.push('/app')
    }
  }
}
</script>