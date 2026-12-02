<script setup lang="ts">
import { computed } from 'vue'
import { AudioLines, LoaderCircle, Mic, MicOff, X } from '@lucide/vue'
import { useSisgesstStore } from '@/stores/useSisgesstStore'
import { useNavegacionConTransicion } from '@/composables/useNavegacionConTransicion'
import { useVozTacticaSST, type ComandoVozSST, type ResultadoComandoVoz } from '@/composables/useVozTacticaSST'
import { ROLES } from '@/lib/normativa'
import Boton from '@/components/ui/Boton.vue'

const store = useSisgesstStore()
const navegar = useNavegacionConTransicion()

function ejecutarComando(comando: ComandoVozSST): ResultadoComandoVoz {
  const ejecucion = Date.now()
  if (comando === 'modo-termico' || comando === 'modo-normal') {
    const activo = comando === 'modo-termico'
    void navegar(`/app/gemelo?termico=${activo ? '1' : '0'}&ejecucion=${ejecucion}`)
    return {
      ejecutado: true,
      mensaje: activo ? 'Modo Térmico activado en el Gemelo Digital.' : 'Modo normal restaurado en el Gemelo Digital.',
    }
  }
  if (comando === 'activar-tour') {
    void navegar(`/app/gemelo?tour=1&ejecucion=${ejecucion}`)
    return { ejecutado: true, mensaje: 'Abriendo el Gemelo Digital para iniciar el Tour ARL.' }
  }
  if (comando === 'filtrar-critico') {
    if (!store.permisos.secciones.includes('gtc45')) {
      const nombreRol = ROLES.find((item) => item.id === store.estado.rol)?.nombre ?? 'este rol'
      return {
        ejecutado: false,
        mensaje: `${nombreRol} no tiene acceso al laboratorio GTC-45. Cambia de rol para usar este filtro.`,
      }
    }
    void navegar('/app/gtc45?nivel=I')
    return { ejecutado: true, mensaje: 'Filtro Nivel I aplicado a los peligros registrados en GTC-45.' }
  }
  void navegar('/app/autoevaluacion')
  return { ejecutado: true, mensaje: 'Abriendo la autoevaluación de la Resolución 0312 de 2019.' }
}

const voz = useVozTacticaSST({ onComando: ejecutarComando })
const ocupado = computed(() => voz.escuchando.value || voz.procesando.value)
</script>

<template>
  <div class="flex items-center">
    <Boton
      :variante="voz.escuchando.value ? 'primario' : 'fantasma'"
      tamano="icono"
      :aria-pressed="voz.escuchando.value"
      :aria-label="voz.escuchando.value ? 'Detener escucha de comandos locales' : 'Activar comandos de voz locales'"
      title="Voz local es-CO: Modo Térmico, Activar Tour, Filtrar Riesgo Crítico o Ver Resolución 0312"
      class="relative border border-xbox-borde bg-[#0F1E14]/70 text-tenue hover:text-texto"
      @click="voz.alternar"
    >
      <LoaderCircle v-if="voz.procesando.value" aria-hidden class="size-4 animate-spin" />
      <AudioLines v-else-if="voz.escuchando.value" aria-hidden class="size-4" />
      <Mic v-else-if="voz.soportado.value" aria-hidden class="size-4 text-riesgo-acento" />
      <MicOff v-else aria-hidden class="size-4" />
      <span
        v-if="voz.escuchando.value"
        aria-hidden
        class="absolute -right-0.5 -top-0.5 size-2 animate-ping rounded-full bg-riesgo-acento"
      />
    </Boton>

    <div
      v-if="voz.mensaje.value || voz.error.value"
      class="fixed bottom-4 right-4 z-[70] flex w-[min(24rem,calc(100vw-2rem))] items-start gap-2 rounded-[12px] border border-riesgo-acento/45 bg-[#09150E]/92 p-3 shadow-[0_18px_60px_-20px_rgba(45,212,191,0.45)] no-imprimir"
    >
      <span
        class="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full"
        :class="ocupado ? 'bg-riesgo-acento text-[#04241f]' : 'bg-riesgo-acento/10 text-riesgo-acento'"
      >
        <AudioLines v-if="ocupado" aria-hidden class="size-3.5" />
        <Mic v-else aria-hidden class="size-3.5" />
      </span>
      <div role="status" aria-live="polite" class="min-w-0 flex-1">
        <p class="text-[10px] font-semibold uppercase tracking-[0.12em] text-riesgo-acento">Asistente táctico local</p>
        <p v-if="voz.transcripcion.value" class="mt-1 text-xs font-semibold text-texto">«{{ voz.transcripcion.value }}»</p>
        <p class="mt-1 text-[11px] leading-relaxed text-tenue">{{ voz.error.value || voz.mensaje.value }}</p>
      </div>
      <button
        type="button"
        class="-mr-1 -mt-1 rounded p-1 text-apagado transition-colors hover:text-texto"
        aria-label="Cerrar mensaje del asistente de voz"
        @click="voz.limpiar"
      >
        <X aria-hidden class="size-3.5" />
      </button>
    </div>
  </div>
</template>
