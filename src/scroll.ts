import type Lenis from 'lenis'

// zajednički pristup glatkom skrolu, da komponente mogu da skroluju do neke tačke
let instance: Lenis | null = null

export const setLenis = (lenis: Lenis | null) => {
  instance = lenis
}

export function scrollToY(y: number) {
  if (instance) instance.scrollTo(y, { duration: 1.4 })
  else window.scrollTo({ top: y })
}
