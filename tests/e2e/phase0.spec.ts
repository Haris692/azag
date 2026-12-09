import { readFileSync } from 'node:fs'
import { expect, test } from '@playwright/test'
import { ouvrir } from './helpers'

test.describe('socle (phase 0)', () => {
  test('tableau de bord', async ({ page }) => {
    const erreurs = await ouvrir(page, '/')
    await expect(page).toHaveTitle('SAMA Trainer')
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Bienvenue sur SAMA Trainer')
    await expect(page.getByText('Ton titre en bref')).toBeVisible()
    expect(erreurs).toEqual([])
  })

  test('référentiel : compétences, détail d’une compétence et épreuves', async ({ page }) => {
    const erreurs = await ouvrir(page, '/referentiel')
    await expect(page.getByRole('tab', { name: 'Compétences' })).toHaveAttribute(
      'aria-selected',
      'true',
    )
    await page.getByRole('link', { name: /CP2.*Gérer les plannings/ }).click()
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Gérer les plannings')
    await expect(page.getByRole('heading', { name: 'Critères de performance' })).toBeVisible()
    await expect(page.getByText('CP2.CR1')).toBeVisible()
    await page.getByRole('link', { name: 'CP3' }).last().click()
    await expect(page).toHaveURL(/#\/referentiel\/CP3$/)

    await ouvrir(page, '/referentiel?onglet=epreuves')
    await expect(page.getByRole('tab', { name: 'Épreuves' })).toHaveAttribute(
      'aria-selected',
      'true',
    )
    await expect(page.getByText('4 h 20 au total')).toBeVisible()
    await expect(page.getByText(/Format basé sur le REAC TP-00057 v09/)).toBeVisible()
    // Navigation au clavier entre onglets
    await page.getByRole('tab', { name: 'Épreuves' }).focus()
    await page.keyboard.press('ArrowRight')
    await expect(page.getByRole('tab', { name: 'Le métier' })).toBeFocused()
    await expect(page.getByRole('heading', { name: 'Définition de l’emploi' })).toBeVisible()
    expect(erreurs).toEqual([])
  })

  test('couverture du REAC calculée dans le navigateur', async ({ page }) => {
    const erreurs = await ouvrir(page, '/couverture')
    await expect(page.getByText('Couverture globale', { exact: true })).toBeVisible()
    await expect(page.getByRole('table')).toContainText('CP1')
    await expect(page.getByRole('table')).toContainText('CT3')
    expect(erreurs).toEqual([])
  })

  test('valeurs réglementaires avec sources et badges « à vérifier »', async ({ page }) => {
    const erreurs = await ouvrir(page, '/reglementaire')
    const badges = page.getByText('à vérifier', { exact: true })
    expect(await badges.count()).toBeGreaterThan(0)
    await page.getByLabel('N’afficher que les valeurs à vérifier').check()
    expect(await page.locator('main li').count()).toBe(await badges.count())
    expect(erreurs).toEqual([])
  })

  test('module à venir et page introuvable', async ({ page }) => {
    await ouvrir(page, '/glossaire')
    await expect(page.getByText(/Phase 1 · bientôt disponible/)).toBeVisible()
    await ouvrir(page, '/nimporte-quoi')
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Page introuvable')
  })

  test('thème sombre mémorisé', async ({ page }) => {
    await ouvrir(page, '/parametres')
    await page.getByRole('main').getByRole('button', { name: 'Sombre' }).click()
    await expect(page.locator('html')).toHaveClass(/dark/)
    await page.reload()
    await expect(page.locator('html')).toHaveClass(/dark/)
    await page.getByRole('main').getByRole('button', { name: 'Clair' }).click()
    await expect(page.locator('html')).not.toHaveClass(/dark/)
  })

  test('paramètres : date d’examen, export, réinitialisation et import', async ({ page }) => {
    const erreurs = await ouvrir(page, '/parametres')
    const dans30jours = new Date(Date.now() + 30 * 86_400_000)
    const iso = `${dans30jours.getFullYear()}-${String(dans30jours.getMonth() + 1).padStart(2, '0')}-${String(dans30jours.getDate()).padStart(2, '0')}`
    await page.getByLabel('Date de mon épreuve').fill(iso)
    await expect(page.getByText(/1 élément\(s\) enregistré/)).toBeVisible()

    // Export
    const [telechargement] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: 'Exporter ma progression' }).click(),
    ])
    expect(telechargement.suggestedFilename()).toMatch(
      /^sama-trainer-sauvegarde-\d{4}-\d{2}-\d{2}\.json$/,
    )
    const chemin = await telechargement.path()
    const sauvegarde = JSON.parse(readFileSync(chemin, 'utf8'))
    expect(sauvegarde.application).toBe('sama-trainer')
    expect(sauvegarde.tables.parametres).toEqual([{ cle: 'dateExamen', valeur: iso }])

    // Réinitialisation (avec confirmation)
    await page.getByRole('button', { name: 'Effacer ma progression' }).click()
    const dialogue = page.getByRole('dialog', { name: 'Effacer toute ta progression ?' })
    await expect(dialogue).toBeVisible()
    await dialogue.getByRole('button', { name: 'Tout effacer' }).click()
    await expect(page.getByText(/0 élément\(s\) enregistré/)).toBeVisible()

    // Import du fichier exporté
    await page.getByTestId('import-fichier').setInputFiles(chemin)
    const confirmation = page.getByRole('dialog', { name: 'Restaurer cette sauvegarde ?' })
    await confirmation.getByRole('button', { name: 'Compléter ma progression' }).click()
    await expect(page.getByText(/Progression restaurée : 1 élément/)).toBeVisible()
    await expect(page.getByLabel('Date de mon épreuve')).toHaveValue(iso)

    // Fichier invalide
    await page.getByTestId('import-fichier').setInputFiles({
      name: 'faux.json',
      mimeType: 'application/json',
      buffer: Buffer.from('{"a":1}'),
    })
    await page
      .getByRole('dialog')
      .getByRole('button', { name: /ma progression/ })
      .click()
    await expect(page.getByText(/pas une sauvegarde SAMA Trainer valide/)).toBeVisible()

    await ouvrir(page, '/')
    await expect(page.getByText('J-30')).toBeVisible()
    expect(erreurs).toEqual([])
  })
})

