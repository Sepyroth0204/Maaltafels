import { beforeEach, describe, it, expect } from 'vitest'

import { useScorebord, type Scorepost } from '../useScorebord'

const { bewaar, ranglijst, plaatsVan, wis } = useScorebord()

function uitslag(extra: Partial<Omit<Scorepost, 'id' | 'datum'>> = {}) {
  return bewaar({
    naam: 'Kind',
    punten: 100,
    goed: 10,
    totaal: 10,
    tijdMs: 30000,
    tafels: [2],
    bewerking: 'maal',
    limietSeconden: 10,
    ...extra,
  })
}

describe('useScorebord', () => {
  beforeEach(wis)

  it('zet de meeste punten bovenaan', () => {
    uitslag({ naam: 'Sam', punten: 120 })
    const beste = uitslag({ naam: 'Noor', punten: 180 })
    uitslag({ naam: 'Wout', punten: 150 })

    expect(ranglijst(10).map((post) => post.naam)).toEqual(['Noor', 'Wout', 'Sam'])
    expect(plaatsVan(beste, 10)).toBe(1)
  })

  it('laat bij evenveel punten de snelste winnen', () => {
    uitslag({ naam: 'Traag', punten: 140, tijdMs: 40000 })
    uitslag({ naam: 'Snel', punten: 140, tijdMs: 22000 })

    expect(ranglijst(10).map((post) => post.naam)).toEqual(['Snel', 'Traag'])
  })

  it('houdt oefeningen van verschillende lengte uit elkaar', () => {
    uitslag({ naam: 'Tien', totaal: 10 })
    uitslag({ naam: 'Twintig', totaal: 20, punten: 300 })

    expect(ranglijst(10).map((post) => post.naam)).toEqual(['Tien'])
    expect(ranglijst(20).map((post) => post.naam)).toEqual(['Twintig'])
  })

  it('wist alle uitslagen', () => {
    uitslag()
    wis()

    expect(ranglijst(10)).toEqual([])
  })
})
