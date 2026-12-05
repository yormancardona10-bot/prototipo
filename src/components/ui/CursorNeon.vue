<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'

const coreRef = ref<HTMLElement | null>(null)
const haloRef = ref<HTMLElement | null>(null)

const visible = ref(false)
const interactivo = ref(false)

let rafId = 0
let coreX = -120
let coreY = -120
let haloX = -120
let haloY = -120
let objetivoX = -120
let objetivoY = -120
let escalaHalo = 1
let escalaCore = 1
let presionado = false
let ultimoTarget: EventTarget | null = null
let ultimoMs = 0
let reducirMovimiento = false
let habilitado = false
let mqlMovimiento: MediaQueryList | null = null

const SELECTOR_INTERACTIVO =
  'a, button, [role="button"], [role="tab"], input, select, textarea, label, summary, [tabindex]:not([tabindex="-1"])'

function escribirCore(): void {
  const core = coreRef.value
  if (!core) return
  core.style.transform = `translate3d(${coreX.toFixed(2)}px, ${coreY.toFixed(2)}px, 0) scale(${escalaCore.toFixed(3)})`
}

function escribirHalo(): void {
  const halo = haloRef.value
  if (!halo) return
  halo.style.transform = `translate3d(${haloX.toFixed(2)}px, ${haloY.toFixed(2)}px, 0) scale(${escalaHalo.toFixed(3)})`
}

function actualizar(ahoraMs: number): void {
  const dt = ultimoMs ? Math.min(0.05, Math.max(0.001, (ahoraMs - ultimoMs) / 1000)) : 0.016
  ultimoMs = ahoraMs

  const objetivoEscalaHalo = presionado ? 0.72 : interactivo.value ? 1.46 : 1
  const objetivoEscalaCore = presionado ? 0.8 : interactivo.value ? 1.24 : 1

  if (reducirMovimiento) {
    coreX = objetivoX
    coreY = objetivoY
    haloX = objetivoX
    haloY = objetivoY
    escalaHalo = objetivoEscalaHalo
    escalaCore = objetivoEscalaCore
  } else {
    // Núcleo instantáneo 1:1 con el puntero; halo con amortiguación exponencial independiente de Hz
    coreX = objetivoX
    coreY = objetivoY
    const kHalo = 1 - Math.exp(-26 * dt)
    const kEscalaHalo = 1 - Math.exp(-24 * dt)
    const kEscalaCore = 1 - Math.exp(-32 * dt)
    haloX += (objetivoX - haloX) * kHalo
    haloY += (objetivoY - haloY) * kHalo
    escalaHalo += (objetivoEscalaHalo - escalaHalo) * kEscalaHalo
    escalaCore += (objetivoEscalaCore - escalaCore) * kEscalaCore
  }

  escribirCore()
  escribirHalo()

  const distHalo = Math.abs(objetivoX - haloX) + Math.abs(objetivoY - haloY)
  const distEscala = Math.abs(objetivoEscalaHalo - escalaHalo) + Math.abs(objetivoEscalaCore - escalaCore)

  if (!reducirMovimiento && (distHalo > 0.1 || distEscala > 0.004)) {
    rafId = requestAnimationFrame(actualizar)
  } else {
    haloX = objetivoX
    haloY = objetivoY
    escalaHalo = objetivoEscalaHalo
    escalaCore = objetivoEscalaCore
    escribirHalo()
    escribirCore()
    rafId = 0
    ultimoMs = 0
  }
}

function programarCuadro(): void {
  if (!rafId) {
    ultimoMs = performance.now()
    rafId = requestAnimationFrame(actualizar)
  }
}

function alMoverPuntero(evento: PointerEvent): void {
  if (!habilitado || evento.pointerType === 'touch') return

  objetivoX = evento.clientX
  objetivoY = evento.clientY
  coreX = objetivoX
  coreY = objetivoY

  if (!visible.value) {
    haloX = objetivoX
    haloY = objetivoY
    visible.value = true
    document.documentElement.classList.add('cursor-neon-activo')
    escribirHalo()
  }

  // Respuesta 1:1 inmediata sin esperar al siguiente rAF
  escribirCore()

  if (evento.target !== ultimoTarget) {
    ultimoTarget = evento.target
    const blanco = evento.target instanceof Element ? evento.target : null
    const esInteractivo = Boolean(blanco?.closest(SELECTOR_INTERACTIVO))
    if (interactivo.value !== esInteractivo) {
      interactivo.value = esInteractivo
    }
  }

  programarCuadro()
}

