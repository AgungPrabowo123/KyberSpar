'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  INITIAL_BANKROLL,
  chooseStake,
  drawOutcome,
  finishRound,
  initialGameState,
  payoutFor,
  readStake,
  startRound,
  type BetColor,
  type GameState,
} from '../../lib/roulette';

const COLORS: { color: BetColor; label: string; note: string }[] = [
  { color: 'green', label: 'Green', note: '14× return' },
  { color: 'red', label: 'Red', note: '2× return' },
  { color: 'black', label: 'Black', note: '2× return' },
];

function BrandMark() {
  return (
    <svg className="brand-mark" viewBox="0 0 52 52" aria-hidden="true">
      <path d="M26 3 47 26 26 49 5 26Z" fill="currentColor" />
      <path d="m26 14 10 12-10 12-10-12Z" fill="#0a211b" />
      <path d="m26 23 4 5-4 5-4-5Z" fill="currentColor" />
    </svg>
  );
}

function RandomOutcome(): BetColor {
  const buffer = new Uint32Array(1);
  globalThis.crypto.getRandomValues(buffer);
  return drawOutcome(buffer[0] / 4_294_967_296);
}

export default function PracticeGame() {
  const [game, setGame] = useState<GameState>(initialGameState);
  const [tab, setTab] = useState<'play' | 'rules'>('play');

  useEffect(() => {
    if (game.phase !== 'spinning' || game.pending === null) return;
    const roundId = game.pending.id;
    const timer = window.setTimeout(() => {
      setGame((current) => finishRound(current, roundId, RandomOutcome()));
    }, 1_350);
    return () => window.clearTimeout(timer);
  }, [game.phase, game.pending]);

  const totals = useMemo(() => game.history.reduce(
    (sum, round) => ({
      staked: sum.staked + round.stake,
      returned: sum.returned + round.returned,
      net: sum.net + round.net,
    }),
    { staked: 0, returned: 0, net: 0 },
  ), [game.history]);

  const spinning = game.phase === 'spinning';
  const stake = readStake(game.stakeText, game.bankroll);
  const currentNet = game.bankroll - INITIAL_BANKROLL;
  const signed = (value: number) => `${value >= 0 ? '+' : '−'}${Math.abs(value).toLocaleString('en-US')}`;

  function chooseColor(color: BetColor) {
    if (spinning) return;
    setGame((current) => ({ ...current, selectedColor: color, phase: 'selected', error: null }));
  }

  function changeStake(value: string) {
    if (spinning) return;
    setGame((current) => ({ ...current, stakeText: value, phase: 'selected', error: null }));
  }

  function quickStake(value: number) {
    if (spinning) return;
    setGame((current) => ({
      ...current,
      stakeText: chooseStake(current.bankroll, current.stakeText, value),
      phase: 'selected',
      error: null,
    }));
  }

  function placeBet() {
    setGame((current) => startRound(current));
  }

  function resetPractice() {
    setGame(initialGameState());
  }

  return (
    <main className="app-shell" data-game-state={game.phase}>
      <header className="topbar">
        <div className="brand-wrap">
          <BrandMark />
          <div>
            <p className="brand">KyberSpar<span className="brand-period">.</span></p>
            <p className="brand-caption">POINT-PLAY ROULETTE PRACTICE</p>
          </div>
        </div>
        <div className="agent-chip"><span className="chip-dot" /> AI agent simulation</div>
      </header>

      <section className="disclaimer" aria-label="Simulation notice">
        <span className="warning-icon" aria-hidden="true">!</span>
        <p><strong>Not a real deal.</strong> No connection to real money. For <strong>Code Dev</strong>, on Codex and otherwise.</p>
      </section>

      <div className="workspace-heading">
        <div>
          <p className="eyebrow">PRACTICE TABLE / SESSION 01</p>
          <h1>Play the point.<br /><span>Not the payout.</span></h1>
          <p className="intro">Pick a color. Risk only imaginary points. Learn the flow, one spin at a time.</p>
        </div>
        <div className="model-card">
          <span className="model-label">OPPONENT MODEL</span>
          <strong>Gemini Flash</strong>
          <span>for Code Dev <i title="Display label only — no live model connection">ⓘ</i></span>
          <small>Demo label · no live model call</small>
        </div>
      </div>

      <nav className="mode-tabs" aria-label="Practice information">
        <button type="button" className={tab === 'play' ? 'active' : ''} aria-current={tab === 'play' ? 'page' : undefined} onClick={() => setTab('play')}>Practice table</button>
        <button type="button" className={tab === 'rules' ? 'active' : ''} aria-current={tab === 'rules' ? 'page' : undefined} onClick={() => setTab('rules')}>How it works</button>
      </nav>

      {tab === 'play' ? (
        <div className="game-layout">
          <section className="bet-panel" aria-labelledby="bet-heading">
            <div className="panel-heading">
              <div><span className="section-index">01</span><h2 id="bet-heading">Make your practice bet</h2></div>
              <span className={`phase-tag ${spinning ? 'amber' : 'green'}`}>{spinning ? 'ROUND PENDING' : 'TABLE OPEN'}</span>
            </div>

            <div className="balance-block">
              <span>PRACTICE BANKROLL</span>
              <div><strong data-testid="bankroll">{game.bankroll.toLocaleString('en-US')}</strong><small>PTS</small></div>
              <p className={currentNet >= 0 ? 'positive' : 'negative'}>{signed(currentNet)} this session</p>
            </div>

            <div className="stake-section">
              <label htmlFor="stake">Stake in practice points</label>
              <div className="stake-input-wrap">
                <input
                  id="stake"
                  name="stake"
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  autoComplete="off"
                  value={game.stakeText}
                  onChange={(event) => changeStake(event.target.value)}
                  disabled={spinning || game.bankroll < 1}
                  aria-describedby="stake-help"
                  aria-invalid={typeof stake === 'string' && game.error !== null}
                />
                <span>PTS</span>
              </div>
              <p id="stake-help" className="field-help">Whole points only · minimum 1 · no overdrafts</p>
              <div className="quick-stakes" aria-label="Quick stake selection">
                {[100, 250, 500].map((value) => <button type="button" key={value} disabled={spinning || game.bankroll < 1} onClick={() => quickStake(value)}>{value}</button>)}
                <button type="button" disabled={spinning || game.bankroll < 1} onClick={() => quickStake(game.bankroll)}>Max</button>
              </div>
            </div>

            <fieldset className="color-picker" disabled={spinning || game.bankroll < 1}>
              <legend>Choose your outcome</legend>
              <div className="color-options" role="radiogroup" aria-label="Predicted spin color">
                {COLORS.map(({ color, label, note }) => (
                  <button
                    type="button"
                    role="radio"
                    aria-checked={game.selectedColor === color}
                    className={`color-option ${color} ${game.selectedColor === color ? 'selected' : ''}`}
                    key={color}
                    onClick={() => chooseColor(color)}
                    disabled={spinning || game.bankroll < 1}
                  >
                    <span className="color-orb" aria-hidden="true" />
                    <strong>{label}</strong>
                    <small>{note}</small>
                  </button>
                ))}
              </div>
            </fieldset>

            {game.error && <p className="error-message" role="alert">{game.error}</p>}
            <button className="spin-button" type="button" onClick={placeBet} disabled={spinning || game.bankroll < 1} data-testid="spin-button">
              {spinning ? <><span className="mini-spinner" /> Spinning practice round…</> : <>Spin for practice <span aria-hidden="true">↗</span></>}
            </button>
            <p className="action-note">One stake is reserved per spin. No financial value. No cash-out.</p>

            <div className={`result-strip ${game.phase}`} aria-live="polite" data-testid="round-status">
              <span className="result-dot" />
              {spinning ? <p><strong>Round #{String(game.pending?.id).padStart(3, '0')} is spinning.</strong> Inputs are locked until the result is recorded.</p> :
                game.history.length > 0 && (game.phase === 'won' || game.phase === 'lost') ? <p><strong>{game.phase === 'won' ? 'Practice win recorded.' : 'Practice loss recorded.'}</strong> Round #{String(game.history[0].id).padStart(3, '0')} landed <span className={game.history[0].outcome}>{game.history[0].outcome}</span>. Ready for another.</p> :
                  <p><strong>Table ready.</strong> Review your stake, choose a color, and spin when you are ready.</p>}
            </div>
          </section>

          <aside className="side-column" aria-label="Round and session information">
            <section className={`wheel-card ${spinning ? 'is-spinning' : ''}`} aria-label="Practice round status">
              <div className="card-topline"><span>LIVE PRACTICE ROUND</span><span className="live-dot" /></div>
              <div className={`practice-wheel ${spinning ? 'spinning' : ''} ${game.history[0]?.outcome ?? game.selectedColor}`} aria-hidden="true">
                <span className="wheel-ring ring-one" /><span className="wheel-ring ring-two" />
                <div className="wheel-center"><BrandMark /><span>{spinning ? '…' : game.history[0]?.outcome.toUpperCase() ?? 'READY'}</span></div>
              </div>
              <div className="wheel-caption">
                <span>{spinning ? 'Calculating the practice result' : game.history[0] ? `Last landed ${game.history[0].outcome}` : 'Waiting for the first bet'}</span>
                <strong>{spinning ? `${game.pending?.stake} PTS AT PLAY` : `${typeof stake === 'number' ? stake : 0} PTS SELECTED`}</strong>
              </div>
            </section>

            <section className="session-card">
              <div className="card-topline"><span>SESSION LEDGER</span><span>SIMULATION ONLY</span></div>
              <dl className="session-stats">
                <div><dt>Completed spins</dt><dd>{game.history.length}</dd></div>
                <div><dt>Points staked</dt><dd>{totals.staked.toLocaleString('en-US')}</dd></div>
                <div><dt>Points returned</dt><dd>{totals.returned.toLocaleString('en-US')}</dd></div>
                <div className={totals.net >= 0 ? 'positive' : 'negative'}><dt>Net practice change</dt><dd>{signed(totals.net)}</dd></div>
              </dl>
              <button type="button" className="reset-button" onClick={resetPractice} disabled={spinning}>Reset practice</button>
              <p>Resetting clears this session’s history and restores 1,000 imaginary points.</p>
            </section>

            <section className="scw-card">
              <span className="scw-badge">SCW</span>
              <div><strong>Safe code workflow</strong><p>A small, inspectable client-only state machine. No wallet, database, remote wager, or external AI service.</p></div>
            </section>
          </aside>
        </div>
      ) : (
        <section className="rules-panel" aria-labelledby="rules-title">
          <p className="eyebrow">THE PRACTICE PROTOCOL</p>
          <h2 id="rules-title">Simple rules. Explicit simulation.</h2>
          <div className="rules-grid">
            <article><span>01</span><h3>Choose your stake</h3><p>You begin with 1,000 points that have no financial value. Stakes must be positive whole points and cannot exceed your current balance.</p></article>
            <article><span>02</span><h3>Pick a color</h3><p>The practice draw picks one of three colors. Green returns 14× your stake on a match; red or black returns 2×. Otherwise, the staked points stay in the round.</p></article>
            <article><span>03</span><h3>Read the ledger</h3><p>Each completed round appends its selection, outcome, return, net change, and resulting balance. Pending bets lock the controls so none can be charged twice.</p></article>
            <article><span>04</span><h3>Reset at any time</h3><p>Reset starts a fresh local session with 1,000 points. Reloading also clears this demo. Nothing is deposited, owed, transferred, or cashed out.</p></article>
          </div>
          <div className="honesty-box">
            <strong>What this app does not do</strong>
            <p>No real-money bets. No casino connection. No probability or earning promise. No external AI call. The Gemini Flash label describes the intended Code Dev demo, not a hosted opponent.</p>
          </div>
          <button className="spin-button rules-back" type="button" onClick={() => setTab('play')}>Back to the practice table <span aria-hidden="true">↗</span></button>
        </section>
      )}

      <section className="history-section" aria-labelledby="history-heading">
        <div className="history-heading">
          <div><p className="eyebrow">VERIFIABLE IN-SESSION LOG</p><h2 id="history-heading">Spin history <span>{game.history.length.toString().padStart(2, '0')}</span></h2></div>
          <p>Newest completed rounds first</p>
        </div>
        {game.history.length === 0 ? (
          <div className="history-empty" data-testid="history-empty">
            <span className="empty-symbol" aria-hidden="true">◇</span>
            <div><h3>No completed spins yet.</h3><p>Your real session results will appear here after the first practice bet resolves.</p></div>
          </div>
        ) : (
          <div className="history-table-wrap">
            <table className="history-table" data-testid="history-table">
              <thead><tr><th scope="col">Round</th><th scope="col">Your pick</th><th scope="col">Outcome</th><th scope="col">Stake</th><th scope="col">Returned</th><th scope="col">Net</th><th scope="col">Balance</th></tr></thead>
              <tbody>
                {game.history.map((round) => (
                  <tr key={round.id} data-round-id={round.id}>
                    <td data-label="Round">#{String(round.id).padStart(3, '0')}</td>
                    <td data-label="Your pick"><span className={`table-outcome ${round.color}`}>{round.color}</span></td>
                    <td data-label="Outcome"><span className={`table-outcome ${round.outcome}`}>{round.outcome}</span></td>
                    <td data-label="Stake">{round.stake.toLocaleString('en-US')} PTS</td>
                    <td data-label="Returned">{round.returned.toLocaleString('en-US')} PTS</td>
                    <td data-label="Net" className={round.net >= 0 ? 'positive' : 'negative'}>{signed(round.net)}</td>
                    <td data-label="Balance">{round.bankrollAfter.toLocaleString('en-US')} PTS</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <footer>
        <div><BrandMark /><strong>KyberSpar</strong></div>
        <p>Practice points, not currency. No real deal, financial stake, or external connection.<br />For Code Dev, on Codex and otherwise.</p>
        <span>SIMULATION / 2026</span>
      </footer>
    </main>
  );
}
