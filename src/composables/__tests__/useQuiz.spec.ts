import { describe, it, expect } from 'vitest'

import {
  antwoordVan,
  gemiddeldePunten,
  maakSommen,
  puntenVoor,
  reeksFactor,
  somZwaarte,
  sterrenVoor,
  tempoFactor,
  tijdTekst,
  useQuiz,
  vraagTekst,
  type Instellingen,
  type Som,
} from '../useQuiz'

const MAKKELIJK: Som = { tafel: 1, maal: 8, bewerking: 'maal' }
const ZWAAR: Som = { tafel: 7, maal: 8, bewerking: 'maal' }
const ZWAAR_DELEN: Som = { tafel: 7, maal: 8, bewerking: 'deel' }

function instellingen(extra: Partial<Instellingen> = {}): Instellingen {
  return {
    naam: 'Test',
    tafels: [4],
    aantal: 5,
    bewerking: 'maal',
    limietSeconden: 10,
    ...extra,
  }
}

describe('maakSommen', () => {
  it('maakt precies het gevraagde aantal sommen', () => {
    expect(maakSommen([3], 10, 'maal')).toHaveLength(10)
    expect(maakSommen([3, 4], 25, 'deel')).toHaveLength(25)
  })

  it('gebruikt alleen de gekozen tafels en maal 1 tot en met 10', () => {
    for (const som of maakSommen([2, 7], 40, 'beide')) {
      expect([2, 7]).toContain(som.tafel)
      expect(som.maal).toBeGreaterThanOrEqual(1)
      expect(som.maal).toBeLessThanOrEqual(10)
    }
  })

  it('geeft binnen de eerste ronde elke som van de tafel precies een keer', () => {
    const sleutels = maakSommen([6], 10, 'maal').map((som) => `${som.tafel}x${som.maal}`)
    expect(new Set(sleutels).size).toBe(10)
  })

  it('mengt maal- en deelsommen bij de keuze "beide"', () => {
    const bewerkingen = new Set(maakSommen([3], 20, 'beide').map((som) => som.bewerking))
    expect(bewerkingen).toEqual(new Set(['maal', 'deel']))
  })

  it('geeft niets terug zonder gekozen tafels', () => {
    expect(maakSommen([], 10, 'maal')).toEqual([])
  })
})

describe('sommen tonen en nakijken', () => {
  it('rekent een maalsom uit', () => {
    const som = { tafel: 7, maal: 8, bewerking: 'maal' as const }
    expect(vraagTekst(som)).toBe('7 × 8')
    expect(antwoordVan(som)).toBe(56)
  })

  it('draait een deelsom om: het product gedeeld door de tafel', () => {
    const som = { tafel: 7, maal: 8, bewerking: 'deel' as const }
    expect(vraagTekst(som)).toBe('56 : 7')
    expect(antwoordVan(som)).toBe(8)
  })
})

describe('somZwaarte', () => {
  it('laat de makkelijkste van de twee factoren beslissen', () => {
    // Hoe lastig de tafel van 7 ook is: bij x 1 of x 10 heb je er niets aan.
    expect(somZwaarte({ tafel: 7, maal: 1, bewerking: 'maal' })).toBe(0)
    expect(somZwaarte({ tafel: 7, maal: 10, bewerking: 'maal' })).toBeLessThan(0.2)
    expect(somZwaarte(ZWAAR)).toBeGreaterThan(0.9)
  })

  it('maakt de tafel van 1 nooit zwaar', () => {
    for (let maal = 1; maal <= 10; maal += 1) {
      expect(somZwaarte({ tafel: 1, maal, bewerking: 'maal' })).toBe(0)
    }
  })
})

describe('tempoFactor', () => {
  it('beloont een strakkere klok met meer punten', () => {
    expect(tempoFactor(0)).toBe(1)
    expect(tempoFactor(15)).toBeGreaterThan(tempoFactor(0))
    expect(tempoFactor(10)).toBeGreaterThan(tempoFactor(15))
    expect(tempoFactor(5)).toBeGreaterThan(tempoFactor(10))
  })
})

