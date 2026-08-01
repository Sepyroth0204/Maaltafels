import { beforeEach, describe, it, expect } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createRouter, createMemoryHistory, type Router } from 'vue-router'

import App from '../App.vue'
import { TABBLADEN } from '../router'
import HomeView from '../views/HomeView.vue'
import FransView from '../views/FransView.vue'
import DashboardView from '../views/DashboardView.vue'
import { useScorebord } from '@/composables/useScorebord'
import { useBeheer } from '@/composables/useBeheer'

const { wis } = useScorebord()
const { vergrendel } = useBeheer()

/** Dezelfde routes als de app, maar zonder browsergeschiedenis. */
function maakRouter(): Router {
  return createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', redirect: '/maaltafels' },
      { path: '/maaltafels', component: HomeView },
      { path: '/frans', component: FransView },
      { path: '/dashboard', component: DashboardView },
      { path: '/:pad(.*)*', redirect: '/maaltafels' },
    ],
  })
}

async function opPad(pad: string) {
  const router = maakRouter()
  router.push(pad)
  await router.isReady()
  const wrapper = mount(App, { global: { plugins: [router] } })
  await wrapper.vm.$nextTick()
  return { wrapper, router }
}

describe('tabbladen', () => {
  beforeEach(() => {
    wis()
    vergrendel()
  })

  it('toont een tabblad per oefening', async () => {
    const { wrapper } = await opPad('/maaltafels')
    const tabs = wrapper.findAll('.tab')

    expect(tabs).toHaveLength(TABBLADEN.length)
    expect(tabs.map((tab) => tab.text())).toEqual(['Maaltafels', 'Franse woordjes', 'Dashboard'])
  })

  it('markeert precies één tabblad als actief', async () => {
    const { wrapper } = await opPad('/frans')
    const actief = wrapper.findAll('.tab').filter((tab) => tab.classes('router-link-exact-active'))

    expect(actief).toHaveLength(1)
    expect(actief[0]?.text()).toBe('Franse woordjes')
  })

  it('zet de juiste kop boven elk tabblad', async () => {
    expect((await opPad('/maaltafels')).wrapper.get('h1').text()).toBe('Maaltafels oefenen')
    expect((await opPad('/frans')).wrapper.get('h1').text()).toBe('Franse woordjes')
    expect((await opPad('/dashboard')).wrapper.get('h1').text()).toBe('Dashboard')
  })

  it('stuurt de oude beginpagina door naar de maaltafels', async () => {
    const { router } = await opPad('/')

    expect(router.currentRoute.value.path).toBe('/maaltafels')
  })

  it('stuurt een onbekend adres door naar de maaltafels', async () => {
    const { router } = await opPad('/bestaat-niet')

    expect(router.currentRoute.value.path).toBe('/maaltafels')
  })

  it('laat het juiste scherm zien per tabblad', async () => {
    expect((await opPad('/maaltafels')).wrapper.findComponent(HomeView).exists()).toBe(true)
    expect((await opPad('/frans')).wrapper.findComponent(FransView).exists()).toBe(true)
    expect((await opPad('/dashboard')).wrapper.findComponent(DashboardView).exists()).toBe(true)
  })

  it('wisselt van scherm bij het klikken op een tab', async () => {
    const { wrapper, router } = await opPad('/maaltafels')

    await wrapper.findAll('.tab')[1]!.trigger('click')
    await flushPromises()

    expect(router.currentRoute.value.path).toBe('/frans')
    expect(wrapper.get('h1').text()).toBe('Franse woordjes')
  })
})
