import { test, expect } from '@playwright/test'

test.describe('Public pages', () => {
  test('landing page loads', async ({ page }) => {
    await page.goto('/')
    await expect(page).toHaveTitle(/SafeNet|UPIIS|Police/i)
  })

  test('wanted persons list page renders', async ({ page }) => {
    await page.goto('/wanted')
    await expect(page.getByRole('heading', { name: /wanted persons/i })).toBeVisible()
  })

  test('missing persons list page renders', async ({ page }) => {
    await page.goto('/missing')
    await expect(page.getByRole('heading', { name: 'Missing Persons Alert' })).toBeVisible()
  })

  test('login page shows badge number field', async ({ page }) => {
    await page.goto('/login')
    await expect(page.getByLabel(/badge/i)).toBeVisible()
    await expect(page.getByLabel(/password/i)).toBeVisible()
  })
})
