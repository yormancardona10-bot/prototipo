<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import {
  Box,
  Flame,
  MapPin,
  Plus,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Trash2,
} from '@lucide/vue'
import { TabsRoot as Tabs, TabsList, TabsTrigger, TabsContent } from 'reka-ui'
import { useSisgesstStore } from '@/stores/useSisgesstStore'
import EncabezadoPagina from '@/components/ui/EncabezadoPagina.vue'
import Tarjeta from '@/components/ui/Tarjeta.vue'
import EncabezadoTarjeta from '@/components/ui/EncabezadoTarjeta.vue'
import Insignia from '@/components/ui/Insignia.vue'
import Boton from '@/components/ui/Boton.vue'
import Aviso from '@/components/ui/Aviso.vue'
import FichaNormativa from '@/components/ui/FichaNormativa.vue'
import DigitalTwinPlant3D from '@/components/DigitalTwinPlant3D.vue'
import HudTresD from '@/components/HudTresD.vue'
import type { EstadoZona3D } from '@/components/digitalTwinTypes'
import { useTourAuditoria } from '@/composables/useTourAuditoria'
import { JERARQUIA_CONTROLES, MESES, NIVELES_RIESGO, NOMBRE_CATEGORIA_PELIGRO } from '@/lib/normativa'
import type { NivelRiesgoId } from '@/lib/normativa'
import { calcularPuntajePhva, clasificarSemaforo } from '@/lib/calculos'
import { peligrosDeEmpresa, registrosDeEmpresa, valorarPeligros } from '@/lib/consultas'
import type { PeligroValorado } from '@/lib/consultas'
import { formatearEntero, formatearPorcentaje } from '@/lib/formato'
import type { PinInspeccion3D, SeveridadPin, TipoControl, ZonaPlantaId } from '@/data/types'
import type { Tono } from '@/lib/tonos'

const DEFINICION_ZONAS: Record<
  ZonaPlantaId,
  { nombre: string; subtitulo: string; posicionDefecto: [number, number, number] }
> = {
  corte: {
    nombre: 'Corte y Confección',
    subtitulo: 'Cizallas, prensas y estaciones de corte industrial',
    posicionDefecto: [-5, 0.9, -0.6],
  },
  subestacion: {
    nombre: 'Subestación Eléctrica',
    subtitulo: 'Transformador principal y tableros de media tensión',
    posicionDefecto: [0, 1.0, -2.2],
  },
  bodega: {
    nombre: 'Bodega Logística',
    subtitulo: 'Estantería multinivel y despacho de materiales',
    posicionDefecto: [5, 0.9, -0.2],
  },
}

const TONO_NIVEL: Record<NivelRiesgoId, Tono> = { I: 'critico', II: 'aviso', III: 'info', IV: 'seguro' }

const CONTROLES_WHAT_IF: ReadonlyArray<{ tipo: TipoControl; etiqueta: string; gananciaPhva: number }> = [
  { tipo: 'eliminacion', etiqueta: 'Eliminación', gananciaPhva: 4.5 },
  { tipo: 'ingenieria', etiqueta: 'Control de ingeniería', gananciaPhva: 3.2 },
  { tipo: 'epp', etiqueta: 'EPP certificado', gananciaPhva: 1.5 },
]

const store = useSisgesstStore()
const ruta = useRoute()
const estado = computed(() => store.estado)
const empresa = computed(() => store.empresa)

const zonaActiva = ref<ZonaPlantaId | null>('corte')
const modoTermico = ref(false)
const mostrarCapas = ref(true)
const mesIndice = ref(11)
const modoColocarPin = ref(false)
const pinActivoId = ref<string | null>(null)
const posicionPendiente = ref<{ zonaId: ZonaPlantaId; posicion: [number, number, number] } | null>(null)
const tituloPin = ref('')
const observacionPin = ref('')
const severidadPin = ref<SeveridadPin>('alta')

const peligrosValorados = computed(() => {
  const lista = peligrosDeEmpresa(estado.value, estado.value.empresaActivaId)
  return valorarPeligros(estado.value, lista).sort((a, b) => b.nr - a.nr)
})

