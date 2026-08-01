import { ref } from 'vue'

/** De twee oefeningen die punten op hetzelfde bord zetten. */
export type Spel = 'maaltafels' | 'frans'

export const SPELLEN: { id: Spel; naam: string }[] = [
  { id: 'maaltafels', naam: 'Maaltafels' },
  { id: 'frans', naam: 'Franse woordjes' },
]

/**
 * v3: er is een tweede spel bijgekomen, dus elke uitslag zegt nu bij welk spel
 * hij hoort en draagt een kant-en-klare omschrijving van de oefening. Oude
 * uitslagen van v2 worden bij het eerste gebruik omgezet naar maaltafels.
 */
const SLEUTEL = 'maaltafels-scorebord-v3'
const OUDE_SLEUTEL = 'maaltafels-scorebord-v2'
const NAAM_SLEUTEL = 'maaltafels-naam'
/** Zo veel uitslagen bewaren we; daarna vallen de oudste weg. */
const MAX_POSTEN = 200
/** Bovengrens bij het handmatig bijstellen, zodat een typfout het bord niet sloopt. */
export const MAX_PUNTEN = 99999
/** Even lang als het naamveld in het startscherm. */
export const MAX_NAAM = 16

export interface Scorepost {
  id: string
  spel: Spel
  naam: string
  punten: number
  goed: number
  totaal: number
  tijdMs: number
  /** Korte omschrijving, bv. "tafels 3, 7 ×" of "kleuren, dieren · FR → NL". */
  oefening: string
  limietSeconden: number
  datum: string
}

/** Zoals een uitslag er in v2 uitzag: altijd maaltafels, met losse velden. */
interface OudeScorepost {
  id: string
  naam: string
  punten: number
  goed: number
  totaal: number
  tijdMs: number
  tafels?: number[]
  bewerking?: 'maal' | 'deel' | 'beide'
  limietSeconden: number
  datum: string
}

const OUD_TEKEN = { maal: '×', deel: ':', beide: '× :' }

function lees(sleutel: string): unknown {
  try {
    const ruw = localStorage.getItem(sleutel)
    return ruw ? JSON.parse(ruw) : undefined
  } catch {
    // Kapotte of geblokkeerde opslag mag het spel niet tegenhouden.
    return undefined
  }
}

/** Zet een v2-uitslag om naar de nieuwe vorm; de tafels worden de omschrijving. */
function migreer(oud: OudeScorepost): Scorepost {
  const tafels = oud.tafels ?? []
  const namen =
    tafels.length === 10
      ? 'alle tafels'
      : tafels.length === 0
        ? 'maaltafels'
        : `${tafels.length === 1 ? 'tafel' : 'tafels'} ${tafels.join(', ')}`
  return {
    id: oud.id,
    spel: 'maaltafels',
    naam: oud.naam,
    punten: oud.punten,
    goed: oud.goed,
    totaal: oud.totaal,
    tijdMs: oud.tijdMs,
    oefening: `${namen} ${OUD_TEKEN[oud.bewerking ?? 'maal']}`.trim(),
    limietSeconden: oud.limietSeconden,
    datum: oud.datum,
  }
}

function beginstand(): Scorepost[] {
  const nieuw = lees(SLEUTEL)
  if (Array.isArray(nieuw)) return nieuw as Scorepost[]

  const oud = lees(OUDE_SLEUTEL)
  return Array.isArray(oud) ? (oud as OudeScorepost[]).map(migreer) : []
}

function schrijf(lijst: Scorepost[]) {
  try {
    localStorage.setItem(SLEUTEL, JSON.stringify(lijst))
  } catch {
    // Bijvoorbeeld in privémodus: dan blijft de score alleen deze sessie staan.
  }
}

// Eén gedeelde lijst voor de hele app, zodat elk scherm dezelfde uitslagen ziet.
const posten = ref<Scorepost[]>(beginstand())

export function laatsteNaam(): string {
  try {
    return localStorage.getItem(NAAM_SLEUTEL) ?? ''
  } catch {
    return ''
  }
}

export function bewaarNaam(naam: string) {
  try {
    localStorage.setItem(NAAM_SLEUTEL, naam)
  } catch {
    // Niet erg: de naam moet dan opnieuw ingetypt worden.
  }
}

export function useScorebord() {
  function bewaar(post: Omit<Scorepost, 'id' | 'datum'>): string {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
    posten.value = [{ ...post, id, datum: new Date().toISOString() }, ...posten.value].slice(
      0,
      MAX_POSTEN,
    )
    schrijf(posten.value)
    return id
  }

  /**
   * De ranglijst per spel én per rondelengte, want 30 vragen leveren nu eenmaal
   * meer punten op dan 10. Meeste punten eerst, bij gelijke stand wint de
   * snelste.
   */
  function ranglijst(spel: Spel, aantal: number): Scorepost[] {
    return posten.value
      .filter((post) => post.spel === spel && post.totaal === aantal)
      .sort((a, b) => b.punten - a.punten || a.tijdMs - b.tijdMs)
  }

  function plaatsVan(id: string, spel: Spel, aantal: number): number {
    return ranglijst(spel, aantal).findIndex((post) => post.id === id) + 1
  }

  function voorSpel(spel: Spel): Scorepost[] {
    return posten.value.filter((post) => post.spel === spel)
  }

  /**
   * Handmatig bijstellen door een volwassene: een naam rechtzetten of punten
   * corrigeren. Ongeldige invoer laat de post ongemoeid in plaats van hem te
   * bederven.
   */
  function wijzig(id: string, aanpassing: Partial<Pick<Scorepost, 'naam' | 'punten'>>) {
    posten.value = posten.value.map((post) => {
      if (post.id !== id) return post

      const naam = aanpassing.naam?.trim().slice(0, MAX_NAAM)
      const punten = aanpassing.punten
      return {
        ...post,
        naam: naam ? naam : post.naam,
        punten:
          punten !== undefined && Number.isFinite(punten)
            ? Math.min(MAX_PUNTEN, Math.max(0, Math.round(punten)))
            : post.punten,
      }
    })
    schrijf(posten.value)
  }

  function verwijder(id: string) {
    posten.value = posten.value.filter((post) => post.id !== id)
    schrijf(posten.value)
  }

  /** Zonder spel wist dit alles; met een spel alleen dat ene bord. */
  function wis(spel?: Spel) {
    posten.value = spel ? posten.value.filter((post) => post.spel !== spel) : []
    schrijf(posten.value)
  }

  return { posten, bewaar, ranglijst, plaatsVan, voorSpel, wijzig, verwijder, wis }
}
