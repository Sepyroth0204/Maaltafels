import { describe, it, expect } from 'vitest'

import { datumTekst, perSpeler, vatSamen } from '../useOverzicht'
import type { Scorepost } from '../useScorebord'

function post(extra: Partial<Scorepost> = {}): Scorepost {
  return {
    id: Math.random().toString(36).slice(2),
    spel: 'maaltafels',
    naam: 'Noor',
    punten: 100,
    goed: 8,
    totaal: 10,
    tijdMs: 30000,
    oefening: 'tafel 7 ×',
    limietSeconden: 10,
    datum: '2026-08-01T10:00:00.000Z',
    ...extra,
  }
}

describe('vatSamen', () => {
  it('geeft een lege samenvatting als er nog niets gespeeld is', () => {
    const vat = vatSamen([], 'frans')

    expect(vat.rondes).toBe(0)
    expect(vat.bestePunten).toBe(0)
    expect(vat.besteNaam).toBe('')
    expect(vat.percentageJuist).toBe(0)
    expect(vat.laatsteDatum).toBeUndefined()
  })

  it('telt alleen de uitslagen van het gevraagde spel', () => {
    const posten = [
      post({ spel: 'maaltafels', punten: 100 }),
      post({ spel: 'frans', punten: 500, naam: 'Sam' }),
    ]

    expect(vatSamen(posten, 'maaltafels').rondes).toBe(1)
    expect(vatSamen(posten, 'maaltafels').bestePunten).toBe(100)
    expect(vatSamen(posten, 'frans').bestePunten).toBe(500)
    expect(vatSamen(posten, 'frans').besteNaam).toBe('Sam')
  })

  it('rekent het percentage juist over alle rondes samen', () => {
    const posten = [post({ goed: 10, totaal: 10 }), post({ goed: 5, totaal: 10 })]

    expect(vatSamen(posten, 'maaltafels').percentageJuist).toBe(75)
    expect(vatSamen(posten, 'maaltafels').totaalPunten).toBe(200)
  })

  it('neemt de datum van de bovenste uitslag als laatste keer', () => {
    const posten = [
      post({ datum: '2026-08-01T10:00:00.000Z' }),
      post({ datum: '2026-07-01T10:00:00.000Z' }),
    ]

    expect(vatSamen(posten, 'maaltafels').laatsteDatum).toBe('2026-08-01T10:00:00.000Z')
  })
})

describe('perSpeler', () => {
  it('telt de rondes en punten per speler op', () => {
    const rijen = perSpeler([
      post({ naam: 'Noor', punten: 100 }),
      post({ naam: 'Noor', punten: 150 }),
      post({ naam: 'Sam', punten: 120 }),
    ])

    expect(rijen).toHaveLength(2)
    expect(rijen[0]?.naam).toBe('Noor')
    expect(rijen[0]?.rondes).toBe(2)
    expect(rijen[0]?.punten).toBe(250)
  })

  it('houdt de beste ronde per spel apart bij', () => {
    const rijen = perSpeler([
      post({ naam: 'Noor', spel: 'maaltafels', punten: 100 }),
      post({ naam: 'Noor', spel: 'frans', punten: 300 }),
      post({ naam: 'Noor', spel: 'frans', punten: 200 }),
    ])

    expect(rijen[0]?.beste.maaltafels).toBe(100)
    expect(rijen[0]?.beste.frans).toBe(300)
  })

  it('laat een spel dat nog niet gespeeld is op nul staan', () => {
    const rijen = perSpeler([post({ naam: 'Sam', spel: 'maaltafels', punten: 90 })])

    expect(rijen[0]?.beste.frans).toBe(0)
  })

  it('ziet namen die alleen in hoofdletters verschillen als dezelfde speler', () => {
    const rijen = perSpeler([
      post({ naam: 'Noor', punten: 100 }),
      post({ naam: ' noor ', punten: 50 }),
    ])

    expect(rijen).toHaveLength(1)
    expect(rijen[0]?.naam).toBe('Noor')
    expect(rijen[0]?.punten).toBe(150)
  })

  it('zet de meeste punten bovenaan', () => {
    const rijen = perSpeler([
      post({ naam: 'Weinig', punten: 10 }),
      post({ naam: 'Veel', punten: 900 }),
    ])

    expect(rijen.map((rij) => rij.naam)).toEqual(['Veel', 'Weinig'])
  })
})

describe('datumTekst', () => {
  it('geeft een streepje zonder datum', () => {
    expect(datumTekst()).toBe('—')
    expect(datumTekst('geen datum')).toBe('—')
  })

  it('toont dag en maand', () => {
    expect(datumTekst('2026-08-01T10:00:00.000Z')).toContain('1')
  })
})
