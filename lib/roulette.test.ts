import test from 'node:test';
import assert from 'node:assert/strict';
import {
  INITIAL_BANKROLL,
  chooseStake,
  drawOutcome,
  finishRound,
  initialGameState,
  payoutFor,
  wheelTargetDegrees,
  readStake,
  startRound,
} from './roulette.ts';

test('the initial session is a clean simulation with no fabricated history', () => {
  const state = initialGameState();
  assert.equal(state.bankroll, INITIAL_BANKROLL);
  assert.deepEqual(state.history, []);
  assert.equal(state.pending, null);
  assert.equal(state.phase, 'idle');
});

test('stake rules reject fractions, text, zero, unsafe values and overdrafts', () => {
  assert.equal(readStake('1', 5), 1);
  assert.equal(readStake(' 25 ', 100), 25);
  for (const input of ['0', '1.5', 'abc', '-2', '', '9007199254740992']) {
    assert.equal(typeof readStake(input, 1_000), 'string', input);
  }
  assert.match(String(readStake('1001', 1_000)), /Only 1,000/);
  assert.equal(chooseStake(75, '100', 500), '75');
  assert.equal(chooseStake(0, '100', 500), '0');
});

test('red and black return 2x, green returns 14x', () => {
  assert.equal(payoutFor('red'), 2);
  assert.equal(payoutFor('black'), 2);
  assert.equal(payoutFor('green'), 14);
});

test('a winning spin deducts stake once and records the exact net and balance', () => {
  const started = startRound({ ...initialGameState(), selectedColor: 'red', stakeText: '100' });
  assert.equal(started.bankroll, 900);
  assert.equal(started.phase, 'spinning');
  const finished = finishRound(started, 1, 'red', '2026-01-01T00:00:00.000Z');
  assert.equal(finished.bankroll, 1_100);
  assert.equal(finished.history.length, 1);
  assert.deepEqual(finished.history[0], {
    id: 1,
    timestamp: '2026-01-01T00:00:00.000Z',
    color: 'red',
    stake: 100,
    outcome: 'red',
    won: true,
    multiplier: 2,
    returned: 200,
    net: 100,
    bankrollAfter: 1_100,
  });
});

test('a losing spin cannot award or deduct twice', () => {
  const started = startRound({ ...initialGameState(), selectedColor: 'green', stakeText: '100' });
  const finished = finishRound(started, 1, 'black');
  assert.equal(finished.bankroll, 900);
  assert.equal(finished.phase, 'lost');
  assert.equal(finished.history[0].net, -100);
  assert.equal(finished.history[0].returned, 0);
  const replayed = finishRound(finished, 1, 'green');
  assert.equal(replayed, finished);
  assert.equal(replayed.bankroll, 900);
  assert.equal(replayed.history.length, 1);
});

test('green 14x accounting and round identifiers are correct', () => {
  const started = startRound({ ...initialGameState(), selectedColor: 'green', stakeText: '100' });
  const finished = finishRound(started, 1, 'green');
  assert.equal(finished.bankroll, 2_300);
  assert.equal(finished.history[0].net, 1_300);
  assert.equal(finished.nextRoundId, 2);
  const second = startRound({ ...finished, selectedColor: 'black', stakeText: '300' });
  assert.equal(second.pending?.id, 2);
  assert.equal(second.bankroll, 2_000);
});

test('spinning prevents another stake and a reset restores a clean bankroll', () => {
  const started = startRound(initialGameState());
  const duplicate = startRound(started);
  assert.equal(duplicate.bankroll, 900);
  assert.equal(duplicate.pending?.id, 1);
  assert.match(duplicate.error ?? '', /Wait/);
  const reset = initialGameState();
  assert.equal(reset.bankroll, INITIAL_BANKROLL);
  assert.equal(reset.nextRoundId, 1);
});

test('practice outcome mapping is total and rejects invalid random inputs', () => {
  assert.equal(drawOutcome(0), 'green');
  assert.equal(drawOutcome(0.5), 'red');
  assert.equal(drawOutcome(0.999999), 'black');
  for (const value of [-0.1, 1, 2, Number.NaN, Infinity]) {
    assert.throws(() => drawOutcome(value), RangeError);
  }
});

test('the rail has a deterministic stopping index for every outcome', () => {
  assert.equal(wheelTargetDegrees('green'), 1_020);
  assert.equal(wheelTargetDegrees('red'), 960);
  assert.equal(wheelTargetDegrees('black'), 840);
});
