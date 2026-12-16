import type { BetColor, RoundRecord } from './roulette';

export interface SessionStatistics {
  totalRounds: number;
  wins: number;
  winRate: number;
  staked: number;
  returned: number;
  net: number;
  peakBalance: number;
  longestWinStreak: number;
  longestLossStreak: number;
  counts: Record<BetColor, number>;
}

export function sessionStatistics(history: RoundRecord[], initialBalance: number): SessionStatistics {
  let wins = 0;
  let peakBalance = initialBalance;
  let winStreak = 0;
  let lossStreak = 0;
  let longestWinStreak = 0;
  let longestLossStreak = 0;
  let staked = 0;
  let returned = 0;
  const counts: Record<BetColor, number> = { green: 0, red: 0, black: 0 };
  for (const round of [...history].reverse()) {
    staked += round.stake;
    returned += round.returned;
    counts[round.outcome] += 1;
    peakBalance = Math.max(peakBalance, round.bankrollAfter);
    if (round.won) {
      wins += 1;
      winStreak += 1;
      lossStreak = 0;
      longestWinStreak = Math.max(longestWinStreak, winStreak);
    } else {
      lossStreak += 1;
      winStreak = 0;
      longestLossStreak = Math.max(longestLossStreak, lossStreak);
    }
  }
  return {
    totalRounds: history.length,
    wins,
    winRate: history.length === 0 ? 0 : (wins / history.length) * 100,
    staked,
    returned,
    net: returned - staked,
    peakBalance,
    longestWinStreak,
    longestLossStreak,
    counts,
  };
}