const peligroPorZona = computed((): Record<ZonaPlantaId, PeligroValorado | null> => {
  const usados = new Set<string>()
  const buscar = (preferidas: string[]): PeligroValorado | null => {
    const coincidencia = peligrosValorados.value.find(
      (item) => !usados.has(item.peligro.id) && preferidas.includes(item.peligro.categoria),
    )
    if (coincidencia) {
      usados.add(coincidencia.peligro.id)
      return coincidencia
    }
    const alternativa = peligrosValorados.value.find((item) => !usados.has(item.peligro.id)) ?? null
    if (alternativa) usados.add(alternativa.peligro.id)
    return alternativa
  }

  return {
    corte: buscar(['mecanico', 'fisico']),
    subestacion: buscar(['electrico', 'quimico']),
    bodega: buscar(['locativo', 'ergonomico']),
  }
})

const zonas3D = computed((): Record<ZonaPlantaId, EstadoZona3D> => {
  const simulaciones = estado.value.simulaciones3d ?? {}
  const construir = (id: ZonaPlantaId): EstadoZona3D => {
    const definicion = DEFINICION_ZONAS[id]
    const valorado = peligroPorZona.value[id]
    const controlSimulado = valorado ? (simulaciones[valorado.peligro.id] ?? null) : null
    return {
      id,
      nombre: definicion.nombre,
      subtitulo: definicion.subtitulo,
      nivelRiesgo: valorado?.nivelId ?? 'IV',
      nr: valorado?.nr ?? 20,
      controlSimulado,
    }
  }
  return {
    corte: construir('corte'),
    subestacion: construir('subestacion'),
    bodega: construir('bodega'),
  }
})

const phvaBase = computed(() =>
  calcularPuntajePhva(estado.value.evaluaciones, estado.value.estandares, estado.value.empresaActivaId),
)

const gananciaTotalPhva = computed(() =>
  (['corte', 'subestacion', 'bodega'] as const).reduce((suma, zonaId) => {
    const simulado = zonas3D.value[zonaId].controlSimulado
    if (!simulado) return suma
    const regla = CONTROLES_WHAT_IF.find((control) => control.tipo === simulado)
    return suma + (regla?.gananciaPhva ?? 2.0)
  }, 0),
)

const puntajeBaseNumero = computed(() => phvaBase.value.puntaje ?? 0)
const puntajeProyectado = computed(() =>
  Math.min(100, Number((puntajeBaseNumero.value + gananciaTotalPhva.value).toFixed(1))),
)
const semaforoBase = computed(() => clasificarSemaforo(phvaBase.value.puntaje))
const semaforoProyectado = computed(() => clasificarSemaforo(puntajeProyectado.value))

const pinesEmpresa = computed(() =>
  (estado.value.pines3d ?? []).filter((pin) => pin.empresaId === estado.value.empresaActivaId),
)

function visitarPinEnTour(pin: PinInspeccion3D): void {
  pinActivoId.value = pin.id
  zonaActiva.value = pin.zonaId
}

const {
  activo: tourActivo,
  indiceActual: tourIndice,
  totalPines: tourTotal,
  pinActual: pinTourActual,
  iniciarTour,
  detenerTour,
} = useTourAuditoria({ pines: pinesEmpresa, onVisitarPin: visitarPinEnTour })

watch(
  () => ruta.query.termico,
  (valor) => {
    if (valor === undefined) return
    modoTermico.value = valor === '1'
  },
  { immediate: true },
)

watch(
  () => ruta.query.tour,
  (valor) => {
    if (valor !== '1' || pinesEmpresa.value.length === 0) return
    iniciarTour()
  },
  { immediate: true },
)

const factorMes = computed(() => {
  const mes = MESES[mesIndice.value]
  const registros = registrosDeEmpresa(estado.value, estado.value.empresaActivaId)
  const registro = mes ? registros.find((item) => item.mes === mes.id) : undefined
  if (!registro) return 1
  const factor = 0.72 + registro.accidentes * 0.28 + Math.min(0.3, registro.diasPerdidos / 100)
  return Number(factor.toFixed(2))
})

