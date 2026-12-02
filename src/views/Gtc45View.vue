<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import {
  ArrowRight,
  BookOpen,
  Crosshair,
  FlaskConical,
  RotateCcw,
  Ruler,
  Sparkles,
  Target,
  TriangleAlert,
  Wrench,
} from '@lucide/vue'
import { useSisgesstStore } from '@/stores/useSisgesstStore'
import EncabezadoPagina from '@/components/ui/EncabezadoPagina.vue'
import Tarjeta from '@/components/ui/Tarjeta.vue'
import EncabezadoTarjeta from '@/components/ui/EncabezadoTarjeta.vue'
import Insignia from '@/components/ui/Insignia.vue'
import Aviso from '@/components/ui/Aviso.vue'
import FichaNormativa from '@/components/ui/FichaNormativa.vue'
import Boton from '@/components/ui/Boton.vue'
import Gtc45Landscape3D from '@/components/Gtc45Landscape3D.vue'
import MatrizRiesgoGTC45 from '@/features/gtc45/MatrizRiesgoGTC45.vue'
import GrupoNivel from '@/features/gtc45/GrupoNivel.vue'
import { reproducirAlertaRiesgo } from '@/lib/sonidoTactico'
import { calcularRiesgo, clasificarProbabilidad, notaDeNivel, planControles } from '@/lib/calculos'
import {
  ESCALA_PROBABILIDAD,
  NIVELES_CONSECUENCIA,
  NIVELES_DEFICIENCIA,
  NIVELES_EXPOSICION,
  NIVELES_RIESGO,
  type NivelProbabilidad,
} from '@/lib/normativa'
import { peligrosDeEmpresa, valorarPeligros } from '@/lib/consultas'
import type { Peligro } from '@/data/types'
import { formatearEntero } from '@/lib/formato'
import type { Tono } from '@/lib/tonos'

const store = useSisgesstStore()
const ruta = useRoute()
const estado = computed(() => store.estado)
const empresa = computed(() => store.empresa)
const peligros = computed(() => (empresa.value ? peligrosDeEmpresa(estado.value, empresa.value.id) : []))

const ESCENARIO_INICIAL = { nd: 6, ne: 2, nc: 25 }
const nd = ref(ESCENARIO_INICIAL.nd)
const ne = ref(ESCENARIO_INICIAL.ne)
const nc = ref(ESCENARIO_INICIAL.nc)
const peligroCargado = ref('')
const soloCriticos = ref(ruta.query.nivel === 'I')

const CLASE_CALOR: Record<NivelProbabilidad, string> = {
  bajo: 'celda-bajo',
  medio: 'celda-medio',
  alto: 'celda-alto',
  'muy-alto': 'celda-muy-alto',
}

const TONO_NIVEL: Record<string, Tono> = { I: 'critico', II: 'aviso', III: 'info', IV: 'seguro' }

watch(
  () => ruta.query.nivel,
  (nivel) => {
    const activo = nivel === 'I'
    soloCriticos.value = activo
    if (activo) peligroCargado.value = ''
  },
)

const peligrosFiltrados = computed(() =>
  soloCriticos.value
    ? peligros.value.filter((peligro) => calcularRiesgo(peligro.nd, peligro.ne, peligro.nc).nivel.id === 'I')
    : peligros.value,
)

const peligrosValorados = computed(() => valorarPeligros(estado.value, peligros.value))

const riesgo = computed(() => calcularRiesgo(nd.value, ne.value, nc.value))
const controles = computed(() => planControles(riesgo.value.nivel.id))
const esInicial = computed(
  () => nd.value === ESCENARIO_INICIAL.nd && ne.value === ESCENARIO_INICIAL.ne && nc.value === ESCENARIO_INICIAL.nc,
)
const margenSuperior = computed(() =>
  riesgo.value.nivel.id === 'IV' ? null : NIVELES_RIESGO.find((item) => item.id === riesgo.value.nivel.id),
)

const nivelesInfo = computed(() => ({
  deficiencia: NIVELES_DEFICIENCIA.find((item) => item.valor === nd.value),
  exposicion: NIVELES_EXPOSICION.find((item) => item.valor === ne.value),
  consecuencia: NIVELES_CONSECUENCIA.find((item) => item.valor === nc.value),
}))

