import type { RoundRecord } from './roulette';

export function sanitizeCsvCell(value: string | number): string {
  const text = String(value);
  const safe = /^[\s]*[=+\-@]/.test(text) ? `'${text}` : text;
  return `"${safe.replaceAll('"', '""')}"`;
}

export function historyCsv(history: RoundRecord[]): string {
  const header = 'round,timestamp,selected_color,result_color,stake,payout,net_delta,balance_after';
  const rows = [...history].reverse().map((round) => [
    round.id,
    round.timestamp,
    round.color,
    round.outcome,
    round.stake,
    round.returned,
    round.net,
    round.bankrollAfter,
  ].map(sanitizeCsvCell).join(','));
  return [header, ...rows].join('\r\n') + '\r\n';
}
