// Reductor puro del estado de SISGESST. Sin framework, sin navegador.
// Se usa desde Pinia y desde las pruebas del dominio.

import type { Accion, EstadoSisgesst } from './types'
import { crearEstadoDemo } from './mockSisgesst'

export function reducirEstado(estado: EstadoSisgesst, accion: Accion): EstadoSisgesst {
  switch (accion.tipo) {
    case 'cambiarRol':
      return estado.rol === accion.rol ? estado : { ...estado, rol: accion.rol }

    case 'cambiarEmpresa':
      return estado.empresaActivaId === accion.empresaId
        ? estado
        : { ...estado, empresaActivaId: accion.empresaId }

    case 'marcarRequisito': {
      let cambio = false
      const requisitosEmpresa = estado.requisitosEmpresa.map((item) => {
        if (item.id !== accion.requisitoEmpresaId || item.estado === accion.estado) return item
        cambio = true
        return { ...item, estado: accion.estado }
      })
      return cambio ? { ...estado, requisitosEmpresa } : estado
    }

    case 'marcarEstandar': {
      let cambio = false
      const evaluaciones = estado.evaluaciones.map((item) => {
        if (item.id !== accion.evaluacionId || item.estado === accion.estado) return item
        cambio = true
        return { ...item, estado: accion.estado }
      })
      return cambio ? { ...estado, evaluaciones } : estado
    }

    case 'guardarCronograma': {
      const porId = new Map(accion.filas.map((fila) => [fila.id, fila]))
      let cambio = false
      const cronograma = estado.cronograma.map((fila) => {
        const nueva = porId.get(fila.id)
        if (!nueva || nueva === fila) return fila
        cambio = true
        return nueva
      })
      return cambio ? { ...estado, cronograma } : estado
    }

    case 'crearCatalogo':
      return { ...estado, catalogos: [...estado.catalogos, accion.item] }

    case 'editarCatalogo':
      return {
        ...estado,
        catalogos: estado.catalogos.map((item) =>
          item.id === accion.id
            ? { ...item, nombre: accion.nombre, descripcion: accion.descripcion }
            : item,
        ),
      }

    case 'eliminarCatalogo':
      return { ...estado, catalogos: estado.catalogos.filter((item) => item.id !== accion.id) }

    case 'simularControl3d': {
      const actuales = { ...(estado.simulaciones3d ?? {}) }
      if (accion.control === null) {
        if (!(accion.peligroId in actuales)) return estado
        delete actuales[accion.peligroId]
      } else {
        if (actuales[accion.peligroId] === accion.control) return estado
        actuales[accion.peligroId] = accion.control
      }
      return { ...estado, simulaciones3d: actuales }
    }

    case 'configurarRadioPeligro3d': {
      const radio = Math.min(50, Math.max(0, Math.round(accion.radio)))
      const actuales = estado.simuladorRadio3d ?? {}
      const previa = actuales[accion.empresaId]
      if (previa?.origen === accion.origen && previa.radio === radio) return estado
      return {
        ...estado,
        simuladorRadio3d: {
          ...actuales,
          [accion.empresaId]: { origen: accion.origen, radio },
        },
      }
    }

    case 'agregarPin3d':
      return { ...estado, pines3d: [...(estado.pines3d ?? []), accion.pin] }

    case 'eliminarPin3d':
      return { ...estado, pines3d: (estado.pines3d ?? []).filter((pin) => pin.id !== accion.pinId) }

    case 'restaurarDemo':
      return crearEstadoDemo()

    default:
      return estado
  }
}
