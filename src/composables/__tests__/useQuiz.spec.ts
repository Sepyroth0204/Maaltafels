import { describe, it, expect } from 'vitest'

import {
  antwoordVan,
  maakSommen,
  puntenVoor,
  sterrenVoor,
  tijdTekst,
  useQuiz,
  vraagTekst,
  type Instellingen,
} from '../useQuiz'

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

describe('puntenVoor', () => {
  it('geeft de volle bonus bij een onmiddellijk antwoord', () => {
    expect(puntenVoor(0, 10)).toBe(20)
  })

  it('geeft nog een halve bonus halverwege de tijd', () => {
    expect(puntenVoor(5000, 10)).toBe(15)
  })

  it('geeft geen bonus meer als de tijd bijna op is', () => {
    expect(puntenVoor(10000, 10)).toBe(10)
  })

  it('meet zonder klok af tegen de referentietijd', () => {
    expect(puntenVoor(0, 0)).toBe(20)
    expect(puntenVoor(15000, 0)).toBe(10)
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
    // Vier juiste antwoorden op de helft van de tijd: 4 x 15 punten.
    expect(quiz.punten.value).toBe(60)
    expect(quiz.tijdMs.value).toBe(25000)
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
