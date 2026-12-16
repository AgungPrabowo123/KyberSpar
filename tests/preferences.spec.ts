import { expect, test } from '@playwright/test';

test.setTimeout(60_000);

test('F3: pending spin, completed history, ID/EN, light theme and audio survive reload with clean reset', async ({ page }) => {
  const consoleErrors: string[] = [];
  page.on('pageerror', (error) => consoleErrors.push(error.message));
  await page.goto('/');
  await page.getByLabel('Stake in practice points').fill('100');
  await page.getByRole('radio', { name: /^Green/ }).click();
  await page.getByTestId('spin-button').click();
  await page.reload();
  await expect(page.getByTestId('history-table').locator('tbody tr')).toHaveCount(1);
  await expect(page.getByTestId('bankroll')).toHaveText(/^(1,100|900|2,300)$/);
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('kyberspar.session.v2')!).history.length)).toBe(1);

  await page.getByRole('button', { name: 'Reset practice' }).click();
  await expect(page.getByTestId('bankroll')).toHaveText('1,000');
  await expect(page.getByTestId('history-empty')).toBeVisible();
  await page.getByTestId('spin-button').click();
  await expect(page.getByTestId('history-table').locator('tbody tr')).toHaveCount(1);
  const balanceBeforeReload = await page.getByTestId('bankroll').innerText();
  await page.reload();
  await expect(page.getByTestId('bankroll')).toHaveText(balanceBeforeReload);
  await expect(page.getByTestId('history-table').locator('tbody tr')).toHaveCount(1);
  await expect(page.getByTestId('win-rate')).toHaveText(/^\d+\.\d%$/);

  await page.getByLabel('Language').selectOption('id');
  await expect(page.getByRole('heading', { name: 'Buat taruhan latihan Anda' })).toBeVisible();
  await expect(page.getByRole('button', { name: /^Putar untuk latihan/ })).toBeVisible();
  await page.getByRole('button', { name: 'AGUNG PRABOWO ↗' }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText('Dibangun oleh AGUNG PRABOWO — pengembang web yang berfokus pada aplikasi modern, eksplorasi probabilitas interaktif, dan standar kualitas rekayasa perangkat lunak.');
  await dialog.getByRole('button', { name: 'Salin Ringkasan Sesi' }).click();
  await expect(dialog.getByRole('status')).toContainText('Ringkasan disalin ke clipboard.');
  const clipboard = await page.evaluate(() => navigator.clipboard.readText());
  expect(clipboard).toContain('Saldo akhir:');
  expect(clipboard).toContain('Total ronde:');
  expect(clipboard).toContain('Tingkat menang:');
  await page.keyboard.press('Escape');

  await page.getByLabel('Tema').selectOption('light');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await expect(page.locator('html')).toHaveAttribute('lang', 'id');
  await page.getByRole('button', { name: 'Aktifkan suara latihan' }).click();
  await expect(page.getByRole('button', { name: 'Bisukan suara latihan' })).toHaveAttribute('aria-pressed', 'true');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await expect(page.getByLabel('Bahasa')).toHaveValue('id');
  await expect(page.getByRole('button', { name: 'Bisukan suara latihan' })).toBeVisible();
  await expect(page.getByTestId('history-table').locator('tbody tr')).toHaveCount(1);
  await page.screenshot({ path: 'test-results/f3-id-light-persisted.png', fullPage: true });

  await page.getByRole('button', { name: 'Atur ulang latihan' }).click();
  await expect(page.getByTestId('bankroll')).toHaveText('1.000');
  await expect(page.getByTestId('history-empty')).toBeVisible();
  await expect(page.getByTestId('win-rate')).toHaveText('0,0%');
  await expect(page.locator('.chart-line')).toHaveAttribute('d', /^M/);
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('kyberspar.session.v2')!).history.length)).toBe(0);
  await page.reload();
  await expect(page.getByTestId('history-empty')).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await page.screenshot({ path: 'test-results/f3-mobile-id-light-reset.png', fullPage: true });
  expect(consoleErrors).toEqual([]);
});

test('local storage exceptions keep the simulation usable without console errors', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.addInitScript(() => {
    Storage.prototype.setItem = function setItem() { throw new Error('Storage disabled for this safety test.'); };
  });
  await page.goto('/');
  await expect(page.locator('.storage-note')).toContainText('Browser storage is unavailable; the active session lasts until reload.');
  await page.getByTestId('spin-button').click();
  await expect(page.getByTestId('history-table').locator('tbody tr')).toHaveCount(1);
  expect(errors).toEqual([]);
});
