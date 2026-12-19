import { expect, test } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { randomUUID } from 'node:crypto'

test.skip(process.env.FIREBASE_INTEGRATION !== 'true', 'Requires local Firebase emulators')

test('contact, authentication, request tracking, gallery upload/reorder, portrait and logout persist', async ({ page, request }) => {
  test.setTimeout(120000)
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  const createAccount = await request.post('http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signUp?key=demo-key', {
    data: { email: 'atelier@example.com', password: 'Test-only-123456!', returnSecureToken: true },
  })
  expect(createAccount.ok()).toBe(true)
  await page.goto('/')
  await page.getByLabel('Votre nom').fill('Client de test')
  await page.getByLabel('Adresse e-mail').fill('client@example.com')
  await page.getByLabel('Prestation souhaitée').selectOption('Mariage')
  await page.getByLabel('Votre budget en euros').fill('250.50')
  await page.getByLabel('Racontez-moi votre projet').fill('Une robe de mariage sur mesure pour le printemps.')
  await page.getByRole('checkbox').check()
  await page.getByRole('button', { name: 'Envoyer ma demande' }).click()
  await expect(page.getByRole('status')).toContainText('Votre demande est bien enregistrée', { timeout: 30000 })

  await page.goto('/admin')
  await page.getByLabel('Adresse e-mail').fill('atelier@example.com')
  await page.getByLabel('Mot de passe').fill('incorrect-password')
  await page.getByRole('button', { name: 'Se connecter' }).click()
  await expect(page.getByRole('alert')).toContainText('incorrect')
  await page.getByLabel('Mot de passe').fill('Test-only-123456!')
  await page.getByRole('button', { name: 'Se connecter' }).click()
  await expect(page.getByRole('tab', { name: 'Demandes de contact' })).toBeVisible()
  const contact = page.locator('.request-card').filter({ hasText: 'Client de test' })
  await expect(contact).toBeVisible()
  await expect(contact).toContainText('250,50')
  await contact.getByLabel('Suivi de la demande').selectOption('in-progress')
  await expect(page.getByRole('status')).toContainText('Le statut de la demande est enregistré.')
  await expect(contact.locator('.status-badge')).toHaveText('En cours')
  await page.reload()
  await expect(page.locator('.status-badge').first()).toHaveText('En cours')

  await page.getByRole('tab', { name: 'Créations & portrait' }).click()
  const image = { name: 'test.jpg', mimeType: 'image/jpeg', buffer: readFileSync('public/images/creations/creation-08.jpeg') }
  await page.getByLabel('Photo', { exact: true }).setInputFiles(image)
  await page.getByLabel('Titre de la création').fill('Création de test')
  await page.getByRole('button', { name: 'Publier la création' }).click()
  await expect(page.getByRole('status')).toContainText('nouvelle création est publiée')
  await expect(page.locator('.admin-creation')).toHaveCount(15)
  await page.getByLabel('Position de Création de test', { exact: true }).selectOption({ value: '0' })
  await expect(page.getByRole('status')).toContainText('Nouvel ordre enregistré')
  await page.reload()
  await page.getByRole('tab', { name: 'Créations & portrait' }).click()
  await expect(page.locator('.admin-creation').first().getByLabel('Titre', { exact: true })).toHaveValue('Création de test')
  const reorderedPage = await page.context().newPage()
  await reorderedPage.goto('/')
  await expect(reorderedPage.locator('.creation-card').first()).toContainText('Création de test')
  await expect(reorderedPage.locator('.hero-image')).toHaveAttribute('alt', 'Création de test')
  await reorderedPage.getByRole('button', { name: 'Tradition', exact: true }).click()
  await expect(reorderedPage.locator('.creation-card').first()).toContainText('Création de test')
  await reorderedPage.close()
  await page.setViewportSize({ width: 375, height: 812 })
  await expect(page.getByLabel('Position de Création de test', { exact: true })).toHaveValue('0')
  await page.getByLabel('Position de Création de test', { exact: true }).selectOption({ value: '14' })
  await expect(page.getByRole('alert')).toHaveCount(0)
  await expect(page.getByLabel('Position de Création de test', { exact: true })).toHaveValue('14')
  await expect(page.getByRole('status')).toContainText('Nouvel ordre enregistré')
  await expect(page.locator('.admin-creation').last().getByLabel('Titre', { exact: true })).toHaveValue('Création de test')
  await page.setViewportSize({ width: 1280, height: 720 })
  await page.getByRole('button', { name: 'Monter Création de test', exact: true }).click()
  await expect(page.getByRole('status')).toContainText('Nouvel ordre enregistré')
  await expect(page.locator('.admin-creation').nth(13).getByLabel('Titre', { exact: true })).toHaveValue('Création de test')
  const editor = page.locator('.admin-creation').nth(13)
  await editor.getByLabel('Titre', { exact: true }).fill('Création de test ajustée')
  await editor.getByLabel('Catégorie').selectOption('Cérémonie')
  await editor.getByRole('button', { name: 'Enregistrer', exact: true }).click()
  await expect(page.getByRole('status')).toContainText('informations de la création sont enregistrées')
  await page.getByLabel('Nouvelle photo de Sonia').setInputFiles(image)
  await page.getByRole('button', { name: 'Remplacer mon portrait' }).click()
  await expect(page.getByRole('status')).toContainText('portrait est mis à jour')
  await page.reload()
  await page.getByRole('tab', { name: 'Créations & portrait' }).click()
  await expect(page.locator('.admin-creation').nth(13).getByLabel('Titre', { exact: true })).toHaveValue('Création de test ajustée')
  await expect(page.locator('.admin-creation').nth(13).getByLabel('Catégorie')).toHaveValue('Cérémonie')
  await expect(page.getByAltText('Portrait actuel de Sonia')).toBeVisible()

  const publicPage = await page.context().newPage()
  await publicPage.goto('/')
  await expect(publicPage.getByAltText('Sonia, couturière passionnée')).toBeVisible()
  await publicPage.getByRole('button', { name: 'Voir toutes les créations' }).click()
  await expect(publicPage.locator('.creation-card').nth(13)).toContainText('Création de test ajustée')
  await publicPage.close()

  page.on('dialog', (dialog) => dialog.accept())
  const added = page.locator('.admin-creation').filter({ has: page.getByAltText('Création de test ajustée', { exact: true }) })
  await added.getByRole('button', { name: 'Retirer', exact: true }).click()
  await expect(page.getByRole('status')).toContainText('retirée')
  await expect(page.locator('.admin-creation')).toHaveCount(14)
  await page.getByRole('tab', { name: 'Demandes de contact' }).click()
  await page.locator('.request-card').filter({ hasText: 'Client de test' }).getByRole('button', { name: 'Supprimer', exact: true }).click()
  await expect(page.getByRole('status')).toContainText('supprimées')
  await page.getByRole('button', { name: 'Se déconnecter' }).click()
  await expect(page.getByRole('button', { name: 'Se connecter' })).toBeVisible()
  expect(errors).toEqual([])
})

