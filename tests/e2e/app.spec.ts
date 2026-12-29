import { expect, test } from '@playwright/test'

test.describe('Freelance Tax App', () => {
  test('simulates Micro-BNC, shows KPIs, and opens breakdown accordion', async ({ page }) => {
    await page.goto('/')
    await expect(page.getByRole('heading', { name: 'Simulateur fiscal freelance' })).toBeVisible()

    const revenueInput = page.getByTestId('input-revenue')
    await revenueInput.fill('60000')
    await revenueInput.dispatchEvent('input')

    await expect(page.getByTestId('kpi-net-disposable')).toBeVisible()
    await expect(page.getByTestId('breakdown-accordion')).toBeVisible()

    const firstStepButton = page.getByTestId('breakdown-accordion').getByRole('button').first()
    await firstStepButton.click()
    await expect(page.getByTestId('breakdown-accordion')).toContainText('Base de calcul')
  })

  test('navigates to /comparateur and renders all three regimes side by side', async ({ page }) => {
    await page.goto('/comparateur')
    await expect(page.getByRole('heading', { name: 'Comparateur multi-régimes' })).toBeVisible()
    await expect(page.getByTestId('compare-col-micro_bnc')).toBeVisible()
    await expect(page.getByTestId('compare-col-eurl_is')).toBeVisible()
    await expect(page.getByTestId('compare-col-sasu_is')).toBeVisible()
  })

  test('toggles light and dark themes on html element', async ({ page }) => {
    await page.goto('/')
    await page.getByTestId('theme-btn-dark').click()
    await expect(page.locator('html')).toHaveClass(/dark/)

    await page.getByTestId('theme-btn-light').click()
    await expect(page.locator('html')).toHaveClass(/light/)
  })

  test('displays warning when Micro-BNC revenue exceeds threshold', async ({ page }) => {
    await page.goto('/')
    const revenueInput = page.getByTestId('input-revenue')
    await revenueInput.fill('90000')
    await revenueInput.dispatchEvent('input')

    await expect(page.getByTestId('simulation-warnings')).toBeVisible()
    await expect(page.getByTestId('simulation-warnings')).toContainText('plafond Micro-BNC')
  })
})
