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
/**
 * Vaste maatstaf voor de snelheidsbonus. Bewust los van de gekozen klok: anders
 * levert hetzelfde antwoord in vier seconden meer op met een ruime limiet dan
 * met een strakke, en dat is precies omgekeerd aan de bedoeling.
 */
export const REFERENTIE_MS = 10000

/**
 * Hoe zwaar een getal weegt als factor in een som, van 0 (gratis) tot 1
 * (lastigst). De tafels van 1 en 10 vragen nauwelijks rekenwerk, verdubbelen (2)
 * en de vijftallen (5) gaan bijna vanzelf, 9 heeft zijn eigen trucje, en 6, 7
 * en 8 blijven het langst lastig.
 */
const FACTOR_ZWAARTE: Record<number, number> = {
  1: 0,
  2: 0.3,
  3: 0.6,
  4: 0.7,
  5: 0.35,
  6: 0.85,
  7: 1,
  8: 0.95,
  9: 0.8,
  10: 0.1,
}

const MIN_SOM_FACTOR = 0.5
const MAX_SOM_FACTOR = 2
/** Delen vraagt een denkstap extra: je moet de tafel eerst terugzoeken. */
export const DEEL_TOESLAG = 1.25
/** Elke zo veel juiste antwoorden op rij komt er een schijfje bonus bij. */
const REEKS_STAP = 3
const REEKS_BONUS = 0.1
const MAX_REEKS_FACTOR = 1.5

function zwaarteVan(getal: number): number {
  return FACTOR_ZWAARTE[getal] ?? 1
}

/**
 * De zwaarte van een som is die van de makkelijkste van de twee factoren: bij
 * 7 x 1 of 7 x 10 heb je aan het gemakkelijke getal genoeg, hoe lastig de tafel
 * zelf ook is. Zo levert de tafel van 1 nooit veel op, ook niet bij 1 x 8.
 */
export function somZwaarte(som: Som): number {
  return Math.min(zwaarteVan(som.tafel), zwaarteVan(som.maal))
}

/** Vermenigvuldiger op de punten: 0,5x voor een gratis som tot 2,5x voor de zwaarste deelsom. */
export function somFactor(som: Som): number {
  const factor = MIN_SOM_FACTOR + (MAX_SOM_FACTOR - MIN_SOM_FACTOR) * somZwaarte(som)
  return som.bewerking === 'deel' ? factor * DEEL_TOESLAG : factor
}

/** Wie een strakke klok kiest neemt meer risico, en krijgt daar meer voor terug. */
export function tempoFactor(limietSeconden: number): number {
  if (limietSeconden <= 0) return 1
  if (limietSeconden <= 5) return 1.3
  if (limietSeconden <= 10) return 1.15
  return 1.05
}

/** Elke drie juiste antwoorden op rij leveren 10% extra op, tot maximaal 50%. */
export function reeksFactor(reeks: number): number {
  return Math.min(MAX_REEKS_FACTOR, 1 + REEKS_BONUS * Math.floor(reeks / REEKS_STAP))
}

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
 * Punten voor een juist antwoord: een vast deel plus een snelheidsbonus,
 * vermenigvuldigd met hoe zwaar de som is, welke klok eronder liep en hoe lang
 * de reeks juiste antwoorden inmiddels is. `reeks` telt dit antwoord zelf mee.
 */
export function puntenVoor(
  som: Som,
  tijdMs: number,
  limietSeconden: number,
  reeks: number = 1,
): number {
  const restfractie = Math.max(0, 1 - tijdMs / REFERENTIE_MS)
  const basis = PUNTEN_JUIST + MAX_BONUS * restfractie
  return Math.round(basis * somFactor(som) * tempoFactor(limietSeconden) * reeksFactor(reeks))
}

/** "tafels 3, 7 ×" — de omschrijving die mee naar het scorebord gaat. */
export function oefeningTekst(tafels: number[], keuze: BewerkingKeuze): string {
  const teken = keuze === 'maal' ? '×' : keuze === 'deel' ? ':' : '× :'
  if (tafels.length === 0) return `maaltafels ${teken}`
  if (tafels.length === MAX_MAAL) return `alle tafels ${teken}`
  return `${tafels.length === 1 ? 'tafel' : 'tafels'} ${tafels.join(', ')} ${teken}`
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

/** Elke som die bij deze keuzes kan vallen, op volgorde. */
export function alleSommen(tafels: number[], keuze: BewerkingKeuze): Som[] {
  const bewerkingen: Bewerking[] = keuze === 'beide' ? ['maal', 'deel'] : [keuze]
  return tafels.flatMap((tafel) =>
    bewerkingen.flatMap((bewerking) =>
      Array.from({ length: MAX_MAAL }, (_, i) => ({ tafel, maal: i + 1, bewerking })),
    ),
  )
}

/**
 * Wat een juist antwoord bij deze keuzes gemiddeld waard is, gerekend op een
 * vlot maar niet perfect tempo. Hiermee kan het startscherm vooraf laten zien
 * dat zware tafels meer opleveren.
 */
export function gemiddeldePunten(
  tafels: number[],
  keuze: BewerkingKeuze,
  limietSeconden: number,
): number {
  const alle = alleSommen(tafels, keuze)
  if (alle.length === 0) return 0
  const totaal = alle.reduce(
    (som, vraag) => som + puntenVoor(vraag, REFERENTIE_MS / 2, limietSeconden),
    0,
  )
  return Math.round(totaal / alle.length)
}

/**
 * Bouwt een reeks sommen uit de gekozen tafels. We hussellen telkens de
 * volledige set door elkaar in plaats van steeds willekeurig te trekken, zodat
 * elke som even vaak aan bod komt en een kind niet drie keer na elkaar
 * dezelfde vraag krijgt.
 */
export function maakSommen(tafels: number[], aantal: number, keuze: BewerkingKeuze): Som[] {
  const alle = alleSommen(tafels, keuze)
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
    // De reeksbonus telt dit antwoord mee: het derde juiste op rij verdient hem al.
    const nieuweReeks = goed ? reeks.value + 1 : 0

    beurten.value.push({
      som,
      gegeven,
      goed,
      tijdMs: duurMs,
      punten: goed ? puntenVoor(som, duurMs, instellingen.value.limietSeconden, nieuweReeks) : 0,
    })

    reeks.value = nieuweReeks
    besteReeks.value = Math.max(besteReeks.value, nieuweReeks)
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
