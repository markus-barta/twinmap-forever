// When a map moved away by hand goes back to the character, as chosen in Settings > Appearance > Map. Kept by this window,
// as the arrow is: a phone chooses its own.
import { returnFrom, type Return } from '../../shared/follow'

export const again = $state({ after: returnFrom(localStorage.getItem('followAgain')) })

export function setAgain(after: Return): void {
  again.after = after
  localStorage.setItem('followAgain', String(after))
}
