import { create } from 'zustand'

export type Theme = 'clair' | 'sombre' | 'systeme'
export const CLE_THEME = 'sama.theme'
const THEMES: readonly Theme[] = ['clair', 'sombre', 'systeme']

function lire(): Theme {
  try {
    const v = localStorage.getItem(CLE_THEME)
    return THEMES.includes(v as Theme) ? (v as Theme) : 'systeme'
  } catch {
    return 'systeme'
  }
}

const requeteSombre = () => window.matchMedia('(prefers-color-scheme: dark)')

export function appliquerTheme(t: Theme) {
  const sombre = t === 'sombre' || (t === 'systeme' && requeteSombre().matches)
  document.documentElement.classList.toggle('dark', sombre)
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute('content', sombre ? '#0b1220' : '#0f766e')
}

interface EtatTheme {
  theme: Theme
  choisir: (t: Theme) => void
}

export const useTheme = create<EtatTheme>((set) => ({
  theme: lire(),
  choisir: (theme) => {
    try {
      localStorage.setItem(CLE_THEME, theme)
    } catch {
      /* stockage indisponible (navigation privée) : le choix vaut pour la session */
    }
    appliquerTheme(theme)
    set({ theme })
  },
}))

/** Suit le thème du système quand l'utilisateur a choisi « système ». */
export function suivreThemeSysteme() {
  appliquerTheme(useTheme.getState().theme)
  const mq = requeteSombre()
  const maj = () => {
    if (useTheme.getState().theme === 'systeme') appliquerTheme('systeme')
  }
  mq.addEventListener('change', maj)
  return () => mq.removeEventListener('change', maj)
}
