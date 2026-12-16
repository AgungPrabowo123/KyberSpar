import { sessionStatistics } from '../../lib/analytics';
import type { BetColor, GameState } from '../../lib/roulette';
import type { Locale } from '../../lib/preferences';
import { t } from '../../lib/i18n';
import BalanceSparkline from './BalanceSparkline';

interface Props {
  game: GameState;
  onBatch: (count: number) => void;
  onExport: () => void;
  batchStatus: string | null;
  locale: Locale;
}

const styles: { color: BetColor; payout: string }[] = [
  { color: 'green', payout: '14×' },
  { color: 'red', payout: '2×' },
  { color: 'black', payout: '2×' },
];

export default function SessionAnalytics({ game, onBatch, onExport, batchStatus, locale }: Props) {
  const spinning = game.phase === 'spinning';
  const stats = sessionStatistics(game.history, 1_000);
  const percent = (value: number) => `${value.toLocaleString(locale === 'id' ? 'id-ID' : 'en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%`;
  const number = (value: number) => value.toLocaleString(locale === 'id' ? 'id-ID' : 'en-US');
  return (
    <section className="analytics-section" aria-labelledby="analytics-heading">
      <div className="history-heading">
        <div><p className="eyebrow">{t(locale, 'LOCAL SESSION ANALYTICS')}</p><h2 id="analytics-heading">{t(locale, 'Numbers, not promises.')}</h2></div>
        <button className="export-button" type="button" onClick={onExport}>{t(locale, 'Export CSV ↓')}</button>
      </div>
      <BalanceSparkline game={game} locale={locale} />
      <div className="stats-grid">
        <article><span>{t(locale, 'WIN RATE')}</span><strong data-testid="win-rate">{percent(stats.winRate)}</strong><small>{t(locale, '{wins} wins / {rounds} rounds', { wins: stats.wins, rounds: stats.totalRounds, })}</small></article>
        <article><span>{t(locale, 'PEAK BALANCE')}</span><strong data-testid="peak-balance">{number(stats.peakBalance)}</strong><small>{t(locale, '1,000 starting points')}</small></article>
        <article><span>{t(locale, 'LONGEST WIN STREAK')}</span><strong data-testid="longest-win">{stats.longestWinStreak}</strong><small>{t(locale, 'consecutive wins')}</small></article>
        <article><span>{t(locale, 'LONGEST LOSS STREAK')}</span><strong data-testid="longest-loss">{stats.longestLossStreak}</strong><small>{t(locale, 'consecutive losses')}</small></article>
      </div>
      <div className="probability-grid">
        <section className="odds-panel" aria-labelledby="odds-title">
          <h3 id="odds-title">{t(locale, 'Odds & fairness')}</h3>
          <p>{t(locale, 'Three equal theoretical buckets. Actual outcomes are shown only after real session results exist.')}</p>
          <div className="odds-list">
            {styles.map(({ color, payout }) => {
              const percentage = stats.totalRounds === 0 ? 0 : (stats.counts[color] / stats.totalRounds) * 100;
              return <div key={color} data-outcome={color}><span className={`table-outcome ${color}`}>{t(locale, color)} · {payout}</span><span className="odds-bar-track"><span className={`odds-bar-fill ${color}`} style={{ width: `${percentage}%` }} /></span><strong>{percent(percentage)}</strong><small>{t(locale, 'actual / 33.3% theory')}</small></div>;
            })}
          </div>
          <p className="rng-note">{t(locale, 'Each spin generates a fresh browser Uint32 with crypto.getRandomValues(). The value is divided by 2^32 and mapped to [0, ⅓), [⅓, ⅔), and [⅔, 1). No AI, paid oracle, or external randomness service is used.')}</p>
        </section>
        <section className="batch-panel" aria-labelledby="batch-title">
          <h3 id="batch-title">{t(locale, 'Quick simulation')}</h3>
          <p>{t(locale, 'Run the same selected color and stake in one clean accounting update. The batch stops before an overdraft.')}</p>
          <div className="batch-buttons">
            <button type="button" onClick={() => onBatch(10)} disabled={spinning || game.bankroll < 1} data-testid="batch-10">{t(locale, 'Run 10×')}</button>
            <button type="button" onClick={() => onBatch(25)} disabled={spinning || game.bankroll < 1} data-testid="batch-25">{t(locale, 'Run 25×')}</button>
          </div>
          <p className="batch-status" role="status" data-testid="batch-status">{batchStatus ?? t(locale, 'Choose a stake and color, then choose a batch size.')}</p>
        </section>
      </div>
    </section>
  );
}
