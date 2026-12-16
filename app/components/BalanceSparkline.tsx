import type { GameState } from '../../lib/roulette';
import { INITIAL_BANKROLL } from '../../lib/roulette';
import type { Locale } from '../../lib/preferences';
import { t } from '../../lib/i18n';

export default function BalanceSparkline({ game, locale }: { game: GameState; locale: Locale }) {
  const balances = [INITIAL_BANKROLL, ...[...game.history].reverse().map((round) => round.bankrollAfter)];
  const minimum = Math.min(...balances);
  const maximum = Math.max(...balances);
  const spread = Math.max(1, maximum - minimum);
  const number = (value: number) => value.toLocaleString(locale === 'id' ? 'id-ID' : 'en-US');
  const points = balances.map((balance, index) => ({
    x: 20 + (index / Math.max(1, balances.length - 1)) * 560,
    y: 128 - ((balance - minimum) / spread) * 100,
  }));
  const path = points.map((point, index) => `${index === 0 ? 'M' : 'L'}${point.x.toFixed(2)},${point.y.toFixed(2)}`).join(' ');
  const last = points.at(-1)!;
  return (
    <div className="sparkline-wrap">
      <svg className="balance-chart" viewBox="0 0 600 150" role="img" aria-labelledby="balance-chart-title balance-chart-description" data-testid="balance-chart" preserveAspectRatio="none">
        <title id="balance-chart-title">{t(locale, 'Practice balance over this session')}</title>
        <desc id="balance-chart-description">{t(locale, 'Starts at 1,000 points and ends at {balance} points after {rounds} completed rounds. Highest point: {maximum}. Lowest point: {minimum}.', { balance: number(game.bankroll), rounds: game.history.length, maximum: number(maximum), minimum: number(minimum) })}</desc>
        <line className="chart-grid" x1="20" x2="580" y1="28" y2="28" />
        <line className="chart-grid" x1="20" x2="580" y1="78" y2="78" />
        <line className="chart-grid" x1="20" x2="580" y1="128" y2="128" />
        <path className="chart-line" d={path} fill="none" vectorEffect="non-scaling-stroke" />
        <circle className="chart-point" cx={last.x} cy={last.y} r="4" vectorEffect="non-scaling-stroke" />
      </svg>
      <div className="chart-range"><span>{number(minimum)} min</span><span>{number(maximum)} peak</span></div>
    </div>
  );
}