test.describe('navigation', () => {
  test('ordinateur : barre latérale', async ({ page, isMobile }) => {
    test.skip(isMobile, 'barre latérale réservée aux grands écrans')
    await ouvrir(page, '/')
    const nav = page.getByRole('navigation', { name: 'Navigation principale' })
    await nav.getByRole('link', { name: 'Référentiel (REAC)' }).click()
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Référentiel du titre')
    await expect(page).toHaveTitle('Référentiel · SAMA Trainer')
    await expect(page.getByRole('main')).toBeFocused()
  })

  test('mobile : barre du bas et menu complet', async ({ page, isMobile }) => {
    test.skip(!isMobile, 'barre du bas réservée aux petits écrans')
    await ouvrir(page, '/')
    const barre = page.getByRole('navigation', { name: 'Navigation rapide' })
    await expect(barre).toBeVisible()
    await barre.getByRole('button', { name: 'Menu' }).click()
    const menu = page.getByRole('dialog', { name: 'Menu principal' })
    await expect(menu).toBeVisible()
    await menu.getByRole('link', { name: 'Valeurs réglementaires' }).click()
    await expect(menu).toBeHidden()
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Valeurs réglementaires')
  })

  test('lien d’évitement vers le contenu', async ({ page }) => {
    await ouvrir(page, '/')
    await page.keyboard.press('Tab')
    const lien = page.getByRole('link', { name: 'Aller au contenu' })
    await expect(lien).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(page.getByRole('main')).toBeFocused()
    await expect(page).toHaveURL(/#\/$/)
  })
})
