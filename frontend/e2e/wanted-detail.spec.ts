import { test, expect } from '@playwright/test'

/**
 * Detail page E2E — requires backend with seeded wanted record.
 * Set E2E_WANTED_ID to a real criminal record _id, or skips in CI without backend.
 */
const wantedId = process.env.E2E_WANTED_ID

test.describe('Wanted person detail', () => {
  test.skip(!wantedId, 'Set E2E_WANTED_ID to run detail E2E against a live API')

  test('shows full profile for seeded wanted person', async ({ page }) => {
    await page.goto(`/wanted/${wantedId}`)
    await expect(page.getByText(/wanted person/i)).toBeVisible({ timeout: 15_000 })
    await expect(page.getByRole('button', { name: /back to wanted/i })).toBeVisible()
  })
})
