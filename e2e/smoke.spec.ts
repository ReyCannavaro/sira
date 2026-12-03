import { expect, test } from '@playwright/test'

test.describe('SIRA smoke suite', () => {
  test('login page renders auth controls cleanly without console errors', async ({ page }) => {
    const errors: string[] = []
    page.on('pageerror', err => errors.push(err.message))

    await page.goto('/login')
    await expect(page.getByText('SIRA', { exact: true })).toBeVisible()
    await expect(page.getByRole('button', { name: 'MASUK' })).toBeVisible()
    await expect(page.getByRole('button', { name: 'DAFTAR' })).toBeVisible()
    await expect(page.getByPlaceholder('kamu@sira.app')).toBeVisible()

    await page.getByRole('button', { name: 'DAFTAR' }).click()
    await expect(page.getByPlaceholder('username_kamu')).toBeVisible()
    expect(errors).toEqual([])
  })

  test('unauthenticated requests to protected pages redirect to /login', async ({ page }) => {
    await page.goto('/adventure')
    await expect(page).toHaveURL(/\/login/)

    await page.goto('/workshop')
    await expect(page).toHaveURL(/\/login/)
  })

  test('unauthenticated API submissions return 401', async ({ request }) => {
    const res = await request.post('/api/quests/submit', {
      data: { quest_id: 'q1', submitted_code: 'print(1)' },
    })
    expect(res.status()).toBe(401)
  })
})
