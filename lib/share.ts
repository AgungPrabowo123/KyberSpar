import type { GameState } from './roulette';

export function sessionSummary(game: GameState): string {
  const completed = game.history.length;
  const wins = game.history.filter((round) => round.won).length;
  const rate = completed === 0 ? 0 : Math.round((wins / completed) * 1000) / 10;
  return [
    'KyberSpar by AGUNG PRABOWO — practice session',
    `Final balance: ${game.bankroll.toLocaleString('en-US')} points`,
    `Total rounds: ${completed}`,
    `Win rate: ${rate}%`,
    'Simulation only — no money, wallet, backend, or external AI call.',
  ].join('\n');
}

export async function copySessionText(text: string): Promise<boolean> {
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Use the small, local fallback on older browsers / clipboard policies.
    }
  }
  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.setAttribute('readonly', '');
  textarea.style.position = 'fixed';
  textarea.style.opacity = '0';
  document.body.appendChild(textarea);
  textarea.select();
  try {
    return document.execCommand('copy');
  } catch {
    return false;
  } finally {
    textarea.remove();
  }
}
