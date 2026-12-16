import { expect, test } from '@playwright/test';
import { readFile } from 'node:fs/promises';

test('F2: batch analytics, real value graph, quick simulation and sanitized CSV work', async ({ page }) => {
  const consoleErrors: string[] = [];
  page.on('pageerror', (error) => consoleErrors.push(error.message));
  await page.goto('/');
  await expect(page.getByTestId('win-rate')).toHaveText('0.0%');
  await expect(page.getByTestId('peak-balance')).toHaveText('1,000');

  await page.getByRole('radio', { name: /^Black/ }).click();
  await page.getByLabel('Stake in practice points').fill('100');
  await page.getByTestId('batch-10').click();
  await expect(page.getByTestId('batch-status')).toContainText('Completed 10/10');
  await expect(page.getByTestId('history-table').locator('tbody tr')).toHaveCount(10);
  await expect(page.locator('.chart-line')).toHaveAttribute('d', /L/);
  await expect(page.getByTestId('win-rate')).toHaveText(/^\d+\.\d%$/);
  await expect(page.getByTestId('peak-balance')).not.toHaveText('');
  await expect(page.getByTestId('longest-win')).toHaveText(/\d+/);
  await expect(page.getByTestId('longest-loss')).toHaveText(/\d+/);

  await page.getByRole('button', { name: 'Reset practice' }).click();
  await page.getByRole('radio', { name: /^Black/ }).click();
  await page.getByLabel('Stake in practice points').fill('100');
  await page.getByTestId('batch-25').click();
  await expect(page.getByTestId('batch-status')).toContainText(/Completed \d+\/25/);
  const resultText = await page.getByTestId('batch-status').innerText();
  const completed = Number(resultText.match(/Completed (\d+)\/25/)?.[1]);
  expect(completed).toBeGreaterThanOrEqual(10);
  expect(completed).toBeLessThanOrEqual(25);
  await expect(page.getByTestId('history-table').locator('tbody tr')).toHaveCount(completed);
  const balance = Number((await page.getByTestId('bankroll').innerText()).replaceAll(',', ''));
  expect(balance).toBeGreaterThanOrEqual(0);

  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export CSV ↓' }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe('kyberspar-session.csv');
  const file = await download.path();
  expect(file).not.toBeNull();
  const csv = (await readFile(file!, 'utf8')).replace(/^﻿/, '');
  const lines = csv.trimEnd().split('\r\n');
  expect(lines[0]).toBe('round,timestamp,selected_color,result_color,stake,payout,net_delta,balance_after');
  expect(lines).toHaveLength(1 + completed);
  expect(lines[1]).toMatch(/^"1","\d{4}-\d{2}-\d{2}T[\d:.]+Z","black","(?:green|red|black)","100","(?:0|200|1400)","'?-?100","[1-9]\d*"$/);
  expect(lines.every((line) => !line.includes('=1+1'))).toBe(true);
  await page.screenshot({ path: 'test-results/f2-analytics-batch.png', fullPage: true });
  expect(consoleErrors).toEqual([]);
});
