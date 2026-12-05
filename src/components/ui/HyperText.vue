<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { cn } from '@/lib/cn'

export interface HyperTextProps {
  /** Texto estático que se animará mediante descifrado tipo matriz al cargar, al entrar en vista y al pasar el cursor. */
  text: string
  /** Duración total de la animación en milisegundos. */
  duration?: number
  /** Clases Tailwind adicionales para cada carácter. */
  className?: string
  /** Clases Tailwind adicionales para el contenedor raíz. */
  wrapperClass?: string
  /** Ejecutar animación automáticamente al montar. */
  animateOnLoad?: boolean
  /** Re-ejecutar animación la primera vez que entra en el viewport. */
  animateOnView?: boolean
  /** Convertir letras a mayúsculas (comportamiento clásico del HyperText). */
  uppercase?: boolean
  /** Etiqueta semántica HTML del contenedor raíz. */
  as?: 'div' | 'span' | 'h1' | 'h2' | 'h3' | 'p'
}

const props = withDefaults(defineProps<HyperTextProps>(), {
  duration: 800,
  className: '',
  wrapperClass: '',
  animateOnLoad: true,
  animateOnView: true,
  uppercase: true,
  as: 'span',
})

const ALFABETO = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'
const CHARS_LOWER = 'abcdefghijklmnopqrstuvwxyz0123456789'

const raizRef = ref<HTMLElement | null>(null)
const displayChars = ref<string[]>(props.text.split(''))
const iteracionesActuales = ref(props.text.length)
const animado = ref(false)
const reducido = ref(false)

let intervaloId: number | null = null
let io: IntersectionObserver | null = null
let mq: MediaQueryList | null = null
let yaVistoEnViewport = false

interface TokenPalabra {
  id: number
  esEspacio: boolean
  palabraOriginal: string
  letras: Array<{ idx: number; char: string; resuelta: boolean }>
}

const palabrasAgrupadas = computed<TokenPalabra[]>(() => {
  const resultado: TokenPalabra[] = []
  let idxGlobal = 0
  const partes = props.text.split(/( +)/)
  let tokenId = 0

  for (const parte of partes) {
    if (!parte) continue
    if (/^ +$/.test(parte)) {
      resultado.push({
        id: tokenId++,
        esEspacio: true,
        palabraOriginal: ' ',
        letras: Array.from(parte).map(() => ({ idx: idxGlobal++, char: ' ', resuelta: true })),
      })
    } else {
      const letras = Array.from(parte).map((orig) => {
        const currentIdx = idxGlobal++
        const raw = displayChars.value[currentIdx] ?? orig
        return {
          idx: currentIdx,
          char: props.uppercase ? raw.toUpperCase() : raw,
          resuelta: !animado.value || currentIdx <= iteracionesActuales.value,
        }
      })
      resultado.push({
        id: tokenId++,
        esEspacio: false,
        palabraOriginal: props.uppercase ? parte.toUpperCase() : parte,
        letras,
      })
    }
  }
  return resultado
})

function limpiarIntervalo() {
  if (intervaloId !== null) {
    window.clearInterval(intervaloId)
    intervaloId = null
  }
}

function caracterAleatorio(original: string): string {
  if (props.uppercase) {
    return ALFABETO[Math.floor(Math.random() * 26)]
  }
  if (original === original.toLowerCase() && original !== original.toUpperCase()) {
    return CHARS_LOWER[Math.floor(Math.random() * 26)]
  }
  return ALFABETO[Math.floor(Math.random() * 26)]
}

function triggerAnimation() {
  const objetivo = props.text
  if (!objetivo) return

  if (reducido.value) {
    displayChars.value = objetivo.split('')
    iteracionesActuales.value = objetivo.length
    animado.value = false
    return
  }

  limpiarIntervalo()
  let iteraciones = 0
  iteracionesActuales.value = 0
  animado.value = true

  const pasoMs = 25
  const origArr = objetivo.split('')
  const incremento = (pasoMs / Math.max(80, props.duration)) * origArr.length

  intervaloId = window.setInterval(() => {
    if (iteraciones < origArr.length) {
      iteracionesActuales.value = iteraciones
      displayChars.value = origArr.map((char, idx) => {
        if (char === ' ') return ' '
        if (idx <= iteraciones) return char
        return caracterAleatorio(char)
      })
      iteraciones += incremento
    } else {
      displayChars.value = origArr
      iteracionesActuales.value = origArr.length
      animado.value = false
      limpiarIntervalo()
    }
  }, pasoMs)
}

watch(
  () => props.text,
  (nuevo) => {
    limpiarIntervalo()
    displayChars.value = nuevo.split('')
    iteracionesActuales.value = nuevo.length
    if (props.animateOnLoad) {
      triggerAnimation()
    }
  },
)

const onMqChange = () => {
  reducido.value = Boolean(mq?.matches)
  if (reducido.value) {
    limpiarIntervalo()
    displayChars.value = props.text.split('')
    iteracionesActuales.value = props.text.length
    animado.value = false
  }
}

onMounted(() => {
  if (typeof window !== 'undefined' && window.matchMedia) {
    mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    reducido.value = Boolean(mq.matches)
    mq.addEventListener?.('change', onMqChange)
  }

  if (props.animateOnLoad) {
    if (props.animateOnView && raizRef.value && typeof IntersectionObserver !== 'undefined') {
      io = new IntersectionObserver(
        (entradas) => {
          if (entradas.some((e) => e.isIntersecting) && !yaVistoEnViewport) {
            yaVistoEnViewport = true
            triggerAnimation()
            io?.disconnect()
            io = null
          }
        },
        { threshold: 0.2 },
      )
      io.observe(raizRef.value)
    } else {
      triggerAnimation()
    }
  }
})

onBeforeUnmount(() => {
  limpiarIntervalo()
  io?.disconnect()
  io = null
  mq?.removeEventListener?.('change', onMqChange)
  mq = null
})
</script>

<template>
  <component
    :is="as"
    ref="raizRef"
    data-hypertext="true"
    :aria-label="text"
    :class="cn('inline-flex flex-wrap items-baseline cursor-default select-text', wrapperClass)"
    @mouseenter="triggerAnimation"
  >
    <template v-for="(token, tokenIndex) in palabrasAgrupadas" :key="token.id">
      <span
        v-if="token.esEspacio"
        aria-hidden="true"
        class="inline-block w-[0.28em] shrink-0 whitespace-pre select-none"
      > </span>
      <span
        v-else
        aria-hidden="true"
        :data-word="animado ? token.palabraOriginal : undefined"
        :class="cn('hyper-word-reserva relative inline-block whitespace-nowrap align-baseline', className)"
      >
        <span
          :class="
            animado
              ? 'absolute inset-0 inline-flex items-baseline justify-between overflow-visible'
              : 'inline-flex whitespace-nowrap'
          "
        >
          <span
            v-for="letra in token.letras"
            :key="letra.idx"
            :class="
              cn(
                'inline-block transition-[transform,opacity,color] duration-150',
                letra.resuelta
                  ? 'translate-y-0 opacity-100'
                  : '-translate-y-0.5 opacity-80 text-[#5EEAD4]',
                className,
                !letra.resuelta && 'text-[#5EEAD4]',
              )
            "
          >{{ letra.char }}</span>
        </span>
        <span v-if="tokenIndex < palabrasAgrupadas.length - 1" class="sr-only">{{ ' ' }}</span>
      </span>
    </template>
  </component>
</template>