test('server rejects invalid contact payloads, prevents duplicates and limits five requests per hour', async ({ request }) => {
  const reset = await request.delete('http://127.0.0.1:8080/emulator/v1/projects/demo-sonia/databases/(default)/documents')
  expect(reset.ok()).toBe(true)
  const endpoint = 'http://127.0.0.1:5001/demo-sonia/europe-west1/submitContact'
  const data = {
    name: 'Client de test', email: 'client@example.com', phone: '', service: 'Ourlets',
    budget: 30, date: '', message: 'Un ourlet à reprendre sur un pantalon.',
    consent: true, website: '', requestId: randomUUID(),
  }
  const invalid = await request.post(endpoint, { data: { data: { ...data, budget: -1 } } })
  expect(invalid.status()).toBe(400)
  expect((await invalid.json()).error.status).toBe('INVALID_ARGUMENT')

  for (let attempt = 0; attempt < 7; attempt++) {
    const response = await request.post(endpoint, { data: { data } })
    expect(response.ok()).toBe(true)
    expect((await response.json()).result.received).toBe(true)
  }
  for (let index = 0; index < 4; index++) {
    const response = await request.post(endpoint, { data: { data: { ...data, requestId: randomUUID() } } })
    expect(response.ok()).toBe(true)
  }
  const limited = await request.post(endpoint, { data: { data: { ...data, requestId: randomUUID() } } })
  expect(limited.status()).toBe(429)
  expect((await limited.json()).error.status).toBe('RESOURCE_EXHAUSTED')
})
