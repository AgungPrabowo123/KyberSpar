import test from 'node:test';
import assert from 'node:assert/strict';
import { sessionStatistics } from './analytics.ts';
import { historyCsv, sanitizeCsvCell } from './csv.ts';
import { initialGameState, simulateRounds, startRound } from './roulette.ts';

test('session statistics computes rates, peak, streaks, distribution, and totals', () => {
  const outcomes = ['green', 'red', 'black', 'green', 'green', 'black'] as const;
  let index = 0;
  const { state } = simulateRounds(initialGameState(), outcomes.length, () => outcomes[index++]);
  const stats = sessionStatistics(state.history, 1_000);
  assert.equal(stats.totalRounds, 6);
  assert.equal(stats.wins, 3);
  assert.ok(Math.abs(stats.winRate - (3 / 6) * 100) < 0.0001);
  assert.equal(stats.peakBalance, 4_700);
  assert.equal(stats.longestWinStreak, 2);
  assert.equal(stats.longestLossStreak, 2);
  assert.equal(stats.staked, 600);
  assert.equal(stats.returned, 4_200);
  assert.equal(stats.net, 3_600);
  assert.deepEqual(stats.counts, { green: 3, red: 1, black: 2 });
});

test('statistics starts as zero instead of hallucinating an outcome distribution', () => {
  const stats = sessionStatistics([], 1_000);
  assert.equal(stats.winRate, 0);
  assert.equal(stats.peakBalance, 1_000);
  assert.equal(stats.longestWinStreak, 0);
  assert.equal(stats.longestLossStreak, 0);
  assert.deepEqual(stats.counts, { green: 0, red: 0, black: 0 });
});

test('batch simulation updates history and balance atomically without pending bets', () => {
  const result = simulateRounds({ ...initialGameState(), selectedColor: 'black', stakeText: '100' }, 10, () => 'black');
  assert.equal(result.completed, 10);
  assert.equal(result.stoppedEarly, false);
  assert.equal(result.state.bankroll, 2_000);
  assert.equal(result.state.history.length, 10);
  assert.equal(result.state.pending, null);
  assert.equal(result.state.nextRoundId, 11);
  assert.equal(result.state.phase, 'won');
});

test('batch stops before an overdraft and never produces a negative balance', () => {
  const result = simulateRounds({ ...initialGameState(), bankroll: 150, stakeText: '100' }, 10, () => 'black');
  assert.equal(result.completed, 1);
  assert.equal(result.stoppedEarly, true);
  assert.equal(result.state.bankroll, 50);
  assert.equal(result.state.history.length, 1);
  assert.equal(result.state.pending, null);
  assert.throws(() => simulateRounds({ ...initialGameState(), bankroll: 50, stakeText: '100' }, 10, () => 'black'), /Only 50/);
  const empty = simulateRounds({ ...initialGameState(), stakeText: '100' }, 25, () => 'black');
  assert.equal(empty.completed, 10);
  assert.equal(empty.state.bankroll, 0);
  assert.equal(empty.stoppedEarly, true);
  assert.equal(empty.state.pending, null);
});

test('batch cannot be started while a regular bet is pending', () => {
  const pending = startRound(initialGameState());
  assert.throws(() => simulateRounds(pending, 10, () => 'red'), /Wait for the current spin/);
  assert.equal(pending.history.length, 0);
  assert.throws(() => simulateRounds(initialGameState(), 0, () => 'red'), RangeError);
});

test('CSV has the requested header, true records, and spreadsheet formula sanitization', () => {
  const { state } = simulateRounds(initialGameState(), 3, () => 'green');
  const rows = state.history.map((round) => ({ ...round, timestamp: `2026-12-17T00:00:0${round.id - 1}.000Z` }));
  const csv = historyCsv(rows);
  const lines = csv.trimEnd().split('\r\n');
  assert.equal(lines[0], 'round,timestamp,selected_color,result_color,stake,payout,net_delta,balance_after');
  assert.equal(lines.length, 4);
  assert.match(lines[1], /^"1","2026-12-17T00:00:00.000Z","green","green","100","1400","1300","2300"$/);
  assert.equal(sanitizeCsvCell('=1+1'), '"\'=1+1"');
  assert.equal(sanitizeCsvCell('@SUM(1,2)'), '"\'@SUM(1,2)"');
  assert.equal(sanitizeCsvCell('"quoted"'), '"""quoted"""');
  assert.equal(sanitizeCsvCell('plain'), '"plain"');
});
