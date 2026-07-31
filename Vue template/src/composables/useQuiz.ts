import { computed, ref } from 'vue'

export type Bewerking = 'maal' | 'deel'
/** Wat het kind kiest in het startscherm; 'beide' mengt maal- en deelsommen. */
export type BewerkingKeuze = Bewerking | 'beide'

export interface Som {
  tafel: number
  maal: number
  bewerking: Bewerking
}

export interface Beurt {
  som: Som
  /** null betekent: de tijd was op voordat er een antwoord kwam. */
  gegeven: number | null
  goed: boolean
  tijdMs: number
  punten: number
}

export interface Instellingen {
  naam: string
  tafels: number[]
  aantal: number
  bewerking: BewerkingKeuze
  /** 0 = zonder tijdslimiet. */
  limietSeconden: number
}

export type Fase = 'kiezen' | 'bezig' | 'klaar'

/** Tot en met welke vermenigvuldiger we oefenen: 7 x 1 tot en met 7 x 10. */
export const MAX_MAAL = 10
export const PUNTEN_JUIST = 10
export const MAX_BONUS = 10
/** Waartegen de snelheidsbonus afgemeten wordt als er geen limiet is. */
export const REFERENTIE_MS = 15000

export const STANDAARD_INSTELLINGEN: Instellingen = {
  naam: '',
  tafels: [1, 2, 5, 10],
  aantal: 10,
  bewerking: 'maal',
  limietSeconden: 10,
}

export function antwoordVan(som: Som): number {
  return som.bewerking === 'maal' ? som.tafel * som.maal : som.maal
}

/** "7 × 8" of, bij een deelsom van dezelfde tafel, "56 : 7". */
export function vraagTekst(som: Som): string {
  return som.bewerking === 'maal'
    ? `${som.tafel} × ${som.maal}`
    : `${som.tafel * som.maal} : ${som.tafel}`
}

/**
 * Punten voor een juist antwoord: een vast deel plus een bonus die met de
 * gebruikte tijd afneemt. Meteen antwoorden geeft het dubbele van net op tijd.
 */
export function puntenVoor(tijdMs: number, limietSeconden: number): number {
  const venster = limietSeconden > 0 ? limietSeconden * 1000 : REFERENTIE_MS
  const restfractie = Math.max(0, 1 - tijdMs / venster)
  return PUNTEN_JUIST + Math.round(MAX_BONUS * restfractie)
}

export function tijdTekst(ms: number): string {
  const seconden = ms / 1000
  if (seconden < 60) return `${seconden.toFixed(1).replace('.', ',')} s`
  const minuten = Math.floor(seconden / 60)
  const rest = Math.round(seconden % 60)
  return `${minuten}:${String(rest).padStart(2, '0')}`
}

/** Geeft elk item een willekeurig sorteersleuteltje en sorteert daarop. */
function husselen<T>(lijst: T[]): T[] {
  return lijst
    .map((waarde) => ({ waarde, sleutel: Math.random() }))
    .sort((a, b) => a.sleutel - b.sleutel)
    .map((item) => item.waarde)
}

/**
 * Bouwt een reeks sommen uit de gekozen tafels. We hussellen telkens de
 * volledige set door elkaar in plaats van steeds willekeurig te trekken, zodat
 * elke som even vaak aan bod komt en een kind niet drie keer na elkaar
 * dezelfde vraag krijgt.
 */
export function maakSommen(tafels: number[], aantal: number, keuze: BewerkingKeuze): Som[] {
  const bewerkingen: Bewerking[] = keuze === 'beide' ? ['maal', 'deel'] : [keuze]
  const alle: Som[] = tafels.flatMap((tafel) =>
    bewerkingen.flatMap((bewerking) =>
      Array.from({ length: MAX_MAAL }, (_, i) => ({ tafel, maal: i + 1, bewerking })),
    ),
  )
  if (alle.length === 0) return []

  const sommen: Som[] = []
  while (sommen.length < aantal) {
    sommen.push(...husselen(alle))
  }
  return sommen.slice(0, aantal)
}

