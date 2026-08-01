import { beforeEach, describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'

import TafelKiezer from '../TafelKiezer.vue'
import ScoreBord from '../ScoreBord.vue'
import { PINCODE, useBeheer } from '@/composables/useBeheer'
import { useScorebord, type Scorepost } from '@/composables/useScorebord'

const { vergrendel } = useBeheer()
const { bewaar, wis } = useScorebord()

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

function kiezer() {
  return mount(TafelKiezer)
}

/** De knop met precies dit opschrift; tegels en keuzeknoppen zijn allemaal buttons. */
function knop(wrapper: ReturnType<typeof kiezer>, opschrift: string) {
  const gevonden = wrapper.findAll('button').find((b) => b.text() === opschrift)
  if (!gevonden) throw new Error(`Geen knop met opschrift "${opschrift}"`)
  return gevonden
}

describe('TafelKiezer · scorebord in het beginscherm', () => {
  beforeEach(() => {
    wis()
    vergrendel()
  })

  it('houdt het bord dichtgeklapt tot je erom vraagt', () => {
    uitslag()
    const wrapper = kiezer()

    expect(wrapper.findComponent(ScoreBord).exists()).toBe(false)
    expect(knop(wrapper, 'Scorebord bekijken').exists()).toBe(true)
  })

  it('klapt het bord open en weer dicht', async () => {
    uitslag()
    const wrapper = kiezer()

    await knop(wrapper, 'Scorebord bekijken').trigger('click')
    expect(wrapper.findComponent(ScoreBord).exists()).toBe(true)
    expect(wrapper.text()).toContain('Noor')

    await knop(wrapper, 'Scorebord verbergen').trigger('click')
    expect(wrapper.findComponent(ScoreBord).exists()).toBe(false)
  })

  it('toont de ranglijst van het gekozen aantal sommen', async () => {
    uitslag({ naam: 'Tien', totaal: 10 })
    uitslag({ naam: 'Twintig', totaal: 20, punten: 300 })

    const wrapper = kiezer()
    await knop(wrapper, 'Scorebord bekijken').trigger('click')

    expect(wrapper.text()).toContain('Tien')
    expect(wrapper.text()).not.toContain('Twintig')

    await knop(wrapper, '20').trigger('click')

    expect(wrapper.text()).toContain('Twintig')
    expect(wrapper.text()).not.toContain('Tien')
  })

  it('laat zonder pincode alleen kijken, niet wijzigen', async () => {
    uitslag()
    const wrapper = kiezer()
    await knop(wrapper, 'Scorebord bekijken').trigger('click')

    expect(wrapper.text()).toContain('Noor')
    expect(wrapper.find('.veld--naam').exists()).toBe(false)
    expect(wrapper.find('.veld--punten').exists()).toBe(false)
    expect(wrapper.find('.weg').exists()).toBe(false)
    expect(wrapper.find('.beheer__wis').exists()).toBe(false)
  })

  it('geeft na de pincode wel toegang tot wijzigen', async () => {
    const id = uitslag()
    const wrapper = kiezer()
    await knop(wrapper, 'Scorebord bekijken').trigger('click')
    await knop(wrapper, 'Bijstellen').trigger('click')
    await wrapper.get('#pincode').setValue(PINCODE)

    expect(wrapper.find('.veld--punten').exists()).toBe(true)

    await wrapper.get('.veld--punten').setValue('275')

    // Het startscherm schrijft de wijziging meteen naar het gedeelde scorebord.
    expect(useScorebord().posten.value.find((post) => post.id === id)?.punten).toBe(275)
  })

  it('verwijdert een uitslag vanuit het beginscherm', async () => {
    const id = uitslag()
    const wrapper = kiezer()
    await knop(wrapper, 'Scorebord bekijken').trigger('click')
    await knop(wrapper, 'Bijstellen').trigger('click')
    await wrapper.get('#pincode').setValue(PINCODE)
    await wrapper.get('.weg').trigger('click')

    expect(useScorebord().posten.value.find((post) => post.id === id)).toBeUndefined()
  })
})
