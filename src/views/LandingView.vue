<script setup lang="ts">
import { computed, onBeforeUnmount, onErrorCaptured, onMounted, ref, watch } from 'vue'
import { useSisgesstStore } from '@/stores/useSisgesstStore'
import { useNavegacionConTransicion } from '@/composables/useNavegacionConTransicion'
import { reproducirRespuestaVoz } from '@/lib/sonidoTactico'
import { TARJETAS_UNIFICADAS } from '@/data/landingDatos'
import SupernovaOrbitalHero from '@/components/three/SupernovaOrbitalHero.vue'
import LiquidSculptureHero3D from '@/components/three/LiquidSculptureHero3D.vue'
import HeroTresD from '@/components/hero/HeroTresD.vue'
import MonitorGuardianSst from '@/components/landing/MonitorGuardianSst.vue'
import WarpCarousel, { type WarpCard } from '@/components/ui/WarpCarousel.vue'
import HyperText from '@/components/ui/HyperText.vue'
import TactileWaterButton from '@/components/ui/TactileWaterButton.vue'
import XboxTacticalButton from '@/components/XboxTacticalButton.vue'
import ModalDescargaApk from '@/components/layout/ModalDescargaApk.vue'
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  ChevronDown,
  Cpu,
  FileCheck2,
  Layers,
  ShieldAlert,
  ShieldCheck,
} from '@lucide/vue'

type SeccionLanding = 'modulos' | 'gemelo-demo' | 'comparador' | 'monitor-sst'

const ENLACES_NAV: ReadonlyArray<{ id: SeccionLanding; etiqueta: string }> = [
  { id: 'modulos', etiqueta: 'Módulos y Roles' },
  { id: 'gemelo-demo', etiqueta: 'Gemelo 3D' },
  { id: 'comparador', etiqueta: 'Comparador' },
  { id: 'monitor-sst', etiqueta: 'Guardián SST' },
]

const store = useSisgesstStore()
const navegarConTransicion = useNavegacionConTransicion()

const pestanaComparador = ref<'caos' | 'mando'>('mando')
const whatIfHero = ref(false)
const indiceTarjeta = ref(0)
const listaModulosAbierta = ref(false)
const seccionActiva = ref<SeccionLanding>('modulos')
const error3D = ref(false)
const modulosRef = ref<HTMLElement | null>(null)
const gemeloRef = ref<HTMLElement | null>(null)
const comparadorRef = ref<HTMLElement | null>(null)
const monitorRef = ref<HTMLElement | null>(null)
const footerRef = ref<HTMLElement | null>(null)
const modulosVisibles = ref(false)
const gemeloVisibles = ref(false)
const comparadorVisibles = ref(false)
const monitorVisibles = ref(false)
const footerVisibles = ref(false)
const oscuroDesdeModulos = ref(false)
let observadorSecciones: IntersectionObserver | null = null
let observadorAparicion: IntersectionObserver | null = null
let limpiarScrollVisibilidad: (() => void) | null = null

onErrorCaptured(() => {
  error3D.value = true
  return false
})