const factorMesTexto = computed(() => {
  const mes = MESES[mesIndice.value]
  const registros = registrosDeEmpresa(estado.value, estado.value.empresaActivaId)
  const registro = mes ? registros.find((item) => item.mes === mes.id) : undefined
  if (!registro) return 'Sin registros mensuales'
  return `${registro.accidentes} acc. · ${registro.diasPerdidos} días perdidos`
})

const zonaActual = computed(() => (zonaActiva.value ? zonas3D.value[zonaActiva.value] : null))
const peligroActual = computed(() => (zonaActiva.value ? peligroPorZona.value[zonaActiva.value] : null))
const pinActivo = computed(() => pinesEmpresa.value.find((pin) => pin.id === pinActivoId.value) ?? null)

function manejarColocarPinEnEscena(zonaId: ZonaPlantaId, posicion: [number, number, number]): void {
  posicionPendiente.value = { zonaId, posicion }
  zonaActiva.value = zonaId
  modoColocarPin.value = false
}

function guardarPin(): void {
  if (!tituloPin.value.trim()) return
  const destino = posicionPendiente.value ?? {
    zonaId: zonaActiva.value ?? 'corte',
    posicion: DEFINICION_ZONAS[zonaActiva.value ?? 'corte'].posicionDefecto,
  }
  const nuevoPin: PinInspeccion3D = {
    id: `pin-${Date.now()}`,
    empresaId: estado.value.empresaActivaId,
    zonaId: destino.zonaId,
    titulo: tituloPin.value.trim(),
    observacion: observacionPin.value.trim() || 'Hallazgo registrado desde inspección espacial 3D.',
    severidad: severidadPin.value,
    posicion: destino.posicion,
    autorRol: estado.value.rol,
    fecha: new Date().toISOString().slice(0, 10),
  }
  store.despachar({ tipo: 'agregarPin3d', pin: nuevoPin })
  pinActivoId.value = nuevoPin.id
  posicionPendiente.value = null
  tituloPin.value = ''
  observacionPin.value = ''
}

function alternarModoColocarPin(): void {
  modoColocarPin.value = !modoColocarPin.value
  posicionPendiente.value = null
}

function alternarTermico(): void {
  modoTermico.value = !modoTermico.value
}

function modoNormal(): void {
  modoTermico.value = false
  mostrarCapas.value = false
  detenerTour()
}

function seleccionarZona(zonaId: ZonaPlantaId): void {
  detenerTour()
  zonaActiva.value = zonaId
  pinActivoId.value = null
}

function seleccionarPin(pinId: string): void {
  detenerTour()
  pinActivoId.value = pinId
}

function simularControlEnZona(tipo: TipoControl): void {
  if (!peligroActual.value) return
  const actual = zonaActual.value?.controlSimulado
  store.despachar({
    tipo: 'simularControl3d',
    peligroId: peligroActual.value.peligro.id,
    control: actual === tipo ? null : tipo,
  })
}

function alternarTour(): void {
  if (tourActivo.value) detenerTour()
  else iniciarTour()
}

function enfocarPin(pin: PinInspeccion3D): void {
  pinActivoId.value = pin.id
  zonaActiva.value = pin.zonaId
}

function eliminarPin(pinId: string): void {
  store.despachar({ tipo: 'eliminarPin3d', pinId })
  if (pinActivoId.value === pinId) pinActivoId.value = null
}
</script>

