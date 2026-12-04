<script setup lang="ts">
import { computed, onBeforeUnmount, onErrorCaptured, onMounted, ref, watch } from 'vue'
import { useSisgesstStore } from '@/stores/useSisgesstStore'
import { useMouseSpotlight } from '@/composables/useMouseSpotlight'
import { useNavegacionConTransicion } from '@/composables/useNavegacionConTransicion'
import { reproducirRespuestaVoz } from '@/lib/sonidoTactico'
import { TARJETAS_UNIFICADAS } from '@/data/landingDatos'
import SupernovaOrbitalHero from '@/components/three/SupernovaOrbitalHero.vue'
import DomoGlassHero3D from '@/components/three/DomoGlassHero3D.vue'
import HeroTresD from '@/components/hero/HeroTresD.vue'
import WarpCarousel, { type WarpCard } from '@/components/ui/WarpCarousel.vue'
import HyperText from '@/components/ui/HyperText.vue'
import TactileWaterButton from '@/components/ui/TactileWaterButton.vue'
import XboxTacticalButton from '@/components/XboxTacticalButton.vue'
import ModalDescargaApk from '@/components/layout/ModalDescargaApk.vue'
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

type SeccionLanding = 'modulos' | 'gemelo-demo' | 'comparador'

const ENLACES_NAV: ReadonlyArray<{ id: SeccionLanding; etiqueta: string }> = [
  { id: 'modulos', etiqueta: 'Módulos y Roles' },
  { id: 'gemelo-demo', etiqueta: 'Gemelo 3D' },
  { id: 'comparador', etiqueta: 'Comparador' },
]

const store = useSisgesstStore()
const navegarConTransicion = useNavegacionConTransicion()
useMouseSpotlight()

const pestanaComparador = ref<'caos' | 'mando'>('mando')
const whatIfHero = ref(false)
const indiceTarjeta = ref(0)
const seccionActiva = ref<SeccionLanding>('modulos')
const error3D = ref(false)
const modulosRef = ref<HTMLElement | null>(null)
const modulosVisibles = ref(false)
let observadorSecciones: IntersectionObserver | null = null
let observadorAparicion: IntersectionObserver | null = null

onErrorCaptured(() => {
  error3D.value = true
  return false
})

onMounted(() => {
  if (typeof IntersectionObserver === 'undefined') {
    modulosVisibles.value = true
    return
  }

  const reducido = Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
  if (reducido) {
    modulosVisibles.value = true
  } else if (modulosRef.value) {
    observadorAparicion = new IntersectionObserver(
      (entradas) => {
        const entrada = entradas[0]
        if (!entrada) return
        modulosVisibles.value = entrada.isIntersecting
      },
      { threshold: 0.14, rootMargin: '0px 0px -6% 0px' },
    )
    observadorAparicion.observe(modulosRef.value)
  }

  observadorSecciones = new IntersectionObserver(
    (entradas) => {
      for (const entrada of entradas) {
        if (entrada.isIntersecting) {
          const id = entrada.target.id as SeccionLanding
          if (ENLACES_NAV.some((item) => item.id === id)) {
            seccionActiva.value = id
          }
        }
      }
    },
    { rootMargin: '-30% 0px -45% 0px', threshold: 0.05 },
  )
  for (const enlace of ENLACES_NAV) {
    const el = document.getElementById(enlace.id)
    if (el) observadorSecciones.observe(el)
  }
})

onBeforeUnmount(() => {
  observadorSecciones?.disconnect()
  observadorSecciones = null
  observadorAparicion?.disconnect()
  observadorAparicion = null
})

const tarjetaActiva = computed(
  () => TARJETAS_UNIFICADAS[indiceTarjeta.value] ?? TARJETAS_UNIFICADAS[0],
)
const tituloTarjetaActiva = computed(() => tarjetaActiva.value.title.replace(/\n/g, ' '))

watch(indiceTarjeta, (nuevo, anterior) => {
  if (nuevo !== anterior) {
    reproducirRespuestaVoz('inicio')
  }
})

function entrar(ruta: string): void {
  reproducirRespuestaVoz('inicio')
  void navegarConTransicion(ruta)
}

function activarRol(rol: 'coordinador' | 'gerente' | 'auditor'): void {
  store.despachar({ tipo: 'cambiarRol', rol })
  reproducirRespuestaVoz('exito')
  void navegarConTransicion('/app')
}