onMounted(() => {
  if (typeof IntersectionObserver === 'undefined') {
    modulosVisibles.value = true
    gemeloVisibles.value = true
    comparadorVisibles.value = true
    monitorVisibles.value = true
    footerVisibles.value = true
    return
  }

  const actualizarVisibilidadSecciones = () => {
    const vh = window.innerHeight || 900
    const esVisible = (el: HTMLElement | null, umbralTop = 0.8) => {
      if (!el) return false
      const rect = el.getBoundingClientRect()
      return rect.top < vh * umbralTop && rect.bottom > vh * 0.06
    }
    modulosVisibles.value = esVisible(modulosRef.value, 0.86)
    gemeloVisibles.value = esVisible(gemeloRef.value, 0.78)
    comparadorVisibles.value = esVisible(comparadorRef.value, 0.78)
    monitorVisibles.value = esVisible(monitorRef.value, 0.8)
    footerVisibles.value = esVisible(footerRef.value, 0.96)
    if (modulosRef.value) {
      const rMod = modulosRef.value.getBoundingClientRect()
      const rGem = gemeloRef.value?.getBoundingClientRect()
      const enModulos = (window.scrollY || 0) > 80 && rMod.top <= vh * 0.72
      const desdeImpacto = rGem ? rGem.top <= vh * 0.65 : false
      oscuroDesdeModulos.value = enModulos && !desdeImpacto
    }

    const secciones: SeccionLanding[] = ['modulos', 'gemelo-demo', 'comparador', 'monitor-sst']
    for (const id of secciones) {
      const el = document.getElementById(id)
      if (!el) continue
      const r = el.getBoundingClientRect()
      if (r.top <= vh * 0.55 && r.bottom >= vh * 0.2) {
        seccionActiva.value = id
      }
    }
  }

  const reducido = Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
  if (reducido) {
    modulosVisibles.value = true
    gemeloVisibles.value = true
    comparadorVisibles.value = true
    monitorVisibles.value = true
    footerVisibles.value = true
  } else {
    observadorAparicion = new IntersectionObserver(
      () => {
        actualizarVisibilidadSecciones()
      },
      { threshold: [0, 0.12, 0.24], rootMargin: '0px 0px -6% 0px' },
    )
    if (modulosRef.value) observadorAparicion.observe(modulosRef.value)
    if (gemeloRef.value) observadorAparicion.observe(gemeloRef.value)
    if (comparadorRef.value) observadorAparicion.observe(comparadorRef.value)
    if (monitorRef.value) observadorAparicion.observe(monitorRef.value)
    if (footerRef.value) observadorAparicion.observe(footerRef.value)
    window.addEventListener('scroll', actualizarVisibilidadSecciones, { passive: true })
    window.addEventListener('resize', actualizarVisibilidadSecciones, { passive: true })
    limpiarScrollVisibilidad = () => {
      window.removeEventListener('scroll', actualizarVisibilidadSecciones)
      window.removeEventListener('resize', actualizarVisibilidadSecciones)
    }
    actualizarVisibilidadSecciones()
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
  limpiarScrollVisibilidad?.()
  limpiarScrollVisibilidad = null
})

const tarjetaActiva = computed(
  () => TARJETAS_UNIFICADAS[indiceTarjeta.value] ?? TARJETAS_UNIFICADAS[0],
)
const tituloTarjetaActiva = computed(() => tarjetaActiva.value.title.replace(/\n/g, ' '))
const totalTarjetas = TARJETAS_UNIFICADAS.length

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

function alMoverGlare(evento: PointerEvent): void {
  const el = evento.currentTarget as HTMLElement | null
  if (!el) return
  const rect = el.getBoundingClientRect()
  if (rect.width <= 0 || rect.height <= 0) return
  const x = evento.clientX - rect.left
  const y = evento.clientY - rect.top
  const nx = (x / rect.width - 0.5) * 2
  const ny = (y / rect.height - 0.5) * 2
  el.style.setProperty('--kx', `${x.toFixed(1)}px`)
  el.style.setProperty('--ky', `${y.toFixed(1)}px`)
  el.style.setProperty('--rx', `${(-ny * 4.5).toFixed(2)}deg`)
  el.style.setProperty('--ry', `${(nx * 5.5).toFixed(2)}deg`)
}

function alSalirGlare(evento: PointerEvent): void {
  const el = evento.currentTarget as HTMLElement | null
  if (!el) return
  el.style.setProperty('--rx', '0deg')
  el.style.setProperty('--ry', '0deg')
}

function irASeccion(id: SeccionLanding): void {
  seccionActiva.value = id
  oscuroDesdeModulos.value = id === 'modulos'
  if (id === 'modulos') modulosVisibles.value = true
  if (id === 'gemelo-demo') gemeloVisibles.value = true
  if (id === 'comparador') comparadorVisibles.value = true
  if (id === 'monitor-sst') monitorVisibles.value = true
  reproducirRespuestaVoz('inicio')
  const porRef: Record<SeccionLanding, HTMLElement | null> = {
    modulos: modulosRef.value,
    'gemelo-demo': gemeloRef.value,
    comparador: comparadorRef.value,
    'monitor-sst': monitorRef.value,
  }
  const elemento = document.getElementById(id) ?? porRef[id]
  if (!elemento || typeof elemento.scrollIntoView !== 'function') return
  const reducido = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
  elemento.scrollIntoView({ behavior: reducido ? 'auto' : 'smooth', block: 'start' })
}
</script>

<template>
  <div class="relative min-h-screen w-full overflow-x-clip bg-[#020503] text-[#E7EEF8] selection:bg-[#A3E635] selection:text-[#040906]">
    <div
      class="pointer-events-none fixed inset-0 z-0 transition-opacity duration-700 ease-out"
      :class="oscuroDesdeModulos ? 'opacity-10' : 'opacity-100'"
      style="background: radial-gradient(ellipse 75% 50% at 50% 24%, rgba(34, 197, 94, 0.05) 0%, rgba(45, 212, 191, 0.025) 38%, #020503 78%)"
      aria-hidden="true"
    />

    <!-- Escultura líquida 3D interactiva sobre el lienzo oscuro de portada (Estilo 2) -->
    <div
      class="pointer-events-none fixed inset-0 z-0 flex select-none items-center justify-center overflow-hidden transition-opacity duration-700 ease-out"
      :class="oscuroDesdeModulos ? 'opacity-0' : 'opacity-100'"
      aria-hidden="true"
    >
      <div
        class="h-full w-full opacity-90 [mask-image:radial-gradient(ellipse_92%_86%_at_50%_50%,black_55%,transparent_98%)]"
      >
        <LiquidSculptureHero3D v-if="!error3D" :pausado="oscuroDesdeModulos" />
      </div>
      <div
        class="pointer-events-none absolute inset-0"
        style="background: radial-gradient(ellipse 58% 54% at 50% 44%, rgba(2, 5, 3, 0.56) 0%, rgba(2, 5, 3, 0.22) 66%, transparent 100%)"
      />
    </div>

    <!-- Velo oscuro profundo activado progresivamente a partir de Módulos Tácticos -->
    <div
      class="pointer-events-none fixed inset-0 z-0 bg-[#010302]/95 transition-opacity duration-700 ease-out"
      :class="oscuroDesdeModulos ? 'opacity-100' : 'opacity-0'"
      aria-hidden="true"
    />

    <header class="pointer-events-none sticky top-0 z-30 border-b border-white/[0.05] bg-[#020503]/80 backdrop-blur-md">
      <div class="mx-auto flex h-16 w-full max-w-[1400px] items-center justify-between px-6 sm:px-10 lg:px-14">
        <div class="hero-entrar-izq pointer-events-auto flex items-center gap-3 drop-shadow-[0_2px_12px_rgba(0,0,0,0.95)]" style="--hero-delay: 40ms">
          <div class="flex h-9 w-9 items-center justify-center rounded-lg border border-[#A3E635]/50 bg-[#0B1710]/60 text-[#A3E635]">
            <ShieldCheck class="h-5 w-5" aria-hidden="true" />
          </div>
          <div class="flex items-baseline">
            <HyperText
              text="SISGESST"
              :duration="650"
              class-name="font-sans text-base font-extrabold tracking-[0.14em] text-[#F4FFF8]"
            />
            <HyperText
              text="RES. 0312 · GTC-45"
              :duration="750"
              wrapper-class="ml-2.5 hidden sm:inline-flex"
              class-name="font-mono text-[11px] tracking-[0.14em] text-[#2DD4BF]/90"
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

        <div class="hero-entrar-der pointer-events-auto flex items-center gap-2.5" style="--hero-delay: 120ms">
          <ModalDescargaApk />
          <XboxTacticalButton class="px-4 py-2 text-xs sm:text-sm" @click="entrar('/app')">
            Ir al Dashboard
            <ArrowRight class="h-4 w-4" aria-hidden="true" />
          </XboxTacticalButton>
        </div>
      </div>
    </header>

    <main class="pointer-events-none relative z-10 mx-auto w-full max-w-[1400px] space-y-24 px-6 py-4 sm:px-10 sm:py-6 lg:px-14">
      <!-- Inicio minimalista (estilo Liquid Sculpture Hero): solo titular, subtítulo, CTAs y franja de métricas -->
      <section class="flex flex-col justify-between gap-12 pt-8 pb-6 lg:min-h-[calc(100dvh-6.5rem)] lg:pt-14">
        <div class="pointer-events-none mx-auto flex max-w-3xl flex-1 flex-col items-center justify-center space-y-6 text-center">
          <p
            class="hero-materializar pointer-events-auto inline-flex items-center gap-2.5 text-xs font-medium tracking-[0.16em] text-[#A3E635]/90 drop-shadow-[0_2px_10px_rgba(0,0,0,0.9)]"
            style="--hero-delay: 120ms; --hero-y: -14px"
          >
            <span class="h-px w-6 bg-gradient-to-r from-transparent to-[#A3E635]" aria-hidden="true" />
            <HyperText
              text="Plataforma Integral SST · 100 % Frontend Offline"
              :duration="800"
              :uppercase="false"
              class-name="font-mono text-[11px] font-medium tracking-[0.14em] text-[#A3E635]/90"
            />
            <span class="h-px w-6 bg-gradient-to-l from-transparent to-[#A3E635]" aria-hidden="true" />
          </p>

          <h1
            class="hero-materializar pointer-events-auto max-w-3xl text-balance text-4xl font-extrabold leading-[1.06] tracking-[-0.032em] text-[#F4FFF8] drop-shadow-[0_4px_24px_rgba(0,0,0,0.95)] sm:text-5xl lg:text-[3.65rem]"
            style="--hero-delay: 220ms; --hero-y: 22px; --hero-scale: 0.95"
          >
            <HyperText
              text="Gestión de Seguridad y Salud en el Trabajo"
              :duration="850"
              :uppercase="false"
              class-name="font-sans font-extrabold tracking-[-0.032em] text-[#F4FFF8]"
            />
            {{ ' ' }}
            <HyperText
              text="en Tiempo Real"
              :duration="700"
              :uppercase="false"
              class-name="font-sans font-extrabold tracking-[-0.032em] text-[#A3E635] drop-shadow-[0_0_24px_rgba(163,230,53,0.3)]"
            />
          </h1>

          <p
            class="hero-materializar pointer-events-auto max-w-2xl text-[15px] leading-[1.7] text-[#C2D5E8] drop-shadow-[0_2px_12px_rgba(0,0,0,0.95)] sm:text-base"
            style="--hero-delay: 350ms; --hero-y: 18px"
          >
            Opera tu centro de mando táctico para evaluar la Resolución 0312 de 2019, la matriz de peligros GTC-45 y el
            gemelo digital 3D sin depender de servidores externos.
          </p>

          <div
            class="hero-materializar pointer-events-auto flex flex-wrap items-center justify-center gap-3.5 pt-2"
            style="--hero-delay: 460ms; --hero-y: 20px; --hero-scale: 0.96"
          >
            <TactileWaterButton class="px-6 py-3 text-sm whitespace-nowrap" @click="entrar('/app')">
              Abrir Centro de Mando
              <ArrowRight class="h-4 w-4" aria-hidden="true" />
            </TactileWaterButton>
            <XboxTacticalButton variante="secundario" class="px-5 py-3 text-sm whitespace-nowrap" @click="entrar('/app/gemelo')">
              <Cpu class="h-4 w-4 text-[#2DD4BF]" aria-hidden="true" />
              Explorar Gemelo 3D
            </XboxTacticalButton>
          </div>
        </div>

        <!-- Franja limpia de 4 métricas con aparición escalonada y efecto Glare interactivo -->
        <div
          class="hero-franja-metricas pointer-events-auto grid grid-cols-2 gap-3.5 pt-2 sm:grid-cols-4"
        >
          <div
            class="kpi-glow flex flex-col gap-1 px-4 py-3.5 backdrop-blur-sm"
            style="--kpi-glow-color: rgba(163, 230, 53, 0.22); --kpi-border-color: rgba(163, 230, 53, 0.58);"
            @pointermove="alMoverGlare"
            @pointerleave="alSalirGlare"
          >
            <HyperText text="21" :duration="550" class-name="font-mono text-2xl font-bold tabular-nums text-[#A3E635] drop-shadow-[0_0_16px_rgba(163,230,53,0.28)] sm:text-3xl" />
            <HyperText text="Estándares Res. 0312" :duration="700" :uppercase="false" class-name="font-sans text-xs tracking-wide text-[#9FB3C8]" />
          </div>
          <div
            class="kpi-glow flex flex-col gap-1 px-4 py-3.5 backdrop-blur-sm"
            style="--kpi-glow-color: rgba(245, 158, 11, 0.22); --kpi-border-color: rgba(245, 158, 11, 0.58);"
            @pointermove="alMoverGlare"
            @pointerleave="alSalirGlare"
          >
            <HyperText text="36" :duration="550" class-name="font-mono text-2xl font-bold tabular-nums text-[#F59E0B] drop-shadow-[0_0_16px_rgba(245,158,11,0.28)] sm:text-3xl" />
            <HyperText text="Peligros GTC-45" :duration="700" :uppercase="false" class-name="font-sans text-xs tracking-wide text-[#9FB3C8]" />
          </div>
          <div
            class="kpi-glow flex flex-col gap-1 px-4 py-3.5 backdrop-blur-sm"
            style="--kpi-glow-color: rgba(45, 212, 191, 0.22); --kpi-border-color: rgba(45, 212, 191, 0.58);"
            @pointermove="alMoverGlare"
            @pointerleave="alSalirGlare"
          >
            <HyperText text="40" :duration="550" class-name="font-mono text-2xl font-bold tabular-nums text-[#2DD4BF] drop-shadow-[0_0_16px_rgba(45,212,191,0.28)] sm:text-3xl" />
            <HyperText text="Requisitos Legales" :duration="700" :uppercase="false" class-name="font-sans text-xs tracking-wide text-[#9FB3C8]" />
          </div>
          <div
            class="kpi-glow flex flex-col gap-1 px-4 py-3.5 backdrop-blur-sm"
            style="--kpi-glow-color: rgba(34, 197, 94, 0.22); --kpi-border-color: rgba(34, 197, 94, 0.58);"
            @pointermove="alMoverGlare"
            @pointerleave="alSalirGlare"
          >
            <HyperText text="0" :duration="450" class-name="font-mono text-2xl font-bold tabular-nums text-[#22C55E] drop-shadow-[0_0_16px_rgba(34,197,94,0.28)] sm:text-3xl" />
            <HyperText text="Peticiones HTTP" :duration="700" :uppercase="false" class-name="font-sans text-xs tracking-wide text-[#9FB3C8]" />
          </div>
        </div>
      </section>

      <!-- Sección Unificada de Módulos Tácticos y Roles Operativos: Visor Orbital 3D arriba + Tarjetas abajo -->
      <section
        id="modulos"
        ref="modulosRef"
        class="pointer-events-none scroll-mt-20 space-y-6"
      >
        <div
          class="pointer-events-auto flex flex-col justify-between gap-3 drop-shadow-[0_2px_12px_rgba(0,0,0,0.95)] transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] sm:flex-row sm:items-end"
          :class="modulosVisibles ? 'translate-y-0 scale-100 opacity-100' : 'translate-y-6 scale-[0.97] opacity-0'"
        >
          <div>
            <div class="inline-flex items-center gap-2.5">
              <span class="h-px w-6 bg-gradient-to-r from-[#2DD4BF] to-transparent" aria-hidden="true" />
              <HyperText
                text="Arquitectura Modular y Perfiles Operativos"
                :duration="700"
                :uppercase="false"
                class-name="font-mono text-[11px] font-medium uppercase tracking-[0.2em] text-[#2DD4BF]"
              />
            </div>
            <h2 class="mt-2 text-2xl font-extrabold tracking-[-0.028em] text-[#F4FFF8] sm:text-[2.1rem]">
              <HyperText
                text="Módulos Tácticos y"
                :duration="800"
                :uppercase="false"
                wrapper-class="mr-[0.26em]"
                class-name="font-sans font-extrabold tracking-[-0.028em] text-[#F4FFF8]"
              />
              <HyperText
                text="Roles de SISGESST"
                :duration="850"
                :uppercase="false"
                class-name="font-sans font-extrabold tracking-[-0.028em] text-[#A3E635] drop-shadow-[0_0_20px_rgba(163,230,53,0.24)]"
              />
            </h2>
          </div>
          <p class="max-w-md text-sm leading-relaxed text-[#A8BED3]">
            Interactúa con el núcleo orbital 3D o desliza el carrusel inferior para abrir cualquier módulo o activar tu rol.
          </p>
        </div>

        <!-- Visor 3D Orbital ubicado arriba de las tarjetas -->
        <div
          class="transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]"
          :class="
            modulosVisibles
              ? 'pointer-events-auto translate-y-0 scale-100 opacity-100'
              : 'pointer-events-none translate-y-8 scale-[0.94] opacity-0'
          "
        >
          <SupernovaOrbitalHero v-if="!error3D" @navegar="entrar" />
          <div
            v-else
            class="pointer-events-auto flex h-[320px] flex-col justify-center gap-3 border-0 bg-transparent p-6 shadow-none drop-shadow-[0_2px_12px_rgba(0,0,0,0.95)]"
          >
            <p class="font-mono text-xs uppercase tracking-[0.14em] text-[#2DD4BF]">Modo Seguro Activo</p>
            <p class="text-sm text-[#9FB3C8]">
              El visor orbital 3D está desactivado en este dispositivo. Usa el carrusel inferior para navegar.
            </p>
          </div>
        </div>

        <div
          class="overflow-hidden border-0 bg-transparent shadow-none transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]"
          :class="
            modulosVisibles
              ? 'pointer-events-auto translate-y-0 scale-100 opacity-100'
              : 'pointer-events-none translate-y-8 scale-[0.93] opacity-0'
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

        <!-- Barra compacta + desplegable elegante de módulos y roles -->
        <div
          class="space-y-3 border-t border-white/10 pt-5 transition-all duration-700 delay-200 ease-[cubic-bezier(0.16,1,0.3,1)]"
          :class="
            modulosVisibles
              ? 'pointer-events-auto translate-y-0 scale-100 opacity-100'
              : 'pointer-events-none translate-y-10 scale-95 opacity-0'
          "
        >
          <div class="flex flex-col items-center justify-between gap-3 sm:flex-row">
            <div class="flex shrink-0 items-center gap-2.5">
              <button
                type="button"
                aria-label="Módulo anterior"
                class="group inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-[#07120C]/75 text-[#B9CCDE] transition-all duration-200 hover:border-[#A3E635]/75 hover:bg-[#0D2115] hover:text-[#A3E635] hover:shadow-[0_0_16px_rgba(163,230,53,0.25)] active:scale-95"
                @click="pasoTarjeta(-1)"
              >
                <ArrowLeft class="h-4 w-4 transition-transform duration-200 group-hover:-translate-x-0.5" aria-hidden="true" />
              </button>
              <span class="font-mono text-xs tabular-nums tracking-wider text-[#7D97AD]">
                {{ String(indiceTarjeta + 1).padStart(2, '0') }} / {{ String(totalTarjetas).padStart(2, '0') }}
              </span>
              <button
                type="button"
                aria-label="Siguiente módulo"
                class="group inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-[#07120C]/75 text-[#B9CCDE] transition-all duration-200 hover:border-[#A3E635]/75 hover:bg-[#0D2115] hover:text-[#A3E635] hover:shadow-[0_0_16px_rgba(163,230,53,0.25)] active:scale-95"
                @click="pasoTarjeta(1)"
              >
                <ArrowRight class="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" aria-hidden="true" />
              </button>
            </div>

            <button
              type="button"
              :aria-expanded="listaModulosAbierta"
              aria-controls="panel-desplegable-modulos"
              class="group inline-flex items-center gap-2.5 rounded-full border px-4 py-2 text-xs font-semibold transition-all duration-200"
              :class="
                listaModulosAbierta
                  ? 'border-[#2DD4BF]/60 bg-[#0A1F18]/90 text-[#F4FFF8] shadow-[0_0_20px_rgba(45,212,191,0.18)]'
                  : 'border-white/14 bg-[#06110B]/75 text-[#B9CCDE] hover:border-[#A3E635]/50 hover:text-white'
              "
              @click="listaModulosAbierta = !listaModulosAbierta"
            >
              <Layers class="h-3.5 w-3.5 text-[#2DD4BF]" aria-hidden="true" />
              <span>{{ listaModulosAbierta ? 'Ocultar lista de módulos' : `Desplegar ${totalTarjetas} módulos y roles` }}</span>
              <ChevronDown
                class="h-3.5 w-3.5 text-[#8EA7BC] transition-transform duration-300"
                :class="listaModulosAbierta ? 'rotate-180 text-[#A3E635]' : ''"
                aria-hidden="true"
              />
            </button>

            <TactileWaterButton
              :tono="tarjetaActiva.rol ? 'cian' : 'esmeralda'"
              class="shrink-0 whitespace-nowrap px-5 py-2.5 text-xs"
              @click="alSeleccionarTarjeta(tarjetaActiva)"
            >
              {{ tarjetaActiva.rol ? `Ingresar como ${tituloTarjetaActiva}` : `Entrar a ${tituloTarjetaActiva}` }}
              <ArrowRight class="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5" aria-hidden="true" />
            </TactileWaterButton>
          </div>

          <div
            id="panel-desplegable-modulos"
            class="grid transition-[grid-template-rows,opacity] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]"
            :class="listaModulosAbierta ? 'grid-rows-[1fr] opacity-100' : 'pointer-events-none grid-rows-[0fr] opacity-0'"
            :aria-hidden="!listaModulosAbierta"
          >
            <div class="overflow-hidden">
              <div
                class="grid grid-cols-1 gap-2 rounded-2xl border border-white/10 bg-[#040B07]/88 p-3 backdrop-blur-md sm:grid-cols-2 lg:grid-cols-3"
                role="tablist"
                aria-label="Selector directo de módulos y roles"
              >
                <button
                  v-for="(tarjeta, indice) in TARJETAS_UNIFICADAS"
                  :key="tarjeta.id ?? tarjeta.title"
                  type="button"
                  role="tab"
                  :tabindex="listaModulosAbierta ? 0 : -1"
                  :aria-selected="indiceTarjeta === indice"
                  class="group relative flex items-center justify-between gap-2.5 rounded-xl border px-3 py-2.5 text-left text-xs transition-all duration-200"
                  :class="
                    indiceTarjeta === indice
                      ? 'border-[#A3E635]/55 bg-[#0C2115]/90 font-semibold text-[#F4FFF8] shadow-[0_0_16px_rgba(163,230,53,0.12)]'
                      : 'border-white/8 bg-white/[0.02] font-medium text-[#9FB3C8] hover:border-white/20 hover:bg-white/[0.05] hover:text-white'
                  "
                  @pointerenter="indiceTarjeta = indice"
                  @focus="indiceTarjeta = indice"
                  @click="alSeleccionarTarjeta(tarjeta, indice)"
                >
                  <span class="flex min-w-0 items-center gap-2.5">
                    <span
                      class="font-mono text-[10px] tabular-nums"
                      :style="{ color: indiceTarjeta === indice ? (tarjeta.accent ?? '#A3E635') : '#64748B' }"
                    >
                      {{ String(indice + 1).padStart(2, '0') }}
                    </span>
                    <span class="truncate">
                      <span v-if="tarjeta.rol" class="sr-only">Ingresar como </span>{{ tarjeta.title.replace(/\n/g, ' ') }}
                    </span>
                  </span>
                  <span class="shrink-0 font-mono text-[9px] uppercase tracking-wider text-[#64748B] group-hover:text-[#9FB3C8]">
                    {{ tarjeta.rol ? 'Rol' : 'Módulo' }}
                  </span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- Sección Simulador What-If en Planta Industrial 3D al aire (fondo normal + aparición desde la nada) -->
      <section
        id="gemelo-demo"
        ref="gemeloRef"
        class="pointer-events-none grid scroll-mt-20 grid-cols-1 items-center gap-10 border-0 bg-transparent py-6 shadow-none lg:grid-cols-12"
      >
        <div
          class="revelar-nada space-y-5 drop-shadow-[0_2px_12px_rgba(0,0,0,0.95)] lg:col-span-5"
          :class="gemeloVisibles ? 'revelar-visible' : ''"
          style="--revelar-delay: 0ms"
        >
          <div class="inline-flex items-center gap-2.5">
            <span class="h-px w-6 bg-gradient-to-r from-[#2DD4BF] to-transparent" aria-hidden="true" />
            <HyperText
              text="Simulación What-If · Control de Ingeniería"
              :duration="800"
              :uppercase="false"
              class-name="font-mono text-[11px] font-medium uppercase tracking-[0.2em] text-[#2DD4BF]"
            />
          </div>
          <h2 class="max-w-lg text-balance text-2xl font-extrabold leading-[1.12] tracking-[-0.028em] text-[#F4FFF8] sm:text-[2.15rem]">
            <HyperText
              text="Impacto en vivo"
              :duration="750"
              :uppercase="false"
              wrapper-class="mr-[0.26em]"
              class-name="font-sans font-extrabold tracking-[-0.028em] text-[#F4FFF8]"
            />
            <HyperText
              text="sobre la Resolución 0312"
              :duration="850"
              :uppercase="false"
              class-name="font-sans font-extrabold tracking-[-0.028em] text-[#A3E635] drop-shadow-[0_0_20px_rgba(163,230,53,0.24)]"
            />
          </h2>
          <p class="max-w-md text-[15px] leading-[1.68] text-[#B6CADF]">
            Activa la guarda física de ingeniería alrededor de la Subestación Eléctrica y observa cómo el riesgo pasa de
            crítico a aceptable mientras el puntaje PHVA sube de
            <strong class="font-mono font-semibold tabular-nums text-[#F4FFF8]">65,9 %</strong> a
            <strong class="font-mono font-semibold tabular-nums text-[#A3E635] drop-shadow-[0_0_10px_rgba(163,230,53,0.35)]">89,4 %</strong>.
          </p>

          <div class="pointer-events-auto flex flex-wrap items-center gap-3 pt-1">
            <TactileWaterButton
              :tono="whatIfHero ? 'cian' : 'esmeralda'"
              class="px-5 py-2.5 text-xs whitespace-nowrap"
              @click="whatIfHero = !whatIfHero"
            >
              <ShieldCheck v-if="whatIfHero" class="h-4 w-4" aria-hidden="true" />
              <ShieldAlert v-else class="h-4 w-4" aria-hidden="true" />
              {{ whatIfHero ? 'Revertir escenario base' : 'Simular control de ingeniería' }}
            </TactileWaterButton>
            <XboxTacticalButton variante="secundario" class="px-5 py-2.5 text-xs whitespace-nowrap" @click="entrar('/app/gemelo')">
              Abrir Gemelo Completo
              <ArrowRight class="h-3.5 w-3.5" aria-hidden="true" />
            </XboxTacticalButton>
          </div>
        </div>

        <div
          class="revelar-nada lg:col-span-7"
          :class="gemeloVisibles ? 'revelar-visible' : ''"
          style="--revelar-delay: 140ms"
        >
          <HeroTresD :what-if-activo="whatIfHero" @toggle="whatIfHero = !whatIfHero" />
        </div>
      </section>

      <!-- Sección Comparador al aire (fondo normal + aparición escalonada desde la nada) -->
      <section
        id="comparador"
        ref="comparadorRef"
        class="pointer-events-none scroll-mt-20 border-0 bg-transparent py-6 shadow-none"
      >
        <div
          class="revelar-nada flex flex-col justify-between gap-4 border-0 pb-7 drop-shadow-[0_2px_12px_rgba(0,0,0,0.95)] sm:flex-row sm:items-end"
          :class="comparadorVisibles ? 'revelar-visible' : ''"
          style="--revelar-delay: 0ms"
        >
          <div>
            <div class="inline-flex items-center gap-2.5">
              <span class="h-px w-6 bg-gradient-to-r from-[#2DD4BF] to-transparent" aria-hidden="true" />
              <HyperText
                text="Comparador Operativo"
                :duration="700"
                :uppercase="false"
                class-name="font-mono text-[11px] font-medium uppercase tracking-[0.2em] text-[#2DD4BF]"
              />
            </div>
            <h2 class="mt-2 text-2xl font-extrabold tracking-[-0.028em] text-[#F4FFF8] sm:text-[2.1rem]">
              <HyperText
                text="Caos en Excel"
                :duration="750"
                :uppercase="false"
                wrapper-class="mr-[0.26em]"
                class-name="font-sans font-extrabold tracking-[-0.028em] text-[#F4FFF8]"
              />
              <HyperText
                text="vs. Centro de Mando Táctico"
                :duration="900"
                :uppercase="false"
                class-name="font-sans font-extrabold tracking-[-0.028em] text-[#A3E635] drop-shadow-[0_0_20px_rgba(163,230,53,0.24)]"
              />
            </h2>
            <p class="mt-1.5 text-[15px] text-[#A8BED3]">
              Comparativa operativa frente a auditorías ARL y Ministerio del Trabajo.
            </p>
          </div>

          <div class="pointer-events-auto inline-flex shrink-0 items-center rounded-full border border-white/12 bg-[#06110B]/80 p-1 backdrop-blur-sm">
            <button
              type="button"
              :aria-pressed="pestanaComparador === 'caos'"
              class="whitespace-nowrap rounded-full px-4 py-1.5 text-xs font-semibold transition-all duration-200"
              :class="
                pestanaComparador === 'caos'
                  ? 'bg-[#F59E0B] text-[#040906] shadow-[0_0_16px_rgba(245,158,11,0.4)]'
                  : 'text-[#9FB3C8] hover:text-white'
              "
              @click="pestanaComparador = 'caos'"
            >
              Hojas Dispersas
            </button>
            <button
              type="button"
              :aria-pressed="pestanaComparador === 'mando'"
              class="whitespace-nowrap rounded-full px-4 py-1.5 text-xs font-semibold transition-all duration-200"
              :class="
                pestanaComparador === 'mando'
                  ? 'bg-[#A3E635] text-[#040906] shadow-[0_0_16px_rgba(163,230,53,0.4)]'
                  : 'text-[#9FB3C8] hover:text-white'
              "
              @click="pestanaComparador = 'mando'"
            >
              SISGESST Unificado
            </button>
          </div>
        </div>

        <div
          class="border-t border-white/10 pt-8 drop-shadow-[0_2px_12px_rgba(0,0,0,0.95)]"
        >
          <div v-if="pestanaComparador === 'mando'" class="grid grid-cols-1 gap-8 md:grid-cols-3 md:divide-x md:divide-white/10">
            <div
              class="revelar-nada space-y-2.5 md:pr-6"
              :class="comparadorVisibles ? 'revelar-visible' : ''"
              style="--revelar-delay: 80ms"
            >
              <div class="flex items-center justify-between">
                <span class="font-mono text-[11px] font-semibold tracking-widest text-[#A3E635]">01</span>
                <FileCheck2 class="h-4 w-4 text-[#A3E635]" aria-hidden="true" />
              </div>
              <HyperText
                as="h3"
                text="1 Planilla Unificada"
                :duration="650"
                :uppercase="false"
                class-name="font-sans text-lg font-bold tracking-tight text-[#F4FFF8]"
              />
              <p class="text-[13.5px] leading-relaxed text-[#A8BED3]">
                Sincronización instantánea entre matriz GTC-45, estándares 0312 y plano 3D.
              </p>
            </div>
            <div
              class="revelar-nada space-y-2.5 md:px-6"
              :class="comparadorVisibles ? 'revelar-visible' : ''"
              style="--revelar-delay: 190ms"
            >
              <div class="flex items-center justify-between">
                <span class="font-mono text-[11px] font-semibold tracking-widest text-[#2DD4BF]">02</span>
                <ShieldCheck class="h-4 w-4 text-[#2DD4BF]" aria-hidden="true" />
              </div>
              <HyperText
                as="h3"
                text="100 % Trazabilidad"
                :duration="650"
                :uppercase="false"
                class-name="font-sans text-lg font-bold tracking-tight text-[#F4FFF8]"
              />
              <p class="text-[13.5px] leading-relaxed text-[#A8BED3]">
                Cálculo automático de ponderaciones PHVA y generación de acta lista para imprimir.
              </p>
            </div>
            <div
              class="revelar-nada space-y-2.5 md:pl-6"
              :class="comparadorVisibles ? 'revelar-visible' : ''"
              style="--revelar-delay: 300ms"
            >
              <div class="flex items-center justify-between">
                <span class="font-mono text-[11px] font-semibold tracking-widest text-[#22C55E]">03</span>
                <Cpu class="h-4 w-4 text-[#22C55E]" aria-hidden="true" />
              </div>
              <HyperText
                as="h3"
                text="Cero Latencia de Red"
                :duration="650"
                :uppercase="false"
                class-name="font-sans text-lg font-bold tracking-tight text-[#F4FFF8]"
              />
              <p class="text-[13.5px] leading-relaxed text-[#A8BED3]">
                Ejecución local a 60 FPS con persistencia automática en el navegador.
              </p>
            </div>
          </div>

          <div v-else class="grid grid-cols-1 gap-8 md:grid-cols-3 md:divide-x md:divide-white/10">
            <div
              class="revelar-nada space-y-2.5 md:pr-6"
              :class="comparadorVisibles ? 'revelar-visible' : ''"
              style="--revelar-delay: 80ms"
            >
              <div class="flex items-center justify-between">
                <span class="font-mono text-[11px] font-semibold tracking-widest text-[#F59E0B]">01</span>
                <ShieldAlert class="h-4 w-4 text-[#F59E0B]" aria-hidden="true" />
              </div>
              <HyperText
                as="h3"
                text="Versiones Duplicadas"
                :duration="650"
                :uppercase="false"
                class-name="font-sans text-lg font-bold tracking-tight text-[#F59E0B]"
              />
              <p class="text-[13.5px] leading-relaxed text-[#A8BED3]">
                Archivos sueltos sin control de cambios ni vinculación entre peligros y controles.
              </p>
            </div>
            <div
              class="revelar-nada space-y-2.5 md:px-6"
              :class="comparadorVisibles ? 'revelar-visible' : ''"
              style="--revelar-delay: 190ms"
            >
              <div class="flex items-center justify-between">
                <span class="font-mono text-[11px] font-semibold tracking-widest text-[#F59E0B]">02</span>
                <Activity class="h-4 w-4 text-[#F59E0B]" aria-hidden="true" />
              </div>
              <HyperText
                as="h3"
                text="Cálculos Manuales Frágiles"
                :duration="650"
                :uppercase="false"
                class-name="font-sans text-lg font-bold tracking-tight text-[#F59E0B]"
              />
              <p class="text-[13.5px] leading-relaxed text-[#A8BED3]">
                Fórmulas rotas al actualizar ND, NE o NC y retrasos al consolidar porcentajes PHVA.
              </p>
            </div>
            <div
              class="revelar-nada space-y-2.5 md:pl-6"
              :class="comparadorVisibles ? 'revelar-visible' : ''"
              style="--revelar-delay: 300ms"
            >
              <div class="flex items-center justify-between">
                <span class="font-mono text-[11px] font-semibold tracking-widest text-[#F59E0B]">03</span>
                <Cpu class="h-4 w-4 text-[#F59E0B]" aria-hidden="true" />
              </div>
              <HyperText
                as="h3"
                text="Sin Visualización Espacial"
                :duration="650"
                :uppercase="false"
                class-name="font-sans text-lg font-bold tracking-tight text-[#F59E0B]"
              />
              <p class="text-[13.5px] leading-relaxed text-[#A8BED3]">
                Imposibilidad de ubicar zonas críticas de planta o radios de peligro en tiempo real.
              </p>
            </div>
          </div>
        </div>
      </section>

      <!-- Sección Monitor Guardián SST (fondo normal + aparición escalonada desde la nada) -->
      <div
        ref="monitorRef"
        class="revelar-monitor"
        :class="monitorVisibles ? 'revelar-visible' : ''"
      >
        <MonitorGuardianSst />
      </div>
    </main>

    <footer
      ref="footerRef"
      class="revelar-nada relative z-10 border-t border-white/8 bg-transparent drop-shadow-[0_2px_12px_rgba(0,0,0,0.95)]"
      :class="footerVisibles ? 'revelar-visible' : ''"
      style="--revelar-delay: 80ms"
    >
      <div class="mx-auto flex w-full max-w-[1400px] flex-col items-start justify-between gap-3 px-6 py-6 text-xs text-[#9FB3C8] sm:flex-row sm:items-center sm:px-10 lg:px-14">
        <p class="pointer-events-auto tracking-wide">SISGESST · Sistema de Gestión de Seguridad y Salud en el Trabajo · Res. 0312 de 2019 &amp; GTC-45</p>
        <HyperText
          text="100 % Frontend Offline · Persistencia LocalStorage"
          :duration="800"
          :uppercase="false"
          class-name="pointer-events-auto font-mono text-[11px] tracking-wider text-[#2DD4BF]"
        />
      </div>
    </footer>
  </div>
</template>

<style scoped>
@keyframes hero-materializar-kf {
  0% {
    opacity: 0;
    filter: blur(10px);
    transform: translate3d(0, var(--hero-y, 18px), 0) scale(var(--hero-scale, 0.97));
  }
  100% {
    opacity: 1;
    filter: blur(0px);
    transform: translate3d(0, 0, 0) scale(1);
  }
}

@keyframes hero-entrar-lado-kf {
  0% {
    opacity: 0;
    filter: blur(8px);
    transform: translate3d(var(--hero-x, -20px), 0, 0) scale(0.96);
  }
  100% {
    opacity: 1;
    filter: blur(0px);
    transform: translate3d(0, 0, 0) scale(1);
  }
}

.hero-materializar {
  animation: hero-materializar-kf 760ms cubic-bezier(0.16, 1, 0.3, 1) var(--hero-delay, 0ms) both;
}

.hero-entrar-izq {
  --hero-x: -24px;
  animation: hero-entrar-lado-kf 680ms cubic-bezier(0.16, 1, 0.3, 1) var(--hero-delay, 0ms) both;
}

.hero-entrar-der {
  --hero-x: 24px;
  animation: hero-entrar-lado-kf 680ms cubic-bezier(0.16, 1, 0.3, 1) var(--hero-delay, 0ms) both;
}

.hero-franja-metricas > div {
  --hero-y: 24px;
  --hero-scale: 0.94;
  animation: hero-materializar-kf 720ms cubic-bezier(0.16, 1, 0.3, 1) both;
}

.hero-franja-metricas > div:nth-child(1) {
  animation-delay: 540ms;
}
.hero-franja-metricas > div:nth-child(2) {
  animation-delay: 620ms;
}
.hero-franja-metricas > div:nth-child(3) {
  animation-delay: 700ms;
}
.hero-franja-metricas > div:nth-child(4) {
  animation-delay: 780ms;
}

.revelar-nada {
  opacity: 0;
  filter: blur(14px);
  pointer-events: none;
  transform: translate3d(0, 32px, 0) scale(0.91);
  transition:
    opacity 780ms cubic-bezier(0.16, 1, 0.3, 1) var(--revelar-delay, 0ms),
    transform 840ms cubic-bezier(0.16, 1, 0.3, 1) var(--revelar-delay, 0ms),
    filter 780ms cubic-bezier(0.16, 1, 0.3, 1) var(--revelar-delay, 0ms);
  will-change: opacity, transform, filter;
}

.revelar-nada.revelar-visible {
  opacity: 1;
  filter: blur(0px);
  pointer-events: auto;
  transform: translate3d(0, 0, 0) scale(1);
}

.revelar-monitor {
  pointer-events: none;
}

.revelar-monitor :deep(#monitor-sst > div:nth-child(1)),
.revelar-monitor :deep(#monitor-sst > div:nth-child(2) > div:nth-child(1)),
.revelar-monitor :deep(#monitor-sst > div:nth-child(2) > div:nth-child(2)) {
  opacity: 0;
  filter: blur(14px);
  pointer-events: none;
  transform: translate3d(0, 32px, 0) scale(0.91);
  transition:
    opacity 780ms cubic-bezier(0.16, 1, 0.3, 1),
    transform 840ms cubic-bezier(0.16, 1, 0.3, 1),
    filter 780ms cubic-bezier(0.16, 1, 0.3, 1);
  will-change: opacity, transform, filter;
}

.revelar-monitor :deep(#monitor-sst > div:nth-child(2) > div:nth-child(1)) {
  transition-delay: 110ms;
}

.revelar-monitor :deep(#monitor-sst > div:nth-child(2) > div:nth-child(2)) {
  transition-delay: 220ms;
}

.revelar-monitor.revelar-visible {
  pointer-events: auto;
}

.revelar-monitor.revelar-visible :deep(#monitor-sst > div:nth-child(1)),
.revelar-monitor.revelar-visible :deep(#monitor-sst > div:nth-child(2) > div:nth-child(1)),
.revelar-monitor.revelar-visible :deep(#monitor-sst > div:nth-child(2) > div:nth-child(2)) {
  opacity: 1;
  filter: blur(0px);
  pointer-events: auto;
  transform: translate3d(0, 0, 0) scale(1);
}

@media (prefers-reduced-motion: reduce) {
  .hero-materializar,
  .hero-entrar-izq,
  .hero-entrar-der,
  .hero-franja-metricas > div,
  .revelar-nada,
  .revelar-monitor :deep(#monitor-sst > div:nth-child(1)),
  .revelar-monitor :deep(#monitor-sst > div:nth-child(2) > div:nth-child(1)),
  .revelar-monitor :deep(#monitor-sst > div:nth-child(2) > div:nth-child(2)) {
    animation: none !important;
    transition: none !important;
    opacity: 1 !important;
    filter: none !important;
    transform: none !important;
  }
}
</style>