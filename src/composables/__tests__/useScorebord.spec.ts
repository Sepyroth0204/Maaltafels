import { beforeEach, describe, it, expect } from 'vitest'

import { MAX_PUNTEN, useScorebord, type Scorepost } from '../useScorebord'

const { bewaar, ranglijst, plaatsVan, wijzig, verwijder, wis } = useScorebord()

function uitslag(extra: Partial<Omit<Scorepost, 'id' | 'datum'>> = {}) {
  return bewaar({
    spel: 'maaltafels',
    naam: 'Kind',
    punten: 100,
    goed: 10,
    totaal: 10,
    tijdMs: 30000,
    oefening: 'tafel 2 ×',
    limietSeconden: 10,
    ...extra,
  })
}

describe('useScorebord', () => {
  beforeEach(() => wis())

  it('zet de meeste punten bovenaan', () => {
    uitslag({ naam: 'Sam', punten: 120 })
    const beste = uitslag({ naam: 'Noor', punten: 180 })
    uitslag({ naam: 'Wout', punten: 150 })

    expect(ranglijst('maaltafels', 10).map((post) => post.naam)).toEqual(['Noor', 'Wout', 'Sam'])
    expect(plaatsVan(beste, 'maaltafels', 10)).toBe(1)
  })

  it('laat bij evenveel punten de snelste winnen', () => {
    uitslag({ naam: 'Traag', punten: 140, tijdMs: 40000 })
    uitslag({ naam: 'Snel', punten: 140, tijdMs: 22000 })

    expect(ranglijst('maaltafels', 10).map((post) => post.naam)).toEqual(['Snel', 'Traag'])
  })

  it('houdt oefeningen van verschillende lengte uit elkaar', () => {
    uitslag({ naam: 'Tien', totaal: 10 })
    uitslag({ naam: 'Twintig', totaal: 20, punten: 300 })

    expect(ranglijst('maaltafels', 10).map((post) => post.naam)).toEqual(['Tien'])
    expect(ranglijst('maaltafels', 20).map((post) => post.naam)).toEqual(['Twintig'])
  })

  it('wist alle uitslagen', () => {
    uitslag()
    wis()

    expect(ranglijst('maaltafels', 10)).toEqual([])
  })
})

describe('handmatig bijstellen', () => {
  beforeEach(() => wis())

  it('past punten aan en sorteert de ranglijst opnieuw', () => {
    uitslag({ naam: 'Sam', punten: 120 })
    const noor = uitslag({ naam: 'Noor', punten: 100 })

    wijzig(noor, { punten: 200 })

    expect(ranglijst('maaltafels', 10).map((post) => post.naam)).toEqual(['Noor', 'Sam'])
    expect(plaatsVan(noor, 'maaltafels', 10)).toBe(1)
  })

  it('past een naam aan zonder de rest van de uitslag te raken', () => {
    const id = uitslag({ naam: 'Wout', punten: 130, goed: 9 })

    wijzig(id, { naam: '  Wouter  ' })

    const post = ranglijst('maaltafels', 10)[0]!
    expect(post.naam).toBe('Wouter')
    expect(post.punten).toBe(130)
    expect(post.goed).toBe(9)
  })

  it('houdt onmogelijke punten binnen de perken', () => {
    const id = uitslag({ punten: 100 })

    wijzig(id, { punten: -50 })
    expect(ranglijst('maaltafels', 10)[0]?.punten).toBe(0)

    wijzig(id, { punten: 12.6 })
    expect(ranglijst('maaltafels', 10)[0]?.punten).toBe(13)

    wijzig(id, { punten: 10 ** 9 })
    expect(ranglijst('maaltafels', 10)[0]?.punten).toBe(MAX_PUNTEN)
  })

  it('laat de uitslag met rust bij lege of onzinnige invoer', () => {
    const id = uitslag({ naam: 'Lotte', punten: 140 })

    wijzig(id, { naam: '   ' })
    wijzig(id, { punten: Number.NaN })

    expect(ranglijst('maaltafels', 10)[0]?.naam).toBe('Lotte')
    expect(ranglijst('maaltafels', 10)[0]?.punten).toBe(140)
  })

  it('verwijdert een losse uitslag en laat de andere staan', () => {
    const weg = uitslag({ naam: 'Weg', punten: 150 })
    uitslag({ naam: 'Blijft', punten: 120 })

    verwijder(weg)

    expect(ranglijst('maaltafels', 10).map((post) => post.naam)).toEqual(['Blijft'])
  })
})