describe('reeksFactor', () => {
  it('geeft pas bonus vanaf drie op rij en loopt daarna trapsgewijs op', () => {
    expect(reeksFactor(1)).toBe(1)
    expect(reeksFactor(2)).toBe(1)
    expect(reeksFactor(3)).toBeCloseTo(1.1)
    expect(reeksFactor(6)).toBeCloseTo(1.2)
  })

  it('loopt niet verder op dan anderhalf keer', () => {
    expect(reeksFactor(15)).toBe(1.5)
    expect(reeksFactor(200)).toBe(1.5)
  })
})

describe('puntenVoor', () => {
  it('geeft de volle bonus bij een onmiddellijk antwoord', () => {
    expect(puntenVoor(ZWAAR, 0, 0)).toBe(39)
  })

  it('geeft nog een halve bonus halverwege de referentietijd', () => {
    expect(puntenVoor(ZWAAR, 5000, 0)).toBe(29)
  })

  it('houdt na de referentietijd alleen het vaste deel over', () => {
    expect(puntenVoor(ZWAAR, 10000, 0)).toBe(19)
    expect(puntenVoor(ZWAAR, 60000, 0)).toBe(19)
  })

  it('betaalt een zware som veel meer uit dan de tafel van 1', () => {
    expect(puntenVoor(MAKKELIJK, 0, 0)).toBe(10)
    expect(puntenVoor(ZWAAR, 0, 0)).toBeGreaterThan(3 * puntenVoor(MAKKELIJK, 0, 0))
  })

  it('rekent een toeslag voor delen', () => {
    expect(puntenVoor(ZWAAR_DELEN, 0, 0)).toBeGreaterThan(puntenVoor(ZWAAR, 0, 0))
  })

  it('meet de snelheid tegen een vaste maat, los van de gekozen klok', () => {
    // Even snel antwoorden mag onder een strakke klok nooit minder opleveren.
    expect(puntenVoor(ZWAAR, 4000, 5)).toBeGreaterThan(puntenVoor(ZWAAR, 4000, 15))
  })

  it('telt de reeksbonus mee', () => {
    expect(puntenVoor(ZWAAR, 0, 0, 3)).toBeGreaterThan(puntenVoor(ZWAAR, 0, 0, 1))
  })
})

describe('gemiddeldePunten', () => {
  it('laat vooraf zien dat zware tafels meer opleveren', () => {
    expect(gemiddeldePunten([7], 'maal', 10)).toBeGreaterThan(gemiddeldePunten([1], 'maal', 10))
    expect(gemiddeldePunten([7], 'deel', 10)).toBeGreaterThan(gemiddeldePunten([7], 'maal', 10))
  })

  it('geeft nul zonder gekozen tafels', () => {
    expect(gemiddeldePunten([], 'maal', 10)).toBe(0)
  })
})

describe('sterrenVoor', () => {
  it('deelt sterren uit volgens het percentage juist', () => {
    expect(sterrenVoor(10, 10)).toBe(3)
    expect(sterrenVoor(8, 10)).toBe(2)
    expect(sterrenVoor(5, 10)).toBe(1)
    expect(sterrenVoor(2, 10)).toBe(0)
  })

  it('deelt geen ster uit bij een lege oefening', () => {
    expect(sterrenVoor(0, 0)).toBe(0)
  })
})

describe('tijdTekst', () => {
  it('toont seconden met een komma', () => {
    expect(tijdTekst(8340)).toBe('8,3 s')
  })

  it('schakelt over op minuten vanaf een minuut', () => {
    expect(tijdTekst(75000)).toBe('1:15')
  })
})

