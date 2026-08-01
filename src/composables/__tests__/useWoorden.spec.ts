import { describe, it, expect } from 'vitest'

import {
  alleVragen,
  antwoordTekst,
  gemiddeldePunten,
  isJuist,
  maakVragen,
  normaliseer,
  oefeningTekst,
  opgaveVan,
  puntenVoor,
  useWoorden,
  woordZwaarte,
  type Vraag,
  type WoordInstellingen,
} from '../useWoorden'
import { THEMAS } from '@/data/franseWoorden'

function vraag(fr: string, nl: string, richting: 'frnl' | 'nlfr' = 'frnl'): Vraag {
  return { woord: { fr, nl }, richting, themaId: 'test' }
}

const KORT = vraag('oui', 'ja')
const ZIN = vraag('Prenez la première rue à droite.', 'Neem de eerste straat rechts.')

function instellingen(extra: Partial<WoordInstellingen> = {}): WoordInstellingen {
  return {
    naam: 'Test',
    themaIds: ['kleuren'],
    aantal: 5,
    richting: 'frnl',
    limietSeconden: 0,
    ...extra,
  }
}

describe('de woordenlijst zelf', () => {
  it('heeft in elk thema woorden met beide kanten ingevuld', () => {
    for (const thema of THEMAS) {
      expect(thema.woorden.length).toBeGreaterThan(0)
      // Een leeg veld zou een onbeantwoordbare vraag opleveren.
      const leeg = thema.woorden.filter((woord) => woord.fr.trim() === '' || woord.nl.trim() === '')
      expect(leeg).toEqual([])
    }
  })

  it('gebruikt overal een eigen id', () => {
    const ids = THEMAS.map((thema) => thema.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('heeft geen dubbele Franse woorden binnen een thema', () => {
    const dubbel = THEMAS.filter((thema) => {
      const fr = thema.woorden.map((woord) => woord.fr)
      return new Set(fr).size !== fr.length
    })
    expect(dubbel.map((thema) => thema.id)).toEqual([])
  })
})

describe('normaliseer', () => {
  it('haalt accenten, hoofdletters en leestekens weg', () => {
    expect(normaliseer('  À Bientôt!  ')).toBe('a bientot')
    expect(normaliseer('une ÉCOLE')).toBe('une ecole')
  })

  it('trekt dubbele spaties samen', () => {
    expect(normaliseer('un   grand   pere')).toBe('un grand pere')
  })
})

describe('isJuist', () => {
  it('rekent het exacte antwoord goed', () => {
    expect(isJuist(vraag('une école', 'een school'), 'een school')).toBe(true)
  })

  it('vergeeft accenten en hoofdletters', () => {
    // Bij nlfr staat het Nederlands in beeld en typt het kind het Frans.
    expect(isJuist(vraag('une école', 'een school', 'nlfr'), 'une ecole')).toBe(true)
    expect(isJuist(vraag('une école', 'een school', 'nlfr'), 'UNE ÉCOLE')).toBe(true)
  })

  it('laat het lidwoord weg mogen', () => {
    expect(isJuist(vraag('une école', 'een school'), 'school')).toBe(true)
    expect(isJuist(vraag('une école', 'een school', 'nlfr'), 'ecole')).toBe(true)
  })

  it('keurt elk van de opgegeven varianten goed', () => {
    const groet = vraag('Bonjour!', 'Goeiedag!|Hallo!|Dag!')
    expect(isJuist(groet, 'hallo')).toBe(true)
    expect(isJuist(groet, 'Dag!')).toBe(true)
    expect(isJuist(groet, 'goeiedag')).toBe(true)
  })

  it('keurt een leeg of verkeerd antwoord af', () => {
    expect(isJuist(KORT, '')).toBe(false)
    expect(isJuist(KORT, '   ')).toBe(false)
    expect(isJuist(KORT, 'nee')).toBe(false)
  })

  it('toont alle varianten als juist antwoord', () => {
    expect(antwoordTekst(vraag('Bonjour!', 'Goeiedag!|Hallo!'))).toBe('Goeiedag! / Hallo!')
  })
})

describe('richting', () => {
  it('draait vraag en antwoord om', () => {
    expect(opgaveVan(vraag('une école', 'een school', 'frnl'))).toBe('une école')
    expect(opgaveVan(vraag('une école', 'een school', 'nlfr'))).toBe('een school')
  })
})

describe('woordZwaarte', () => {
  it('weegt een zin zwaarder dan een kort woordje', () => {
    expect(woordZwaarte(KORT)).toBeLessThan(0.2)
    expect(woordZwaarte(ZIN)).toBeGreaterThan(0.8)
  })
})

describe('puntenVoor', () => {
  it('betaalt een zin veel meer uit dan een kort woordje', () => {
    expect(puntenVoor(ZIN, 0, 0)).toBeGreaterThan(2 * puntenVoor(KORT, 0, 0))
  })

  it('geeft meer punten naarmate je sneller antwoordt', () => {
    expect(puntenVoor(ZIN, 0, 0)).toBeGreaterThan(puntenVoor(ZIN, 10000, 0))
    expect(puntenVoor(ZIN, 10000, 0)).toBeGreaterThan(puntenVoor(ZIN, 30000, 0))
  })

  it('beloont schrijven naar het Frans zwaarder dan vertalen naar het Nederlands', () => {
    const heen = vraag('une école', 'een school', 'frnl')
    const terug = vraag('une école', 'een school', 'nlfr')
    expect(puntenVoor(terug, 0, 0)).toBeGreaterThan(puntenVoor(heen, 0, 0))
  })

  it('beloont een strakkere klok', () => {
    expect(puntenVoor(ZIN, 4000, 10)).toBeGreaterThan(puntenVoor(ZIN, 4000, 0))
  })

  it('telt de reeksbonus mee', () => {
    expect(puntenVoor(ZIN, 0, 0, 3)).toBeGreaterThan(puntenVoor(ZIN, 0, 0, 1))
  })
})

describe('vragen samenstellen', () => {
  it('maakt precies het gevraagde aantal vragen', () => {
    expect(maakVragen(['kleuren'], 10, 'frnl')).toHaveLength(10)
    expect(maakVragen(['kleuren', 'dagen'], 25, 'beide')).toHaveLength(25)
  })

  it('gebruikt alleen woorden uit de gekozen thema’s', () => {
    for (const v of maakVragen(['kleuren'], 20, 'frnl')) {
      expect(v.themaId).toBe('kleuren')
    }
  })

  it('mengt beide richtingen bij de keuze "beide"', () => {
    const richtingen = new Set(maakVragen(['kleuren'], 26, 'beide').map((v) => v.richting))
    expect(richtingen).toEqual(new Set(['frnl', 'nlfr']))
  })

  it('geeft niets terug zonder gekozen thema', () => {
    expect(maakVragen([], 10, 'frnl')).toEqual([])
    expect(alleVragen([], 'beide')).toEqual([])
  })
})

describe('gemiddeldePunten', () => {
  it('laat zien dat naar het Frans schrijven meer oplevert', () => {
    expect(gemiddeldePunten(['kleuren'], 'nlfr', 0)).toBeGreaterThan(
      gemiddeldePunten(['kleuren'], 'frnl', 0),
    )
  })

  it('geeft nul zonder gekozen thema', () => {
    expect(gemiddeldePunten([], 'frnl', 0)).toBe(0)
  })
})

describe('oefeningTekst', () => {
  it('noemt de thema’s en de richting', () => {
    expect(oefeningTekst(['kleuren'], 'frnl')).toBe('kleuren · FR → NL')
    expect(oefeningTekst(['kleuren', 'dagen'], 'nlfr')).toBe('kleuren, dagen · NL → FR')
    expect(oefeningTekst(['kleuren'], 'beide')).toContain('FR ↔ NL')
  })

  it('vat alle thema’s samen', () => {
    const alle = THEMAS.map((thema) => thema.id)
    expect(oefeningTekst(alle, 'frnl')).toBe("alle thema's · FR → NL")
  })
})

describe('useWoorden', () => {
  it('telt goede antwoorden, punten en de langste reeks', () => {
    const spel = useWoorden()
    spel.start(instellingen())

    expect(spel.fase.value).toBe('bezig')

    for (const juistBeantwoorden of [true, true, false, true, true]) {
      const v = spel.huidigeVraag.value!
      spel.beantwoord(juistBeantwoorden ? antwoordTekst(v).split(' / ')[0]! : 'onzin', 3000)
      spel.volgende()
    }

    expect(spel.fase.value).toBe('klaar')
    expect(spel.aantalGoed.value).toBe(4)
    expect(spel.besteReeks.value).toBe(2)
    expect(spel.fouteVragen.value).toHaveLength(1)
    expect(spel.punten.value).toBeGreaterThan(0)
    expect(spel.beurten.value.filter((b) => !b.goed)[0]?.punten).toBe(0)
  })

  it('rekent een leeg antwoord aan als fout zonder punten', () => {
    const spel = useWoorden()
    spel.start(instellingen())

    expect(spel.beantwoord('', 20000)).toBe(false)
    expect(spel.beurten.value[0]?.punten).toBe(0)
    expect(spel.reeks.value).toBe(0)
  })

  it('start een extra ronde met alleen de foute woorden, buiten de wedstrijd', () => {
    const spel = useWoorden()
    spel.start(instellingen({ aantal: 4 }))

    while (spel.fase.value === 'bezig') {
      spel.beantwoord('onzin', 3000)
      spel.volgende()
    }
    const fouten = spel.fouteVragen.value.length

    spel.oefenFouten()

    expect(spel.fase.value).toBe('bezig')
    expect(spel.wedstrijd.value).toBe(false)
    expect(spel.totaal.value).toBe(fouten)
    expect(spel.punten.value).toBe(0)
  })

  it('onthoudt de instellingen voor een nieuwe ronde', () => {
    const spel = useWoorden()
    spel.start(instellingen({ naam: 'Lotte', themaIds: ['dagen'], aantal: 10, richting: 'nlfr' }))
    spel.opnieuw()

    expect(spel.instellingen.value.naam).toBe('Lotte')
    expect(spel.totaal.value).toBe(10)
    expect(spel.wedstrijd.value).toBe(true)
    expect(spel.vragen.value.every((v) => v.richting === 'nlfr')).toBe(true)
  })
})
