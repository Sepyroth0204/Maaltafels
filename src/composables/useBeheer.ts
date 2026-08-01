import { readonly, ref } from 'vue'

/**
 * Pincode om het scorebord bij te stellen.
 *
 * Bewust eenvoudig: dit houdt een kind tegen dat zijn eigen punten wil
 * oppoetsen, meer niet. Het is géén echte beveiliging — de code staat gewoon in
 * de app en is in de broncode van elke browser terug te vinden.
 */
export const PINCODE = '1357'

/** Alleen voor deze sessie: na het herladen van de pagina zit het weer op slot. */
const ontgrendeld = ref(false)

export function useBeheer() {
  function ontgrendel(code: string): boolean {
    if (code.trim() !== PINCODE) return false
    ontgrendeld.value = true
    return true
  }

  function vergrendel() {
    ontgrendeld.value = false
  }

  return { ontgrendeld: readonly(ontgrendeld), ontgrendel, vergrendel }
}
