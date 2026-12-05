<script setup lang="ts">
import { computed, ref } from 'vue'
import { useSisgesstStore } from '@/stores/useSisgesstStore'
import { calcularPuntajePhva, clasificarSemaforo } from '@/lib/calculos'
import { contarRiesgosPorNivel, peligrosDeEmpresa } from '@/lib/consultas'
import { formatearEntero, formatearPorcentaje } from '@/lib/formato'
import { reproducirRespuestaVoz } from '@/lib/sonidoTactico'
import { useNavegacionConTransicion } from '@/composables/useNavegacionConTransicion'
import HyperText from '@/components/ui/HyperText.vue'
import TactileWaterButton from '@/components/ui/TactileWaterButton.vue'
import { ArrowRight, Check, Cpu, ShieldAlert, ShieldCheck } from '@lucide/vue'

type ModoMonitor = 'phva' | 'riesgos' | 'motor'

const store = useSisgesstStore()
const navegar = useNavegacionConTransicion()

const modoActivo = ref<ModoMonitor>('phva')
const estandarHover = ref<{ codigo: string; titulo: string; estado: string } | null>(null)
const verificacionesActivas = ref({
  ponderacion: true,
  gtc45: true,
  offline: true,
})

const datos = computed(() => {
  const actual = store.estado
  const empresaId = actual.empresaActivaId
  const phva = calcularPuntajePhva(actual.evaluaciones, actual.estandares, empresaId)
  const semaforo = clasificarSemaforo(phva.puntaje)
  const peligros = peligrosDeEmpresa(actual, empresaId)
  const riesgos = contarRiesgosPorNivel(peligros)

  const evalPorEstandar = new Map(
    actual.evaluaciones
      .filter((e) => e.empresaId === empresaId)
      .map((e) => [e.estandarId, e.estado]),
  )

  const bloquesEstandares = actual.estandares.slice(0, 21).map((est) => {
    const estado = evalPorEstandar.get(est.id) ?? 'no_aplica'
    return {
      id: est.id,
      codigo: est.codigo,
      titulo: est.nombre,
      estado,
    }
  })

  return { phva, semaforo, riesgos, totalPeligros: peligros.length, bloquesEstandares }
})

const lecturaLcd = computed(() => {
  if (modoActivo.value === 'phva') {
    return {
      etiqueta: 'F1 · RES. 0312',
      cifra: datos.value.phva.puntaje === null ? 'N/E' : formatearPorcentaje(datos.value.phva.puntaje),
      sub: `${datos.value.phva.cumple}/${datos.value.phva.evaluados} ESTÁNDARES`,
      estado: datos.value.semaforo.etiqueta.toUpperCase(),
      corazones: datos.value.phva.puntaje !== null && datos.value.phva.puntaje >= 85 ? 3 : 2,
    }
  }
  if (modoActivo.value === 'riesgos') {
    return {
      etiqueta: 'F2 · MATRIZ GTC-45',
      cifra: `NV.I: ${formatearEntero(datos.value.riesgos.I)}`,
      sub: `${formatearEntero(datos.value.totalPeligros)} PELIGROS EN PLANTA`,
      estado: datos.value.riesgos.I > 0 ? 'VIGILANCIA CRÍTICA' : 'BAJO CONTROL',
      corazones: datos.value.riesgos.I > 0 ? 1 : 3,
    }
  }
  return {
    etiqueta: 'F3 · MOTOR LOCAL',
    cifra: '0 ms',
    sub: '100 % LOCALSTORAGE',
    estado: 'SIN RED EXTERNA',
    corazones: 3,
  }
})

const resumenPanel = computed(() => {
  if (modoActivo.value === 'phva') {
    return {
      titulo: 'Cumplimiento Normativo Res. 0312',
      descripcion: 'Ponderación automática PHVA (25 / 60 / 5 / 10) sincronizada con autoevaluación y evidencias.',
      ruta: '/app/autoevaluacion',
      cta: 'Abrir Autoevaluación',
      insignia: datos.value.semaforo.etiqueta,
      colorTexto: 'text-[#A3E635]',
    }
  }
  if (modoActivo.value === 'riesgos') {
    return {
      titulo: 'Vigilancia Activa de Peligros GTC-45',
      descripcion: 'Detección inmediata de nivel de riesgo I–IV según probabilidad NP × consecuencia NC.',
      ruta: '/app/gtc45',
      cta: 'Abrir Matriz GTC-45',
      insignia: `${datos.value.riesgos.I} críticos`,
      colorTexto: 'text-[#F59E0B]',
    }
  }
  return {
    titulo: 'Motor Táctico 100 % Offline',
    descripcion: 'Cero latencia de red, respaldo instantáneo en LocalStorage y simulador 3D procedural.',
    ruta: '/app',
    cta: 'Entrar al Centro de Mando',
    insignia: 'Cero HTTP',
    colorTexto: 'text-[#2DD4BF]',
  }
})

