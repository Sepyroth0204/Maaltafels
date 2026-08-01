import { beforeEach, describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import { createRouter, createMemoryHistory } from 'vue-router'

import DashboardView from '../DashboardView.vue'
import { useScorebord, type Scorepost } from '@/composables/useScorebord'
import { PINCODE, useBeheer } from '@/composables/useBeheer'

const { bewaar, posten, wis } = useScorebord()
const { vergrendel } = useBeheer()

function uitslag(extra: Partial<Omit<Scorepost, 'id' | 'datum'>> = {}) {
  return bewaar({
    spel: 'maaltafels',
    naam: 'Noor',
    punten: 150,
    goed: 9,
    totaal: 10,
    tijdMs: 30000,
    oefening: 'tafel 7 ×',
    limietSeconden: 10,
    ...extra,
  })
}

/** Het dashboard bevat RouterLinks, dus er moet een router bij. */
function dashboard() {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', component: { template: '<div />' } },
      { path: '/maaltafels', component: { template: '<div />' } },
      { path: '/frans', component: { template: '<div />' } },
    ],
  })
  return mount(DashboardView, { global: { plugins: [router] } })
}

function knop(wrapper: ReturnType<typeof dashboard>, opschrift: string) {
  const gevonden = wrapper.findAll('button').find((b) => b.text() === opschrift)
  if (!gevonden) throw new Error(`Geen knop met opschrift "${opschrift}"`)
  return gevonden
}

describe('DashboardView', () => {
  beforeEach(() => {
    wis()
    vergrendel()
  })

  it('meldt netjes dat er nog niets gespeeld is', () => {
    const wrapper = dashboard()

    expect(wrapper.get('.leeg').text()).toContain('Nog niets gespeeld')
  })

  it('toont een kaart per oefening met de beste ronde', async () => {
    uitslag({ naam: 'Sam', punten: 220 })
    uitslag({ spel: 'frans', naam: 'Noor', punten: 400, oefening: 'kleuren · FR → NL' })

    const wrapper = dashboard()
    const kaarten = wrapper.findAll('.kaart')

    expect(kaarten).toHaveLength(2)
    expect(kaarten[0]?.text()).toContain('220')
    expect(kaarten[0]?.text()).toContain('Sam')
    expect(kaarten[1]?.text()).toContain('400')
  })

  it('zet elke speler één keer in de tabel, over beide spellen heen', () => {
    uitslag({ naam: 'Noor', punten: 100 })
    uitslag({ naam: 'Noor', spel: 'frans', punten: 300 })
    uitslag({ naam: 'Sam', punten: 50 })

    const wrapper = dashboard()
    const rijen = wrapper.findAll('tbody tr')

    expect(rijen).toHaveLength(2)
    expect(rijen[0]?.text()).toContain('Noor')
    expect(rijen[0]?.text()).toContain('400')
  })

  it('toont de laatste uitslagen met een merkje per spel', () => {
    uitslag({ spel: 'frans', oefening: 'kleuren · FR → NL' })

    const wrapper = dashboard()

    expect(wrapper.get('.merk--frans').text()).toBe('FR')
    expect(wrapper.get('.recent__detail').text()).toContain('kleuren')
  })

  it('houdt de wisknoppen achter de pincode', async () => {
    uitslag()
    const wrapper = dashboard()

    expect(wrapper.find('.opties').exists()).toBe(false)

    await knop(wrapper, 'Ontgrendelen').trigger('click')
    await wrapper.get('#dashboard-pincode').setValue('1234')
    expect(wrapper.find('.pin__fout').exists()).toBe(true)
    expect(wrapper.find('.opties').exists()).toBe(false)

    await wrapper.get('#dashboard-pincode').setValue(PINCODE)
    expect(wrapper.find('.opties').exists()).toBe(true)
  })

  it('vraagt eerst om bevestiging voordat er iets gewist wordt', async () => {
    uitslag()
    uitslag({ spel: 'frans', oefening: 'kleuren · FR → NL' })

    const wrapper = dashboard()
    await knop(wrapper, 'Ontgrendelen').trigger('click')
    await wrapper.get('#dashboard-pincode').setValue(PINCODE)

    await knop(wrapper, 'Maaltafelscores wissen').trigger('click')
    // Nog niets weg zolang er niet bevestigd is.
    expect(posten.value).toHaveLength(2)
    expect(wrapper.get('.bevestig').text()).toContain('maaltafeluitslagen')

    await knop(wrapper, 'Ja, wissen').trigger('click')

    expect(posten.value).toHaveLength(1)
    expect(posten.value[0]?.spel).toBe('frans')
  })

  it('laat een bevestiging weer intrekken', async () => {
    uitslag()
    const wrapper = dashboard()
    await knop(wrapper, 'Ontgrendelen').trigger('click')
    await wrapper.get('#dashboard-pincode').setValue(PINCODE)

    await knop(wrapper, 'Alles wissen').trigger('click')
    await knop(wrapper, 'Annuleren').trigger('click')

    expect(wrapper.find('.bevestig').exists()).toBe(false)
    expect(posten.value).toHaveLength(1)
  })

  it('wist met "Alles wissen" beide borden', async () => {
    uitslag()
    uitslag({ spel: 'frans', oefening: 'kleuren · FR → NL' })

    const wrapper = dashboard()
    await knop(wrapper, 'Ontgrendelen').trigger('click')
    await wrapper.get('#dashboard-pincode').setValue(PINCODE)
    await knop(wrapper, 'Alles wissen').trigger('click')
    await knop(wrapper, 'Ja, wissen').trigger('click')

    expect(posten.value).toEqual([])
  })
})
