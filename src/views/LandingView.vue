<script setup lang="ts">
import { computed, onErrorCaptured, ref, watch } from 'vue'
import { useSisgesstStore } from '@/stores/useSisgesstStore'
import { useMouseSpotlight } from '@/composables/useMouseSpotlight'
import { useNavegacionConTransicion } from '@/composables/useNavegacionConTransicion'
import { reproducirRespuestaVoz } from '@/lib/sonidoTactico'
import { TARJETAS_MODULOS, TARJETAS_ROLES } from '@/data/landingDatos'
import SupernovaOrbitalHero from '@/components/three/SupernovaOrbitalHero.vue'
import CoinFlipEsculturaHero from '@/components/three/CoinFlipEsculturaHero.vue'
import HeroTresD from '@/components/hero/HeroTresD.vue'
import WarpCarousel, { type WarpCard } from '@/components/ui/WarpCarousel.vue'
import HyperText from '@/components/ui/HyperText.vue'
import TactileWaterButton from '@/components/ui/TactileWaterButton.vue'
import XboxTacticalButton from '@/components/XboxTacticalButton.vue'
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  Cpu,
  FileCheck2,
  Scale,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  WifiOff,
} from '@lucide/vue'

const store = useSisgesstStore()
const navegarConTransicion = useNavegacionConTransicion()
useMouseSpotlight()

const pestanaComparador = ref<'caos' | 'mando'>('mando')
const whatIfHero = ref(false)
const indiceModulo = ref(0)
const indiceRol = ref(0)
const error3D = ref(false)

onErrorCaptured(() => {
  error3D.value = true
  return false
})

const moduloActivo = computed(
  () => TARJETAS_MODULOS[indiceModulo.value] ?? TARJETAS_MODULOS[0],
)
const tituloModuloActivo = computed(() => moduloActivo.value.title.replace(/\n/g, ' '))

const rolTarjetaActiva = computed(
  () => TARJETAS_ROLES[indiceRol.value] ?? TARJETAS_ROLES[0],
)
const tituloRolActivo = computed(() => rolTarjetaActiva.value.title.replace(/\n/g, ' '))

watch(indiceModulo, (nuevo, anterior) => {
  if (nuevo !== anterior) {
    reproducirRespuestaVoz('inicio')
  }
})

watch(indiceRol, (nuevo, anterior) => {
  if (nuevo !== anterior) {
    reproducirRespuestaVoz('inicio')
  }
})

function entrar(ruta: string): void {
  reproducirRespuestaVoz('inicio')
  void navegarConTransicion(ruta)
}

function alSeleccionarModulo(card: WarpCard): void {
  if (!card.route) return
  entrar(card.route)
}

function pasoModulo(delta: number): void {
  const total = TARJETAS_MODULOS.length
  if (total <= 0) return
  indiceModulo.value = (((indiceModulo.value + delta) % total) + total) % total
}

function activarRol(rol: 'coordinador' | 'gerente' | 'auditor'): void {
  store.despachar({ tipo: 'cambiarRol', rol })
  reproducirRespuestaVoz('exito')
  void navegarConTransicion('/app')
}

function alSeleccionarRol(card: WarpCard): void {
  activarRol(card.rol ?? 'coordinador')
}

function pasoRol(delta: number): void {
  const total = TARJETAS_ROLES.length
  if (total <= 0) return
  indiceRol.value = (((indiceRol.value + delta) % total) + total) % total
}

function irASeccion(id: string): void {
  const elemento = document.getElementById(id)
  if (!elemento) return
  const reducido = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  elemento.scrollIntoView({ behavior: reducido ? 'auto' : 'smooth', block: 'start' })
}
</script>

