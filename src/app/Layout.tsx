import { Suspense, useEffect, useRef } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router'
import { Menu, X } from 'lucide-react'
import { GROUPES, MODULES, disponible, type GroupeId, type ModuleNav } from './navigation'
import { BasculeTheme } from './BasculeTheme'
import { MiseAJourPWA } from './MiseAJourPWA'
import { suivreThemeSysteme } from './theme'
import { ZoneToasts } from '@/ui/Toasts'
import { Chargement } from '@/ui/Chargement'
import { cn } from '@/ui/cn'

function Logo() {
  return (
    <span className="flex items-center gap-2 font-bold tracking-tight">
      <img src={`${import.meta.env.BASE_URL}favicon.svg`} alt="" className="size-7" />
      SAMA Trainer
    </span>
  )
}

function LienModule({ m, onClick }: { m: ModuleNav; onClick?: () => void }) {
  const Icone = m.icone
  return (
    <NavLink
      to={m.chemin}
      end={m.chemin === '/'}
      onClick={onClick}
      className={({ isActive }) =>
        cn(
          'flex items-center gap-3 rounded-lg px-3 py-2 text-sm',
          isActive
            ? 'bg-marque-100 font-semibold text-marque-900 dark:bg-marque-900/60 dark:text-marque-100'
            : 'hover:bg-[var(--surface-relief)]',
          !disponible(m) && !isActive && 'texte-doux',
        )
      }
    >
      <Icone aria-hidden className="size-4 shrink-0" />
      <span className="flex-1">{m.libelle}</span>
      {!disponible(m) && (
        <span className="text-[0.65rem] tracking-wide uppercase texte-doux">bientôt</span>
      )}
    </NavLink>
  )
}

function NavigationComplete({ onNaviguer }: { onNaviguer?: () => void }) {
  const groupes = Object.entries(GROUPES) as [GroupeId, string][]
  return (
    <div className="space-y-5">
      {groupes.map(([id, libelle]) => (
        <div key={id}>
          <h2 className="mb-1 px-3 text-xs font-semibold tracking-wide uppercase texte-doux">
            {libelle}
          </h2>
          <ul className="space-y-0.5">
            {MODULES.filter((m) => m.groupe === id).map((m) => (
              <li key={m.id}>
                <LienModule m={m} onClick={onNaviguer} />
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  )
}

function MenuMobile() {
  const ref = useRef<HTMLDialogElement>(null)
  const fermer = () => ref.current?.close()
  return (
    <>
      <button
        type="button"
        onClick={() => ref.current?.showModal()}
        className="flex flex-1 flex-col items-center gap-0.5 py-2 text-[0.7rem] texte-doux"
        aria-haspopup="dialog"
      >
        <Menu aria-hidden className="size-5" />
        Menu
      </button>
      <dialog
        ref={ref}
        aria-label="Menu principal"
        className="m-0 h-dvh max-h-none w-full max-w-sm surface p-0 text-[var(--texte)] backdrop:bg-black/40"
      >
        <div className="flex items-center justify-between border-b bordure p-4">
          <Logo />
          <button
            type="button"
            onClick={fermer}
            className="rounded-lg p-2 hover:bg-[var(--surface-relief)]"
            aria-label="Fermer le menu"
          >
            <X aria-hidden className="size-5" />
          </button>
        </div>
        <nav aria-label="Toutes les rubriques" className="p-3">
          <NavigationComplete onNaviguer={fermer} />
          <div className="mt-6 px-3">
            <BasculeTheme />
          </div>
        </nav>
      </dialog>
    </>
  )
}

function BarreBas() {
  const raccourcis = MODULES.filter((m) => m.mobile)
  return (
    <nav
      aria-label="Navigation rapide"
      className="fixed inset-x-0 bottom-0 z-40 border-t bordure bg-[var(--surface-carte)] pb-[env(safe-area-inset-bottom)] lg:hidden"
    >
      <ul className="flex">
        {raccourcis.map((m) => {
          const Icone = m.icone
          return (
            <li key={m.id} className="flex flex-1">
              <NavLink
                to={m.chemin}
                end={m.chemin === '/'}
                className={({ isActive }) =>
                  cn(
                    'flex flex-1 flex-col items-center gap-0.5 py-2 text-[0.7rem]',
                    isActive ? 'font-semibold text-marque-700 dark:text-marque-300' : 'texte-doux',
                  )
                }
              >
                <Icone aria-hidden className="size-5" />
                {m.libelle === 'Tableau de bord' ? 'Accueil' : m.libelle.replace(' et quiz', '')}
              </NavLink>
            </li>
          )
        })}
        <li className="flex flex-1">
          <MenuMobile />
        </li>
      </ul>
    </nav>
  )
}

export function Layout() {
  const { pathname } = useLocation()
  const contenu = useRef<HTMLElement>(null)
  const premier = useRef(true)

  useEffect(() => suivreThemeSysteme(), [])

  // À chaque changement de page : retour en haut et focus sur le contenu (lecteurs d'écran, clavier).
  useEffect(() => {
    if (premier.current) {
      premier.current = false
      return
    }
    window.scrollTo(0, 0)
    contenu.current?.focus({ preventScroll: true })
  }, [pathname])

  return (
    <div className="min-h-dvh lg:flex">
      <a
        href="#contenu"
        onClick={(e) => {
          e.preventDefault() // HashRouter : un lien d'ancre changerait de route
          contenu.current?.focus()
        }}
        className="sr-only z-50 rounded-lg bg-marque-700 px-4 py-2 text-white focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
      >
        Aller au contenu
      </a>

      <aside className="sticky top-0 hidden h-dvh w-72 shrink-0 flex-col border-r bordure bg-[var(--surface-carte)] lg:flex">
        <div className="flex items-center justify-between p-4">
          <Logo />
        </div>
        <nav aria-label="Navigation principale" className="flex-1 overflow-y-auto px-3 pb-4">
          <NavigationComplete />
        </nav>
        <div className="border-t bordure p-4">
          <BasculeTheme />
        </div>
      </aside>

      <header className="sticky top-0 z-30 flex items-center justify-between border-b bordure bg-[var(--surface-carte)] px-4 py-3 lg:hidden">
        <Logo />
        <BasculeTheme compact />
      </header>

      <main
        ref={contenu}
        id="contenu"
        tabIndex={-1}
        className="mx-auto w-full max-w-6xl flex-1 px-4 pt-6 pb-28 outline-none sm:px-6 lg:px-10 lg:pt-10 lg:pb-12"
      >
        <Suspense fallback={<Chargement />}>
          <Outlet />
        </Suspense>
      </main>

      <BarreBas />
      <ZoneToasts />
      <MiseAJourPWA />
    </div>
  )
}
