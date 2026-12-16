import { expect, test } from '@playwright/test';

test('F1: quick-stake, keyboard spin, audio preference and creator modal work', async ({ page }) => {
  const consoleErrors: string[] = [];
  page.on('pageerror', (error) => consoleErrors.push(error.message));
  await page.goto('/');

  await page.getByRole('button', { name: '+10', exact: true }).click();
  await expect(page.getByLabel('Stake in practice points')).toHaveValue('110');
  await page.getByRole('button', { name: '+50', exact: true }).click();
  await expect(page.getByLabel('Stake in practice points')).toHaveValue('160');
  await page.getByRole('button', { name: '1/2', exact: true }).click();
  await expect(page.getByLabel('Stake in practice points')).toHaveValue('80');
  await page.getByRole('button', { name: '2x', exact: true }).click();
  await expect(page.getByLabel('Stake in practice points')).toHaveValue('160');
  await page.getByRole('button', { name: 'Max', exact: true }).click();
  await expect(page.getByLabel('Stake in practice points')).toHaveValue('1000');

  await page.getByRole('button', { name: 'AGUNG PRABOWO ↗' }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText('KyberSpar by AGUNG PRABOWO');
  await expect(dialog).toContainText('interactive probability simulations');
  const profile = dialog.getByRole('link', { name: 'View AGUNG PRABOWO on GitHub ↗' });
  await expect(profile).toHaveAttribute('href', 'https://github.com/AgungPrabowo123');
  await expect(profile).toHaveAttribute('target', '_blank');
  await expect(profile).toHaveAttribute('rel', 'noopener noreferrer');
  await dialog.getByRole('button', { name: 'Copy session summary' }).click();
  await expect(dialog.getByRole('status')).toContainText('Summary copied');
  const summary = await page.evaluate(() => navigator.clipboard.readText());
  expect(summary).toContain('Final balance: 1,000 points');
  expect(summary).toContain('Total rounds: 0');
  expect(summary).toContain('Win rate: 0%');
  await page.keyboard.press('Space');
  await expect(page.getByTestId('history-empty')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();

  await page.getByLabel('Stake in practice points').fill('100');
  await page.locator('h1').click();
  await page.keyboard.press('r');
  await expect(page.getByRole('radio', { name: /^Red/ })).toHaveAttribute('aria-checked', 'true');
  await page.keyboard.press('b');
  await expect(page.getByRole('radio', { name: /^Black/ })).toHaveAttribute('aria-checked', 'true');
  await page.keyboard.press('g');
  await expect(page.getByRole('radio', { name: /^Green/ })).toHaveAttribute('aria-checked', 'true');
  await page.keyboard.press('Space');
  await expect(page.getByTestId('spin-button')).toBeDisabled();
  await expect(page.locator('.rail-viewport')).toHaveAttribute('data-result', 'spinning');
  await expect(page.locator('.rail-viewport')).toHaveAttribute('data-result', /^(green|red|black)$/);
  await expect(page.getByTestId('history-table').locator('tbody tr')).toHaveCount(1);
  await page.screenshot({ path: 'test-results/f1-after-spin.png', fullPage: true });

  await page.getByRole('button', { name: 'Unmute practice sounds' }).click();
  await expect(page.getByRole('button', { name: 'Mute practice sounds' })).toHaveAttribute('aria-pressed', 'true');
  await page.reload();
  await expect(page.getByRole('button', { name: 'Mute practice sounds' })).toBeVisible();
  await page.getByRole('button', { name: 'Mute practice sounds' }).click();
  await expect(page.getByRole('button', { name: 'Unmute practice sounds' })).toBeVisible();
  expect(consoleErrors).toEqual([]);
});
