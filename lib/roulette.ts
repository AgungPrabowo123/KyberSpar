export const INITIAL_BANKROLL = 1_000;
export const MIN_STAKE = 1;

export type BetColor = 'green' | 'red' | 'black';
export type RoundPhase = 'idle' | 'selected' | 'spinning' | 'won' | 'lost';

export interface PendingBet {
  id: number;
  color: BetColor;
  stake: number;
}

export interface RoundRecord extends PendingBet {
  outcome: BetColor;
  won: boolean;
  multiplier: number;
  returned: number;
  net: number;
  bankrollAfter: number;
}

export interface GameState {
  bankroll: number;
  selectedColor: BetColor;
  stakeText: string;
  phase: RoundPhase;
  error: string | null;
  pending: PendingBet | null;
  history: RoundRecord[];
  nextRoundId: number;
}

export function initialGameState(): GameState {
  return {
    bankroll: INITIAL_BANKROLL,
    selectedColor: 'green',
    stakeText: '100',
    phase: 'idle',
    error: null,
    pending: null,
    history: [],
    nextRoundId: 1,
  };
}

export function payoutFor(color: BetColor): number {
  return color === 'green' ? 14 : 2;
}

export function readStake(stakeText: string, bankroll: number): number | string {
  const normalized = stakeText.trim();
  if (!/^\d+$/.test(normalized)) {
    return 'Enter a whole number of practice points.';
  }
  const stake = Number(normalized);
  if (!Number.isSafeInteger(stake) || stake < MIN_STAKE) {
    return `The minimum stake is ${MIN_STAKE} practice point.`;
  }
  if (stake > bankroll) {
    return `Only ${bankroll.toLocaleString('en-US')} practice points are available.`;
  }
  return stake;
}

export function chooseStake(bankroll: number, stakeText: string, candidate: number): GameState['stakeText'] {
  return String(Math.max(0, Math.min(bankroll, candidate)));
}

export function startRound(state: GameState): GameState {
  if (state.phase === 'spinning' || state.pending !== null) {
    return { ...state, error: 'Wait for the current spin to finish.' };
  }
  if (state.bankroll < MIN_STAKE) {
    return { ...state, error: 'No practice points remain. Reset to play again.' };
  }
  const stake = readStake(state.stakeText, state.bankroll);
  if (typeof stake === 'string') {
    return { ...state, error: stake };
  }
  return {
    ...state,
    bankroll: state.bankroll - stake,
    phase: 'spinning',
    error: null,
    pending: { id: state.nextRoundId, color: state.selectedColor, stake },
  };
}

export function finishRound(state: GameState, roundId: number, outcome: BetColor): GameState {
  const bet = state.pending;
  if (state.phase !== 'spinning' || bet === null || bet.id !== roundId) {
    return state;
  }
  const won = outcome === bet.color;
  const multiplier = won ? payoutFor(bet.color) : 0;
  const returned = bet.stake * multiplier;
  const bankrollAfter = state.bankroll + returned;
  const round: RoundRecord = {
    ...bet,
    outcome,
    won,
    multiplier,
    returned,
    net: returned - bet.stake,
    bankrollAfter,
  };
  return {
    ...state,
    bankroll: bankrollAfter,
    phase: won ? 'won' : 'lost',
    error: null,
    pending: null,
    history: [round, ...state.history],
    nextRoundId: state.nextRoundId + 1,
  };
}

export function drawOutcome(randomValue: number): BetColor {
  if (!Number.isFinite(randomValue) || randomValue < 0 || randomValue >= 1) {
    throw new RangeError('The practice random value must be in [0, 1).');
  }
  if (randomValue < 1 / 3) return 'green';
  if (randomValue < 2 / 3) return 'red';
  return 'black';
}
