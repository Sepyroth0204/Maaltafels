import { computed, ref } from 'vue'
import { THEMAS, themaVan, type Thema, type Woord } from '@/data/franseWoorden'

/** Van welke kant je vertaalt; 'beide' mengt de twee richtingen. */
export type Richting = 'frnl' | 'nlfr'
export type RichtingKeuze = Richting | 'beide'

export interface Vraag {
  woord: Woord
  richting: Richting
  themaId: string
}

export interface WoordBeurt {
  vraag: Vraag
  /** Leeg betekent: de tijd was op voordat er een antwoord kwam. */
  gegeven: string
  goed: boolean
  tijdMs: number
  punten: number
}

export interface WoordInstellingen {
  naam: string
  themaIds: string[]
  aantal: number
  richting: RichtingKeuze
  /** 0 = zonder tijdslimiet. */
  limietSeconden: number
}

export type Fase = 'kiezen' | 'bezig' | 'klaar'

export const PUNTEN_JUIST = 10
export const MAX_BONUS = 10
/**
 * Vaste maatstaf voor de snelheidsbonus. Een woord intypen kost meer tijd dan
 * een maaltafel invullen, dus staat deze ruimer dan bij het rekenspel.
 */
export const REFERENTIE_MS = 20000

const MIN_WOORD_FACTOR = 0.6
const MAX_WOORD_FACTOR = 2
/**
 * Van het Nederlands naar het Frans is moeilijker: je moet het woord zelf
 * produceren in plaats van het te herkennen.
 */
export const NLFR_TOESLAG = 1.3
const REEKS_STAP = 3
const REEKS_BONUS = 0.1
const MAX_REEKS_FACTOR = 1.5

export const AANTAL_KEUZES = [10, 20, 30]

export const STANDAARD_INSTELLINGEN: WoordInstellingen = {
  naam: '',
  themaIds: ['begroeten', 'kleuren', 'dagen'],
  aantal: 10,
  richting: 'frnl',
  limietSeconden: 0,
}

/** De kant die getoond wordt, en de kant die ingetypt moet worden. */
export function opgaveVan(vraag: Vraag): string {
  return vraag.richting === 'frnl' ? vraag.woord.fr : vraag.woord.nl
}

export function antwoordVan(vraag: Vraag): string {
  return vraag.richting === 'frnl' ? vraag.woord.nl : vraag.woord.fr
}

/** Alle goedgekeurde antwoorden; in de lijst gescheiden door een liggend streepje. */
export function antwoordenVan(vraag: Vraag): string[] {
  return antwoordVan(vraag)
    .split('|')
    .map((deel) => deel.trim())
    .filter(Boolean)
}

/** Wat we tonen als het juiste antwoord: de varianten netjes achter elkaar. */
export function antwoordTekst(vraag: Vraag): string {
  return antwoordenVan(vraag).join(' / ')
}

const LIDWOORDEN = ['un ', 'une ', 'des ', 'le ', 'la ', "l'", 'les ', 'een ', 'de ', 'het ']

/**
 * Maakt twee antwoorden vergelijkbaar: accenten, hoofdletters, leestekens en
 * dubbele spaties tellen niet mee. Zo is "ecole" goed voor "une école" en
 * hoeft een kind niet met de trema's te vechten.
 */
