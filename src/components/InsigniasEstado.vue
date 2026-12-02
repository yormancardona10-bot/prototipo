<script setup lang="ts">
import { computed } from 'vue'
import { CheckCircle2, Circle, CircleSlash, Clock3, XCircle } from '@lucide/vue'
import type { EstadoCelda, EstadoEstandar, EstadoRequisito } from '@/data/types'
import type { Semaforo } from '@/lib/calculos'
import { ETIQUETA_ESTADO_CELDA, ETIQUETA_ESTADO_ESTANDAR, ETIQUETA_ESTADO_REQUISITO } from '@/lib/normativa'
import Insignia from './ui/Insignia.vue'
import type { Tono } from '@/lib/tonos'

const props = defineProps<{
  tipo: 'requisito' | 'estandar' | 'celda' | 'semaforo'
  estado?: EstadoRequisito | EstadoEstandar | EstadoCelda | Semaforo | null
}>()

const tono = computed<Tono>(() => {
  if (props.tipo === 'semaforo') {
    const id = (props.estado as Semaforo | null)?.id
    return id === 'aceptable' ? 'seguro' : id === 'moderado' ? 'aviso' : id === 'critico' ? 'critico' : 'neutro'
  }
  if (props.tipo === 'celda') {
    return ({ vacio: 'neutro', planeado: 'info', ejecutado: 'seguro', atrasado: 'critico' } as const)[
      props.estado as EstadoCelda
    ]
  }
  return props.estado === 'cumple' ? 'seguro' : props.estado === 'no-cumple' ? 'critico' : 'neutro'
})

const icono = computed(() => {
  if (props.tipo === 'semaforo') return null
  if (props.tipo === 'celda') {
    const valor = props.estado as EstadoCelda
    return valor === 'ejecutado' ? CheckCircle2 : valor === 'atrasado' ? XCircle : valor === 'planeado' ? Clock3 : Circle
  }
  return props.estado === 'cumple' ? CheckCircle2 : props.estado === 'no-cumple' ? XCircle : CircleSlash
})

const etiqueta = computed(() => {
  if (props.tipo === 'semaforo') return (props.estado as Semaforo | null)?.etiqueta ?? 'Sin datos'
  if (props.tipo === 'celda') return ETIQUETA_ESTADO_CELDA[props.estado as EstadoCelda]
  if (props.tipo === 'estandar') return ETIQUETA_ESTADO_ESTANDAR[props.estado as EstadoEstandar]
  return ETIQUETA_ESTADO_REQUISITO[props.estado as EstadoRequisito]
})
</script>

<template>
  <Insignia :tono="tono">
    <span v-if="tipo === 'semaforo'" aria-hidden class="size-1.5 rounded-full bg-current" />
    <component :is="icono" v-else-if="icono" aria-hidden class="size-3.5" />
    {{ etiqueta }}
  </Insignia>
</template>
