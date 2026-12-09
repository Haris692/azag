import { lazy } from 'react'
import { createHashRouter, type RouteObject } from 'react-router'
import { Layout } from './Layout'
import { MODULES, disponible } from './navigation'
import { PageErreur, PageIntrouvable } from './PagesSysteme'

const PageAccueil = lazy(() => import('@/modules/accueil/PageAccueil'))
const PageReferentiel = lazy(() => import('@/modules/referentiel/PageReferentiel'))
const PageCompetence = lazy(() => import('@/modules/referentiel/PageCompetence'))
const PageCouverture = lazy(() => import('@/modules/couverture/PageCouverture'))
const PageReglementaire = lazy(() => import('@/modules/reglementaire/PageReglementaire'))
const PageParametres = lazy(() => import('@/modules/parametres/PageParametres'))
const PageBientot = lazy(() =>
  import('@/modules/bientot/PageBientot').then((m) => ({ default: m.PageBientot })),
)

/** Modules livrés : chemin → composant. Les autres modules affichent « bientôt ». */
const PAGES: Record<string, RouteObject['element']> = {
  accueil: <PageAccueil />,
  referentiel: <PageReferentiel />,
  couverture: <PageCouverture />,
  reglementaire: <PageReglementaire />,
  parametres: <PageParametres />,
}

const routesModules: RouteObject[] = MODULES.map((m) => {
  const element = disponible(m) && PAGES[m.id] ? PAGES[m.id] : <PageBientot moduleId={m.id} />
  return m.chemin === '/' ? { index: true, element } : { path: m.chemin.slice(1), element }
})

export const routes: RouteObject[] = [
  {
    path: '/',
    element: <Layout />,
    errorElement: <PageErreur />,
    children: [
      ...routesModules,
      { path: 'referentiel/:id', element: <PageCompetence /> },
      { path: '*', element: <PageIntrouvable /> },
    ],
  },
]

export const router = createHashRouter(routes)