function seleccionarModo(modo: ModoMonitor): void {
  modoActivo.value = modo
  reproducirRespuestaVoz('inicio')
}

function alternarVerificacion(clave: keyof typeof verificacionesActivas.value): void {
  verificacionesActivas.value[clave] = !verificacionesActivas.value[clave]
  reproducirRespuestaVoz('exito')
}

function claseBloqueEstandar(estado: string): string {
  if (estado === 'cumple') return 'bg-[#22C55E] shadow-[0_0_8px_rgba(34,197,94,0.4)]'
  if (estado === 'no_cumple') return 'bg-[#EF4444] shadow-[0_0_8px_rgba(239,68,68,0.4)]'
  return 'bg-[#2DD4BF]/55'
}

function etiquetaEstadoEstandar(estado: string): string {
  if (estado === 'cumple') return 'Cumple'
  if (estado === 'no_cumple') return 'No cumple'
  return 'No aplica'
}
</script>

<template>
  <section
    id="monitor-sst"
    aria-label="Monitor hardware Guardián SST"
    class="pointer-events-auto scroll-mt-20 space-y-7 py-4"
  >
    <div class="flex flex-col justify-between gap-4 drop-shadow-[0_2px_12px_rgba(0,0,0,0.95)] sm:flex-row sm:items-end">
      <div>
        <div class="inline-flex items-center gap-2.5">
          <span class="h-px w-6 bg-gradient-to-r from-[#A3E635] to-transparent" aria-hidden="true" />
          <HyperText
            text="Telemetría Hardware · Estilo Táctico"
            :duration="700"
            :uppercase="false"
            class-name="font-mono text-[11px] font-medium uppercase tracking-[0.2em] text-[#A3E635]"
          />
        </div>
        <h2 class="mt-2 text-2xl font-extrabold tracking-[-0.028em] text-[#F4FFF8] sm:text-[2.15rem]">
          <HyperText
            text="Guardián"
            :duration="750"
            :uppercase="false"
            wrapper-class="mr-[0.24em]"
            class-name="font-sans font-extrabold tracking-[-0.028em] text-[#F4FFF8]"
          />
          <HyperText
            text="SST en Vivo"
            :duration="850"
            :uppercase="false"
            class-name="font-sans font-extrabold tracking-[-0.028em] text-[#2DD4BF] drop-shadow-[0_0_20px_rgba(45,212,191,0.28)]"
          />
        </h2>
        <p class="mt-1.5 max-w-xl text-[15px] text-[#A8BED3]">
          Dispositivo portátil de vigilancia operativa conectado directamente al estado real de cumplimiento y riesgos.
        </p>
      </div>
    </div>

    <div class="grid items-stretch gap-6 lg:grid-cols-12">
      <!-- Unidad Hardware Táctil (estilo Uptime Pet adaptado a SISGESST) -->
      <div class="lg:col-span-5">
        <div
          class="relative flex h-full flex-col justify-between rounded-[26px] border border-white/15 bg-gradient-to-b from-[#0E1A14] via-[#08110C] to-[#050B08] p-5 shadow-[0_28px_60px_-20px_rgba(0,0,0,0.92),inset_0_1px_0_rgba(255,255,255,0.14)]"
        >
          <!-- Detalle superior de carcasa -->
          <div class="mb-3 flex items-center justify-between px-1">
            <span class="flex items-center gap-1.5 font-mono text-[10px] tracking-[0.18em] text-[#7DA08C]">
              <Cpu class="h-3.5 w-3.5 text-[#A3E635]" aria-hidden="true" />
              GUARDIÁN·01
            </span>
            <span class="font-mono text-[10px] tracking-widest text-[#2DD4BF]">SISGESST HUD</span>
          </div>

          <!-- Pantalla LCD fósforo empotrada -->
          <div
            class="relative overflow-hidden rounded-2xl border-2 border-[#1B3929] bg-[#081910] p-4 shadow-[inset_0_4px_18px_rgba(0,0,0,0.88)]"
          >
            <div
              class="pointer-events-none absolute inset-0 opacity-20"
              style="background-image: linear-gradient(to right, rgba(163, 230, 53, 0.14) 1px, transparent 1px), linear-gradient(to bottom, rgba(163, 230, 53, 0.14) 1px, transparent 1px); background-size: 12px 12px;"
              aria-hidden="true"
            />

            <div class="relative z-10 flex items-center justify-between border-b border-[#22C55E]/25 pb-2">
              <div class="flex items-center gap-1" aria-label="Nivel de salud operativa">
                <svg
                  v-for="n in 3"
                  :key="`vida-${n}`"
                  viewBox="0 0 12 12"
                  class="h-3.5 w-3.5"
                  aria-hidden="true"
                >
                  <path
                    d="M6 1.2L2 3v3c0 2.7 1.7 4.7 4 5.4 2.3-.7 4-2.7 4-5.4V3L6 1.2z"
                    :fill="n <= lecturaLcd.corazones ? '#A3E635' : '#193524'"
                  />
                </svg>
              </div>
              <span class="font-mono text-[10px] font-semibold tracking-wider text-[#2DD4BF]">
                {{ lecturaLcd.etiqueta }}
              </span>
            </div>

            <!-- Mascota Pixel Guardián SST con casco industrial -->
            <div class="relative z-10 my-4 flex flex-col items-center justify-center">
              <svg
                viewBox="0 0 64 48"
                class="h-24 w-32 drop-shadow-[0_0_12px_rgba(163,230,53,0.28)]"
                role="img"
                aria-label="Mascota digital Guardián SST con casco de seguridad"
              >
                <!-- Suelo pixel -->
                <rect x="8" y="42" width="48" height="2" fill="#1C3D2A" />
                <!-- Casco de seguridad industrial -->
                <rect x="20" y="6" width="24" height="4" fill="#A3E635" />
                <rect x="18" y="10" width="28" height="6" fill="#22C55E" />
                <rect x="14" y="15" width="36" height="3" fill="#A3E635" />
                <!-- Visor / rostro pixel -->
                <rect x="20" y="18" width="24" height="14" fill="#0F2A1C" stroke="#2DD4BF" stroke-width="1.5" />
                <!-- Ojos expresivos -->
                <rect v-if="modoActivo === 'riesgos'" x="24" y="22" width="4" height="2" fill="#F59E0B" />
                <rect v-else x="24" y="21" width="4" height="4" fill="#A3E635" />
                <rect v-if="modoActivo === 'riesgos'" x="36" y="22" width="4" height="2" fill="#F59E0B" />
                <rect v-else x="36" y="21" width="4" height="4" fill="#A3E635" />
                <!-- Sonrisa / barra vocal -->
                <rect x="28" y="28" width="8" height="2" :fill="modoActivo === 'riesgos' ? '#F59E0B' : '#2DD4BF'" />
                <!-- Peto / Chaleco reflectivo -->
                <rect x="21" y="33" width="22" height="8" fill="#14532D" />
                <rect x="24" y="34" width="3" height="6" fill="#A3E635" />
                <rect x="37" y="34" width="3" height="6" fill="#A3E635" />
                <!-- Emblema lateral según modo -->
                <rect x="49" y="18" width="8" height="8" rx="1.5" fill="#0D261B" stroke="#2DD4BF" stroke-width="1" />
                <path
                  v-if="modoActivo === 'phva'"
                  d="M51 22l1.6 1.6 3-3"
                  fill="none"
                  stroke="#A3E635"
                  stroke-width="1.5"
                  stroke-linecap="round"
                />
                <path
                  v-else-if="modoActivo === 'riesgos'"
                  d="M53 20v3m0 2h.01"
                  fill="none"
                  stroke="#F59E0B"
                  stroke-width="1.6"
                  stroke-linecap="round"
                />
                <path
                  v-else
                  d="M53.5 19.5l-2 3h2.2l-.7 2.5 2-3h-2.2z"
                  fill="#2DD4BF"
                />
              </svg>

              <p class="mt-1 font-mono text-[10px] uppercase tracking-[0.16em] text-[#86EFAC]">
                {{ lecturaLcd.estado }}
              </p>
            </div>

            <div class="relative z-10 flex items-baseline justify-between border-t border-[#22C55E]/25 pt-2.5">
              <span class="tabular font-mono text-2xl font-extrabold tracking-tight text-[#A3E635]">
                {{ lecturaLcd.cifra }}
              </span>
              <span class="font-mono text-[10px] tracking-wider text-[#9FB3C8]">
                {{ lecturaLcd.sub }}
              </span>
            </div>
          </div>

          <!-- 3 Botones físicos táctiles tipo consola -->
          <div class="mt-4 grid grid-cols-3 gap-2.5">
            <button
              type="button"
              :aria-pressed="modoActivo === 'phva'"
              class="flex flex-col items-center gap-1 rounded-xl border px-2 py-2.5 font-mono text-[11px] font-bold transition-all duration-150 active:translate-y-0.5"
              :class="
                modoActivo === 'phva'
                  ? 'border-[#A3E635] bg-[#163622] text-[#A3E635] shadow-[0_0_16px_rgba(163,230,53,0.28),inset_0_1px_0_rgba(255,255,255,0.2)]'
                  : 'border-white/12 bg-[#0D1A13] text-[#9FB3C8] hover:border-[#A3E635]/45 hover:text-white'
              "
              @click="seleccionarModo('phva')"
            >
              <span>01 PHVA</span>
            </button>
            <button
              type="button"
              :aria-pressed="modoActivo === 'riesgos'"
              class="flex flex-col items-center gap-1 rounded-xl border px-2 py-2.5 font-mono text-[11px] font-bold transition-all duration-150 active:translate-y-0.5"
              :class="
                modoActivo === 'riesgos'
                  ? 'border-[#F59E0B] bg-[#2B1F09] text-[#F59E0B] shadow-[0_0_16px_rgba(245,158,11,0.28),inset_0_1px_0_rgba(255,255,255,0.2)]'
                  : 'border-white/12 bg-[#0D1A13] text-[#9FB3C8] hover:border-[#F59E0B]/45 hover:text-white'
              "
              @click="seleccionarModo('riesgos')"
            >
              <span>02 RIESGOS</span>
            </button>
            <button
              type="button"
              :aria-pressed="modoActivo === 'motor'"
              class="flex flex-col items-center gap-1 rounded-xl border px-2 py-2.5 font-mono text-[11px] font-bold transition-all duration-150 active:translate-y-0.5"
              :class="
                modoActivo === 'motor'
                  ? 'border-[#2DD4BF] bg-[#0B2A27] text-[#2DD4BF] shadow-[0_0_16px_rgba(45,212,191,0.28),inset_0_1px_0_rgba(255,255,255,0.2)]'
                  : 'border-white/12 bg-[#0D1A13] text-[#9FB3C8] hover:border-[#2DD4BF]/45 hover:text-white'
              "
              @click="seleccionarModo('motor')"
            >
              <span>03 OFFLINE</span>
            </button>
          </div>
        </div>
      </div>

      <!-- Consola derecha de telemetría normativa (Uptime strip + interruptores Hovira) -->
      <div class="lg:col-span-7">
        <div
          class="flex h-full flex-col justify-between gap-5 rounded-2xl border border-white/12 bg-emerald-950/20 p-5 backdrop-blur-md sm:p-6"
        >
          <div class="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p class="font-mono text-[10px] uppercase tracking-[0.18em] text-[#2DD4BF]">
                Consola de diagnóstico en vivo
              </p>
              <h3 class="mt-1 text-xl font-bold tracking-tight text-[#F4FFF8]">
                {{ resumenPanel.titulo }}
              </h3>
              <p class="mt-1 text-xs leading-relaxed text-[#A8BED3]">
                {{ resumenPanel.descripcion }}
              </p>
            </div>
            <span
              class="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-white/14 bg-[#07150E]/85 px-2.5 py-1 font-mono text-[11px] font-semibold"
              :class="resumenPanel.colorTexto"
            >
              <ShieldAlert v-if="modoActivo === 'riesgos' && datos.riesgos.I > 0" class="h-3.5 w-3.5" aria-hidden="true" />
              <ShieldCheck v-else class="h-3.5 w-3.5" aria-hidden="true" />
              {{ resumenPanel.insignia }}
            </span>
          </div>

          <!-- Tira segmentada de 21 estándares Res. 0312 -->
          <div class="rounded-xl border border-white/10 bg-[#050E09]/75 p-3.5">
            <div class="mb-2 flex flex-wrap items-center justify-between gap-2 text-[11px]">
              <span class="font-mono uppercase tracking-[0.14em] text-[#9FB3C8]">
                Mapa de los 21 estándares Res. 0312
              </span>
              <span class="font-mono text-[#A3E635]">
                <template v-if="estandarHover">
                  {{ estandarHover.codigo }} · {{ estandarHover.titulo }} ({{ etiquetaEstadoEstandar(estandarHover.estado) }})
                </template>
                <template v-else>
                  {{ datos.phva.cumple }} cumplidos · {{ datos.phva.evaluados }} evaluados
                </template>
              </span>
            </div>
            <div class="grid grid-cols-7 gap-1 sm:[grid-template-columns:repeat(21,minmax(0,1fr))]" role="list" aria-label="Estado individual de los 21 estándares">
              <button
                v-for="est in datos.bloquesEstandares"
                :key="est.id"
                type="button"
                role="listitem"
                :aria-label="`${est.codigo} ${est.titulo}: ${etiquetaEstadoEstandar(est.estado)}`"
                class="h-7 w-full rounded-[4px] transition-transform duration-150 hover:scale-y-115 focus-visible:scale-y-115"
                :class="claseBloqueEstandar(est.estado)"
                @pointerenter="estandarHover = est"
                @focus="estandarHover = est"
                @pointerleave="estandarHover = null"
              />
            </div>
          </div>

          <!-- Interruptores de verificación Hovira Glass -->
          <div class="grid gap-2.5 sm:grid-cols-3">
            <button
              type="button"
              :aria-pressed="verificacionesActivas.ponderacion"
              class="flex items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-left text-xs transition-colors"
              :class="
                verificacionesActivas.ponderacion
                  ? 'border-[#22C55E]/45 bg-[#0C2115]/70 text-[#F4FFF8]'
                  : 'border-white/10 bg-white/[0.02] text-[#8EA7BC]'
              "
              @click="alternarVerificacion('ponderacion')"
            >
              <span>Pesos PHVA 25/60/5/10</span>
              <span
                class="flex h-5 w-5 shrink-0 items-center justify-center rounded-md border"
                :class="verificacionesActivas.ponderacion ? 'border-[#A3E635] bg-[#A3E635] text-[#040906]' : 'border-white/20'"
              >
                <Check v-if="verificacionesActivas.ponderacion" class="h-3 w-3" aria-hidden="true" />
              </span>
            </button>

            <button
              type="button"
              :aria-pressed="verificacionesActivas.gtc45"
              class="flex items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-left text-xs transition-colors"
              :class="
                verificacionesActivas.gtc45
                  ? 'border-[#2DD4BF]/45 bg-[#081F1D]/70 text-[#F4FFF8]'
                  : 'border-white/10 bg-white/[0.02] text-[#8EA7BC]'
              "
              @click="alternarVerificacion('gtc45')"
            >
              <span>Fórmula NP × NC en vivo</span>
              <span
                class="flex h-5 w-5 shrink-0 items-center justify-center rounded-md border"
                :class="verificacionesActivas.gtc45 ? 'border-[#2DD4BF] bg-[#2DD4BF] text-[#040906]' : 'border-white/20'"
              >
                <Check v-if="verificacionesActivas.gtc45" class="h-3 w-3" aria-hidden="true" />
              </span>
            </button>

            <button
              type="button"
              :aria-pressed="verificacionesActivas.offline"
              class="flex items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-left text-xs transition-colors"
              :class="
                verificacionesActivas.offline
                  ? 'border-[#A3E635]/45 bg-[#0D2113]/70 text-[#F4FFF8]'
                  : 'border-white/10 bg-white/[0.02] text-[#8EA7BC]'
              "
              @click="alternarVerificacion('offline')"
            >
              <span>Motor 100 % LocalStorage</span>
              <span
                class="flex h-5 w-5 shrink-0 items-center justify-center rounded-md border"
                :class="verificacionesActivas.offline ? 'border-[#A3E635] bg-[#A3E635] text-[#040906]' : 'border-white/20'"
              >
                <Check v-if="verificacionesActivas.offline" class="h-3 w-3" aria-hidden="true" />
              </span>
            </button>
          </div>

          <div class="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-3">
            <p class="font-mono text-[11px] text-[#8EA7BC]">
              Estado actual en tiempo real · empresa activa
            </p>
            <TactileWaterButton
              :tono="modoActivo === 'motor' ? 'cian' : 'esmeralda'"
              class="px-5 py-2.5 text-xs"
              @click="navegar(resumenPanel.ruta)"
            >
              {{ resumenPanel.cta }}
              <ArrowRight class="h-3.5 w-3.5" aria-hidden="true" />
            </TactileWaterButton>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>
