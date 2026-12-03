import { expect, test } from '@playwright/test'

test.describe('SIRA smoke suite', () => {
  test('landing page renders curriculum and navigation cleanly without horizontal overflow', async ({
    page,
  }) => {
    const errors: string[] = []
    page.on('pageerror', err => errors.push(err.message))

    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/')
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    await expect(page.getByRole('link', { name: 'Mulai Petualangan' })).toBeVisible()
    await expect(page.getByText('Coastal Republic')).toBeVisible()

    await page.setViewportSize({ width: 390, height: 844 })
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    )
    expect(overflow).toBe(false)
    expect(errors).toEqual([])
  })

  test('login page tabs, password reset toggle, and mobile layout work cleanly', async ({
    page,
  }) => {
    const errors: string[] = []
    page.on('pageerror', err => errors.push(err.message))

    await page.goto('/login')
    await expect(page.getByText('SIRA', { exact: true })).toBeVisible()
    await expect(page.getByRole('tab', { name: 'MASUK' })).toBeVisible()
    await expect(page.getByRole('tab', { name: 'DAFTAR' })).toBeVisible()
    await expect(page.getByPlaceholder('kamu@sira.app')).toBeVisible()

    await page.getByRole('tab', { name: 'DAFTAR' }).click()
    await expect(page.getByPlaceholder('username_kamu')).toBeVisible()

    await page.getByRole('tab', { name: 'MASUK' }).click()
    await page.getByRole('button', { name: 'Lupa password?' }).click()
    await expect(page.getByText('RESET PASSWORD')).toBeVisible()
    await page.getByRole('button', { name: 'Kembali' }).click()

    await page.setViewportSize({ width: 390, height: 844 })
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    )
    expect(overflow).toBe(false)
    expect(errors).toEqual([])
  })

  test('reset-password shows fallback message cleanly when no recovery session exists', async ({
    page,
  }) => {
    await page.goto('/reset-password')
    await expect(
      page.getByText('Tautan reset password tidak valid atau sudah kedaluwarsa.'),
    ).toBeVisible()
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
