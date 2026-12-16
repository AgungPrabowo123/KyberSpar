import { expect, test } from '@playwright/test';

test('validates the stake, resolves two real spins, and resets the session', async ({ page }, testInfo) => {
  const externalRequests: string[] = [];
  page.on('request', (request) => {
    if (!request.url().startsWith('http://127.0.0.1:3100') && !request.url().startsWith('data:')) {
      externalRequests.push(request.url());
    }
  });

  await page.goto('/');
  await expect(page.locator('.brand')).toHaveText('KyberSpar.');
  await expect(page.getByTestId('bankroll')).toHaveText('1,000');
  await expect(page.getByTestId('history-empty')).toContainText('No completed spins yet.');
  await page.screenshot({ path: testInfo.outputPath('desktop-initial.png'), fullPage: true });

  await page.getByLabel('Stake in practice points').fill('0.5');
  await page.getByTestId('spin-button').click();
  await expect(page.locator('.error-message')).toContainText('whole number');
  await expect(page.getByTestId('history-empty')).toBeVisible();

  await page.getByLabel('Stake in practice points').fill('100');
  await page.getByRole('radio', { name: /^Green/ }).click();
  await page.getByTestId('spin-button').click();
  await expect(page.getByTestId('spin-button')).toBeDisabled();
  await expect(page.getByTestId('round-status')).toContainText('is spinning');
  await expect(page.getByTestId('round-status')).toContainText(/Practice (win|loss) recorded/);
  await expect(page.getByTestId('history-table').locator('tbody tr')).toHaveCount(1);
  await expect(page.getByTestId('history-table').locator('tbody tr').first()).toContainText('#001');
  await expect(page.getByTestId('bankroll')).toHaveText(/^(1,100|900|2,300)$/);

  await page.getByRole('radio', { name: /^Red/ }).click();
  await page.getByRole('button', { name: 'Repeat Last Bet' }).click();
  await expect(page.getByLabel('Stake in practice points')).toHaveValue('100');
  await page.getByTestId('spin-button').click();
  await expect(page.getByTestId('round-status')).toContainText(/Practice (win|loss) recorded/);
  await expect(page.getByTestId('history-table').locator('tbody tr')).toHaveCount(2);
  await expect(page.getByTestId('history-table').locator('tbody tr').first()).toContainText('#002');

  await page.getByRole('button', { name: 'Reset practice' }).click();
  await expect(page.getByTestId('bankroll')).toHaveText('1,000');
  await expect(page.getByTestId('history-empty')).toBeVisible();
  await expect(page.locator('main')).toHaveAttribute('data-game-state', 'idle');
  await page.screenshot({ path: testInfo.outputPath('desktop-after-reset.png'), fullPage: true });
  expect(externalRequests).toEqual([]);
});

test('rejects an overdraft without mutating the bankroll or history', async ({ page }) => {
  await page.goto('/');
  await page.getByLabel('Stake in practice points').fill('1001');
  await page.getByTestId('spin-button').click();
  await expect(page.locator('.error-message')).toContainText('Only 1,000 practice points are available.');
  await expect(page.getByTestId('bankroll')).toHaveText('1,000');
  await expect(page.getByTestId('history-empty')).toBeVisible();
});

test('serves security headers and complete working rules on desktop and mobile', async ({ page }, testInfo) => {
  const response = await page.goto('/');
  expect(response?.status()).toBe(200);
  expect(response?.headers()['x-frame-options']).toBe('DENY');
  expect(response?.headers()['x-content-type-options']).toBe('nosniff');
  expect(response?.headers()['content-security-policy']).toContain("object-src 'none'");
  expect(response?.headers()['strict-transport-security']).toContain('max-age=63072000');

  await page.getByRole('button', { name: 'How it works' }).click();
  await expect(page.getByRole('heading', { name: 'Simple rules. Explicit simulation.' })).toBeVisible();
  await expect(page.getByText('Green returns 14× your stake on a match; red or black returns 2×.')).toBeVisible();
  await page.getByRole('button', { name: 'Back to the practice table' }).click();
  await expect(page.getByLabel('Stake in practice points')).toBeVisible();

  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({ path: testInfo.outputPath('mobile-initial.png'), fullPage: true });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});
