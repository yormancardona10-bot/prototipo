import { describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createMemoryHistory, createRouter } from 'vue-router'
import type { Component } from 'vue'
import { useSisgesstStore } from '@/stores/useSisgesstStore'
import SupernovaOrbitalHero from '@/components/three/SupernovaOrbitalHero.vue'
import CoinFlipEsculturaHero from '@/components/three/CoinFlipEsculturaHero.vue'
import DomoGlassHero3D from '@/components/three/DomoGlassHero3D.vue'
import LiquidSculptureHero3D from '@/components/three/LiquidSculptureHero3D.vue'
import MonitorGuardianSst from '@/components/landing/MonitorGuardianSst.vue'
import BentoTelemetriaSst from '@/components/dashboard/BentoTelemetriaSst.vue'
import BarraTactica from '@/components/layout/BarraTactica.vue'
import AppShell from '@/components/layout/AppShell.vue'
import ModalDescargaApk from '@/components/layout/ModalDescargaApk.vue'
import TarjetaKpiTactico from '@/components/ui/TarjetaKpiTactico.vue'
import WarpCarousel from '@/components/ui/WarpCarousel.vue'
import HyperText from '@/components/ui/HyperText.vue'
import Globe from '@/components/ui/Globe.vue'
import { TARJETAS_MODULOS } from '@/data/landingDatos'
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
      { path: '/app/informe', redirect: '/app/autoevaluacion/informe' },
      { path: '/app/cronograma', component: Pagina },
      { path: '/app/indicadores', component: Pagina },
      { path: '/app/catalogos', component: Pagina },
      { path: '/app/gemelo', component: Pagina },
      { path: '/:ruta(.*)*', component: Pagina },
    ],
  })
}

async function montar(componente: Component, ruta = '/app', props?: Record<string, unknown>) {
  const pinia = createPinia()
  setActivePinia(pinia)
  const router = crearRouter()
  await router.push(ruta)
  await router.isReady()
  const wrapper = mount(componente, {
    props,
    global: {
      plugins: [pinia, router],
      stubs: {
        Gtc45Landscape3D: true,
        DigitalTwinPlant3D: true,
        XboxMatrixBackground: true,
      },
    },
  })
  return { wrapper, pinia, router }
}

