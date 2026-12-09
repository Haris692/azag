import { expect, type Page } from '@playwright/test'

/** Ouvre une route de l'app (HashRouter) et vérifie qu'aucune erreur n'apparaît en console. */
export async function ouvrir(page: Page, route: string) {
  const erreurs: string[] = []
  page.on('pageerror', (e) => erreurs.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') erreurs.push(m.text())
  })
  await page.goto(`./#${route}`)
  await expect(page.locator('main h1')).toBeVisible()
  return erreurs
}
