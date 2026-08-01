import { beforeEach, describe, it, expect, vi } from 'vitest'

const V2 = 'maaltafels-scorebord-v2'
const V3 = 'maaltafels-scorebord-v3'

/**
 * De gedeelde lijst wordt bij het laden van de module uit localStorage gevuld,
 * dus elke test zet de opslag klaar en laadt de module daarna opnieuw.
 */
async function laad() {
  vi.resetModules()
  return import('../useScorebord')
}

function oudeUitslag(extra: Record<string, unknown> = {}) {
  return {
    id: 'oud-1',
    naam: 'Noor',
    punten: 140,
    goed: 9,
    totaal: 10,
    tijdMs: 30000,
    tafels: [3, 7],
    bewerking: 'maal',
    limietSeconden: 10,
    datum: '2026-07-01T10:00:00.000Z',
    ...extra,
  }
}

describe('migratie van scorebord v2 naar v3', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('neemt oude uitslagen over als maaltafels', async () => {
    localStorage.setItem(V2, JSON.stringify([oudeUitslag()]))

    const { useScorebord } = await laad()
    const lijst = useScorebord().ranglijst('maaltafels', 10)

    expect(lijst).toHaveLength(1)
    expect(lijst[0]?.naam).toBe('Noor')
    expect(lijst[0]?.punten).toBe(140)
    expect(lijst[0]?.spel).toBe('maaltafels')
  })

  it('maakt van de oude tafels een leesbare omschrijving', async () => {
    localStorage.setItem(
      V2,
      JSON.stringify([
        oudeUitslag({ id: 'a', tafels: [3, 7], bewerking: 'maal' }),
        oudeUitslag({ id: 'b', tafels: [5], bewerking: 'deel', punten: 130 }),
        oudeUitslag({
          id: 'c',
          tafels: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
          bewerking: 'beide',
          punten: 120,
        }),
      ]),
    )

    const { useScorebord } = await laad()
    const omschrijvingen = useScorebord()
      .ranglijst('maaltafels', 10)
      .map((post) => post.oefening)

    expect(omschrijvingen).toEqual(['tafels 3, 7 ×', 'tafel 5 :', 'alle tafels × :'])
  })

  it('laat de v2-sleutel ongemoeid, zodat er niets verloren gaat', async () => {
    localStorage.setItem(V2, JSON.stringify([oudeUitslag()]))

    await laad()

    expect(localStorage.getItem(V2)).not.toBeNull()
  })

  it('gebruikt v3 zodra die bestaat en negeert v2 dan', async () => {
    localStorage.setItem(V2, JSON.stringify([oudeUitslag({ naam: 'Oud' })]))
    localStorage.setItem(
      V3,
      JSON.stringify([
        {
          id: 'nieuw-1',
          spel: 'frans',
          naam: 'Nieuw',
          punten: 200,
          goed: 10,
          totaal: 10,
          tijdMs: 40000,
          oefening: 'kleuren · FR → NL',
          limietSeconden: 0,
          datum: '2026-08-01T10:00:00.000Z',
        },
      ]),
    )

    const { useScorebord } = await laad()
    const bord = useScorebord()

    expect(bord.posten.value).toHaveLength(1)
    expect(bord.ranglijst('frans', 10)[0]?.naam).toBe('Nieuw')
    expect(bord.ranglijst('maaltafels', 10)).toEqual([])
  })

  it('begint leeg als er niets in de opslag staat', async () => {
    const { useScorebord } = await laad()

    expect(useScorebord().posten.value).toEqual([])
  })

  it('laat zich niet omvergooien door onzin in de opslag', async () => {
    localStorage.setItem(V3, '{ dit is geen json')

    const { useScorebord } = await laad()

    expect(useScorebord().posten.value).toEqual([])
  })
})
