<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import QRCode from 'qrcode'
import {
  AlertCircle,
  Check,
  Copy,
  Download,
  ExternalLink,
  ImageDown,
  QrCode,
  ShieldCheck,
  Smartphone,
} from '@lucide/vue'
import {
  DialogContent,
  DialogDescription,
  DialogOverlay,
  DialogPortal,
  DialogRoot,
  DialogTitle,
} from 'reka-ui'
import { toast } from 'vue-sonner'
import { CLAVE_URL_QR_CUSTOM, CONFIG_APP_MOVIL } from '@/config/mobileRelease'
import { reproducirRespuestaVoz } from '@/lib/sonidoTactico'
import Boton from '@/components/ui/Boton.vue'
import Insignia from '@/components/ui/Insignia.vue'

withDefaults(
  defineProps<{
    /** Estilo compacto (solo icono o píldora compacta para barra superior) */
    compacto?: boolean
  }>(),
  { compacto: false },
)

type ModoQr = 'apk' | 'personalizado' | 'repo'

const REG_ESQUEMA_SEGURO = /^(https?:\/\/|exp:\/\/)\S+/i

function esEnlaceQrValido(valor: string): boolean {
  const limpio = valor.trim()
  if (!REG_ESQUEMA_SEGURO.test(limpio)) return false
  try {
    const url = new URL(limpio)
    return url.protocol === 'https:' || url.protocol === 'http:' || url.protocol === 'exp:'
  } catch {
    return false
  }
}

const abierto = ref(false)
const modo = ref<ModoQr>('apk')
const urlPersonalizada = ref('')
const qrDataUrl = ref('')
const errorQr = ref(false)
const copiado = ref(false)

let timerCopiado = 0
let timerDebounceQr = 0
let generacionSeq = 0

onMounted(() => {
  try {
    const guardada = localStorage.getItem(CLAVE_URL_QR_CUSTOM)
    if (guardada) urlPersonalizada.value = guardada
  } catch {
    // Modo memoria sin acceso a localStorage
  }
})

onBeforeUnmount(() => {
  if (timerCopiado) window.clearTimeout(timerCopiado)
  if (timerDebounceQr) window.clearTimeout(timerDebounceQr)
})

const customInvalida = computed(() => {
  if (modo.value !== 'personalizado') return false
  const limpia = urlPersonalizada.value.trim()
  return limpia.length > 0 && !esEnlaceQrValido(limpia)
})

const urlActiva = computed(() => {
  if (modo.value === 'repo') return CONFIG_APP_MOVIL.urlRepoGithub
  if (modo.value === 'personalizado') {
    const limpia = urlPersonalizada.value.trim()
    if (limpia && esEnlaceQrValido(limpia)) return limpia
    return CONFIG_APP_MOVIL.urlReleaseApk
  }
  return CONFIG_APP_MOVIL.urlReleaseApk
})

const usaQrOficial = computed(() => modo.value === 'apk')

const qrSrcActiva = computed(() =>
  usaQrOficial.value ? CONFIG_APP_MOVIL.imagenQrOficial : qrDataUrl.value,
)

async function generarQrLocal(): Promise<void> {
  if (usaQrOficial.value) {
    errorQr.value = false
    return
  }
  const seq = ++generacionSeq
  errorQr.value = false
  try {
    const dataUrl = await QRCode.toDataURL(urlActiva.value, {
      width: 280,
      margin: 3,
      errorCorrectionLevel: 'M',
      color: {
        dark: '#040906',
        light: '#F0FDF4',
      },
    })
    if (seq !== generacionSeq) return
    qrDataUrl.value = dataUrl
  } catch {
    if (seq !== generacionSeq) return
    errorQr.value = true
    qrDataUrl.value = ''
  }
}

watch([abierto, modo], ([estaAbierto]) => {
  if (timerDebounceQr) {
    window.clearTimeout(timerDebounceQr)
    timerDebounceQr = 0
  }
  if (estaAbierto && !usaQrOficial.value) {
    void generarQrLocal()
  }
})

watch(urlPersonalizada, (nuevo) => {
  try {
    const valor = nuevo.trim()
    if (valor) localStorage.setItem(CLAVE_URL_QR_CUSTOM, valor)
    else localStorage.removeItem(CLAVE_URL_QR_CUSTOM)
  } catch {
    // Ignorar en entornos sin localStorage
  }

  if (!abierto.value || modo.value !== 'personalizado') return
  if (timerDebounceQr) window.clearTimeout(timerDebounceQr)
  timerDebounceQr = window.setTimeout(() => {
    timerDebounceQr = 0
    void generarQrLocal()
  }, 160)
})

function abrirModal(): void {
  reproducirRespuestaVoz('inicio')
  abierto.value = true
}

async function copiarEnlace(): Promise<void> {
  try {
    await navigator.clipboard?.writeText(urlActiva.value)
    copiado.value = true
    reproducirRespuestaVoz('exito')
    toast.success('Enlace copiado al portapapeles')
    if (timerCopiado) window.clearTimeout(timerCopiado)
    timerCopiado = window.setTimeout(() => {
      copiado.value = false
      timerCopiado = 0
    }, 1800)
  } catch {
    toast.info('Copia manualmente el enlace mostrado debajo del código QR')
  }
}