let nivelPrevio = riesgo.value.nivel.id
watch(
  () => riesgo.value.nivel.id,
  (id) => {
    if (id === 'I' && nivelPrevio !== 'I') reproducirAlertaRiesgo('I')
    nivelPrevio = id
  },
)

function cargarPeligro(peligro: Peligro): void {
  nd.value = peligro.nd
  ne.value = peligro.ne
  nc.value = peligro.nc
  peligroCargado.value = peligro.id
}

function alSeleccionarPeligro(evento: Event): void {
  const id = (evento.target as HTMLSelectElement).value
  const peligro = peligros.value.find((item) => item.id === id)
  if (!peligro) {
    peligroCargado.value = ''
    return
  }
  cargarPeligro(peligro)
}

function alternarCriticos(): void {
  soloCriticos.value = !soloCriticos.value
  peligroCargado.value = ''
}

function cambiarDimension(dimension: 'nd' | 'ne' | 'nc', valor: number): void {
  if (dimension === 'nd') nd.value = valor
  else if (dimension === 'ne') ne.value = valor
  else nc.value = valor
  peligroCargado.value = ''
}

function reiniciarEscenario(): void {
  nd.value = ESCENARIO_INICIAL.nd
  ne.value = ESCENARIO_INICIAL.ne
  nc.value = ESCENARIO_INICIAL.nc
  peligroCargado.value = ''
}

function seleccionarCoordenada(nuevoNd: number, nuevoNe: number): void {
  nd.value = nuevoNd
  ne.value = nuevoNe
  peligroCargado.value = ''
}

function claseProbabilidad(): string {
  const id = riesgo.value.probabilidad
  return id === 'muy-alto' ? 'text-riesgo-critico' : id === 'alto' ? 'text-riesgo-naranja' : id === 'medio' ? 'text-riesgo-medio' : 'text-riesgo-seguro'
}

function claseNivel(): string {
  const id = riesgo.value.nivel.id
  return id === 'I' ? 'text-riesgo-critico' : id === 'II' ? 'text-riesgo-naranja' : id === 'III' ? 'text-riesgo-medio' : 'text-riesgo-seguro'
}
</script>