<template>
  <div class="space-y-5">
    <EncabezadoPagina
      contexto="Visualización 3D · Three.js"
      titulo="Gemelo Digital de Planta"
      :descripcion="
        empresa
          ? `Escena 3D procedural offline de ${empresa.nombre} sincronizada en vivo con la matriz GTC-45 y la Resolución 0312.`
          : 'Escena 3D procedural offline.'
      "
    >
      <template #acciones>
        <div class="flex flex-wrap items-center gap-2">
          <Boton
            :variante="modoTermico ? 'primario' : 'secundario'"
            tamano="sm"
            :aria-pressed="modoTermico"
            @click="alternarTermico"
          >
            <Flame aria-hidden class="size-3.5" />
            {{ modoTermico ? 'Modo Térmico activo' : 'Modo Térmico 3D' }}
          </Boton>
          <Boton
            :variante="modoColocarPin ? 'primario' : 'secundario'"
            tamano="sm"
            :aria-pressed="modoColocarPin"
            @click="alternarModoColocarPin"
          >
            <MapPin aria-hidden class="size-3.5" />
            {{ modoColocarPin ? 'Clic en planta para fijar…' : 'Colocar pin 3D' }}
          </Boton>
          <Boton variante="fantasma" tamano="sm" @click="zonaActiva = null">
            <RotateCcw aria-hidden class="size-3.5" />
            Vista general
          </Boton>
        </div>
      </template>
    </EncabezadoPagina>

    <div class="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4 xl:grid-cols-[minmax(0,2.35fr)_minmax(0,1fr)]">
      <div class="min-w-0 space-y-4">
        <Tarjeta elevada>
          <EncabezadoTarjeta
            titulo="Planta Industrial 3D · Sincronización GTC-45"
            descripcion="Rutas de evacuación iluminadas, extintores, camilla, capas espaciales y HUD táctico."
          >
            <template #accion>
              <Insignia :tono="modoTermico ? 'aviso' : 'acento'">
                {{ modoTermico ? 'Termografía industrial' : 'Vista operativa' }}
              </Insignia>
            </template>
          </EncabezadoTarjeta>
          <div class="p-4">
            <DigitalTwinPlant3D
              :zonas="zonas3D"
              :zona-activa="zonaActiva"
              :modo-termico="modoTermico"
              :mostrar-capas="mostrarCapas"
              :factor-mes="factorMes"
              :modo-colocar-pin="modoColocarPin"
              :pines="pinesEmpresa"
              :pin-activo-id="pinActivoId"
              :pin-enfoque="pinTourActual"
              :on-seleccionar-zona="seleccionarZona"
              :on-colocar-pin="manejarColocarPinEnEscena"
              :on-seleccionar-pin="seleccionarPin"
            >
              <HudTresD
                :modo-termico="modoTermico"
                :mostrar-capas="mostrarCapas"
                :tour-activo="tourActivo"
                :tour-indice="tourIndice"
                :tour-total="tourTotal"
                :pin-tour-actual="pinTourActual"
                :control-simulado="zonaActual?.controlSimulado ?? null"
                :zona-nombre="zonaActual?.nombre ?? 'Zona'"
                :mes-indice="mesIndice"
                :factor-mes-texto="factorMesTexto"
                @modo-normal="modoNormal"
                @alternar-termico="alternarTermico"
                @alternar-capas="mostrarCapas = !mostrarCapas"
                @alternar-tour="alternarTour"
                @simular-control="simularControlEnZona"
                @cambiar-mes="mesIndice = $event"
              />
            </DigitalTwinPlant3D>

            <div class="mt-3 flex flex-wrap gap-2" role="group" aria-label="Enfocar zona en el gemelo 3D">
              <button
                v-for="zonaId in (['corte', 'subestacion', 'bodega'] as const)"
                :key="zonaId"
                type="button"
                :aria-pressed="zonaActiva === zonaId"
                class="inline-flex items-center gap-2 rounded-[8px] border px-3 py-1.5 text-xs font-medium transition-colors"
                :class="
                  zonaActiva === zonaId
                    ? 'border-riesgo-acento/60 bg-riesgo-acento/15 text-texto'
                    : 'border-xbox-borde bg-xbox-abisal-2 text-tenue hover:border-xbox-borde-fuerte hover:text-texto'
                "
                @click="zonaActiva = zonaId"
              >
                <Box aria-hidden class="size-3.5 text-riesgo-acento" />
                <span>{{ zonas3D[zonaId].nombre }}</span>
                <Insignia :tono="TONO_NIVEL[zonas3D[zonaId].controlSimulado ? 'IV' : zonas3D[zonaId].nivelRiesgo]">
                  Nivel {{ zonas3D[zonaId].controlSimulado ? 'IV' : zonas3D[zonaId].nivelRiesgo }}
                </Insignia>
              </button>
            </div>
          </div>
        </Tarjeta>

        <Tarjeta>
          <EncabezadoTarjeta
            titulo="Impacto proyectado en Resolución 0312 (Ciclo PHVA)"
            descripcion="Simula medidas de control en el gemelo 3D para observar el efecto en el cumplimiento global."
          >
            <template #accion>
              <Insignia :tono="gananciaTotalPhva > 0 ? 'seguro' : 'neutro'">
                {{ gananciaTotalPhva > 0 ? `+${gananciaTotalPhva.toFixed(1)} pts` : 'Sin simulación' }}
              </Insignia>
            </template>
          </EncabezadoTarjeta>
          <div class="grid gap-3 p-4 sm:grid-cols-2">
            <div class="rounded-[9px] border border-xbox-borde/40 bg-[#06110B]/35 p-3">
              <p class="text-[10px] font-semibold uppercase tracking-[0.12em] text-apagado">Puntaje base actual</p>
              <p class="tabular mt-1 text-2xl font-bold text-texto">{{ formatearPorcentaje(phvaBase.puntaje) }}</p>
              <p class="mt-0.5 text-xs text-tenue">{{ semaforoBase.etiqueta }}</p>
            </div>
            <div class="rounded-[9px] border border-riesgo-seguro/30 bg-riesgo-seguro/8 p-3">
              <p class="text-[10px] font-semibold uppercase tracking-[0.12em] text-riesgo-seguro">
                Puntaje proyectado What-If
              </p>
              <p class="tabular mt-1 text-2xl font-bold text-riesgo-seguro">
                {{ formatearPorcentaje(puntajeProyectado) }}
              </p>
              <p class="mt-0.5 text-xs text-riesgo-seguro/80">{{ semaforoProyectado.etiqueta }}</p>
            </div>
          </div>
        </Tarjeta>
      </div>

      <div class="min-w-0 space-y-4">
        <Tabs class="w-full" value="riesgo">
          <TabsList class="flex w-full border-b border-xbox-borde gap-0">
            <TabsTrigger
              value="riesgo"
              class="flex-1 py-3 text-xs font-semibold uppercase tracking-[0.1em] text-tenue transition-colors data-[state=active]:border-riesgo-acento data-[state=active]:text-texto data-[state=active]:bg-riesgo-acento/6"
            >
              Riesgo GTC-45
            </TabsTrigger>
            <TabsTrigger
              value="whatif"
              class="flex-1 py-3 text-xs font-semibold uppercase tracking-[0.1em] text-tenue transition-colors data-[state=active]:border-riesgo-acento data-[state=active]:text-texto data-[state=active]:bg-riesgo-acento/6"
            >
              Simulador What-If
            </TabsTrigger>
            <TabsTrigger
              value="pines"
              class="flex-1 py-3 text-xs font-semibold uppercase tracking-[0.1em] text-tenue transition-colors data-[state=active]:border-riesgo-acento data-[state=active]:text-texto data-[state=active]:bg-riesgo-acento/6"
            >
              Pines ARL
            </TabsTrigger>
          </TabsList>

          <TabsContent value="riesgo" class="mt-3 space-y-3 border-t border-xbox-borde pt-3">
            <!-- Tarjeta: Zona actual y detalles del peligro -->
            <Tarjeta elevada>
              <EncabezadoTarjeta
                :titulo="zonaActual ? zonaActual.nombre : 'Selecciona una estación 3D'"
                :descripcion="zonaActual ? zonaActual.subtitulo : 'Haz clic sobre cualquier máquina o zona en el modelo 3D.'"
              >
                <template #accion>
                  <Insignia
                    v-if="zonaActual"
                    :tono="TONO_NIVEL[zonaActual.controlSimulado ? 'IV' : zonaActual.nivelRiesgo]"
                  >
                    {{ zonaActual.controlSimulado ? 'Simulado IV' : `Nivel ${zonaActual.nivelRiesgo}` }}
                  </Insignia>
                </template>
              </EncabezadoTarjeta>

              <div v-if="zonaActual && peligroActual" class="space-y-3 p-4">
                <div class="rounded-[9px] border border-xbox-borde/40 bg-[#06110B]/35 p-3">
                  <div class="flex items-start justify-between gap-2">
                    <p class="text-xs font-semibold text-texto">{{ peligroActual.peligro.descripcion }}</p>
                    <Insignia tono="neutro">{{ NOMBRE_CATEGORIA_PELIGRO[peligroActual.peligro.categoria] }}</Insignia>
                  </div>
                  <p class="mt-1.5 text-[11px] text-tenue">
                    <strong class="text-texto">Fuente:</strong> {{ peligroActual.peligro.fuente }}
                  </p>
                  <p class="mt-1 text-[11px] text-tenue">
                    <strong class="text-texto">Efectos:</strong> {{ peligroActual.peligro.efectos }}
                  </p>
                  <div class="mt-2.5 flex flex-wrap gap-3 border-t border-xbox-borde/70 pt-2 font-mono text-[11px] text-apagado">
                    <span>ND {{ peligroActual.peligro.nd }}</span>
                    <span>NE {{ peligroActual.peligro.ne }}</span>
                    <span>NP {{ peligroActual.np }}</span>
                    <span>NC {{ peligroActual.peligro.nc }}</span>
                    <span class="font-semibold text-texto">NR {{ formatearEntero(peligroActual.nr) }}</span>
                  </div>
                </div>

                <FichaNormativa
                  titulo="Interpretación GTC-45 de la zona"
                  fuente="GTC-45 · Jerarquía de controles"
                >
                  <p class="text-tenue">
                    {{
                      NIVELES_RIESGO.find((nivel) => nivel.id === peligroActual?.nivelId)?.accion ??
                      'Mantener controles existentes y verificación periódica.'
                    }}
                  </p>
                  <p class="mt-1 text-apagado">
                    Controles base: {{ JERARQUIA_CONTROLES.map((control) => control.nombre).join(' → ') }}.
                  </p>
                </FichaNormativa>
              </div>

              <div v-else class="p-4">
                <Aviso tono="info" titulo="Selecciona una estación">
                  Selecciona una estación en la escena 3D o usa los botones de zona.
                </Aviso>
              </div>
            </Tarjeta>
          </TabsContent>

          <TabsContent value="whatif" class="mt-3 space-y-3 border-t border-xbox-borde pt-3">
            <!-- Tarjeta: Simulador What-If -->
            <Tarjeta>
              <EncabezadoTarjeta
                titulo="Simulador What-If (Antes vs. Después)"
                descripcion="Activa una barrera de la jerarquía GTC-45 para levantar la guarda de seguridad 3D y mitigar el riesgo."
              >
                <template #accion>
                  <Insignia :tono="gananciaTotalPhva > 0 ? 'seguro' : 'neutro'">
                    {{ gananciaTotalPhva > 0 ? `+${gananciaTotalPhva.toFixed(1)} pts` : 'Sin simulación' }}
                  </Insignia>
                </template>
              </EncabezadoTarjeta>
              <div class="rounded-[9px] border border-xbox-borde/40 bg-[#06110B]/35 p-4">
                <p class="mt-1 text-[11px] text-tenue">
                  Activa una barrera de la jerarquía GTC-45 para levantar la guarda de seguridad 3D y mitigar el riesgo.
                </p>
                <div class="mt-2.5 flex flex-wrap gap-1.5">
                  <Boton
                    v-for="item in CONTROLES_WHAT_IF"
                    :key="item.tipo"
                    :variante="zonaActual?.controlSimulado === item.tipo ? 'primario' : 'secundario'"
                    tamano="sm"
                    :disabled="!peligroActual"
                    @click="simularControlEnZona(item.tipo)"
                  >
                    <ShieldCheck
                      v-if="zonaActual?.controlSimulado === item.tipo"
                      aria-hidden
                      class="size-3.5"
                    />
                    <ShieldAlert v-else aria-hidden class="size-3.5" />
                    {{ item.etiqueta }}
                  </Boton>
                </div>
                <div v-if="zonaActual?.controlSimulado" class="mt-3 flex items-start justify-between gap-2">
                  <button
                    type="button"
                    class="text-[11px] font-medium text-riesgo-acento hover:underline"
                    @click="
                      peligroActual &&
                        store.despachar({
                          tipo: 'simularControl3d',
                          peligroId: peligroActual.peligro.id,
                          control: null,
                        })
                    "
                  >
                    Revertir simulación
                  </button>
                </div>
              </div>
            </Tarjeta>
          </TabsContent>

          <TabsContent value="pines" class="mt-3 space-y-3 border-t border-xbox-borde pt-3">
            <!-- Tarjeta: Pines 3D -->
            <Tarjeta>
              <EncabezadoTarjeta
                titulo="Inspección espacial · Pines 3D"
                descripcion="Hallazgos anclados en el espacio 3D y persistidos en localStorage."
              >
                <template #accion>
                  <Insignia tono="info">{{ formatearEntero(pinesEmpresa.length) }} pines</Insignia>
                </template>
              </EncabezadoTarjeta>

              <div class="space-y-3 p-4">
                <form class="space-y-2 rounded-[9px] border border-xbox-borde/40 bg-[#06110B]/35 p-3" @submit.prevent="guardarPin">
                  <p class="text-[11px] font-semibold text-texto">
                    <template v-if="posicionPendiente">
                      Nuevo pin en {{ DEFINICION_ZONAS[posicionPendiente.zonaId].nombre }} ({{
                        posicionPendiente.posicion.join(', ')
                      }})
                    </template>
                    <template v-else>Registrar hallazgo en {{ DEFINICION_ZONAS[zonaActiva ?? 'corte'].nombre }}</template>
                  </p>
                  <input
                    v-model="tituloPin"
                    type="text"
                    placeholder="Ej. Falta señalización de salida norte"
                    aria-label="Título del hallazgo 3D"
                    class="input-tactico h-8 text-xs"
                  />
                  <div class="flex gap-2">
                    <select v-model="severidadPin" aria-label="Severidad del hallazgo" class="select-tactico h-8 text-xs">
                      <option value="alta">Severidad alta</option>
                      <option value="media">Severidad media</option>
                      <option value="baja">Severidad baja</option>
                    </select>
                    <input
                      v-model="observacionPin"
                      type="text"
                      placeholder="Observación (opcional)"
                      aria-label="Observación del hallazgo 3D"
                      class="input-tactico h-8 min-w-0 flex-1 text-xs"
                    />
                  </div>
                  <Boton type="submit" variante="primario" tamano="sm" :disabled="!tituloPin.trim()">
                    <Plus aria-hidden class="size-3.5" />
                    Guardar pin en planta 3D
                  </Boton>
                </form>

                <ul class="max-h-52 space-y-1.5 overflow-y-auto pr-1">
                  <li
                    v-for="pin in pinesEmpresa"
                    :key="pin.id"
                    class="flex items-start justify-between gap-2 rounded-[8px] border p-2.5 text-xs transition-colors"
                    :class="
                      pin.id === pinActivo?.id
                        ? 'border-riesgo-acento/60 bg-riesgo-acento/10'
                        : 'border-xbox-borde/40 bg-[#06110B]/35'
                    "
                  >
                    <button type="button" class="min-w-0 flex-1 text-left" @click="enfocarPin(pin)">
                      <div class="flex items-center gap-1.5">
                        <Insignia
                          :tono="
                            pin.severidad === 'alta'
                              ? 'critico'
                              : pin.severidad === 'media'
                                ? 'aviso'
                                : 'seguro'
                          "
                        >
                          {{ pin.severidad }}
                        </Insignia>
                        <span class="truncate font-semibold text-texto">{{ pin.titulo }}</span>
                      </div>
                      <p class="mt-1 text-[11px] text-tenue">{{ pin.observacion }}</p>
                      <p class="mt-0.5 font-mono text-[10px] text-apagado">
                        {{ DEFINICION_ZONAS[pin.zonaId].nombre }} · {{ pin.fecha }}
                      </p>
                    </button>
                    <Boton
                      variante="fantasma"
                      tamano="icono"
                      :aria-label="`Eliminar pin ${pin.titulo}`"
                      @click="eliminarPin(pin.id)"
                    >
                      <Trash2 aria-hidden class="size-3.5 text-apagado hover:text-riesgo-critico" />
                    </Boton>
                  </li>
                </ul>
              </div>
            </Tarjeta>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  </div>
</template>