export function sterrenVoor(aantalGoed: number, totaal: number): number {
  if (totaal === 0) return 0
  const percentage = (aantalGoed / totaal) * 100
  if (percentage >= 90) return 3
  if (percentage >= 70) return 2
  if (percentage >= 50) return 1
  return 0
}

export function useQuiz() {
  const fase = ref<Fase>('kiezen')
  const sommen = ref<Som[]>([])
  const index = ref(0)
  const beurten = ref<Beurt[]>([])
  const reeks = ref(0)
  const besteReeks = ref(0)
  /** Alleen volle ronden uit het startscherm tellen mee voor het scorebord. */
  const wedstrijd = ref(true)

  // Onthouden zodat "nog een keer" dezelfde oefening opnieuw kan opbouwen.
  const instellingen = ref<Instellingen>({ ...STANDAARD_INSTELLINGEN })

  const huidigeSom = computed<Som | undefined>(() => sommen.value[index.value])
  const totaal = computed(() => sommen.value.length)
  const aantalGoed = computed(() => beurten.value.filter((beurt) => beurt.goed).length)
  const punten = computed(() => beurten.value.reduce((som, beurt) => som + beurt.punten, 0))
  const tijdMs = computed(() => beurten.value.reduce((som, beurt) => som + beurt.tijdMs, 0))
  const nummer = computed(() => Math.min(index.value + 1, totaal.value))
  const voortgang = computed(() =>
    totaal.value === 0 ? 0 : (beurten.value.length / totaal.value) * 100,
  )
  const sterren = computed(() => sterrenVoor(aantalGoed.value, totaal.value))

  const fouteSommen = computed(() => {
    const gezien = new Set<string>()
    const uniek: Som[] = []
    for (const beurt of beurten.value) {
      if (beurt.goed) continue
      const sleutel = `${beurt.som.bewerking}-${beurt.som.tafel}-${beurt.som.maal}`
      if (gezien.has(sleutel)) continue
      gezien.add(sleutel)
      uniek.push(beurt.som)
    }
    return uniek
  })

  function begin(nieuweSommen: Som[], teltMee: boolean) {
    sommen.value = nieuweSommen
    index.value = 0
    beurten.value = []
    reeks.value = 0
    besteReeks.value = 0
    wedstrijd.value = teltMee
    fase.value = nieuweSommen.length === 0 ? 'kiezen' : 'bezig'
  }

  function start(nieuwe: Instellingen) {
    instellingen.value = { ...nieuwe, tafels: [...nieuwe.tafels] }
    begin(maakSommen(nieuwe.tafels, nieuwe.aantal, nieuwe.bewerking), true)
  }

  /**
   * Registreert het antwoord op de huidige som en geeft terug of het goed was.
   * `gegeven` is null wanneer de tijd op was.
   */
  function beantwoord(gegeven: number | null, duurMs: number): boolean {
    const som = huidigeSom.value
    if (!som) return false

    const goed = gegeven !== null && gegeven === antwoordVan(som)
    beurten.value.push({
      som,
      gegeven,
      goed,
      tijdMs: duurMs,
      punten: goed ? puntenVoor(duurMs, instellingen.value.limietSeconden) : 0,
    })

    if (goed) {
      reeks.value += 1
      besteReeks.value = Math.max(besteReeks.value, reeks.value)
    } else {
      reeks.value = 0
    }
    return goed
  }

  function volgende() {
    if (index.value + 1 >= sommen.value.length) {
      fase.value = 'klaar'
      return
    }
    index.value += 1
  }

  function opnieuw() {
    start(instellingen.value)
  }

  /** Nieuwe ronde met alleen de sommen die net fout gingen. */
  function oefenFouten() {
    begin(husselen(fouteSommen.value), false)
  }

  function terugNaarKiezen() {
    fase.value = 'kiezen'
  }

  return {
    fase,
    sommen,
    index,
    beurten,
    reeks,
    besteReeks,
    wedstrijd,
    instellingen,
    huidigeSom,
    totaal,
    aantalGoed,
    punten,
    tijdMs,
    nummer,
    voortgang,
    sterren,
    fouteSommen,
    start,
    beantwoord,
    volgende,
    opnieuw,
    oefenFouten,
    terugNaarKiezen,
  }
}
