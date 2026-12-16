import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_PREFERENCES,
  PREFERENCES_KEY,
  SESSION_KEY,
  isStoredGame,
  readPreferences,
  readStoredGame,
  writeLocalStorage,
} from './preferences.ts';
import { initialGameState, simulateRounds, startRound } from './roulette.ts';

function memoryStorage(initial: Record<string, string> = {}) {
  const values = new Map(Object.entries(initial));
  return {
    getItem(key: string) { return values.get(key) ?? null; },
    setItem(key: string, value: string) { values.set(key, value); },
  };
}

test('valid game and preference state round-trips through local storage', () => {
  const storage = memoryStorage();
  const game = simulateRounds(initialGameState(), 3, () => 'green').state;
  assert.equal(writeLocalStorage(storage, SESSION_KEY, game), true);
  assert.equal(writeLocalStorage(storage, PREFERENCES_KEY, { locale: 'id', theme: 'light', muted: false }), true);
  assert.deepEqual(readStoredGame(storage), game);
  assert.deepEqual(readPreferences(storage), { locale: 'id', theme: 'light', muted: false });
});

test('corrupt or absent data falls back without throwing', () => {
  assert.equal(readStoredGame(memoryStorage({ [SESSION_KEY]: '{broken' })), null);
  assert.equal(readStoredGame(memoryStorage({ [SESSION_KEY]: 'null' })), null);
  assert.equal(readStoredGame(memoryStorage()), null);
  assert.deepEqual(readPreferences(memoryStorage({ [PREFERENCES_KEY]: '{broken' })), DEFAULT_PREFERENCES);
  assert.deepEqual(readPreferences(memoryStorage({ [PREFERENCES_KEY]: JSON.stringify({ locale: 'xx', theme: 'sepia', muted: 'false' }) })), DEFAULT_PREFERENCES);
});

test('stored ledger invariants reject fabricated records and mismatched pending bets', () => {
  const game = simulateRounds(initialGameState(), 2, () => 'red').state;
  assert.equal(isStoredGame(game), true);
  assert.equal(isStoredGame({ ...game, bankroll: -1 }), false);
  assert.equal(isStoredGame({ ...game, nextRoundId: 50 }), false);
  assert.equal(isStoredGame({ ...game, history: [] }), false);
  assert.equal(isStoredGame({ ...game, history: [{ ...game.history[0], net: 999 }] }), false);
  const pending = startRound(game);
  assert.equal(isStoredGame(pending), true);
  assert.equal(isStoredGame({ ...pending, pending: { ...pending.pending!, stake: 500 } }), false);
});

test('local storage exceptions are contained as memory-only failures', () => {
  const readonly = {
    setItem() { throw new Error('Quota unavailable'); },
  };
  assert.equal(writeLocalStorage(readonly, SESSION_KEY, initialGameState()), false);
});