function descargarQrPng(): void {
  if (!qrSrcActiva.value) return
  const enlace = document.createElement('a')
  enlace.href = qrSrcActiva.value
  enlace.download = usaQrOficial.value ? 'QR-SISGESST.png' : `sisgesst-qr-${modo.value}.png`
  document.body.appendChild(enlace)
  enlace.click()
  document.body.removeChild(enlace)
  reproducirRespuestaVoz('exito')
  toast.success('Código QR guardado en PNG')
}
</script>

<template>
  <button
    v-if="compacto"
    type="button"
    class="boton-base boton-brillo boton-ciber h-8 gap-1.5 px-2.5 text-xs font-semibold"
    aria-label="Descargar app móvil por QR"
    title="App Móvil Android / Código QR"
    @click="abrirModal"
  >
    <QrCode aria-hidden class="size-3.5" />
    <span class="hidden sm:inline">App QR</span>
  </button>

  <button
    v-else
    type="button"
    class="boton-base boton-brillo boton-ciber group px-3.5 py-2 text-xs font-semibold sm:text-sm"
    aria-label="Descargar app móvil por QR"
    @click="abrirModal"
  >
    <QrCode aria-hidden class="size-4 transition-transform duration-200 group-hover:scale-110" />
    <span>App Móvil QR</span>
  </button>

  <DialogRoot v-model:open="abierto">
    <DialogPortal>
      <DialogOverlay class="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm" />
      <DialogContent
        class="fixed top-1/2 left-1/2 z-50 flex max-h-[92dvh] w-[min(32rem,94vw)] -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-xl border border-[#2DD4BF]/45 bg-[#07110B] text-[#E7EEF8] shadow-[0_0_50px_rgba(34,197,94,0.2)] focus:outline-none"
      >
        <header class="flex items-start justify-between gap-3 border-b border-[#22C55E]/25 px-5 py-4">
          <div class="space-y-1">
            <DialogTitle class="flex items-center gap-2 text-sm font-bold text-white sm:text-base">
              <Smartphone aria-hidden class="size-4 text-[#2DD4BF]" />
              {{ CONFIG_APP_MOVIL.nombre }} · Descarga por QR
            </DialogTitle>
            <DialogDescription class="text-xs text-[#9FB3C8]">
              Escanea con tu celular Android para descargar el APK o probar la app hermana en Expo Go.
            </DialogDescription>
          </div>
          <Boton variante="fantasma" tamano="icono" aria-label="Cerrar modal QR" @click="abierto = false">
            ✕
          </Boton>
        </header>

        <div class="scroll-fino space-y-4 overflow-y-auto p-5">
          <div class="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Origen del código QR">
            <button
              type="button"
              role="tab"
              :aria-selected="modo === 'apk'"
              class="boton-base boton-brillo px-2.5 py-1.5 text-[11px] font-semibold"
              :class="
                modo === 'apk'
                  ? 'border-[#22C55E] bg-[#10291B] text-white shadow-[0_0_14px_rgba(34,197,94,0.28)]'
                  : 'border-[#22C55E]/25 bg-[#040B07] text-[#9FB3C8] hover:text-white'
              "
              @click="modo = 'apk'"
            >
              Release APK
            </button>
            <button
              type="button"
              role="tab"
              :aria-selected="modo === 'personalizado'"
              class="boton-base boton-brillo px-2.5 py-1.5 text-[11px] font-semibold"
              :class="
                modo === 'personalizado'
                  ? 'border-[#2DD4BF] bg-[#0B2320] text-white shadow-[0_0_14px_rgba(45,212,191,0.28)]'
                  : 'border-[#2DD4BF]/25 bg-[#040B07] text-[#9FB3C8] hover:text-white'
              "
              @click="modo = 'personalizado'"
            >
              URL APK / Expo Go
            </button>
            <button
              type="button"
              role="tab"
              :aria-selected="modo === 'repo'"
              class="boton-base boton-brillo px-2.5 py-1.5 text-[11px] font-semibold"
              :class="
                modo === 'repo'
                  ? 'border-[#A3E635] bg-[#14260E] text-white shadow-[0_0_14px_rgba(163,230,53,0.28)]'
                  : 'border-[#A3E635]/25 bg-[#040B07] text-[#9FB3C8] hover:text-white'
              "
              @click="modo = 'repo'"
            >
              Repo GitHub
            </button>
          </div>

          <div v-if="modo === 'personalizado'" class="space-y-1.5">
            <label for="input-qr-custom" class="block font-mono text-[10px] uppercase tracking-[0.14em] text-[#2DD4BF]">
              Enlace directo (.apk de EAS/GitHub o exp:// de Expo Go)
            </label>
            <input
              id="input-qr-custom"
              v-model="urlPersonalizada"
              type="url"
              :aria-invalid="customInvalida"
              placeholder="https://github.com/yormancardona10-bot/prototipo-app/releases/download/..."
              class="input-tactico font-mono text-xs"
            />
            <p v-if="customInvalida" class="flex items-center gap-1.5 text-[11px] text-[#F59E0B]">
              <AlertCircle aria-hidden class="size-3.5 shrink-0" />
              Ingresa un enlace válido que inicie por https://, http:// o exp://
            </p>
          </div>

          <div class="grid grid-cols-1 items-center gap-4 rounded-xl border border-[#22C55E]/30 bg-[#040A06] p-4 sm:grid-cols-12">
            <div class="flex flex-col items-center justify-center sm:col-span-5">
              <div class="rounded-xl border-2 border-[#2DD4BF]/60 bg-white p-2 shadow-[0_0_24px_rgba(45,212,191,0.22)]">
                <img
                  v-if="qrSrcActiva"
                  :src="qrSrcActiva"
                  :alt="usaQrOficial ? 'Código QR oficial SISGESST Móvil' : `Código QR para ${urlActiva}`"
                  width="184"
                  height="184"
                  class="block h-[184px] w-[184px] object-contain [image-rendering:pixelated]"
                />
                <div
                  v-else
                  class="flex h-[184px] w-[184px] flex-col items-center justify-center gap-2 text-center text-[#040906]"
                >
                  <QrCode aria-hidden class="size-12" />
                  <span class="font-mono text-[10px] font-semibold">
                    {{ errorQr ? 'QR no disponible' : 'Generando QR local...' }}
                  </span>
                </div>
              </div>
              <span class="mt-2 font-mono text-[10px] text-[#2DD4BF]">
                {{ usaQrOficial ? 'QR oficial SISGESST' : 'Generado 100 % offline' }}
              </span>
            </div>

            <div class="space-y-3 sm:col-span-7">
              <div class="flex flex-wrap items-center gap-1.5">
                <Insignia tono="acento">{{ CONFIG_APP_MOVIL.version }}</Insignia>
                <Insignia tono="seguro">{{ CONFIG_APP_MOVIL.androidMinimo }}</Insignia>
              </div>
              <p class="font-mono text-[11px] text-[#9FB3C8]">
                Paquete: <strong class="text-white">{{ CONFIG_APP_MOVIL.paqueteAndroid }}</strong>
              </p>
              <ul class="space-y-1 text-xs text-[#CBD5E1]">
                <li v-for="modulo in CONFIG_APP_MOVIL.modulos" :key="modulo" class="flex items-center gap-1.5">
                  <ShieldCheck aria-hidden class="size-3.5 shrink-0 text-[#22C55E]" />
                  <span>{{ modulo }}</span>
                </li>
              </ul>
            </div>
          </div>

          <div class="rounded-lg border border-[#22C55E]/25 bg-[#0A1810]/70 p-3">
            <p class="font-mono text-[10px] uppercase tracking-[0.14em] text-[#9FB3C8]">URL codificada en el QR</p>
            <div class="mt-1.5 flex items-center gap-2">
              <code class="min-w-0 flex-1 truncate font-mono text-[11px] text-[#A3E635]">{{ urlActiva }}</code>
              <button
                type="button"
                class="boton-base boton-brillo boton-secundario shrink-0 px-2.5 py-1 text-[11px]"
                aria-label="Copiar enlace del QR"
                @click="copiarEnlace"
              >
                <Check v-if="copiado" aria-hidden class="size-3.5 text-[#22C55E]" />
                <Copy v-else aria-hidden class="size-3.5" />
                {{ copiado ? 'Copiado' : 'Copiar' }}
              </button>
            </div>
          </div>

          <p class="text-[11px] leading-relaxed text-[#9FB3C8]">
            Nota: la app móvil (<code class="font-mono text-[#E2E8F0]">prototipo-app</code>) es un proyecto separado en
            Expo / React Native. Cuando compiles el <code class="font-mono text-[#E2E8F0]">.apk</code> con
            <code class="font-mono text-[#A3E635]">eas build -p android --profile preview</code> y lo publiques en Releases,
            este mismo QR llevará directo a la descarga.
          </p>

          <div class="flex flex-wrap items-center justify-end gap-2 pt-1">
            <button
              type="button"
              :disabled="!qrSrcActiva"
              class="boton-base boton-brillo boton-secundario px-3.5 py-2 text-xs font-semibold"
              @click="descargarQrPng"
            >
              <ImageDown aria-hidden class="size-3.5" />
              Descargar PNG
            </button>
            <a
              :href="urlActiva"
              target="_blank"
              rel="noopener noreferrer"
              class="boton-base boton-brillo boton-primario px-4 py-2 text-xs font-semibold"
            >
              <Download v-if="modo !== 'repo'" aria-hidden class="size-3.5" />
              <ExternalLink v-else aria-hidden class="size-3.5" />
              {{ modo === 'repo' ? 'Abrir repositorio móvil' : 'Ir a descarga / enlace' }}
            </a>
          </div>
        </div>
      </DialogContent>
    </DialogPortal>
  </DialogRoot>
</template>
