import { beforeEach, describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'

import ScoreBord from '../ScoreBord.vue'
import { PINCODE, useBeheer } from '@/composables/useBeheer'
import type { Scorepost } from '@/composables/useScorebord'

const { vergrendel } = useBeheer()

function post(extra: Partial<Scorepost> = {}): Scorepost {
  return {
    id: 'a1',
    spel: 'maaltafels',
    naam: 'Noor',
    punten: 150,
    goed: 9,
    totaal: 10,
    tijdMs: 30000,
    oefening: 'tafel 7 ×',
    limietSeconden: 10,
    datum: '2026-08-01T10:00:00.000Z',
    ...extra,
  }
}

function bord(posten: Scorepost[] = [post()]) {
  return mount(ScoreBord, { props: { posten, aantal: 10 } })
}

/** Typt de code in het pinveld; bij vier cijfers dient het zichzelf in. */
async function typPin(wrapper: ReturnType<typeof bord>, code: string) {
  const veld = wrapper.get('#pincode')
  await veld.setValue(code)
}

describe('ScoreBord', () => {
  beforeEach(vergrendel)

  it('toont de ranglijst op slot, zonder invoervelden', () => {
    const wrapper = bord()

    expect(wrapper.text()).toContain('Noor')
    expect(wrapper.text()).toContain('150')
    expect(wrapper.find('input').exists()).toBe(false)
    expect(wrapper.get('.wis').text()).toBe('Bijstellen')
  })

  it('vraagt om een pincode voordat er iets bijgesteld kan worden', async () => {
    const wrapper = bord()
    await wrapper.get('.wis').trigger('click')

    expect(wrapper.find('#pincode').exists()).toBe(true)
    expect(wrapper.find('.veld--punten').exists()).toBe(false)
  })

  it('blijft dicht na een verkeerde code', async () => {
    const wrapper = bord()
    await wrapper.get('.wis').trigger('click')
    await typPin(wrapper, '1234')

    expect(wrapper.get('.pin__fout').text()).toContain('Verkeerde code')
    expect(wrapper.find('.veld--punten').exists()).toBe(false)
  })

  it('opent de bewerkmodus met de juiste code', async () => {
    const wrapper = bord()
    await wrapper.get('.wis').trigger('click')
    await typPin(wrapper, PINCODE)

    expect(wrapper.find('#pincode').exists()).toBe(false)
    expect(wrapper.get('.veld--naam').element).toHaveProperty('value', 'Noor')
    expect(wrapper.get('.veld--punten').element).toHaveProperty('value', '150')
    expect(wrapper.get('.wis').text()).toBe('Klaar')
  })

  async function openBewerkmodus(posten?: Scorepost[]) {
    const wrapper = bord(posten)
    await wrapper.get('.wis').trigger('click')
    await typPin(wrapper, PINCODE)
    return wrapper
  }

  it('meldt een bijgestelde puntenstand', async () => {
    const wrapper = await openBewerkmodus()
    await wrapper.get('.veld--punten').setValue('275')

    expect(wrapper.emitted('wijzigen')?.[0]).toEqual(['a1', { punten: 275 }])
  })

  it('rondt af en knipt negatieve punten weg', async () => {
    const wrapper = await openBewerkmodus()
    await wrapper.get('.veld--punten').setValue('-8')

    expect(wrapper.emitted('wijzigen')?.[0]).toEqual(['a1', { punten: 0 }])
  })

  it('meldt een bijgestelde naam zonder omringende spaties', async () => {
    const wrapper = await openBewerkmodus()
    await wrapper.get('.veld--naam').setValue('  Noortje  ')

    expect(wrapper.emitted('wijzigen')?.[0]).toEqual(['a1', { naam: 'Noortje' }])
  })

  it('meldt niets bij een leeggemaakt naamveld', async () => {
    const wrapper = await openBewerkmodus()
    await wrapper.get('.veld--naam').setValue('   ')

    expect(wrapper.emitted('wijzigen')).toBeUndefined()
    expect(wrapper.get('.veld--naam').element).toHaveProperty('value', 'Noor')
  })

  it('meldt een verwijdering', async () => {
    const wrapper = await openBewerkmodus()
    await wrapper.get('.weg').trigger('click')

    expect(wrapper.emitted('verwijderen')?.[0]).toEqual(['a1'])
  })

  it('zet de wisknop pas achter de pincode', async () => {
    const wrapper = bord()
    expect(wrapper.find('.beheer__wis').exists()).toBe(false)

    await wrapper.get('.wis').trigger('click')
    await typPin(wrapper, PINCODE)
    await wrapper.get('.beheer__wis').trigger('click')

    expect(wrapper.emitted('wissen')).toHaveLength(1)
  })

  it('laat in de bewerkmodus ook de uitslagen buiten de top zien', async () => {
    const veel = Array.from({ length: 12 }, (_, i) =>
      post({ id: `p${i}`, naam: `Kind ${i}`, punten: 200 - i }),
    )

    const wrapper = bord(veel)
    expect(wrapper.findAll('.post')).toHaveLength(10)

    await wrapper.get('.wis').trigger('click')
    await typPin(wrapper, PINCODE)

    expect(wrapper.findAll('.post')).toHaveLength(12)
  })
})