function alSeleccionarTarjeta(card: WarpCard, indiceForzado?: number): void {
  if (typeof indiceForzado === 'number') {
    indiceTarjeta.value = indiceForzado
  } else {
    const idx = TARJETAS_UNIFICADAS.findIndex((item) => item.id === card.id)
    if (idx >= 0) indiceTarjeta.value = idx
  }
  if (card.rol) {
    activarRol(card.rol)
    return
  }
  if (!card.route) return
  entrar(card.route)
}

function pasoTarjeta(delta: number): void {
  const total = TARJETAS_UNIFICADAS.length
  if (total <= 0) return
  indiceTarjeta.value = (((indiceTarjeta.value + delta) % total) + total) % total
}

function irASeccion(id: SeccionLanding): void {
  seccionActiva.value = id
  reproducirRespuestaVoz('inicio')
  const elemento = document.getElementById(id)
  if (!elemento) return
  if (id === 'modulos') {
    modulosVisibles.value = true
  }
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

    <!-- Domo cristalino 3D panorámico en el fondo con telemetría SST y anillos orbitales -->
    <div
      class="pointer-events-none fixed inset-0 z-0 flex select-none items-center justify-center overflow-hidden"
      aria-hidden="true"
    >
      <div
        class="h-full w-full opacity-85 [mask-image:radial-gradient(ellipse_90%_84%_at_50%_50%,black_52%,transparent_96%)]"
      >
        <DomoGlassHero3D v-if="!error3D" />
      </div>
      <div
        class="pointer-events-none absolute inset-0"
        style="background: radial-gradient(ellipse 46% 62% at 22% 48%, rgba(2, 5, 3, 0.56) 0%, rgba(2, 5, 3, 0.18) 65%, transparent 100%)"
      />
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

        <nav aria-label="Secciones de portada" class="pointer-events-auto hidden items-center gap-2 text-xs text-[#9FB3C8] drop-shadow-[0_2px_12px_rgba(0,0,0,0.95)] md:flex sm:text-sm">
          <button
            v-for="enlace in ENLACES_NAV"
            :key="enlace.id"
            type="button"
            class="boton-base boton-brillo boton-fantasma group relative px-3 py-1.5 font-semibold"
            :class="
              seccionActiva === enlace.id
                ? 'border-[#A3E635]/50 bg-[#0F2418]/75 text-[#A3E635] shadow-[0_0_18px_rgba(163,230,53,0.2)]'
                : 'text-[#9FB3C8] hover:border-[#22C55E]/40 hover:bg-[#0B1B12]/65 hover:text-white'
            "
            @click="irASeccion(enlace.id)"
          >
            <span class="relative z-10">{{ enlace.etiqueta }}</span>
            <span
              aria-hidden="true"
              class="pointer-events-none absolute inset-x-2.5 bottom-0.5 h-[2px] origin-center rounded-full bg-gradient-to-r from-[#22C55E] via-[#A3E635] to-[#2DD4BF] transition-all duration-300"
              :class="seccionActiva === enlace.id ? 'scale-x-100 opacity-100' : 'scale-x-0 opacity-0 group-hover:scale-x-100 group-hover:opacity-80'"
            />
          </button>
        </nav>

        <div class="pointer-events-auto flex items-center gap-2.5">
          <ModalDescargaApk />
          <XboxTacticalButton class="px-4 py-2 text-xs sm:text-sm" @click="entrar('/app')">
            Ir al Dashboard
            <ArrowRight class="h-4 w-4" aria-hidden="true" />
          </XboxTacticalButton>
        </div>
      </div>
    </header>

    <main class="pointer-events-none relative z-10 mx-auto w-full max-w-[1400px] space-y-28 px-6 py-10 sm:px-10 sm:py-14 lg:px-14">
      <!-- Hero de 2 columnas con Núcleo Orbital Supernova 3D -->
      <section class="grid grid-cols-1 items-center gap-10 lg:min-h-[calc(100dvh-6rem)] lg:grid-cols-12 lg:gap-12">
        <div class="pointer-events-none space-y-6 lg:col-span-6">
          <div class="pointer-events-auto inline-flex items-center gap-2 rounded-lg border border-[#22C55E]/40 bg-[#0B1710]/60 px-3 py-1 text-[11px] font-medium tracking-[0.14em] text-[#A3E635] drop-shadow-[0_2px_12px_rgba(0,0,0,0.95)]">
            <Sparkles class="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <HyperText
              text="Plataforma Integral SST · 100 % Frontend Offline"
              :duration="900"
              class-name="text-[11px] font-medium tracking-[0.12em] text-[#A3E635]"
            />
          </div>

          <h1 class="pointer-events-auto text-4xl font-bold tracking-tight text-white drop-shadow-[0_2px_12px_rgba(0,0,0,0.95)] sm:text-5xl lg:text-6xl">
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

          <p class="pointer-events-auto max-w-2xl text-base leading-relaxed text-[#9FB3C8] drop-shadow-[0_2px_12px_rgba(0,0,0,0.95)] sm:text-lg">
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

          <div class="pointer-events-auto grid grid-cols-2 gap-4 pt-4 sm:grid-cols-4">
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

      <!-- Sección Unificada de Módulos Tácticos y Roles Operativos (oculta hasta bajar con scroll) -->
      <section
        id="modulos"
        ref="modulosRef"
        class="pointer-events-none space-y-5 transition-opacity duration-700 ease-out"
        :class="modulosVisibles ? 'opacity-100' : 'opacity-0'"
      >
        <div
          class="pointer-events-auto flex flex-col justify-between gap-2 drop-shadow-[0_2px_12px_rgba(0,0,0,0.95)] transition-all duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] sm:flex-row sm:items-end"
          :class="modulosVisibles ? 'translate-y-0 scale-100 opacity-100' : 'translate-y-8 scale-95 opacity-0'"
        >
          <div>
            <HyperText
              text="Arquitectura Modular y Perfiles Operativos"
              :duration="700"
              wrapper-class="block"
              class-name="text-xs font-semibold tracking-widest text-[#2DD4BF]"
            />
            <HyperText
              as="h2"
              text="Módulos Tácticos y Roles de SISGESST"
              :duration="850"
              :uppercase="false"
              wrapper-class="mt-1 block"
              class-name="font-sans text-2xl font-bold text-white sm:text-3xl"
            />
          </div>
          <p class="text-sm text-[#9FB3C8]">
            Desliza el cursor sobre las tarjetas para pausar el giro y haz clic para entrar al módulo o activar tu rol.
          </p>
        </div>

        <div
          class="overflow-hidden border-0 bg-transparent shadow-none transition-all duration-1000 delay-100 ease-[cubic-bezier(0.16,1,0.3,1)]"
          :class="
            modulosVisibles
              ? 'pointer-events-auto translate-y-0 scale-100 opacity-100'
              : 'pointer-events-none translate-y-14 scale-[0.84] opacity-0'
          "
        >
          <WarpCarousel
            v-model:index="indiceTarjeta"
            :cards="TARJETAS_UNIFICADAS"
            :step="1"
            :pause-on-hover="true"
            background="transparent"
            aria-label="Carrusel gran angular 3D de módulos tácticos y roles operativos SISGESST"
            class="w-full min-h-[450px] lg:h-[520px]"
            @select="alSeleccionarTarjeta"
          />
        </div>

        <div
          class="flex flex-wrap items-center justify-between gap-3 border-0 bg-transparent px-1 py-2 shadow-none transition-all duration-700 delay-200 ease-[cubic-bezier(0.16,1,0.3,1)]"
          :class="
            modulosVisibles
              ? 'pointer-events-auto translate-y-0 scale-100 opacity-100'
              : 'pointer-events-none translate-y-10 scale-95 opacity-0'
          "
        >
          <div class="flex flex-wrap items-center gap-2">
            <button
              type="button"
              aria-label="Módulo anterior"
              class="boton-base boton-brillo boton-secundario group px-3 py-1.5 text-xs font-semibold text-[#CBD5E1] hover:border-[#A3E635] hover:text-white"
              @click="pasoTarjeta(-1)"
            >
              <ArrowLeft class="h-3.5 w-3.5 transition-transform duration-200 group-hover:-translate-x-0.5" aria-hidden="true" />
              Anterior
            </button>
            <button
              type="button"
              aria-label="Siguiente módulo"
              class="boton-base boton-brillo boton-secundario group px-3 py-1.5 text-xs font-semibold text-[#CBD5E1] hover:border-[#A3E635] hover:text-white"
              @click="pasoTarjeta(1)"
            >
              Siguiente
              <ArrowRight class="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5" aria-hidden="true" />
            </button>
          </div>

          <div class="flex flex-wrap items-center gap-2" role="tablist" aria-label="Selector directo de módulos y roles">
            <button
              v-for="(tarjeta, indice) in TARJETAS_UNIFICADAS"
              :key="tarjeta.id ?? tarjeta.title"
              type="button"
              :aria-selected="indiceTarjeta === indice"
              class="boton-base boton-brillo group relative px-3 py-1.5 text-xs font-semibold"
              :class="
                indiceTarjeta === indice
                  ? 'scale-[1.03] border-[#A3E635] bg-[#10291B]/90 text-white shadow-[0_0_22px_rgba(163,230,53,0.3)]'
                  : 'border-[#22C55E]/30 bg-[#051009]/65 text-[#9FB3C8] hover:border-[#A3E635]/70 hover:bg-[#0B2014]/80 hover:text-white'
              "
              @pointerenter="indiceTarjeta = indice"
              @focus="indiceTarjeta = indice"
              @click="alSeleccionarTarjeta(tarjeta, indice)"
            >
              <span class="relative flex h-2 w-2 items-center justify-center" aria-hidden="true">
                <span
                  v-if="indiceTarjeta === indice"
                  class="absolute inline-flex h-full w-full animate-ping rounded-full opacity-75"
                  :style="{ backgroundColor: tarjeta.accent ?? '#A3E635' }"
                />
                <span
                  class="relative inline-flex h-2 w-2 rounded-full"
                  :style="{ backgroundColor: tarjeta.accent ?? '#A3E635' }"
                />
              </span>
              <span class="relative z-10"><span v-if="tarjeta.rol" class="sr-only">Ingresar como </span>{{ tarjeta.title.replace(/\n/g, ' ') }}</span>
              <span
                aria-hidden="true"
                class="pointer-events-none absolute inset-x-2 bottom-0 h-[2px] rounded-full transition-all duration-300"
                :style="{ backgroundColor: tarjeta.accent ?? '#A3E635' }"
                :class="indiceTarjeta === indice ? 'opacity-100 scale-x-100' : 'opacity-0 scale-x-50 group-hover:opacity-60 group-hover:scale-x-100'"
              />
            </button>
          </div>

          <TactileWaterButton
            :tono="tarjetaActiva.rol ? 'cian' : 'esmeralda'"
            class="px-4 py-2 text-xs"
            @click="alSeleccionarTarjeta(tarjetaActiva)"
          >
            {{ tarjetaActiva.rol ? `Ingresar como ${tituloTarjetaActiva}` : `Entrar a ${tituloTarjetaActiva}` }}
            <ArrowRight class="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5" aria-hidden="true" />
          </TactileWaterButton>
        </div>
      </section>

      <!-- Sección Simulador What-If en Planta Industrial 3D al aire -->
      <section id="gemelo-demo" class="pointer-events-none grid grid-cols-1 items-center gap-8 border-0 bg-transparent py-4 shadow-none lg:grid-cols-12">
        <div class="pointer-events-auto space-y-5 drop-shadow-[0_2px_12px_rgba(0,0,0,0.95)] lg:col-span-5">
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

      <!-- Sección Comparador al aire -->
      <section id="comparador" class="pointer-events-none border-0 bg-transparent py-4 shadow-none">
        <div class="pointer-events-auto flex flex-col justify-between gap-4 border-0 pb-6 drop-shadow-[0_2px_12px_rgba(0,0,0,0.95)] sm:flex-row sm:items-center">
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

        <div v-if="pestanaComparador === 'mando'" class="pointer-events-auto mt-4 grid grid-cols-1 gap-8 drop-shadow-[0_2px_12px_rgba(0,0,0,0.95)] md:grid-cols-3">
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

        <div v-else class="pointer-events-auto mt-4 grid grid-cols-1 gap-8 drop-shadow-[0_2px_12px_rgba(0,0,0,0.95)] md:grid-cols-3">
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
        <p class="pointer-events-auto">SISGESST · Sistema de Gestión de Seguridad y Salud en el Trabajo · Res. 0312 de 2019 &amp; GTC-45</p>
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