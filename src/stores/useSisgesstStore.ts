// Estado global de SISGESST con Pinia y persistencia local.
// Toda la información vive en el navegador: no hay backend ni llamadas HTTP.

import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import type { Accion, EstadoSisgesst } from '@/data/types'
import { reducirEstado } from '@/data/reductor'
import {
  almacenDelNavegador,
  cargarEstado,
  cargarRol,
  CLAVE_ESTADO,
  guardarEstado,
  guardarRol,
  MENSAJES_PERSISTENCIA,
  type Almacen,
  type Diagnostico,
} from '@/data/persistencia'
import { empresaActiva } from '@/lib/consultas'
import { permisosDe } from '@/lib/permisos'
import { ROLES } from '@/lib/normativa'

export const useSisgesstStore = defineStore('sisgesst', () => {
  const almacen: Almacen | null = almacenDelNavegador()
  const carga = cargarEstado(almacen)
  const rolGuardado = cargarRol(almacen)

  const estado = ref<EstadoSisgesst>(
    rolGuardado ? { ...carga.estado, rol: rolGuardado } : carga.estado,
  )
  const diagnostico = ref<Diagnostico>(
    almacen
      ? carga.diagnostico
      : { modo: 'memoria', mensaje: MENSAJES_PERSISTENCIA.memoria },
  )

  const empresa = computed(() => empresaActiva(estado.value))
  const permisos = computed(() => permisosDe(estado.value.rol))
  const rolInfo = computed(() => ROLES.find((item) => item.id === estado.value.rol))
  const nombreRol = computed(() => rolInfo.value?.nombre ?? estado.value.rol)
  const persistenciaDisponible = computed(() => almacen !== null)

  function persistir(): void {
    if (!almacen) {
      if (diagnostico.value.modo !== 'memoria') {
        diagnostico.value = { modo: 'memoria', mensaje: MENSAJES_PERSISTENCIA.memoria }
      }
      return
    }
    if (!guardarEstado(almacen, estado.value)) {
      diagnostico.value = { modo: 'memoria', mensaje: MENSAJES_PERSISTENCIA.memoria }
    }
  }

  function despachar(accion: Accion): void {
    const anterior = estado.value
    const siguiente = reducirEstado(anterior, accion)
    if (siguiente === anterior) return
    estado.value = siguiente
    persistir()
    if (accion.tipo === 'cambiarRol' && almacen) {
      if (!guardarRol(almacen, accion.rol)) {
        diagnostico.value = { modo: 'memoria', mensaje: MENSAJES_PERSISTENCIA.memoria }
      }
    }
  }

  /** Fuerza una escritura inmediata (pagehide / visibilitychange). */
  function sincronizar(): void {
    persistir()
  }

  function restaurarDemo(): void {
    despachar({ tipo: 'restaurarDemo' })
  }

  function limpiarDiagnostico(): void {
    diagnostico.value = { modo: 'ok', mensaje: null }
  }

  function descartarEstadoPersistido(): void {
    if (!almacen) return
    try {
      almacen.removeItem(CLAVE_ESTADO)
    } catch {
      diagnostico.value = { modo: 'memoria', mensaje: MENSAJES_PERSISTENCIA.memoria }
    }
  }

  return {
    estado,
    diagnostico,
    empresa,
    permisos,
    rolInfo,
    nombreRol,
    persistenciaDisponible,
    despachar,
    sincronizar,
    restaurarDemo,
    limpiarDiagnostico,
    descartarEstadoPersistido,
  }
})

/** Persiste de inmediato cuando la pestaña pasa a segundo plano. */
export function instalarGuardadoDeEmergencia(): () => void {
  const store = useSisgesstStore()
  const alSalir = () => store.sincronizar()
  window.addEventListener('pagehide', alSalir)
  document.addEventListener('visibilitychange', alSalir)
  return () => {
    window.removeEventListener('pagehide', alSalir)
    document.removeEventListener('visibilitychange', alSalir)
  }
}
