import { expect, test } from '@playwright/test'
import { ouvrir } from './helpers'

test.describe('glossaire (phase 1)', () => {
  test('recherche tolérante, fiche, favori et filtre', async ({ page }) => {
    const erreurs = await ouvrir(page, '/glossaire')
    await expect(page.getByText('Terme du jour')).toBeVisible()
    const recherche = page.getByRole('searchbox', { name: 'Rechercher un terme' })
    // faute de frappe et sans accent
    await recherche.fill('gastroscpie')
    await page.getByRole('link', { name: 'Gastroscopie', exact: true }).click()
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Gastroscopie')
    await expect(page.getByRole('heading', { name: 'Décomposition' })).toBeVisible()
    await expect(page.getByText('gastroscopy', { exact: true })).toBeVisible()
    const favori = page.getByRole('button', { name: /favoris/ })
    await favori.click()
    await expect(page.getByRole('button', { name: 'Favori' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )

    await ouvrir(page, '/glossaire?favoris=1')
    await expect(page.getByRole('status').filter({ hasText: 'résultat' })).toHaveText('1 résultat')
    await expect(page.getByRole('link', { name: 'Gastroscopie', exact: true })).toBeVisible()
    expect(erreurs).toEqual([])
  })

  test('mini-jeu : une manche au clavier', async ({ page }) => {
    const erreurs = await ouvrir(page, '/glossaire/jeux')
    await page.getByRole('link', { name: /Quel est ce terme/ }).click()
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Quel est ce terme ?')
    await expect(page.getByText('1 / 10')).toBeVisible()
    await page.keyboard.press('1')
    await expect(page.getByText(/Bonne réponse|Réponse : /)).toBeVisible()
    await page.getByRole('button', { name: 'Suivant' }).click()
    await expect(page.getByText('2 / 10')).toBeVisible()
    expect(erreurs).toEqual([])
  })
})

test.describe('flashcards (phase 1)', () => {
  test('session : retourner une carte et la noter', async ({ page }) => {
    const erreurs = await ouvrir(page, '/flashcards')
    await page.getByRole('button', { name: 'Commencer' }).click()
    await expect(page.getByText('15 cartes restantes')).toBeVisible()
    await page.getByRole('button', { name: /Afficher la réponse/ }).click()
    await page.getByRole('button', { name: /^Bien/ }).click()
    await expect(page.getByText('14 cartes restantes')).toBeVisible()
    // raccourcis clavier : Espace pour retourner, 1 = « À revoir » (la carte revient en fin de session)
    await page.keyboard.press(' ')
    await page.keyboard.press('1')
    await expect(page.getByText('14 cartes restantes')).toBeVisible()
    expect(erreurs).toEqual([])
  })
})

test.describe('QCM, tableau de bord et carnet d’erreurs (phase 1)', () => {
  test('une erreur alimente la correction, le carnet et le tableau de bord', async ({ page }) => {
    const erreurs = await ouvrir(page, '/qcm')
    await page.getByLabel('Type de question').selectOption('calcul')
    await page.getByLabel('Nombre de questions').selectOption('10')
    await page.getByRole('button', { name: /Commencer/ }).click()
    await expect(page.getByText('Question 1 / 10')).toBeVisible()
    await page.getByLabel(/Ton résultat/).fill('0,01')
    await page.getByRole('button', { name: 'Valider' }).click()
    await expect(page.getByText('Réponse fausse')).toBeVisible()
    await expect(page.getByText(/Résultat attendu/)).toBeVisible()
    await expect(page.getByText(/Critères? du REAC évalués?/)).toBeVisible()
    await page.getByRole('button', { name: 'Terminer la série' }).click()
    await expect(page.getByRole('heading', { name: '0 / 10 questions réussies' })).toBeVisible()

    await ouvrir(page, '/erreurs')
    await expect(page.getByRole('heading', { name: 'Questions (1)' })).toBeVisible()
    await page.getByRole('tab', { name: 'Statistiques' }).click()
    await expect(page.getByText('réponses en tout')).toBeVisible()

    await ouvrir(page, '/')
    await expect(page.getByText(/1 \/ 20/)).toBeVisible()
    await expect(page.getByRole('link', { name: /1 question ratée à refaire/ })).toBeVisible()
    await page.getByRole('link', { name: /1 question ratée à refaire/ }).click()
    await expect(page.getByRole('tab', { name: 'Mes erreurs (1)' })).toHaveAttribute(
      'aria-selected',
      'true',
    )
    expect(erreurs).toEqual([])
  })

  test('série chronométrée : chronomètre affiché', async ({ page }) => {
    const erreurs = await ouvrir(page, '/qcm?mode=chrono')
    await page.getByRole('button', { name: 'Lancer le chronomètre' }).click()
    await expect(page.getByRole('timer', { name: 'Temps restant' })).toHaveText(/^(20:00|19:5\d)$/)
    await expect(page.getByText('Question 1 / 20')).toBeVisible()
    expect(erreurs).toEqual([])
  })
})