function alPresionarPuntero(evento: PointerEvent): void {
  if (!habilitado || evento.pointerType === 'touch') return
  presionado = true
  programarCuadro()
}

function alSoltarPuntero(): void {
  if (!presionado) return
  presionado = false
  programarCuadro()
}

function alSalirDocumento(): void {
  visible.value = false
  interactivo.value = false
  presionado = false
  ultimoTarget = null
}

function alCambiarMovimiento(ev: MediaQueryListEvent): void {
  reducirMovimiento = ev.matches
}

onMounted(() => {
  if (typeof window === 'undefined' || typeof document === 'undefined') return

  const punteroFino = window.matchMedia?.('(pointer: fine)')?.matches ?? true
  if (!punteroFino) return

  habilitado = true
  mqlMovimiento = window.matchMedia?.('(prefers-reduced-motion: reduce)') ?? null
  reducirMovimiento = Boolean(mqlMovimiento?.matches)
  mqlMovimiento?.addEventListener?.('change', alCambiarMovimiento)

  window.addEventListener('pointermove', alMoverPuntero, { passive: true })
  window.addEventListener('pointerdown', alPresionarPuntero, { passive: true })
  window.addEventListener('pointerup', alSoltarPuntero, { passive: true })
  document.addEventListener('mouseleave', alSalirDocumento)
  window.addEventListener('blur', alSalirDocumento)
})

onBeforeUnmount(() => {
  if (rafId) {
    cancelAnimationFrame(rafId)
    rafId = 0
  }
  mqlMovimiento?.removeEventListener?.('change', alCambiarMovimiento)
  mqlMovimiento = null
  if (typeof document !== 'undefined') {
    document.documentElement.classList.remove('cursor-neon-activo')
    document.removeEventListener('mouseleave', alSalirDocumento)
  }
  if (typeof window !== 'undefined') {
    window.removeEventListener('pointermove', alMoverPuntero)
    window.removeEventListener('pointerdown', alPresionarPuntero)
    window.removeEventListener('pointerup', alSoltarPuntero)
    window.removeEventListener('blur', alSalirDocumento)
  }
})
</script>

<template>
  <!-- Halo exterior fluido con amortiguación exponencial por GPU -->
  <div
    ref="haloRef"
    aria-hidden="true"
    class="pointer-events-none fixed -left-3.5 -top-3.5 z-[9998] h-7 w-7 rounded-full border transition-[opacity,border-color,background-color] duration-150 will-change-transform"
    :class="[
      visible ? 'opacity-100' : 'opacity-0',
      interactivo
        ? 'border-[#2DD4BF]/85 bg-[#2DD4BF]/10 shadow-[0_0_18px_rgba(45,212,191,0.34)]'
        : 'border-[#A3E635]/45 bg-[#A3E635]/[0.03] shadow-[0_0_12px_rgba(163,230,53,0.16)]',
    ]"
    style="transform: translate3d(-120px, -120px, 0)"
  />

  <!-- Núcleo neón central de respuesta inmediata 1:1 -->
  <div
    ref="coreRef"
    aria-hidden="true"
    class="pointer-events-none fixed -left-1 -top-1 z-[9999] h-2 w-2 rounded-full transition-opacity duration-100 will-change-transform"
    :class="[
      visible ? 'opacity-100' : 'opacity-0',
      interactivo
        ? 'bg-[#CCFBF1] shadow-[0_0_8px_#2DD4BF,0_0_16px_rgba(45,212,191,0.9)]'
        : 'bg-[#ECFCCB] shadow-[0_0_7px_#A3E635,0_0_14px_rgba(34,197,94,0.85)]',
    ]"
    style="transform: translate3d(-120px, -120px, 0)"
  />
</template>
