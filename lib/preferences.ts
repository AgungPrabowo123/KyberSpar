import type { BetColor, GameState, RoundRecord } from './roulette';

export type Locale = 'en' | 'id';
export type Theme = 'dark' | 'light';

export interface Preferences {
  locale: Locale;
  theme: Theme;
  muted: boolean;
}

export const SESSION_KEY = 'kyberspar.session.v2';
export const PREFERENCES_KEY = 'kyberspar.preferences.v1';
export const DEFAULT_PREFERENCES: Preferences = { locale: 'en', theme: 'dark', muted: true };
const COLORS = new Set(['green', 'red', 'black']);
const PHASES = new Set(['idle', 'selected', 'spinning', 'won', 'lost']);
const isInt = (value: unknown): value is number => Number.isSafeInteger(value);

function isRound(value: unknown): value is RoundRecord {
  if (!value || typeof value !== 'object') return false;
  const round = value as Partial<RoundRecord>;
  return isInt(round.id) && round.id > 0
    && isInt(round.stake) && round.stake > 0
    && typeof round.timestamp === 'string' && Number.isFinite(Date.parse(round.timestamp))
    && COLORS.has(round.color as BetColor) && COLORS.has(round.outcome as BetColor)
    && typeof round.won === 'boolean'
    && isInt(round.multiplier) && isInt(round.returned) && round.returned >= 0
    && isInt(round.net) && isInt(round.bankrollAfter) && round.bankrollAfter >= 0
    && round.returned === round.stake * round.multiplier
    && round.net === round.returned - round.stake;
}

export function isStoredGame(value: unknown): value is GameState {
  if (!value || typeof value !== 'object') return false;
  const game = value as Partial<GameState>;
  if (!isInt(game.bankroll) || game.bankroll < 0
    || !COLORS.has(game.selectedColor as BetColor)
    || typeof game.stakeText !== 'string'
    || !PHASES.has(game.phase as string)
    || !(game.error === null || typeof game.error === 'string')
    || !Array.isArray(game.history) || game.history.length > 2_000
    || !isInt(game.nextRoundId) || game.nextRoundId < 1
    || !game.history.every(isRound)) return false;
  const ids = game.history.map((round) => round.id);
  if (new Set(ids).size !== ids.length || ids.some((id, index) => index > 0 && id >= ids[index - 1])) return false;
  if (game.nextRoundId !== game.history.length + 1) return false;
  if ((game.phase === 'spinning') !== (game.pending !== null && game.pending !== undefined)) return false;
  if (game.pending !== null && game.pending !== undefined) {
    if (!isInt(game.pending.id) || game.pending.id !== game.nextRoundId
      || !isInt(game.pending.stake) || game.pending.stake < 1
      || game.pending.color !== game.selectedColor
      || (game.history[0]?.bankrollAfter ?? 1_000) !== game.bankroll + game.pending.stake) return false;
  }
  return true;
}

export function readStoredGame(storage: Pick<Storage, 'getItem'>): GameState | null {
  try {
    const raw = storage.getItem(SESSION_KEY);
    if (raw === null) return null;
    const parsed: unknown = JSON.parse(raw);
    return isStoredGame(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export function readPreferences(storage: Pick<Storage, 'getItem'>): Preferences {
  try {
    const raw = storage.getItem(PREFERENCES_KEY);
    if (raw === null) return DEFAULT_PREFERENCES;
    const value = JSON.parse(raw) as Partial<Preferences>;
    return {
      locale: value.locale === 'id' ? 'id' : 'en',
      theme: value.theme === 'light' ? 'light' : 'dark',
      muted: typeof value.muted === 'boolean' ? value.muted : DEFAULT_PREFERENCES.muted,
    };
  } catch {
    return DEFAULT_PREFERENCES;
  }
}

export function writeLocalStorage(storage: Pick<Storage, 'setItem'>, key: string, value: unknown): boolean {
  try {
    storage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}