<template>
  <div class="relative min-h-screen w-full overflow-x-hidden bg-[#020503] text-[#E7EEF8] selection:bg-[#A3E635] selection:text-[#040906]">
    <div
      class="pointer-events-none fixed inset-0 z-0"
      style="background: radial-gradient(ellipse 75% 50% at 50% 24%, rgba(34, 197, 94, 0.05) 0%, rgba(45, 212, 191, 0.025) 38%, #020503 78%)"
      aria-hidden="true"
    />

    <!-- Escultura cinética Coin-Flip 3D centrada estrictamente en el fondo -->
    <div
      class="pointer-events-none fixed inset-0 z-0 flex select-none items-center justify-center overflow-hidden"
      aria-hidden="true"
    >
      <div
        class="h-[620px] w-[620px] opacity-70 [mask-image:radial-gradient(ellipse_at_center,black_48%,transparent_82%)] sm:h-[800px] sm:w-[800px] lg:h-[960px] lg:w-[960px]"
      >
        <CoinFlipEsculturaHero v-if="!error3D" :modo-fondo="true" />
      </div>
    </div>

    <header class="pointer-events-none sticky top-0 z-30 border-0 bg-transparent">
      <div class="mx-auto flex h-16 w-full max-w-[1400px] items-center justify-between px-6 sm:px-10 lg:px-14">
        <div class="pointer-events-auto flex items-center gap-3 drop-shadow-[0_2px_12px_rgba(0,0,0,0.95)]">
          <div class="flex h-9 w-9 items-center justify-center rounded-lg border border-[#A3E635]/50 bg-[#0B1710]/60 text-[#A3E635]">
            <ShieldCheck class="h-5 w-5" aria-hidden="true" />
          </div>
          <div class="flex items-baseline">
            <HyperText
              text="SISGESST"
              :duration="650"
              class-name="font-bold tracking-wider text-white"
            />
            <HyperText
              text="RES. 0312 · GTC-45"
              :duration="750"
              wrapper-class="ml-2 hidden sm:inline-flex"
              class-name="text-xs text-[#2DD4BF]"
            />
          </div>
        </div>

        <nav aria-label="Secciones de portada" class="pointer-events-auto hidden items-center gap-7 text-sm text-[#9FB3C8] drop-shadow-[0_2px_12px_rgba(0,0,0,0.95)] md:flex">
          <button type="button" class="transition hover:text-[#A3E635]" @click="irASeccion('modulos')">
            Módulos
          </button>
          <button type="button" class="transition hover:text-[#A3E635]" @click="irASeccion('gemelo-demo')">
            Gemelo 3D
          </button>
          <button type="button" class="transition hover:text-[#A3E635]" @click="irASeccion('roles')">
            Roles Operativos
          </button>
          <button type="button" class="transition hover:text-[#A3E635]" @click="irASeccion('comparador')">
            Comparador
          </button>
        </nav>

        <XboxTacticalButton class="pointer-events-auto px-4 py-2 text-xs sm:text-sm" @click="entrar('/app')">
          Ir al Dashboard
          <ArrowRight class="h-4 w-4" aria-hidden="true" />
        </XboxTacticalButton>
      </div>
    </header>

    <main class="pointer-events-none relative z-10 mx-auto w-full max-w-[1400px] space-y-24 px-6 py-10 sm:px-10 sm:py-14 lg:px-14">
      <!-- Hero de 2 columnas con Núcleo Orbital Supernova 3D -->
      <section class="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
        <div class="pointer-events-none space-y-6 lg:col-span-6">
          <div class="pointer-events-auto inline-flex items-center gap-2 rounded-lg border border-[#22C55E]/40 bg-[#0B1710]/60 px-3 py-1 text-[11px] font-medium tracking-[0.14em] text-[#A3E635] drop-shadow-[0_2px_12px_rgba(0,0,0,0.95)]">
            <Sparkles class="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <HyperText
              text="Plataforma Integral SST · 100 % Frontend Offline"
              :duration="900"
              class-name="text-[11px] font-medium tracking-[0.12em] text-[#A3E635]"
            />
          </div>

          <h1 class="text-4xl font-bold tracking-tight text-white drop-shadow-[0_2px_12px_rgba(0,0,0,0.95)] sm:text-5xl lg:text-6xl">
            <HyperText
              text="Gestión de Seguridad y Salud en el Trabajo"
              :duration="900"
              :uppercase="false"
              class-name="font-sans font-bold tracking-tight text-white"
            />
            {{ ' ' }}
            <HyperText
              text="en Tiempo Real"
              :duration="750"
              :uppercase="false"
              class-name="font-sans font-bold tracking-tight text-[#A3E635]"
            />
          </h1>

          <p class="max-w-2xl text-base leading-relaxed text-[#9FB3C8] drop-shadow-[0_2px_12px_rgba(0,0,0,0.95)] sm:text-lg">
            Opera tu centro de mando táctico para evaluar estándares mínimos de la Resolución 0312 de 2019, matriz de
            peligros GTC-45 y gemelo digital industrial 3D sin depender de servidores externos.
          </p>

          <div class="pointer-events-auto flex flex-wrap gap-4 pt-2">
            <TactileWaterButton class="px-6 py-3 text-sm" @click="entrar('/app')">
              Abrir Centro de Mando
              <ArrowRight class="h-4 w-4" aria-hidden="true" />
            </TactileWaterButton>
            <XboxTacticalButton variante="secundario" class="px-6 py-3 text-sm" @click="entrar('/app/gemelo')">
              <Cpu class="h-4 w-4 text-[#2DD4BF]" aria-hidden="true" />
              Explorar Gemelo 3D
            </XboxTacticalButton>
          </div>

          <div class="grid grid-cols-2 gap-4 pt-4 sm:grid-cols-4">
            <div class="border-0 bg-transparent p-2 shadow-none drop-shadow-[0_2px_12px_rgba(0,0,0,0.95)]">
              <div class="mb-1.5 flex items-center justify-between gap-2">
                <HyperText text="21" :duration="550" class-name="text-2xl font-bold tabular-nums text-[#A3E635]" />
                <span class="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[#A3E635]/40 bg-[#A3E635]/10 text-[#A3E635]">
                  <ShieldCheck class="h-3.5 w-3.5" aria-hidden="true" />
                </span>
              </div>
              <div class="text-xs text-[#9FB3C8]">
                <HyperText text="Estándares 0312" :duration="700" :uppercase="false" class-name="font-sans text-xs text-[#9FB3C8]" />
              </div>
            </div>
            <div class="border-0 bg-transparent p-2 shadow-none drop-shadow-[0_2px_12px_rgba(0,0,0,0.95)]">
              <div class="mb-1.5 flex items-center justify-between gap-2">
                <HyperText text="36" :duration="550" class-name="text-2xl font-bold tabular-nums text-[#F59E0B]" />
                <span class="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[#F59E0B]/40 bg-[#F59E0B]/10 text-[#F59E0B]">
                  <Activity class="h-3.5 w-3.5" aria-hidden="true" />
                </span>
              </div>
              <div class="text-xs text-[#9FB3C8]">
                <HyperText text="Peligros GTC-45" :duration="700" :uppercase="false" class-name="font-sans text-xs text-[#9FB3C8]" />
              </div>
            </div>
            <div class="border-0 bg-transparent p-2 shadow-none drop-shadow-[0_2px_12px_rgba(0,0,0,0.95)]">
              <div class="mb-1.5 flex items-center justify-between gap-2">
                <HyperText text="40" :duration="550" class-name="text-2xl font-bold tabular-nums text-[#2DD4BF]" />
                <span class="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[#2DD4BF]/40 bg-[#2DD4BF]/10 text-[#2DD4BF]">
                  <Scale class="h-3.5 w-3.5" aria-hidden="true" />
                </span>
              </div>
              <div class="text-xs text-[#9FB3C8]">
                <HyperText text="Requisitos Legales" :duration="700" :uppercase="false" class-name="font-sans text-xs text-[#9FB3C8]" />
              </div>
            </div>
            <div class="border-0 bg-transparent p-2 shadow-none drop-shadow-[0_2px_12px_rgba(0,0,0,0.95)]">
              <div class="mb-1.5 flex items-center justify-between gap-2">
                <HyperText text="0" :duration="450" class-name="text-2xl font-bold tabular-nums text-[#22C55E]" />
                <span class="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[#22C55E]/40 bg-[#22C55E]/10 text-[#22C55E]">
                  <WifiOff class="h-3.5 w-3.5" aria-hidden="true" />
                </span>
              </div>
              <div class="text-xs text-[#9FB3C8]">
                <HyperText text="Peticiones HTTP" :duration="700" :uppercase="false" class-name="font-sans text-xs text-[#9FB3C8]" />
              </div>
            </div>
          </div>
        </div>

        <div class="pointer-events-none lg:col-span-6">
          <SupernovaOrbitalHero v-if="!error3D" @navegar="entrar" />
          <div
            v-else
            class="pointer-events-auto flex h-[440px] flex-col justify-center gap-3 border-0 bg-transparent p-6 shadow-none drop-shadow-[0_2px_12px_rgba(0,0,0,0.95)]"
          >
            <p class="font-mono text-xs uppercase tracking-[0.14em] text-[#2DD4BF]">Modo Seguro Activo</p>
            <p class="text-sm text-[#9FB3C8]">
              El visor orbital 3D está desactivado en este dispositivo. Usa los accesos tácticos laterales para navegar.
            </p>
          </div>
        </div>
      </section>

      <!-- Sección Módulos Tácticos con toda la información dentro de las tarjetas giratorias al aire -->
      <section id="modulos" class="pointer-events-none space-y-5">
        <div class="flex flex-col justify-between gap-2 drop-shadow-[0_2px_12px_rgba(0,0,0,0.95)] sm:flex-row sm:items-end">
          <div>
            <HyperText
              text="Arquitectura Modular"
              :duration="700"
              wrapper-class="block"
              class-name="text-xs font-semibold tracking-widest text-[#2DD4BF]"
            />
            <HyperText
              as="h2"
              text="Módulos Tácticos de SISGESST"
              :duration="850"
              :uppercase="false"
              wrapper-class="mt-1 block"
              class-name="font-sans text-2xl font-bold text-white sm:text-3xl"
            />
          </div>
          <p class="text-sm text-[#9FB3C8]">
            Desliza el cursor sobre las tarjetas para pausar el giro y haz clic en cualquiera para elegir el módulo.
          </p>
        </div>

        <div class="pointer-events-auto overflow-hidden border-0 bg-transparent shadow-none">
          <WarpCarousel
            v-model:index="indiceModulo"
            :cards="TARJETAS_MODULOS"
            :step="1"
            :pause-on-hover="true"
            background="transparent"
            aria-label="Carrusel gran angular 3D de módulos tácticos SISGESST"
            class="w-full min-h-[450px] lg:h-[520px]"
            @select="alSeleccionarModulo"
          />
        </div>

        <div class="pointer-events-auto flex flex-wrap items-center justify-between gap-3 border-0 bg-transparent px-1 py-2 shadow-none">
          <div class="flex flex-wrap items-center gap-2">
            <button
              type="button"
              aria-label="Módulo anterior"
              class="inline-flex items-center gap-1 rounded-lg border border-[#22C55E]/40 bg-[#040906]/55 px-2.5 py-1.5 text-xs font-semibold text-[#9FB3C8] transition hover:border-[#A3E635] hover:text-white"
              @click="pasoModulo(-1)"
            >
              <ArrowLeft class="h-3.5 w-3.5" aria-hidden="true" />
              Anterior
            </button>
            <button
              type="button"
              aria-label="Siguiente módulo"
              class="inline-flex items-center gap-1 rounded-lg border border-[#22C55E]/40 bg-[#040906]/55 px-2.5 py-1.5 text-xs font-semibold text-[#9FB3C8] transition hover:border-[#A3E635] hover:text-white"
              @click="pasoModulo(1)"
            >
              Siguiente
              <ArrowRight class="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          <div class="flex flex-wrap items-center gap-2" role="tablist" aria-label="Selector directo de módulos">
            <button
              v-for="(tarjeta, indice) in TARJETAS_MODULOS"
              :key="tarjeta.id ?? tarjeta.title"
              type="button"
              :aria-selected="indiceModulo === indice"
              class="inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition"
              :class="
                indiceModulo === indice
                  ? 'border-[#A3E635] bg-[#132A1C]/80 text-white shadow-[0_0_16px_rgba(163,230,53,0.25)]'
                  : 'border-[#22C55E]/25 bg-[#040906]/50 text-[#9FB3C8] hover:border-[#A3E635]/60 hover:text-white'
              "
              @pointerenter="indiceModulo = indice"
              @focus="indiceModulo = indice"
              @click="alSeleccionarModulo(tarjeta)"
            >
              <span class="h-2 w-2 rounded-full" :style="{ backgroundColor: tarjeta.accent ?? '#A3E635' }" aria-hidden="true" />
              {{ tarjeta.title.replace(/\n/g, ' ') }}
            </button>
          </div>

          <XboxTacticalButton
            class="px-4 py-2 text-xs"
            @click="alSeleccionarModulo(moduloActivo)"
          >
            Entrar a {{ tituloModuloActivo }}
            <ArrowRight class="h-3.5 w-3.5" aria-hidden="true" />
          </XboxTacticalButton>
        </div>
      </section>

      <!-- Sección Simulador What-If en Planta Industrial 3D al aire -->
      <section id="gemelo-demo" class="pointer-events-none grid grid-cols-1 items-center gap-8 border-0 bg-transparent py-4 shadow-none lg:grid-cols-12">
        <div class="space-y-5 drop-shadow-[0_2px_12px_rgba(0,0,0,0.95)] lg:col-span-5">
          <HyperText
            text="Simulación What-If · Control de Ingeniería"
            :duration="800"
            wrapper-class="block"
            class-name="text-xs font-semibold tracking-widest text-[#2DD4BF]"
          />
          <HyperText
            as="h2"
            text="Impacto en vivo sobre la Resolución 0312"
            :duration="850"
            :uppercase="false"
            wrapper-class="block"
            class-name="font-sans text-2xl font-bold text-white sm:text-3xl"
          />
          <p class="text-sm leading-relaxed text-[#9FB3C8]">
            Activa la guarda física de ingeniería alrededor de la Subestación Eléctrica y observa cómo el riesgo pasa de
            crítico a aceptable mientras el puntaje PHVA sube de <strong class="tabular-nums text-white">65,9 %</strong> a
            <strong class="tabular-nums text-[#22C55E]">89,4 %</strong>.
          </p>

          <div class="pointer-events-auto flex flex-wrap items-center gap-3 pt-1">
            <TactileWaterButton
              :tono="whatIfHero ? 'cian' : 'esmeralda'"
              class="px-5 py-2.5 text-xs"
              @click="whatIfHero = !whatIfHero"
            >
              <ShieldCheck v-if="whatIfHero" class="h-4 w-4" aria-hidden="true" />
              <ShieldAlert v-else class="h-4 w-4" aria-hidden="true" />
              {{ whatIfHero ? 'Revertir escenario base' : 'Simular control de ingeniería' }}
            </TactileWaterButton>
            <XboxTacticalButton variante="secundario" class="px-5 py-2.5 text-xs" @click="entrar('/app/gemelo')">
              Abrir Gemelo Completo
              <ArrowRight class="h-3.5 w-3.5" aria-hidden="true" />
            </XboxTacticalButton>
          </div>
        </div>

        <div class="pointer-events-none lg:col-span-7">
          <HeroTresD :what-if-activo="whatIfHero" @toggle="whatIfHero = !whatIfHero" />
        </div>
      </section>

      <!-- Sección Roles Operativos con toda la información dentro de las tarjetas giratorias al aire -->
      <section id="roles" class="pointer-events-none space-y-5">
        <div class="flex flex-col justify-between gap-2 drop-shadow-[0_2px_12px_rgba(0,0,0,0.95)] sm:flex-row sm:items-end">
          <div>
            <HyperText
              text="Acceso Inmediato Sin Credenciales"
              :duration="800"
              wrapper-class="block"
              class-name="text-xs font-semibold tracking-widest text-[#A3E635]"
            />
            <HyperText
              as="h2"
              text="Selecciona tu Perfil Operativo"
              :duration="850"
              :uppercase="false"
              wrapper-class="mt-1 block"
              class-name="font-sans text-2xl font-bold text-white sm:text-3xl"
            />
          </div>
          <p class="text-sm text-[#9FB3C8]">
            Desliza el cursor para detener el giro, revisa los permisos en cada tarjeta y haz clic para ingresar.
          </p>
        </div>

        <div class="pointer-events-auto overflow-hidden border-0 bg-transparent shadow-none">
          <WarpCarousel
            v-model:index="indiceRol"
            :cards="TARJETAS_ROLES"
            :step="1"
            :pause-on-hover="true"
            background="transparent"
            aria-label="Carrusel gran angular 3D de perfiles operativos SISGESST"
            class="w-full min-h-[450px] lg:h-[520px]"
            @select="alSeleccionarRol"
          />
        </div>

        <div class="pointer-events-auto flex flex-wrap items-center justify-between gap-3 border-0 bg-transparent px-1 py-2 shadow-none">
          <div class="flex flex-wrap items-center gap-2">
            <button
              type="button"
              aria-label="Perfil anterior"
              class="inline-flex items-center gap-1 rounded-lg border border-[#2DD4BF]/40 bg-[#040906]/55 px-2.5 py-1.5 text-xs font-semibold text-[#9FB3C8] transition hover:border-[#2DD4BF] hover:text-white"
              @click="pasoRol(-1)"
            >
              <ArrowLeft class="h-3.5 w-3.5" aria-hidden="true" />
              Anterior
            </button>
            <button
              type="button"
              aria-label="Siguiente perfil"
              class="inline-flex items-center gap-1 rounded-lg border border-[#2DD4BF]/40 bg-[#040906]/55 px-2.5 py-1.5 text-xs font-semibold text-[#9FB3C8] transition hover:border-[#2DD4BF] hover:text-white"
              @click="pasoRol(1)"
            >
              Siguiente
              <ArrowRight class="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          <div class="flex flex-wrap items-center gap-2" role="tablist" aria-label="Selector directo de perfiles operativos">
            <button
              v-for="(tarjeta, indice) in TARJETAS_ROLES"
              :key="tarjeta.id ?? tarjeta.title"
              type="button"
              :aria-selected="indiceRol === indice"
              class="inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition"
              :class="
                indiceRol === indice
                  ? 'border-[#2DD4BF] bg-[#0D1E14]/80 text-white shadow-[0_0_16px_rgba(45,212,191,0.25)]'
                  : 'border-[#2DD4BF]/25 bg-[#040906]/50 text-[#9FB3C8] hover:border-[#2DD4BF]/60 hover:text-white'
              "
              @pointerenter="indiceRol = indice"
              @focus="indiceRol = indice"
              @click="alSeleccionarRol(tarjeta)"
            >
              <span class="h-2 w-2 rounded-full" :style="{ backgroundColor: tarjeta.accent ?? '#2DD4BF' }" aria-hidden="true" />
              <span class="sr-only">Ingresar como </span>{{ tarjeta.title.replace(/\n/g, ' ') }}
            </button>
          </div>

          <XboxTacticalButton
            class="px-4 py-2 text-xs"
            @click="alSeleccionarRol(rolTarjetaActiva)"
          >
            Ingresar como {{ tituloRolActivo }}
            <ArrowRight class="h-3.5 w-3.5" aria-hidden="true" />
          </XboxTacticalButton>
        </div>
      </section>

      <!-- Sección Comparador al aire -->
      <section id="comparador" class="pointer-events-none border-0 bg-transparent py-4 shadow-none">
        <div class="flex flex-col justify-between gap-4 border-0 pb-6 drop-shadow-[0_2px_12px_rgba(0,0,0,0.95)] sm:flex-row sm:items-center">
          <div>
            <HyperText
              text="Comparador Operativo"
              :duration="700"
              :uppercase="false"
              wrapper-class="block"
              class-name="text-[11px] uppercase tracking-[0.16em] text-[#2DD4BF]"
            />
            <HyperText
              as="h2"
              text="Caos en Excel vs. Centro de Mando Táctico"
              :duration="900"
              :uppercase="false"
              wrapper-class="mt-1 block"
              class-name="font-sans text-2xl font-bold text-white"
            />
            <p class="text-sm text-[#9FB3C8]">Comparativa operativa frente a auditorías ARL y Ministerio del Trabajo.</p>
          </div>
          <div class="pointer-events-auto inline-flex rounded-lg border border-[#22C55E]/35 bg-[#040906]/60 p-1">
            <button
              type="button"
              :aria-pressed="pestanaComparador === 'caos'"
              class="rounded-md px-4 py-1.5 text-xs font-semibold transition"
              :class="pestanaComparador === 'caos' ? 'bg-[#F59E0B] text-[#040906]' : 'text-[#9FB3C8] hover:text-white'"
              @click="pestanaComparador = 'caos'"
            >
              Hojas Dispersas
            </button>
            <button
              type="button"
              :aria-pressed="pestanaComparador === 'mando'"
              class="rounded-md px-4 py-1.5 text-xs font-semibold transition"
              :class="pestanaComparador === 'mando' ? 'bg-[#A3E635] text-[#040906]' : 'text-[#9FB3C8] hover:text-white'"
              @click="pestanaComparador = 'mando'"
            >
              SISGESST Unificado
            </button>
          </div>
        </div>

        <div v-if="pestanaComparador === 'mando'" class="mt-4 grid grid-cols-1 gap-8 drop-shadow-[0_2px_12px_rgba(0,0,0,0.95)] md:grid-cols-3">
          <div class="border-0 bg-transparent p-2 shadow-none">
            <span class="mb-3 inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#A3E635]/40 bg-[#A3E635]/10 text-[#A3E635]">
              <FileCheck2 class="h-4 w-4" aria-hidden="true" />
            </span>
            <HyperText as="h3" text="1 Planilla Unificada" :duration="650" :uppercase="false" class-name="font-sans font-semibold text-white" />
            <p class="mt-1 text-xs leading-relaxed text-[#9FB3C8]">
              Sincronización instantánea entre matriz GTC-45, estándares 0312 y plano 3D.
            </p>
          </div>
          <div class="border-0 bg-transparent p-2 shadow-none">
            <span class="mb-3 inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#2DD4BF]/40 bg-[#2DD4BF]/10 text-[#2DD4BF]">
              <ShieldCheck class="h-4 w-4" aria-hidden="true" />
            </span>
            <HyperText as="h3" text="100 % Trazabilidad" :duration="650" :uppercase="false" class-name="font-sans font-semibold text-white" />
            <p class="mt-1 text-xs leading-relaxed text-[#9FB3C8]">
              Cálculo automático de ponderaciones PHVA y generación de acta lista para imprimir.
            </p>
          </div>
          <div class="border-0 bg-transparent p-2 shadow-none">
            <span class="mb-3 inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#22C55E]/40 bg-[#22C55E]/10 text-[#22C55E]">
              <Cpu class="h-4 w-4" aria-hidden="true" />
            </span>
            <HyperText as="h3" text="Cero Latencia de Red" :duration="650" :uppercase="false" class-name="font-sans font-semibold text-white" />
            <p class="mt-1 text-xs leading-relaxed text-[#9FB3C8]">
              Ejecución local a 60 FPS con persistencia automática en el navegador.
            </p>
          </div>
        </div>

        <div v-else class="mt-4 grid grid-cols-1 gap-8 drop-shadow-[0_2px_12px_rgba(0,0,0,0.95)] md:grid-cols-3">
          <div class="border-0 bg-transparent p-2 shadow-none">
            <span class="mb-3 inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#F59E0B]/40 bg-[#F59E0B]/10 text-[#F59E0B]">
              <ShieldAlert class="h-4 w-4" aria-hidden="true" />
            </span>
            <HyperText as="h3" text="Versiones Duplicadas" :duration="650" :uppercase="false" class-name="font-sans font-semibold text-[#F59E0B]" />
            <p class="mt-1 text-xs leading-relaxed text-[#9FB3C8]">
              Archivos sueltos sin control de cambios ni vinculación entre peligros y controles.
            </p>
          </div>
          <div class="border-0 bg-transparent p-2 shadow-none">
            <span class="mb-3 inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#F59E0B]/40 bg-[#F59E0B]/10 text-[#F59E0B]">
              <Activity class="h-4 w-4" aria-hidden="true" />
            </span>
            <HyperText as="h3" text="Cálculos Manuales Frágiles" :duration="650" :uppercase="false" class-name="font-sans font-semibold text-[#F59E0B]" />
            <p class="mt-1 text-xs leading-relaxed text-[#9FB3C8]">
              Fórmulas rotas al actualizar ND, NE o NC y retrasos al consolidar porcentajes PHVA.
            </p>
          </div>
          <div class="border-0 bg-transparent p-2 shadow-none">
            <span class="mb-3 inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#F59E0B]/40 bg-[#F59E0B]/10 text-[#F59E0B]">
              <Cpu class="h-4 w-4" aria-hidden="true" />
            </span>
            <HyperText as="h3" text="Sin Visualización Espacial" :duration="650" :uppercase="false" class-name="font-sans font-semibold text-[#F59E0B]" />
            <p class="mt-1 text-xs leading-relaxed text-[#9FB3C8]">
              Imposibilidad de ubicar zonas críticas de planta o radios de peligro en tiempo real.
            </p>
          </div>
        </div>
      </section>
    </main>

    <footer class="pointer-events-none relative z-10 border-0 bg-transparent drop-shadow-[0_2px_12px_rgba(0,0,0,0.95)]">
      <div class="mx-auto flex w-full max-w-[1400px] flex-col items-start justify-between gap-3 px-6 py-6 text-xs text-[#9FB3C8] sm:flex-row sm:items-center sm:px-10 lg:px-14">
        <p>SISGESST · Sistema de Gestión de Seguridad y Salud en el Trabajo · Res. 0312 de 2019 &amp; GTC-45</p>
        <HyperText
          text="100 % Frontend Offline · Persistencia LocalStorage"
          :duration="800"
          :uppercase="false"
          class-name="pointer-events-auto text-[11px] text-[#2DD4BF]"
        />
      </div>
    </footer>
  </div>
</template>