describe('Vistas de la aplicación', () => {
  it('Panel muestra el centro de mando y el simulador', async () => {
    const { wrapper } = await montar(PanelView)
    expect(wrapper.text()).toContain('Panel de mando')
    expect(wrapper.text()).toContain('Simular')
  })

  it('GTC-45 pinta la matriz y el escenario demo', async () => {
    const { wrapper } = await montar(Gtc45View, '/app/gtc45')
    expect(wrapper.text()).toContain('Simulador de valoración')
    expect(wrapper.text()).toContain('Cargar')
    expect(wrapper.text()).toContain('Nivel II')
  })

  it('GTC-45 filtra la matriz con búsqueda y nivel', async () => {
    const { wrapper } = await montar(Gtc45View, '/app/gtc45')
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
    const { wrapper } = await montar(PhvaView, '/app/autoevaluacion')
    expect(wrapper.text()).toContain('Estándares mínimos por ciclo PHVA')
    expect(wrapper.text()).toContain('Autoevaluación Resolución 0312')
  })

  it('Informe presenta el documento imprimible', async () => {
    const { wrapper } = await montar(InformeView, '/app/autoevaluacion/informe')
    expect(wrapper.text()).toContain('Informe ejecutivo de autoevaluación')
    expect(wrapper.text()).toContain('Resultado global')
  })

  it('Cronograma muestra la matriz anual', async () => {
    const { wrapper } = await montar(CronogramaView, '/app/cronograma')
    expect(wrapper.text()).toContain('Plan de trabajo del SG-SST')
    expect(wrapper.text()).toContain('Matriz de programación')
  })

  it('Indicadores presenta las gráficas y la tabla', async () => {
    const { wrapper } = await montar(IndicadoresView, '/app/indicadores')
    expect(wrapper.text()).toContain('Panel de indicadores')
    expect(wrapper.text()).toContain('Evolución mensual')
  })

  it('Catálogos pinta el gestor de datos maestros', async () => {
    const { wrapper } = await montar(CatalogosView, '/app/catalogos')
    expect(wrapper.text()).toContain('Catálogos del sistema')
    expect(wrapper.text()).toContain('Estándares')
  })

  it('Gemelo digital muestra el HUD y las pestañas del panel lateral', async () => {
    const { wrapper } = await montar(GemeloView, '/app/gemelo')
    expect(wrapper.text()).toContain('Gemelo Digital de Planta')
    expect(wrapper.text()).toContain('Riesgo GTC-45')
    expect(wrapper.text()).toContain('Simulador What-If')
    expect(wrapper.text()).toContain('Pines ARL')
  })

  it('Procesos muestra la jerarquía operativa', async () => {
    const { wrapper } = await montar(ProcesosView, '/app/procesos')
    expect(wrapper.text()).toContain('Explorador de procesos')
  })

  it('Landing presenta la portada, el comparador y permite navegar a los módulos', async () => {
    const { wrapper, router } = await montar(LandingView, '/')
    expect(wrapper.text()).toContain('centro de mando')
    expect(wrapper.text()).toContain('Comparador')

    const btnGemelo = wrapper.findAll('button').find((boton) => boton.text().includes('Explorar Gemelo 3D'))
    expect(btnGemelo).toBeTruthy()
    await btnGemelo!.trigger('click')
    await flushPromises()
    await vi.waitFor(() => {
      expect(router.currentRoute.value.path).toBe('/app/gemelo')
    })
  })

  it('Landing cambia el rol operativo en Pinia y navega hacia /app', async () => {
    const { wrapper, pinia, router } = await montar(LandingView, '/')
    const store = useSisgesstStore(pinia)

    const btnAuditor = wrapper.findAll('button').find((boton) => boton.text().includes('Ingresar como Auditor ARL'))
    expect(btnAuditor).toBeTruthy()
    await btnAuditor!.trigger('click')
    await flushPromises()

    expect(store.estado.rol).toBe('auditor')
    await vi.waitFor(() => {
      expect(router.currentRoute.value.path).toBe('/app')
    })
  })

  it('SupernovaOrbitalHero degrada limpiamente sin WebGL y emite navegación por módulo', async () => {
    const wrapper = mount(SupernovaOrbitalHero)
    expect(wrapper.text()).toContain('Núcleo Orbital SISGESST')
    expect(wrapper.text()).toContain('Informe Ejecutivo')

    const btnInforme = wrapper.findAll('button').find((boton) => boton.text().includes('Informe Ejecutivo'))
    expect(btnInforme).toBeTruthy()
    await btnInforme!.trigger('click')
    expect(wrapper.emitted('navegar')?.[0]).toEqual(['/app/autoevaluacion/informe'])
  })

  it('BarraTactica muestra el botón Portada y retorna a / al pulsarlo', async () => {
    const { wrapper, router } = await montar(BarraTactica, '/app/gtc45', {
      titulo: 'Laboratorio GTC-45',
      menuAbierto: false,
      modoPlanta: false,
    })

    const btnPortada = wrapper.find('button[aria-label="Portada"]')
    expect(btnPortada.exists()).toBe(true)
    expect(btnPortada.text()).toContain('Portada')

    await btnPortada.trigger('click')
    await flushPromises()
    await vi.waitFor(() => {
      expect(router.currentRoute.value.path).toBe('/')
    })
  })

  it('WarpCarousel responde a teclado, pausa al pasar el cursor y selecciona la tarjeta frontal al hacer clic', async () => {
    const wrapper = mount(WarpCarousel, {
      props: {
        cards: TARJETAS_MODULOS,
        index: 0,
        step: 1,
        autoplay: true,
        pauseOnHover: true,
        background: '#040906',
      },
    })

    const region = wrapper.find('[role="region"]')
    expect(region.exists()).toBe(true)
    expect(region.text()).toContain('Centro de Mando')
    expect(region.text()).toContain('KPIs por rol')

    await region.trigger('pointerenter')
    await region.trigger('pointermove', { clientX: 0, clientY: 0 })
    await region.trigger('pointerdown', { clientX: 0, clientY: 0, button: 0 })
    await region.trigger('pointerup', { clientX: 0, clientY: 0 })
    expect(wrapper.emitted('select')?.[0]?.[0]).toMatchObject({ id: 'mando', route: '/app' })

    await region.trigger('keydown', { key: 'ArrowRight' })
    expect(wrapper.emitted('update:index')?.[0]).toEqual([1])

    await region.trigger('keydown', { key: 'Enter' })
    expect(wrapper.emitted('select')?.[1]?.[0]).toMatchObject({ id: 'mando', route: '/app' })
  })

  it('Landing sincroniza los botones Anterior/Siguiente de módulos con las tarjetas laterales', async () => {
    const { wrapper } = await montar(LandingView, '/')
    const btnSig = wrapper.find('button[aria-label="Siguiente módulo"]')
    expect(btnSig.exists()).toBe(true)

    await btnSig.trigger('click')
    await nextTick()
    expect(wrapper.text()).toContain('Entrar a Gemelo Digital 3D')
  })

  it('HyperText resuelve el texto descifrado y responde al evento mouseenter', async () => {
    vi.useFakeTimers()
    try {
      const wrapper = mount(HyperText, {
        props: {
          text: 'Centro Táctico',
          duration: 300,
          animateOnLoad: true,
          animateOnView: false,
          uppercase: false,
        },
      })

      expect(wrapper.attributes('aria-label')).toBe('Centro Táctico')
      vi.advanceTimersByTime(600)
      await nextTick()
      expect(wrapper.text().replace(/\u00A0/g, ' ')).toContain('Centro')

      await wrapper.trigger('mouseenter')
      vi.advanceTimersByTime(600)
      await nextTick()
      expect(wrapper.text().replace(/\u00A0/g, ' ')).toContain('Táctico')
    } finally {
      vi.useRealTimers()
    }
  })

  it('Globe se monta sin errores en jsdom sin WebGL y mantiene aislamiento de puntero', () => {
    const wrapper = mount(Globe)
    expect(wrapper.attributes('aria-hidden')).toBe('true')
    expect(wrapper.classes()).toContain('pointer-events-none')
    expect(wrapper.find('canvas').exists()).toBe(true)
    wrapper.unmount()
  })

  it('CoinFlipEsculturaHero degrada limpiamente sin WebGL, soporta modoFondo y alterna sus 5 fases', async () => {
    const wrapper = mount(CoinFlipEsculturaHero)
    expect(wrapper.text()).toContain('Medallón Res. 0312')

    const btnAscii = wrapper.findAll('button').find((b) => b.text().includes('05 ASCII'))
    expect(btnAscii).toBeTruthy()
    await btnAscii!.trigger('click')
    expect(wrapper.text()).toContain('Matriz de Glifos SST')

    const fondo = mount(CoinFlipEsculturaHero, { props: { modoFondo: true } })
    expect(fondo.attributes('aria-hidden')).toBe('true')
    expect(fondo.classes()).toContain('pointer-events-none')
    expect(fondo.findAll('button')).toHaveLength(0)
    fondo.unmount()

    const { wrapper: landing } = await montar(LandingView, '/')
    expect(landing.find('#nucleo-coinflip').exists()).toBe(false)
    expect(landing.findAll('button').some((b) => b.text().includes('05 ASCII'))).toBe(false)
  })

  it('DomoGlassHero3D se monta y degrada limpiamente sin WebGL manteniendo aislamiento de puntero', () => {
    const wrapper = mount(DomoGlassHero3D)
    expect(wrapper.attributes('aria-hidden')).toBe('true')
    expect(wrapper.classes()).toContain('pointer-events-none')
    expect(wrapper.findAll('button')).toHaveLength(0)
    wrapper.unmount()
  })

  it('ModalDescargaApk muestra el acceso QR y abre la ficha de descarga móvil de prototipo-app', async () => {
    const wrapper = mount(ModalDescargaApk, {
      global: {
        stubs: {
          DialogPortal: { template: '<div><slot /></div>' },
        },
      },
    })

    const btnQr = wrapper.find('button[aria-label="Descargar app móvil por QR"]')
    expect(btnQr.exists()).toBe(true)
    await btnQr.trigger('click')
    await flushPromises()

    expect(wrapper.text()).toContain('SISGESST Móvil')
    expect(wrapper.text()).toContain('co.sisgesst.mobile')
    expect(wrapper.text()).toContain('https://github.com/yormancardona10-bot/prototipo-app/releases/latest')
    expect(wrapper.find('img').attributes('src')).toBe('/assets/aistudio/QR-SISGESST_0418049d.png')

    const tabRepo = wrapper.findAll('button[role="tab"]').find((b) => b.text().includes('Repo GitHub'))
    expect(tabRepo).toBeTruthy()
    await tabRepo!.trigger('click')
    await nextTick()
    expect(wrapper.text()).toContain('https://github.com/yormancardona10-bot/prototipo-app')
  })

  it('Landing unifica módulos y perfiles operativos en una sola sección de carrusel', async () => {
    const { wrapper } = await montar(LandingView, '/')
    expect(wrapper.find('#roles').exists()).toBe(false)
    const modulos = wrapper.find('#modulos')
    expect(modulos.exists()).toBe(true)
    expect(modulos.findAll('button[role="tab"], [role="tablist"] button')).toHaveLength(9)
  })

  it('efectoTextoHover descifra textos estáticos al pasar el mouse y restaura el texto original', async () => {
    const { instalarEfectoHoverLetras } = await import('@/lib/efectoTextoHover')
    vi.useFakeTimers()
    try {
      const raiz = document.createElement('div')
      const parrafo = document.createElement('p')
      parrafo.textContent = 'Panel operativo de seguridad'
      raiz.appendChild(parrafo)
      document.body.appendChild(raiz)

      const limpiar = instalarEfectoHoverLetras(raiz)
      parrafo.dispatchEvent(new MouseEvent('mouseover', { bubbles: true }))
      vi.advanceTimersByTime(100)
      expect(parrafo.textContent?.length).toBe('Panel operativo de seguridad'.length)

      vi.advanceTimersByTime(900)
      expect(parrafo.textContent).toBe('Panel operativo de seguridad')

      limpiar()
      raiz.remove()
    } finally {
      vi.useRealTimers()
    }
  })

  it('Landing despliega los 9 botones de módulos y roles bajo demanda manteniendo el dock limpio', async () => {
    const { wrapper } = await montar(LandingView, '/')
    const btnDesplegar = wrapper.find('button[aria-controls="panel-desplegable-modulos"]')
    expect(btnDesplegar.exists()).toBe(true)
    expect(btnDesplegar.attributes('aria-expanded')).toBe('false')

    await btnDesplegar.trigger('click')
    await nextTick()
    expect(btnDesplegar.attributes('aria-expanded')).toBe('true')
    expect(wrapper.find('#panel-desplegable-modulos').findAll('button[role="tab"]')).toHaveLength(9)
  })

  it('BarraTactica despliega las utilidades en el menú Herramientas sin ocultar Portada', async () => {
    const { wrapper } = await montar(BarraTactica, '/app', {
      titulo: 'Panel de mando',
      menuAbierto: false,
      modoPlanta: false,
    })

    const btnHerramientas = wrapper.find('button[aria-controls="menu-herramientas-barra"]')
    expect(btnHerramientas.exists()).toBe(true)
    expect(btnHerramientas.attributes('aria-expanded')).toBe('false')

    await btnHerramientas.trigger('click')
    await nextTick()
    expect(btnHerramientas.attributes('aria-expanded')).toBe('true')
    expect(wrapper.find('#menu-herramientas-barra').text()).toContain('Modo Planta')
    expect(wrapper.find('button[aria-label="Portada"]').exists()).toBe(true)
  })

  it('PantallaCargaInteractiva muestra el módulo destino, la escultura CoinFlip y permite entrar al instante', async () => {
    const { default: PantallaCargaInteractiva } = await import('@/components/layout/PantallaCargaInteractiva.vue')
    const { useCargadorInteractivo } = await import('@/composables/useCargadorInteractivo')

    const cargador = useCargadorInteractivo()
    cargador.iniciarCarga('/app/gemelo', { forzar: true })

    const wrapper = mount(PantallaCargaInteractiva)
    await nextTick()

    expect(wrapper.find('#pantalla-carga-interactiva').exists()).toBe(true)
    expect(wrapper.text()).toContain('Gemelo Digital 3D')
    expect(wrapper.text()).toContain('05 ASCII')

    const btnEntrar = wrapper.findAll('button').find((b) => b.text().includes('Entrar al módulo'))
    expect(btnEntrar).toBeTruthy()
    await btnEntrar!.trigger('click')
    await nextTick()

    expect(cargador.activo.value).toBe(false)
    wrapper.unmount()
  })

  it('Landing mantiene el inicio limpio y posiciona el visor 3D arriba de las tarjetas en #modulos', async () => {
    const { wrapper } = await montar(LandingView, '/')
    const seccionHero = wrapper.find('main > section:first-child')
    const seccionModulos = wrapper.find('#modulos')

    expect(seccionHero.exists()).toBe(true)
    expect(seccionHero.findComponent(SupernovaOrbitalHero).exists()).toBe(false)
    expect(seccionModulos.findComponent(SupernovaOrbitalHero).exists()).toBe(true)

    const visorEl = seccionModulos.findComponent(SupernovaOrbitalHero).element
    const carruselEl = seccionModulos.findComponent(WarpCarousel).element
    expect(Boolean(visorEl.compareDocumentPosition(carruselEl) & Node.DOCUMENT_POSITION_FOLLOWING)).toBe(true)
  })

  it('AppShell despliega y cierra la barra de módulos transparente sin fondo negro fijo', async () => {
    const { wrapper } = await montar(AppShell, '/app')
    const btnModulos = wrapper.find('button[aria-controls="navegacion-lateral"]')

    expect(btnModulos.exists()).toBe(true)
    expect(btnModulos.attributes('aria-expanded')).toBe('false')
    expect(wrapper.find('#navegacion-lateral').exists()).toBe(false)

    await btnModulos.trigger('click')
    await nextTick()

    expect(btnModulos.attributes('aria-expanded')).toBe('true')
    const panelModulos = wrapper.find('#navegacion-lateral')
    expect(panelModulos.exists()).toBe(true)
    expect(panelModulos.classes()).toContain('backdrop-blur-2xl')
    expect(panelModulos.text()).toContain('Módulos disponibles')

    const linkGtc = panelModulos.findAll('a').find((a) => a.attributes('href') === '/app/gtc45' || a.text().includes('Matriz GTC-45'))
    expect(linkGtc).toBeTruthy()
    await linkGtc!.trigger('click')
    await flushPromises()
    expect(wrapper.find('#navegacion-lateral').exists()).toBe(false)
  })

  it('TarjetaKpiTactico aplica inclinación Glare 3D al mover el puntero y la restablece al salir', async () => {
    const wrapper = mount(TarjetaKpiTactico, {
      props: {
        etiqueta: 'Cumplimiento PHVA',
        valor: '89,4%',
        tono: 'seguro',
      },
    })

    const article = wrapper.find('article')
    expect(article.find('svg path').exists()).toBe(true)
    Object.defineProperty(article.element, 'getBoundingClientRect', {
      value: () => ({ left: 0, top: 0, width: 200, height: 100, right: 200, bottom: 100 }),
    })

    await article.trigger('pointermove', { clientX: 160, clientY: 20 })
    const el = article.element as HTMLElement
    expect(el.style.getPropertyValue('--kx')).toBe('160.0px')
    expect(el.style.getPropertyValue('--ky')).toBe('20.0px')
    expect(el.style.getPropertyValue('--rx')).not.toBe('0deg')
    expect(el.style.getPropertyValue('--ry')).not.toBe('0deg')

    await article.trigger('pointerleave')
    expect(el.style.getPropertyValue('--rx')).toBe('0deg')
    expect(el.style.getPropertyValue('--ry')).toBe('0deg')
    wrapper.unmount()
  })

  it('Landing aplica coreografía de entrada a los elementos del encabezado e inicio y oscurece el fondo desde #modulos', async () => {
    const { wrapper } = await montar(LandingView, '/')

    expect(wrapper.find('header > div > div:first-of-type').classes()).toContain('hero-entrar-izq')
    expect(wrapper.find('header > div > div:last-of-type').classes()).toContain('hero-entrar-der')

    const seccionHero = wrapper.find('main > section:first-child')
    expect(seccionHero.find('p').classes()).toContain('hero-materializar')
    expect(seccionHero.find('h1').classes()).toContain('hero-materializar')
    expect(seccionHero.find('.hero-franja-metricas').exists()).toBe(true)

    const veloOscuro = wrapper.find('div.bg-\\[\\#010302\\]\\/95')
    expect(veloOscuro.exists()).toBe(true)
    expect(veloOscuro.classes()).toContain('opacity-0')

    const btnNavModulos = wrapper.findAll('header nav button').find((b) => b.text().includes('Módulos y Roles'))
    expect(btnNavModulos).toBeTruthy()
    await btnNavModulos!.trigger('click')
    await nextTick()
    expect(veloOscuro.classes()).toContain('opacity-100')
  })

  it('LiquidSculptureHero3D se monta y degrada limpiamente sin WebGL en portada oscura', async () => {
    const wrapper = mount(LiquidSculptureHero3D)
    expect(wrapper.attributes('aria-hidden')).toBe('true')
    expect(wrapper.classes()).toContain('pointer-events-none')
    wrapper.unmount()

    const { wrapper: landing } = await montar(LandingView, '/')
    expect(landing.findComponent(LiquidSculptureHero3D).exists()).toBe(true)
  })

  it('MonitorGuardianSst renderiza métricas reales y cambia de modo con botones físicos', async () => {
    const { wrapper } = await montar(MonitorGuardianSst, '/')
    expect(wrapper.text()).toContain('Guardián')
    expect(wrapper.text()).toContain('01 PHVA')

    const btnRiesgos = wrapper.findAll('button').find((b) => b.text().includes('02 RIESGOS'))
    expect(btnRiesgos).toBeTruthy()
    await btnRiesgos!.trigger('click')
    await nextTick()
    expect(wrapper.text()).toContain('F2 · MATRIZ GTC-45')

    const btnOffline = wrapper.findAll('button').find((b) => b.text().includes('03 OFFLINE'))
    expect(btnOffline).toBeTruthy()
    await btnOffline!.trigger('click')
    await nextTick()
    expect(wrapper.text()).toContain('0 ms')
  })

  it('BentoTelemetriaSst muestra distribución GTC-45, simulador de proyección PHVA y barras de telemetría con datos reales', async () => {
    const { wrapper } = await montar(BentoTelemetriaSst, '/app')
    expect(wrapper.text()).toContain('Distribución GTC-45')
    expect(wrapper.text()).toContain('Simulador de cierre')
    expect(wrapper.text()).toContain('Telemetría')

    const slider = wrapper.find('input[type="range"]')
    expect(slider.exists()).toBe(true)
    await slider.setValue('80')
    await nextTick()
    expect(wrapper.text()).toContain('80 %')
  })
})