export function normaliseer(tekst: string): string {
  return (
    tekst
      .normalize('NFD')
      // De losse accenttekens die NFD achterlaat (U+0300 t/m U+036F).
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[’`]/g, "'")
      .replace(/[.,!?;:"“”]/g, '')
      .replace(/\s+/g, ' ')
      .trim()
  )
}

/** Zonder lidwoord, zodat "school" ook goed is voor "een school". */
function zonderLidwoord(genormaliseerd: string): string {
  const gevonden = LIDWOORDEN.find((lidwoord) => genormaliseerd.startsWith(lidwoord))
  return gevonden ? genormaliseerd.slice(gevonden.length).trim() : genormaliseerd
}

/** Is het gegeven antwoord goed? Met of zonder lidwoord telt allebei. */
export function isJuist(vraag: Vraag, gegeven: string): boolean {
  const ingevuld = normaliseer(gegeven)
  if (ingevuld.length === 0) return false

  return antwoordenVan(vraag).some((juist) => {
    const verwacht = normaliseer(juist)
    return ingevuld === verwacht || zonderLidwoord(ingevuld) === zonderLidwoord(verwacht)
  })
}

/**
 * Hoe zwaar een woord is, van 0 tot 1. Losse woordjes als "oui" zijn licht,
 * hele zinnen als "Prenez la première rue à droite." zijn zwaar. We meten op
 * het antwoord dat ingetypt moet worden, want dat is het werk.
 */
export function woordZwaarte(vraag: Vraag): number {
  const antwoord = antwoordenVan(vraag)[0] ?? ''
  const woorden = antwoord.split(/\s+/).filter(Boolean).length
  const letters = antwoord.replace(/\s/g, '').length

  // Een tweede woord weegt zwaarder dan tien letters extra: zinnen zijn lastig.
  const lengte = Math.min(1, (letters - 2) / 22)
  const stukken = Math.min(1, (woorden - 1) / 4)
  return Math.max(0, Math.min(1, 0.55 * lengte + 0.45 * stukken))
}

/** Vermenigvuldiger op de punten: 0,6x voor "oui" tot 2,6x voor een zin naar het Frans. */
export function woordFactor(vraag: Vraag): number {
  const factor = MIN_WOORD_FACTOR + (MAX_WOORD_FACTOR - MIN_WOORD_FACTOR) * woordZwaarte(vraag)
  return vraag.richting === 'nlfr' ? factor * NLFR_TOESLAG : factor
}

/** Wie een klok aanzet neemt meer risico, en krijgt daar meer voor terug. */
export function tempoFactor(limietSeconden: number): number {
  if (limietSeconden <= 0) return 1
  if (limietSeconden <= 10) return 1.3
  if (limietSeconden <= 20) return 1.15
  return 1.05
}

/** Elke drie juiste antwoorden op rij leveren 10% extra op, tot maximaal 50%. */
export function reeksFactor(reeks: number): number {
  return Math.min(MAX_REEKS_FACTOR, 1 + REEKS_BONUS * Math.floor(reeks / REEKS_STAP))
}

/**
 * Punten voor een juist antwoord: een vast deel plus een snelheidsbonus, maal
 * hoe zwaar het woord is, welke klok eronder liep en hoe lang de reeks juiste
 * antwoorden inmiddels is. `reeks` telt dit antwoord zelf mee.
 */
export function puntenVoor(
  vraag: Vraag,
  tijdMs: number,
  limietSeconden: number,
  reeks: number = 1,
): number {
  const restfractie = Math.max(0, 1 - tijdMs / REFERENTIE_MS)
  const basis = PUNTEN_JUIST + MAX_BONUS * restfractie
  return Math.round(basis * woordFactor(vraag) * tempoFactor(limietSeconden) * reeksFactor(reeks))
}

/** "kleuren, dagen · FR → NL" — de omschrijving die mee naar het scorebord gaat. */
export function oefeningTekst(themaIds: string[], richting: RichtingKeuze): string {
  const pijl = richting === 'frnl' ? 'FR → NL' : richting === 'nlfr' ? 'NL → FR' : 'FR ↔ NL'
  if (themaIds.length === 0) return `geen thema · ${pijl}`
  if (themaIds.length === THEMAS.length) return `alle thema's · ${pijl}`
  const namen = themaIds.map((id) => themaVan(id)?.kort ?? id)
  return `${namen.join(', ')} · ${pijl}`
}

export function sterrenVoor(aantalGoed: number, totaal: number): number {
  if (totaal === 0) return 0
  const percentage = (aantalGoed / totaal) * 100
  if (percentage >= 90) return 3
  if (percentage >= 70) return 2
  if (percentage >= 50) return 1
  return 0
}

/** Geeft elk item een willekeurig sorteersleuteltje en sorteert daarop. */
function husselen<T>(lijst: T[]): T[] {
  return lijst
    .map((waarde) => ({ waarde, sleutel: Math.random() }))
    .sort((a, b) => a.sleutel - b.sleutel)
    .map((item) => item.waarde)
}

export function gekozenThemas(themaIds: string[]): Thema[] {
  return THEMAS.filter((thema) => themaIds.includes(thema.id))
}

/** Elke vraag die bij deze keuzes kan vallen, op volgorde. */
export function alleVragen(themaIds: string[], keuze: RichtingKeuze): Vraag[] {
  const richtingen: Richting[] = keuze === 'beide' ? ['frnl', 'nlfr'] : [keuze]
  return gekozenThemas(themaIds).flatMap((thema) =>
    thema.woorden.flatMap((woord) =>
      richtingen.map((richting) => ({ woord, richting, themaId: thema.id })),
    ),
  )
}

/**
 * Wat een juist antwoord bij deze keuzes gemiddeld waard is, gerekend op een
 * vlot maar niet perfect tempo. Hiermee laat het startscherm vooraf zien wat
 * een ronde oplevert.
 */
export function gemiddeldePunten(
  themaIds: string[],
  keuze: RichtingKeuze,
  limietSeconden: number,
): number {
  const alle = alleVragen(themaIds, keuze)
  if (alle.length === 0) return 0
  const totaal = alle.reduce(
    (som, vraag) => som + puntenVoor(vraag, REFERENTIE_MS / 2, limietSeconden),
    0,
  )
  return Math.round(totaal / alle.length)
}

/**
 * Bouwt een reeks vragen uit de gekozen thema's. We hussellen telkens de
 * volledige set door elkaar in plaats van steeds willekeurig te trekken, zodat
 * elk woord even vaak aan bod komt.
 */
export function maakVragen(themaIds: string[], aantal: number, keuze: RichtingKeuze): Vraag[] {
  const alle = alleVragen(themaIds, keuze)
  if (alle.length === 0) return []

  const vragen: Vraag[] = []
  while (vragen.length < aantal) {
    vragen.push(...husselen(alle))
  }
  return vragen.slice(0, aantal)
}

export function useWoorden() {
  const fase = ref<Fase>('kiezen')
  const vragen = ref<Vraag[]>([])
  const index = ref(0)
  const beurten = ref<WoordBeurt[]>([])
  const reeks = ref(0)
  const besteReeks = ref(0)
  /** Alleen volle ronden uit het startscherm tellen mee voor het scorebord. */
  const wedstrijd = ref(true)

  const instellingen = ref<WoordInstellingen>({ ...STANDAARD_INSTELLINGEN })

  const huidigeVraag = computed<Vraag | undefined>(() => vragen.value[index.value])
  const totaal = computed(() => vragen.value.length)
  const aantalGoed = computed(() => beurten.value.filter((beurt) => beurt.goed).length)
  const punten = computed(() => beurten.value.reduce((som, beurt) => som + beurt.punten, 0))
  const tijdMs = computed(() => beurten.value.reduce((som, beurt) => som + beurt.tijdMs, 0))
  const nummer = computed(() => Math.min(index.value + 1, totaal.value))
  const voortgang = computed(() =>
    totaal.value === 0 ? 0 : (beurten.value.length / totaal.value) * 100,
  )
  const sterren = computed(() => sterrenVoor(aantalGoed.value, totaal.value))

  const fouteVragen = computed(() => {
    const gezien = new Set<string>()
    const uniek: Vraag[] = []
    for (const beurt of beurten.value) {
      if (beurt.goed) continue
      const sleutel = `${beurt.vraag.richting}-${beurt.vraag.woord.fr}`
      if (gezien.has(sleutel)) continue
      gezien.add(sleutel)
      uniek.push(beurt.vraag)
    }
    return uniek
  })

  function begin(nieuweVragen: Vraag[], teltMee: boolean) {
    vragen.value = nieuweVragen
    index.value = 0
    beurten.value = []
    reeks.value = 0
    besteReeks.value = 0
    wedstrijd.value = teltMee
    fase.value = nieuweVragen.length === 0 ? 'kiezen' : 'bezig'
  }

  function start(nieuwe: WoordInstellingen) {
    instellingen.value = { ...nieuwe, themaIds: [...nieuwe.themaIds] }
    begin(maakVragen(nieuwe.themaIds, nieuwe.aantal, nieuwe.richting), true)
  }

  /**
   * Registreert het antwoord op de huidige vraag en geeft terug of het goed
   * was. Een lege string betekent dat de tijd op was.
   */
  function beantwoord(gegeven: string, duurMs: number): boolean {
    const vraag = huidigeVraag.value
    if (!vraag) return false

    const goed = isJuist(vraag, gegeven)
    // De reeksbonus telt dit antwoord mee: het derde juiste op rij verdient hem al.
    const nieuweReeks = goed ? reeks.value + 1 : 0

    beurten.value.push({
      vraag,
      gegeven,
      goed,
      tijdMs: duurMs,
      punten: goed ? puntenVoor(vraag, duurMs, instellingen.value.limietSeconden, nieuweReeks) : 0,
    })

    reeks.value = nieuweReeks
    besteReeks.value = Math.max(besteReeks.value, nieuweReeks)
    return goed
  }

  function volgende() {
    if (index.value + 1 >= vragen.value.length) {
      fase.value = 'klaar'
      return
    }
    index.value += 1
  }

  function opnieuw() {
    start(instellingen.value)
  }

  /** Nieuwe ronde met alleen de woorden die net fout gingen. */
  function oefenFouten() {
    begin(husselen(fouteVragen.value), false)
  }

  function terugNaarKiezen() {
    fase.value = 'kiezen'
  }

  return {
    fase,
    vragen,
    index,
    beurten,
    reeks,
    besteReeks,
    wedstrijd,
    instellingen,
    huidigeVraag,
    totaal,
    aantalGoed,
    punten,
    tijdMs,
    nummer,
    voortgang,
    sterren,
    fouteVragen,
    start,
    beantwoord,
    volgende,
    opnieuw,
    oefenFouten,
    terugNaarKiezen,
  }
}