describe('useQuiz', () => {
  it('telt goede antwoorden, punten en de langste reeks', () => {
    const quiz = useQuiz()
    quiz.start(instellingen())

    expect(quiz.fase.value).toBe('bezig')

    // Eerste twee goed, dan een fout, dan weer goed.
    for (const juistBeantwoorden of [true, true, false, true, true]) {
      const som = quiz.huidigeSom.value!
      quiz.beantwoord(juistBeantwoorden ? antwoordVan(som) : antwoordVan(som) + 1, 5000)
      quiz.volgende()
    }

    expect(quiz.fase.value).toBe('klaar')
    expect(quiz.aantalGoed.value).toBe(4)
    expect(quiz.besteReeks.value).toBe(2)
    expect(quiz.fouteSommen.value).toHaveLength(1)
    expect(quiz.tijdMs.value).toBe(25000)

    // Punten hangen nu af van welke sommen er vielen, dus tellen we ze na.
    const verwacht = quiz.beurten.value.reduce((som, beurt) => som + beurt.punten, 0)
    expect(quiz.punten.value).toBe(verwacht)
    expect(quiz.punten.value).toBeGreaterThan(0)
    expect(quiz.beurten.value.filter((beurt) => !beurt.goed)[0]?.punten).toBe(0)
  })

  it('betaalt een zware tafel beter uit dan de tafel van 1', () => {
    function speelUit(tafel: number): number {
      const quiz = useQuiz()
      quiz.start(instellingen({ tafels: [tafel], aantal: 10 }))
      while (quiz.fase.value === 'bezig') {
        quiz.beantwoord(antwoordVan(quiz.huidigeSom.value!), 4000)
        quiz.volgende()
      }
      return quiz.punten.value
    }

    // Zelfde ronde, zelfde tempo, alles juist: alleen de tafel verschilt.
    expect(speelUit(7)).toBeGreaterThan(speelUit(1))
  })

  it('geeft extra punten naarmate de reeks juiste antwoorden langer wordt', () => {
    const quiz = useQuiz()
    quiz.start(instellingen({ tafels: [7], aantal: 10 }))

    const zonderBonus: number[] = []
    while (quiz.fase.value === 'bezig') {
      const som = quiz.huidigeSom.value!
      zonderBonus.push(puntenVoor(som, 4000, 10))
      quiz.beantwoord(antwoordVan(som), 4000)
      quiz.volgende()
    }

    expect(quiz.besteReeks.value).toBe(10)
    expect(quiz.punten.value).toBeGreaterThan(zonderBonus.reduce((a, b) => a + b, 0))
  })

  it('rekent een verlopen tijd aan als fout zonder punten', () => {
    const quiz = useQuiz()
    quiz.start(instellingen())

    expect(quiz.beantwoord(null, 10000)).toBe(false)
    expect(quiz.beurten.value[0]?.punten).toBe(0)
    expect(quiz.beurten.value[0]?.gegeven).toBeNull()
    expect(quiz.reeks.value).toBe(0)
  })

  it('start een nieuwe ronde met alleen de foute sommen, buiten de wedstrijd', () => {
    const quiz = useQuiz()
    quiz.start(instellingen({ aantal: 4 }))

    while (quiz.fase.value === 'bezig') {
      quiz.beantwoord(antwoordVan(quiz.huidigeSom.value!) + 1, 3000)
      quiz.volgende()
    }
    const fouten = quiz.fouteSommen.value.map((som) => `${som.tafel}x${som.maal}`)

    quiz.oefenFouten()

    expect(quiz.fase.value).toBe('bezig')
    expect(quiz.wedstrijd.value).toBe(false)
    expect(quiz.totaal.value).toBe(4)
    expect(quiz.punten.value).toBe(0)
    expect(quiz.sommen.value.map((som) => `${som.tafel}x${som.maal}`).sort()).toEqual(fouten.sort())
  })

  it('onthoudt de instellingen voor een nieuwe ronde', () => {
    const quiz = useQuiz()
    quiz.start(instellingen({ naam: 'Lotte', tafels: [3, 9], aantal: 10, bewerking: 'deel' }))
    quiz.opnieuw()

    expect(quiz.instellingen.value.naam).toBe('Lotte')
    expect(quiz.totaal.value).toBe(10)
    expect(quiz.wedstrijd.value).toBe(true)
    expect(quiz.sommen.value.every((som) => som.bewerking === 'deel')).toBe(true)
  })
})
