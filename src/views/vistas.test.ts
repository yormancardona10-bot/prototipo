import { describe, expect, it } from 'vitest'
import { nextTick } from 'vue'
import { mount } from '@vue/test-utils'
import { createPinia } from 'pinia'
import { createMemoryHistory, createRouter } from 'vue-router'
import type { Component } from 'vue'
import Gtc45View from './Gtc45View.vue'
import PhvaView from './PhvaView.vue'
import InformeView from './InformeView.vue'
import CronogramaView from './CronogramaView.vue'
import IndicadoresView from './IndicadoresView.vue'
import CatalogosView from './CatalogosView.vue'
import GemeloView from './GemeloView.vue'
import LandingView from './LandingView.vue'
import PanelView from './PanelView.vue'
import ProcesosView from './ProcesosView.vue'

const Pagina = { template: '<div />' }

function crearRouter() {
  return createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', component: Pagina },
      { path: '/app', component: Pagina },
      { path: '/app/procesos', component: Pagina },
      { path: '/app/gtc45', component: Pagina },
      { path: '/app/autoevaluacion', component: Pagina },
      { path: '/app/autoevaluacion/informe', component: Pagina },
      { path: '/app/cronograma', component: Pagina },
      { path: '/app/indicadores', component: Pagina },
      { path: '/app/catalogos', component: Pagina },
      { path: '/app/gemelo', component: Pagina },
      { path: '/:ruta(.*)*', component: Pagina },
    ],
  })
}

async function montar(componente: Component, ruta = '/app') {
  const router = crearRouter()
  await router.push(ruta)
  await router.isReady()
  return mount(componente, {
    global: {
      plugins: [createPinia(), router],
      stubs: {
        Gtc45Landscape3D: true,
        DigitalTwinPlant3D: true,
        XboxMatrixBackground: true,
      },
    },
  })
}

describe('Vistas de la aplicación', () => {
  it('Panel muestra el centro de mando y el simulador', async () => {
    const wrapper = await montar(PanelView)
    expect(wrapper.text()).toContain('Panel de mando')
    expect(wrapper.text()).toContain('Simular')
  })

  it('GTC-45 pinta la matriz y el escenario demo', async () => {
    const wrapper = await montar(Gtc45View, '/app/gtc45')
    expect(wrapper.text()).toContain('Simulador de valoración')
    expect(wrapper.text()).toContain('Cargar')
    expect(wrapper.text()).toContain('Nivel II')
  })

  it('GTC-45 filtra la matriz con búsqueda y nivel', async () => {
    const wrapper = await montar(Gtc45View, '/app/gtc45')
    const filasIniciales = wrapper.findAll('tbody tr').length
    expect(filasIniciales).toBeGreaterThan(1)

    await wrapper.find('input[type="search"]').setValue('atrapamiento')
    await nextTick()
    expect(wrapper.findAll('tbody tr')).toHaveLength(1)
    expect(wrapper.text()).toContain('Atrapamiento de manos')

    await wrapper.find('input[type="search"]').setValue('')
    await nextTick()
    const filtrar = wrapper.findAll('button').find((boton) => boton.text().includes('Filtrar Nivel I'))
    expect(filtrar).toBeTruthy()
    await filtrar!.trigger('click')
    await nextTick()
    expect(wrapper.text()).toContain('Mostrar todos')
    expect(wrapper.findAll('tbody tr').length).toBeLessThan(filasIniciales)
  })

  it('PHVA muestra la autoevaluación y el radar', async () => {
    const wrapper = await montar(PhvaView, '/app/autoevaluacion')
    expect(wrapper.text()).toContain('Estándares mínimos por ciclo PHVA')
    expect(wrapper.text()).toContain('Autoevaluación Resolución 0312')
  })

  it('Informe presenta el documento imprimible', async () => {
    const wrapper = await montar(InformeView, '/app/autoevaluacion/informe')
    expect(wrapper.text()).toContain('Informe ejecutivo de autoevaluación')
    expect(wrapper.text()).toContain('Resultado global')
  })

  it('Cronograma muestra la matriz anual', async () => {
    const wrapper = await montar(CronogramaView, '/app/cronograma')
    expect(wrapper.text()).toContain('Plan de trabajo del SG-SST')
    expect(wrapper.text()).toContain('Matriz de programación')
  })

  it('Indicadores presenta las gráficas y la tabla', async () => {
    const wrapper = await montar(IndicadoresView, '/app/indicadores')
    expect(wrapper.text()).toContain('Panel de indicadores')
    expect(wrapper.text()).toContain('Evolución mensual')
  })

  it('Catálogos pinta el gestor de datos maestros', async () => {
    const wrapper = await montar(CatalogosView, '/app/catalogos')
    expect(wrapper.text()).toContain('Catálogos del sistema')
    expect(wrapper.text()).toContain('Estándares')
  })

  it('Gemelo digital muestra el HUD y las pestañas del panel lateral', async () => {
    const wrapper = await montar(GemeloView, '/app/gemelo')
    expect(wrapper.text()).toContain('Gemelo Digital de Planta')
    expect(wrapper.text()).toContain('Riesgo GTC-45')
    expect(wrapper.text()).toContain('Simulador What-If')
    expect(wrapper.text()).toContain('Pines ARL')
  })

  it('Procesos muestra la jerarquía operativa', async () => {
    const wrapper = await montar(ProcesosView, '/app/procesos')
    expect(wrapper.text()).toContain('Explorador de procesos')
  })

  it('Landing presenta la portada y el comparador', async () => {
    const wrapper = await montar(LandingView, '/')
    expect(wrapper.text()).toContain('centro de mando')
    expect(wrapper.text()).toContain('Comparador')
  })
})
