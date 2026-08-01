import { beforeEach, describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'

import FransView from '../FransView.vue'
import { useScorebord } from '@/composables/useScorebord'
import { useBeheer } from '@/composables/useBeheer'
import { antwoordenVan, opgaveVan, type Vraag } from '@/composables/useWoorden'
import { ALLE_WOORDEN } from '@/data/franseWoorden'

const { posten, wis } = useScorebord()
const { vergrendel } = useBeheer()

type Wrapper = ReturnType<typeof mount<typeof FransView>>

function knop(wrapper: Wrapper, opschrift: string) {
  const gevonden = wrapper.findAll('button').find((b) => b.text() === opschrift)
  if (!gevonden) throw new Error(`Geen knop met opschrift "${opschrift}"`)
  return gevonden
}

/** Het juiste antwoord opzoeken bij wat er in beeld staat. */
function juistAntwoordVoor(opgave: string): string {
  const woord = ALLE_WOORDEN.find((w) => w.fr === opgave || w.nl === opgave)
  if (!woord) throw new Error(`Onbekende opgave: ${opgave}`)
  // De richting volgt uit welke kant er getoond wordt.
  const vraag: Vraag = {
    woord,
    richting: woord.fr === opgave ? 'frnl' : 'nlfr',
    themaId: '',
  }
  return antwoordenVan(vraag)[0]!
}

async function speelRonde(wrapper: Wrapper, goedAntwoorden: boolean) {
  while (wrapper.find('.antwoord').exists()) {
    const opgave = wrapper.get('.opgave').text()
    const antwoord = goedAntwoorden ? juistAntwoordVoor(opgave) : 'zeker niet juist'
    await wrapper.get('.antwoord').setValue(antwoord)
    await knop(wrapper, 'Controleer').trigger('click')
    await knop(wrapper, 'Verder').trigger('click')
  }
}

async function startRonde(naam = 'Testkind') {
  const wrapper = mount(FransView)
  await wrapper.get('.naam input').setValue(naam)
  await knop(wrapper, 'Starten').trigger('click')
  return wrapper
}

describe('FransView', () => {
  beforeEach(() => {
    wis()
    vergrendel()
  })

  it('begint bij het keuzescherm en start pas met een naam', async () => {
    const wrapper = mount(FransView)

    expect(wrapper.find('.themas').exists()).toBe(true)
    expect(knop(wrapper, 'Starten').attributes('disabled')).toBeDefined()

    await wrapper.get('.naam input').setValue('Noor')
    expect(knop(wrapper, 'Starten').attributes('disabled')).toBeUndefined()
  })

  it('toont een opgave met invoerveld zodra de ronde loopt', async () => {
    const wrapper = await startRonde()

    expect(wrapper.get('.opgave').text().length).toBeGreaterThan(0)
    expect(wrapper.find('.antwoord').exists()).toBe(true)
    expect(wrapper.text()).toContain('Woord 1 van 10')
  })

  it('speelt een volle ronde uit en zet de uitslag op het Franse scorebord', async () => {
    const wrapper = await startRonde('Noor')
    await speelRonde(wrapper, true)

    expect(wrapper.text()).toContain('punten')

    const franse = posten.value.filter((post) => post.spel === 'frans')
    expect(franse).toHaveLength(1)
    expect(franse[0]?.naam).toBe('Noor')
    expect(franse[0]?.goed).toBe(10)
    expect(franse[0]?.totaal).toBe(10)
    expect(franse[0]?.punten).toBeGreaterThan(0)
    expect(franse[0]?.oefening).toContain('FR → NL')
  })

  it('bewaart ook een ronde vol fouten, met nul punten', async () => {
    const wrapper = await startRonde()
    await speelRonde(wrapper, false)

    const franse = posten.value.filter((post) => post.spel === 'frans')
    expect(franse).toHaveLength(1)
    expect(franse[0]?.goed).toBe(0)
    expect(franse[0]?.punten).toBe(0)
  })

  it('biedt na fouten een extra ronde aan die niet meetelt', async () => {
    const wrapper = await startRonde()
    await speelRonde(wrapper, false)

    await knop(wrapper, 'Oefen de 10 fouten').trigger('click')
    expect(wrapper.find('.antwoord').exists()).toBe(true)

    await speelRonde(wrapper, true)

    // Nog steeds één uitslag: de extra ronde telt bewust niet mee.
    expect(posten.value.filter((post) => post.spel === 'frans')).toHaveLength(1)
    expect(wrapper.text()).toContain('telt niet mee')
  })

  it('toont bij een misser het juiste antwoord', async () => {
    const wrapper = await startRonde()
    const opgave = wrapper.get('.opgave').text()

    await wrapper.get('.antwoord').setValue('zeker niet juist')
    await knop(wrapper, 'Controleer').trigger('click')

    expect(wrapper.get('.feedback__fout').text()).toContain(juistAntwoordVoor(opgave))
  })

  it('houdt het Franse bord los van het maaltafelbord', async () => {
    const wrapper = await startRonde()
    await speelRonde(wrapper, true)

    expect(posten.value.filter((post) => post.spel === 'maaltafels')).toHaveLength(0)
  })
})

describe('de opgaven zelf', () => {
  it('vraagt standaard van het Frans naar het Nederlands', async () => {
    const wrapper = await mount(FransView)
    await wrapper.get('.naam input').setValue('Noor')
    await knop(wrapper, 'Starten').trigger('click')

    expect(wrapper.get('.richting').text()).toContain('Nederlands')

    const opgave = wrapper.get('.opgave').text()
    expect(ALLE_WOORDEN.some((woord) => woord.fr === opgave)).toBe(true)
  })

  it('kan de vraagkant omdraaien', () => {
    const woord = { fr: 'une école', nl: 'een school' }
    expect(opgaveVan({ woord, richting: 'frnl', themaId: '' })).toBe('une école')
    expect(opgaveVan({ woord, richting: 'nlfr', themaId: '' })).toBe('een school')
  })
})
