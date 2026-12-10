import { expect, test } from '@playwright/test'

test('PWA : manifeste et fonctionnement hors ligne', async ({ page, context }) => {
  await page.goto('./')
  const manifeste = await page.evaluate(async () => {
    const lien = document.querySelector<HTMLLinkElement>('link[rel="manifest"]')
    return lien
      ? ((await (await fetch(lien.href)).json()) as {
          name: string
          start_url: string
          icons: unknown[]
        })
      : null
  })
  expect(manifeste?.name).toBe('SAMA Trainer')
  expect(manifeste?.start_url).toBe('/sama-trainer/')
  expect(manifeste?.icons.length).toBeGreaterThanOrEqual(3)

  // Attendre que le service worker ait tout mis en cache et contrôle la page.
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready
  })
  await page.reload()
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true)

  await context.setOffline(true)
  await page.reload()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Tableau de bord')
  // Une page chargée à la demande (chunk séparé) fonctionne aussi hors ligne.
  await page.goto('./#/parametres')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Paramètres')
  await page.goto('./#/couverture')
  await expect(page.getByText('Couverture globale', { exact: true })).toBeVisible()
  // Le contenu (glossaire, questions) est lui aussi disponible hors ligne.
  await page.goto('./#/glossaire/terme/gloss-gastroscopie')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Gastroscopie')
  await page.goto('./#/qcm')
  await page.getByRole('button', { name: /Commencer/ }).click()
  await expect(page.getByText(/Question 1 \/ 20/)).toBeVisible()
  await context.setOffline(false)
})