<template>
  <div class="space-y-5">
    <EncabezadoPagina
      contexto="Laboratorio de riesgo · GTC-45"
      titulo="Simulador de valoración"
      descripcion="Ajusta deficiencia, exposición y consecuencia. La probabilidad, el nivel de riesgo, la matriz de calor y las recomendaciones se recalculan sin pulsar ningún botón."
    >
      <template #insignias>
        <Insignia :tono="TONO_NIVEL[riesgo.nivel.id]">Nivel {{ riesgo.nivel.id }} · {{ riesgo.nivel.aceptabilidad }}</Insignia>
        <Insignia tono="neutro">NP {{ riesgo.np }}</Insignia>
        <Insignia tono="neutro">NR {{ riesgo.nr }}</Insignia>
      </template>
      <template #acciones>
        <Boton
          variante="secundario"
          tamano="sm"
          :disabled="esInicial && peligroCargado === ''"
          @click="reiniciarEscenario"
        >
          <RotateCcw aria-hidden class="size-3.5" />
          Escenario inicial
        </Boton>
        <RouterLink to="/app/procesos" class="boton-base boton-secundario h-8 px-3 text-xs">
          Ir a procesos
          <ArrowRight aria-hidden class="size-3" />
        </RouterLink>
      </template>
    </EncabezadoPagina>

    <MatrizRiesgoGTC45
      :datos="peligrosValorados"
      :solo-criticos="soloCriticos"
      :peligro-cargado-id="peligroCargado"
      @alternar-criticos="alternarCriticos"
      @cargar="cargarPeligro"
    />

    <div class="grid gap-4 xl:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
      <div class="space-y-4">
        <Tarjeta elevada>
          <EncabezadoTarjeta
            titulo="Variables de valoración"
            :descripcion="
              soloCriticos
                ? `Filtro Nivel I activo: ${peligrosFiltrados.length} peligros críticos disponibles para cargar.`
                : 'Opciones y valores de la GTC-45. El escenario demo es ND 6, NE 2, NC 25.'
            "
          >
            <template #accion>
              <label class="flex items-center gap-1.5 text-[10px] text-apagado">
                <BookOpen aria-hidden class="size-3" />
                <span class="sr-only">Cargar un peligro registrado</span>
                <select
                  :value="peligroCargado"
                  class="select-tactico h-7 max-w-[13rem] px-2 text-[10px]"
                  @change="alSeleccionarPeligro"
                >
                  <option value="">{{ soloCriticos ? 'Cargar peligro Nivel I…' : 'Cargar peligro registrado…' }}</option>
                  <option v-for="peligro in peligrosFiltrados" :key="peligro.id" :value="peligro.id">
                    {{ peligro.descripcion }} · ND {{ peligro.nd }}/NE {{ peligro.ne }}/NC {{ peligro.nc }}
                  </option>
                </select>
              </label>
            </template>
          </EncabezadoTarjeta>

          <div class="space-y-4 p-4">
            <GrupoNivel
              id="nd"
              titulo="Nivel de deficiencia (ND)"
              descripcion="Diferencia entre la situación ideal y la encontrada, y eficacia de las medidas existentes."
              :opciones="NIVELES_DEFICIENCIA"
              :valor="nd"
              @cambiar="cambiarDimension('nd', $event)"
            />
            <GrupoNivel
              id="ne"
              titulo="Nivel de exposición (NE)"
              descripcion="Frecuencia con la que las personas se exponen al factor de riesgo."
              :opciones="NIVELES_EXPOSICION"
              :valor="ne"
              @cambiar="cambiarDimension('ne', $event)"
            />
            <GrupoNivel
              id="nc"
              titulo="Nivel de consecuencia (NC)"
              descripcion="Gravedad de la lesión o enfermedad que puede generar el peligro."
              :opciones="NIVELES_CONSECUENCIA"
              :valor="nc"
              @cambiar="cambiarDimension('nc', $event)"
            />

            <div class="grid grid-cols-2 gap-2 rounded-[10px] border border-xbox-borde bg-xbox-abisal-2/70 p-3">
              <div>
                <p class="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wide text-apagado">
                  <Ruler aria-hidden class="size-3" />
                  Probabilidad
                </p>
                <p class="tabular mt-1 text-lg font-semibold text-texto" aria-live="polite">{{ riesgo.np }}</p>
                <p class="text-[10px] text-tenue">ND × NE = {{ nd }} × {{ ne }}</p>
                <p class="mt-1 text-[11px] font-semibold" :class="claseProbabilidad()">
                  Probabilidad {{ ESCALA_PROBABILIDAD[riesgo.probabilidad].etiqueta.toLowerCase() }}
                </p>
              </div>
              <div>
                <p class="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wide text-apagado">
                  <Target aria-hidden class="size-3" />
                  Nivel de riesgo
                </p>
                <p class="tabular mt-1 text-lg font-semibold text-texto" aria-live="polite">{{ riesgo.nr }}</p>
                <p class="text-[10px] text-tenue">NP × NC = {{ riesgo.np }} × {{ nc }}</p>
                <p class="mt-1 text-[11px] font-semibold" :class="claseNivel()">
                  Nivel {{ riesgo.nivel.id }} · {{ riesgo.nivel.calificacion }}
                </p>
              </div>
            </div>
          </div>
        </Tarjeta>

        <Tarjeta elevada>
          <EncabezadoTarjeta
            titulo="Interpretación del resultado"
            descripcion="Lectura inmediata del nivel obtenido y de la acción exigida."
          >
            <template #accion>
              <Insignia :tono="TONO_NIVEL[riesgo.nivel.id]">{{ riesgo.nivel.aceptabilidad }}</Insignia>
            </template>
          </EncabezadoTarjeta>
          <div class="space-y-3 p-4">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p class="text-[10px] uppercase tracking-[0.14em] text-apagado">Nivel obtenido</p>
                <p class="mt-1 text-2xl font-semibold text-texto">
                  {{ riesgo.nivel.id }}
                  <span class="ml-2 text-sm font-medium text-tenue">{{ riesgo.nivel.calificacion }}</span>
                </p>
              </div>
              <div class="text-right">
                <p class="text-[10px] uppercase tracking-[0.14em] text-apagado">Plazo de intervención</p>
                <p class="mt-1 text-xs font-semibold text-texto">{{ riesgo.nivel.plazo }}</p>
              </div>
            </div>

            <div class="h-2 overflow-hidden rounded-full bg-xbox-abisal-2">
              <div
                class="h-full rounded-full transition-[width] duration-300"
                :class="
                  riesgo.nivel.id === 'I'
                    ? 'bg-riesgo-critico'
                    : riesgo.nivel.id === 'II'
                      ? 'bg-riesgo-naranja'
                      : riesgo.nivel.id === 'III'
                        ? 'bg-riesgo-medio'
                        : 'bg-riesgo-seguro'
                "
                :style="{ width: `${Math.min(100, (riesgo.nr / 4000) * 100)}%` }"
              />
            </div>
            <div class="flex justify-between font-mono text-[9px] text-apagado">
              <span>0</span><span>40</span><span>150</span><span>600</span><span>4000</span>
            </div>

            <p class="rounded-[8px] border border-xbox-borde bg-xbox-abisal-2/60 px-3 py-2.5 text-xs leading-relaxed text-tenue">
              {{ riesgo.nivel.accion }}
            </p>
            <p class="text-[10px] leading-relaxed text-apagado">
              <template v-if="margenSuperior">
                Rango del nivel: {{ margenSuperior.desde }}–{{ margenSuperior.hasta }}.
                {{ notaDeNivel(riesgo.nivel.id) }}
              </template>
              <template v-else>{{ notaDeNivel(riesgo.nivel.id) }}</template>
            </p>

            <FichaNormativa titulo="Criterios de aceptabilidad GTC-45" fuente="GTC-45 · tabla de niveles de riesgo">
              <ul class="space-y-1">
                <li v-for="nivel in NIVELES_RIESGO" :key="nivel.id" class="flex items-start justify-between gap-3">
                  <span><strong class="text-texto">Nivel {{ nivel.id }}</strong> · {{ nivel.calificacion }}</span>
                  <span class="tabular shrink-0 font-mono text-[10px] text-apagado">{{ nivel.desde }}–{{ nivel.hasta }}</span>
                </li>
              </ul>
              <p class="text-apagado">
                La aceptabilidad no exime del deber de control: el nivel III exige verificación periódica y el nivel IV
                mantener la eficacia de los controles.
              </p>
            </FichaNormativa>
          </div>
        </Tarjeta>
      </div>

      <div class="space-y-4">
        <Tarjeta elevada>
          <EncabezadoTarjeta
            titulo="Topografía de riesgo 3D · GTC-45"
            descripcion="Altura proporcional al Nivel de Riesgo (NR = ND × NE × NC). La coordenada activa brilla como radar."
          >
            <template #accion>
              <Insignia :tono="TONO_NIVEL[riesgo.nivel.id]">NR {{ formatearEntero(riesgo.nr) }}</Insignia>
            </template>
          </EncabezadoTarjeta>
          <div class="p-4">
            <Gtc45Landscape3D :nd="nd" :ne="ne" :nc="nc" :on-seleccionar="seleccionarCoordenada" />
          </div>
        </Tarjeta>

        <Tarjeta elevada>
          <EncabezadoTarjeta
            titulo="Matriz de calor · ND × NE"
            descripcion="Cada celda muestra la probabilidad. Pulsa una coordenada para cargarla en el simulador."
          >
            <template #accion>
              <span class="inline-flex items-center gap-1 font-mono text-[10px] text-riesgo-acento">
                <Crosshair aria-hidden class="size-3" />
                ND {{ nd }} · NE {{ ne }}
              </span>
            </template>
          </EncabezadoTarjeta>
          <div class="p-4">
            <div class="grid grid-cols-[3rem_repeat(4,minmax(0,1fr))] gap-1.5">
              <div />
              <div v-for="exposicion in NIVELES_EXPOSICION" :key="exposicion.valor" class="text-center">
                <p class="text-[10px] font-semibold text-tenue">{{ exposicion.etiqueta }}</p>
                <p class="tabular font-mono text-[9px] text-apagado">NE {{ exposicion.valor }}</p>
              </div>

              <template v-for="deficiencia in NIVELES_DEFICIENCIA" :key="deficiencia.valor">
                <div class="flex flex-col justify-center">
                  <p class="text-right text-[10px] font-semibold text-tenue">{{ deficiencia.etiqueta }}</p>
                  <p class="tabular text-right font-mono text-[9px] text-apagado">ND {{ deficiencia.valor }}</p>
                </div>
                <button
                  v-for="exposicion in NIVELES_EXPOSICION"
                  :key="`${deficiencia.valor}-${exposicion.valor}`"
                  type="button"
                  :aria-pressed="deficiencia.valor === nd && exposicion.valor === ne"
                  :aria-label="`ND ${deficiencia.valor}, NE ${exposicion.valor}: NP ${deficiencia.valor * exposicion.valor}, probabilidad ${ESCALA_PROBABILIDAD[clasificarProbabilidad(deficiencia.valor * exposicion.valor)].etiqueta.toLowerCase()}${deficiencia.valor === nd && exposicion.valor === ne ? ', coordenada activa' : ''}`"
                  class="celda-calor"
                  :class="[
                    CLASE_CALOR[clasificarProbabilidad(deficiencia.valor * exposicion.valor)],
                    deficiencia.valor === nd && exposicion.valor === ne && 'celda-activa',
                  ]"
                  @click="seleccionarCoordenada(deficiencia.valor, exposicion.valor)"
                >
                  <span class="tabular text-xs font-bold leading-none">{{ deficiencia.valor * exposicion.valor }}</span>
                  <span class="text-[8px] font-medium leading-none opacity-80">
                    {{ ESCALA_PROBABILIDAD[clasificarProbabilidad(deficiencia.valor * exposicion.valor)].etiqueta }}
                  </span>
                </button>
              </template>
            </div>

            <div class="mt-3 flex flex-wrap items-center gap-3 text-[9px] text-apagado">
              <span v-for="nivel in (['bajo', 'medio', 'alto', 'muy-alto'] as const)" :key="nivel" class="inline-flex items-center gap-1">
                <span aria-hidden class="size-2.5 rounded-[3px]" :class="CLASE_CALOR[nivel]" />
                {{ ESCALA_PROBABILIDAD[nivel].etiqueta }}
              </span>
            </div>
          </div>
        </Tarjeta>

        <Tarjeta elevada>
          <EncabezadoTarjeta
            titulo="Jerarquía de controles recomendada"
            :descripcion="`Medidas sugeridas para el nivel ${riesgo.nivel.id}, de mayor a menor efectividad.`"
          >
            <template #accion><Insignia tono="info">{{ formatearEntero(controles.length) }} medidas</Insignia></template>
          </EncabezadoTarjeta>
          <ol class="divide-y divide-xbox-borde/60">
            <li v-for="(control, indice) in controles" :key="control.tipo" class="flex gap-3 px-4 py-3">
              <span
                class="tabular mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full border text-[10px] font-bold"
                :class="
                  control.prioridad === 'alta'
                    ? 'border-riesgo-critico/50 bg-riesgo-critico/12 text-riesgo-critico'
                    : control.prioridad === 'refuerzo'
                      ? 'border-riesgo-medio/50 bg-riesgo-medio/12 text-riesgo-medio'
                      : 'border-xbox-borde bg-xbox-abisal-2 text-tenue'
                "
              >
                {{ indice + 1 }}
              </span>
              <div class="min-w-0 flex-1">
                <div class="flex flex-wrap items-center justify-between gap-2">
                  <p class="text-xs font-semibold text-texto">{{ control.nombre }}</p>
                  <Insignia :tono="control.prioridad === 'alta' ? 'critico' : control.prioridad === 'refuerzo' ? 'aviso' : 'neutro'">
                    {{ control.prioridad === 'alta' ? 'Prioridad alta' : control.prioridad === 'refuerzo' ? 'Refuerzo' : 'Seguimiento' }}
                  </Insignia>
                </div>
                <p class="mt-1 text-[11px] leading-relaxed text-tenue">{{ control.medida }}</p>
              </div>
            </li>
          </ol>
        </Tarjeta>
      </div>
    </div>

    <div class="grid gap-4 lg:grid-cols-3">
      <Tarjeta>
        <EncabezadoTarjeta titulo="Fórmulas en uso" />
        <div class="space-y-2 p-4 font-mono text-[11px] text-tenue">
          <p class="rounded-[6px] border border-xbox-borde bg-xbox-abisal-2 px-3 py-2">
            NP = ND × NE = <span class="text-riesgo-acento">{{ nd }} × {{ ne }} = {{ riesgo.np }}</span>
          </p>
          <p class="rounded-[6px] border border-xbox-borde bg-xbox-abisal-2 px-3 py-2">
            NR = NP × NC = <span class="text-riesgo-acento">{{ riesgo.np }} × {{ nc }} = {{ riesgo.nr }}</span>
          </p>
          <p class="font-sans text-[10px] leading-relaxed text-apagado">
            Los valores de ND, NE y NC provienen de las tablas de la GTC-45. No se interpolan ni se redondean.
          </p>
        </div>
      </Tarjeta>

      <Tarjeta>
        <EncabezadoTarjeta titulo="Lectura rápida del escenario" />
        <div class="space-y-2 p-4 text-[11px] leading-relaxed text-tenue">
          <p class="flex items-start gap-2">
            <TriangleAlert aria-hidden class="mt-0.5 size-3.5 shrink-0 text-riesgo-medio" />
            <span>
              Con ND {{ nd }}, la deficiencia es
              <strong class="text-texto">{{ nivelesInfo.deficiencia?.etiqueta.toLowerCase() }}</strong>.
            </span>
          </p>
          <p class="flex items-start gap-2">
            <Sparkles aria-hidden class="mt-0.5 size-3.5 shrink-0 text-riesgo-info" />
            <span>
              La exposición es <strong class="text-texto">{{ nivelesInfo.exposicion?.etiqueta.toLowerCase() }}</strong> y la
              consecuencia es <strong class="text-texto">{{ nivelesInfo.consecuencia?.etiqueta.toLowerCase() }}</strong>.
            </span>
          </p>
          <p class="flex items-start gap-2">
            <Wrench aria-hidden class="mt-0.5 size-3.5 shrink-0 text-riesgo-acento" />
            <span>{{ riesgo.nivel.accion }}</span>
          </p>
        </div>
      </Tarjeta>

      <Tarjeta>
        <EncabezadoTarjeta titulo="Escenario demo" descripcion="Coordenada que activa la matriz al abrir el módulo." />
        <div class="space-y-2 p-4">
          <div class="rounded-[8px] border border-riesgo-acento/35 bg-riesgo-acento/8 px-3 py-2.5">
            <p class="font-mono text-[11px] text-riesgo-acento">ND 6 · NE 2 · NC 25</p>
            <p class="mt-1 text-[11px] text-tenue">NP 12 · NR 300 · Nivel II · No aceptable</p>
          </div>
          <p class="text-[10px] leading-relaxed text-apagado">
            Este escenario reproduce el ejemplo normativo del laboratorio: probabilidad alta con consecuencia moderada.
            Vuelve a él con «Escenario inicial».
          </p>
          <Boton variante="secundario" tamano="sm" @click="reiniciarEscenario">
            <FlaskConical aria-hidden class="size-3.5" />
            Cargar escenario demo
          </Boton>
        </div>
      </Tarjeta>
    </div>

    <Aviso v-if="riesgo.nivel.id === 'I'" tono="critico" titulo="Situación crítica: no iniciar la actividad">
      El nivel I exige intervención inmediata. Prioriza eliminación, sustitución y controles de ingeniería antes de
      reanudar la operación.
    </Aviso>
    <Aviso v-else-if="riesgo.nivel.id === 'II'" tono="aviso" titulo="Corrección urgente">
      El nivel II no es aceptable. Define medidas de control específicas y verifica su eficacia antes de continuar.
    </Aviso>
  </div>
</template>
