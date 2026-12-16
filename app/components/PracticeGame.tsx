'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  INITIAL_BANKROLL,
  chooseStake,
  drawOutcome,
  finishRound,
  initialGameState,
  wheelTargetDegrees,
  readStake,
  simulateRounds,
  startRound,
  type BatchResult,
  type BetColor,
  type GameState,
} from '../../lib/roulette';
import { historyCsv } from '../../lib/csv';
import { playAudioCue } from '../../lib/audio';
import {
  DEFAULT_PREFERENCES,
  PREFERENCES_KEY,
  SESSION_KEY,
  readPreferences,
  readStoredGame,
  writeLocalStorage,
  type Locale,
  type Preferences,
  type Theme,
} from '../../lib/preferences';
import { localizeError, t, type TranslationVars } from '../../lib/i18n';
import ProfileModal from './ProfileModal';
import SessionAnalytics from './SessionAnalytics';

const COLORS: { color: BetColor; note: string }[] = [
  { color: 'green', note: '14× return' },
  { color: 'red', note: '2× return' },
  { color: 'black', note: '2× return' },
];
const COLOR_LABELS: Record<BetColor, 'Green' | 'Red' | 'Black'> = { green: 'Green', red: 'Red', black: 'Black' };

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
  const gameRef = useRef<GameState>(game);
  const [preferences, setPreferences] = useState<Preferences>(DEFAULT_PREFERENCES);
  const [storageReady, setStorageReady] = useState(false);
  const [storageWarning, setStorageWarning] = useState(false);
  const [batchStatus, setBatchStatus] = useState<string | null>(null);
  const [tab, setTab] = useState<'play' | 'rules'>('play');
  const [aboutOpen, setAboutOpen] = useState(false);
  const audioRef = useRef<AudioContext | null>(null);
  const locale = preferences.locale;
  const muted = preferences.muted;
  const spinning = game.phase === 'spinning';
  const tr = useCallback((key: string, vars?: TranslationVars) => t(locale, key, vars), [locale]);

  useEffect(() => {
    try {
      const restored = readStoredGame(window.localStorage);
      if (restored !== null) {
        gameRef.current = restored;
        setGame(restored);
      }
      const prefs = readPreferences(window.localStorage);
      const legacyMute = window.localStorage.getItem('kyberspar.audio.muted');
      setPreferences({ ...prefs, muted: legacyMute === null ? prefs.muted : legacyMute === 'false' ? false : true });
      setStorageReady(true);
    } catch {
      setPreferences(DEFAULT_PREFERENCES);
      setStorageWarning(true);
      setStorageReady(true);
    }
  }, []);

  useEffect(() => {
    gameRef.current = game;
    if (storageReady && !writeLocalStorage(window.localStorage, SESSION_KEY, game)) setStorageWarning(true);
  }, [game, storageReady]);

  useEffect(() => {
    document.documentElement.dataset.theme = preferences.theme;
    document.documentElement.lang = locale;
    document.documentElement.style.colorScheme = preferences.theme;
    if (storageReady && !writeLocalStorage(window.localStorage, PREFERENCES_KEY, preferences)) setStorageWarning(true);
  }, [preferences, storageReady, locale]);

  useEffect(() => {
    if (game.phase !== 'spinning' || game.pending === null) return;
    const roundId = game.pending.id;
    const timer = window.setTimeout(() => {
      const outcome = RandomOutcome();
      playAudioCue(audioRef.current, outcome === game.pending?.color ? 'win' : 'loss');
      setGame((current) => finishRound(current, roundId, outcome));
    }, 1_350);
    return () => window.clearTimeout(timer);
  }, [game.phase, game.pending]);

  useEffect(() => {
    function onShortcut(event: KeyboardEvent) {
      if (aboutOpen || event.altKey || event.ctrlKey || event.metaKey) return;
      const target = event.target as HTMLElement | null;
      if (target?.closest('input, textarea, select, [contenteditable="true"], [role="dialog"]')) return;
      const key = event.key.toLowerCase();
      if (!spinning && key === 'r') chooseColor('red');
      if (!spinning && key === 'b') chooseColor('black');
      if (!spinning && key === 'g') chooseColor('green');
      if (!spinning && !event.repeat && event.code === 'Space') {
        event.preventDefault();
        placeBet();
      }
    }
    document.addEventListener('keydown', onShortcut);
    return () => document.removeEventListener('keydown', onShortcut);
  }, [aboutOpen, spinning]);

  useEffect(() => () => {
    if (audioRef.current) void audioRef.current.close().catch(() => undefined);
  }, []);

  const totals = useMemo(() => game.history.reduce(
    (sum, round) => ({ staked: sum.staked + round.stake, returned: sum.returned + round.returned, net: sum.net + round.net }),
    { staked: 0, returned: 0, net: 0 },
  ), [game.history]);

  const stake = readStake(game.stakeText, game.bankroll);
  const currentNet = game.bankroll - INITIAL_BANKROLL;
  const signed = (value: number) => `${value >= 0 ? '+' : '−'}${Math.abs(value).toLocaleString(locale === 'id' ? 'id-ID' : 'en-US')}`;
  const formattedNumber = (value: number) => value.toLocaleString(locale === 'id' ? 'id-ID' : 'en-US');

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
    setGame((current) => ({ ...current, stakeText: chooseStake(current.bankroll, current.stakeText, value), phase: 'selected', error: null }));
  }

  function adjustStake(action: 'add10' | 'add50' | 'half' | 'double' | 'repeat') {
    if (spinning) return;
    setGame((current) => {
      const parsed = readStake(current.stakeText, current.bankroll);
      const base = typeof parsed === 'number' ? parsed : 0;
      const requested = action === 'add10' ? base + 10
        : action === 'add50' ? base + 50
          : action === 'half' ? Math.floor(base / 2)
            : action === 'double' ? base * 2
              : (current.history[0]?.stake ?? base);
      return { ...current, stakeText: chooseStake(current.bankroll, current.stakeText, requested), phase: 'selected', error: null };
    });
  }

  function placeBet() {
    setGame((current) => {
      const next = startRound(current);
      if (next.pending !== null) playAudioCue(audioRef.current, 'spin');
      return next;
    });
  }

  function toggleAudio() {
    if (muted) {
      const Context = window.AudioContext;
      if (!Context) return;
      const context = audioRef.current ?? new Context();
      audioRef.current = context;
      void context.resume().catch(() => undefined);
    }
    setPreferences((current) => ({ ...current, muted: !current.muted }));
  }

  function runBatch(count: number) {
    if (gameRef.current.phase === 'spinning' || gameRef.current.pending !== null) return;
    try {
      const result: BatchResult = simulateRounds(gameRef.current, count, RandomOutcome);
      gameRef.current = result.state;
      setGame(result.state);
      setBatchStatus(tr('Completed {completed}/{requested} practice rounds{suffix}', {
        completed: result.completed,
        requested: result.requested,
        suffix: result.stoppedEarly ? tr(' — stopped before an overdraft.') : '.',
      }));
      if (result.completed > 0) playAudioCue(audioRef.current, result.state.phase === 'won' ? 'win' : 'loss');
    } catch (error) {
      setBatchStatus(error instanceof Error ? localizeError(locale, error.message) : 'Batch could not run.');
    }
  }

  function exportCsv() {
    const blob = new Blob(['﻿', historyCsv(game.history)], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'kyberspar-session.csv';
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 0);
  }

  function resetPractice() {
    setBatchStatus(null);
    setGame(initialGameState());
  }

  return (
    <main className="app-shell" data-game-state={game.phase}>
      <header className="topbar">
        <div className="brand-wrap"><BrandMark /><div><p className="brand">KyberSpar<span className="brand-period">.</span></p><p className="brand-caption">POINT-PLAY ROULETTE PRACTICE</p></div></div>
        <div className="topbar-actions">
          <button className="creator-button" type="button" onClick={() => setAboutOpen(true)}>AGUNG PRABOWO <span>↗</span></button>
          <button className="audio-button" type="button" onClick={toggleAudio} aria-pressed={!muted} aria-label={tr(muted ? 'Unmute practice sounds' : 'Mute practice sounds')}>{tr(muted ? 'Sound off' : 'Sound on')}</button>
          <div className="preference-controls">
            <label><span className="sr-only">{tr('Language')}</span><select aria-label={tr('Language')} value={locale} onChange={(event) => setPreferences((current) => ({ ...current, locale: event.target.value as Locale }))}><option value="en">EN</option><option value="id">ID</option></select></label>
            <label><span className="sr-only">{tr('Theme')}</span><select aria-label={tr('Theme')} value={preferences.theme} onChange={(event) => setPreferences((current) => ({ ...current, theme: event.target.value as Theme }))}><option value="dark">{tr('Dark')}</option><option value="light">{tr('Light')}</option></select></label>
          </div>
          <div className="agent-chip"><span className="chip-dot" /> {tr('AI agent simulation')}</div>
        </div>
      </header>

      <section className="disclaimer" aria-label={tr('Practice information')}>
        <span className="warning-icon" aria-hidden="true">!</span>
        <p><strong>{tr('Not a real deal.')}</strong> {tr('No connection to real money. For ')}<strong>Code Dev</strong>, on Codex and otherwise.</p>
      </section>

      <div className="workspace-heading">
        <div>
          <p className="eyebrow">{tr('PRACTICE TABLE / SESSION 01')}</p>
          <h1>{tr('Play the point.')}<br /><span>{tr('Not the payout.')}</span></h1>
          <p className="intro">{tr('Pick a color. Risk only imaginary points. Learn the flow, one spin at a time.')}</p>
        </div>
        <div className="model-card">
          <span className="model-label">{tr('OPPONENT MODEL')}</span>
          <strong>Gemini Flash</strong>
          <span>for Code Dev <i title={tr('Display label only — no live model connection')}>ⓘ</i></span>
          <small>{tr('Demo label · no live model call')}</small>
        </div>
      </div>

      <nav className="mode-tabs" aria-label={tr('Practice information')}>
        <button type="button" className={tab === 'play' ? 'active' : ''} aria-current={tab === 'play' ? 'page' : undefined} onClick={() => setTab('play')}>{tr('Practice table')}</button>
        <button type="button" className={tab === 'rules' ? 'active' : ''} aria-current={tab === 'rules' ? 'page' : undefined} onClick={() => setTab('rules')}>{tr('How it works')}</button>
      </nav>

      {tab === 'play' ? (
        <div className="game-layout">
          <section className="bet-panel" aria-labelledby="bet-heading">
            <div className="panel-heading">
              <div><span className="section-index">01</span><h2 id="bet-heading">{tr('Make your practice bet')}</h2></div>
              <span className={`phase-tag ${spinning ? 'amber' : 'green'}`}>{tr(spinning ? 'ROUND PENDING' : 'TABLE OPEN')}</span>
            </div>

            <div className="balance-block">
              <span>{tr('PRACTICE BANKROLL')}</span>
              <div><strong data-testid="bankroll">{formattedNumber(game.bankroll)}</strong><small>PTS</small></div>
              <p className={currentNet >= 0 ? 'positive' : 'negative'}>{signed(currentNet)} {tr('this session')}</p>
            </div>

            <div className="stake-section">
              <label htmlFor="stake">{tr('Stake in practice points')}</label>
              <div className="stake-input-wrap">
                <input id="stake" name="stake" type="text" inputMode="numeric" pattern="[0-9]*" autoComplete="off" value={game.stakeText} onChange={(event) => changeStake(event.target.value)} disabled={spinning || game.bankroll < 1} aria-describedby="stake-help" aria-invalid={typeof stake === 'string' && game.error !== null} />
                <span>PTS</span>
              </div>
              <p id="stake-help" className="field-help">{tr('Whole points only · minimum 1 · no overdrafts')}</p>
              <div className="quick-stakes" aria-label={tr('Quick stake selection')}>
                <button type="button" disabled={spinning || game.bankroll < 1} onClick={() => adjustStake('add10')}>+10</button>
                <button type="button" disabled={spinning || game.bankroll < 1} onClick={() => adjustStake('add50')}>+50</button>
                <button type="button" disabled={spinning || game.bankroll < 1} onClick={() => adjustStake('half')}>1/2</button>
                <button type="button" disabled={spinning || game.bankroll < 1} onClick={() => adjustStake('double')}>2x</button>
                <button type="button" disabled={spinning || game.bankroll < 1} onClick={() => quickStake(game.bankroll)}>Max</button>
                <button type="button" className="repeat-stake" disabled={spinning || game.history.length === 0} onClick={() => adjustStake('repeat')}>{tr('Repeat Last Bet')}</button>
              </div>
            </div>

            <fieldset className="color-picker" disabled={spinning || game.bankroll < 1}>
              <legend>{tr('Choose your outcome')}</legend>
              <div className="color-options" role="radiogroup" aria-label={tr('Predicted spin color')}>
                {COLORS.map(({ color, note }) => (
                  <button type="button" role="radio" aria-checked={game.selectedColor === color} className={`color-option ${color} ${game.selectedColor === color ? 'selected' : ''}`} key={color} onClick={() => chooseColor(color)} disabled={spinning || game.bankroll < 1}>
                    <span className="color-orb" aria-hidden="true" />
                    <strong>{tr(COLOR_LABELS[color])}</strong><small>{t(locale, note)}</small>
                  </button>
                ))}
              </div>
            </fieldset>

            {game.error && <p className="error-message" role="alert">{localizeError(locale, game.error)}</p>}
            <button className="spin-button" type="button" onClick={placeBet} disabled={spinning || game.bankroll < 1} data-testid="spin-button">
              {spinning ? <><span className="mini-spinner" /> {tr('Spinning practice round…')}</> : <>{tr('Spin for practice')} <span aria-hidden="true">↗</span></>}
            </button>
            <p className="action-note">{tr('One stake is reserved per spin. No financial value. No cash-out.')}</p>
            <div className={`result-strip ${game.phase}`} aria-live="polite" data-testid="round-status">
              <span className="result-dot" />
              {spinning ? <p><strong>{tr('Round')} #{String(game.pending?.id).padStart(3, '0')} {tr('is spinning.')}</strong> {tr('Inputs are locked until the result is recorded.')}</p> :
                game.history.length > 0 && (game.phase === 'won' || game.phase === 'lost') ? <p><strong>{tr(game.phase === 'won' ? 'Practice win recorded.' : 'Practice loss recorded.')}</strong> {tr('Round')} #{String(game.history[0].id).padStart(3, '0')} {tr('landed')} <span className={game.history[0].outcome}>{tr(game.history[0].outcome)}</span>. {tr('Ready for another.')}</p> :
                  <p><strong>{tr('Table ready.')}</strong> {tr('Review your stake, choose a color, and spin when you are ready.')}</p>}
            </div>
          </section>

          <aside className="side-column" aria-label={tr('Round status')}>
            <section className={`wheel-card ${spinning ? 'is-spinning' : ''}`} aria-label={tr('Round status')}>
              <div className="card-topline"><span>{tr('LIVE PRACTICE ROUND')}</span><span className="live-dot" /></div>
              <div className={`rail-viewport ${spinning ? 'is-rolling' : ''}`} data-result={spinning ? 'spinning' : game.history[0]?.outcome ?? 'idle'} style={{ '--outcome-angle': `${wheelTargetDegrees(game.pending?.color ?? game.history[0]?.outcome ?? game.selectedColor)}deg` } as React.CSSProperties} aria-hidden="true">
                <div className="wheel-face"><BrandMark /></div>
                <span className="rail-marker" />
              </div>
              <div className="wheel-caption">
                <span>{spinning ? tr('Calculating the practice result') : game.history[0] ? `${tr('landed')} ${tr(game.history[0].outcome)}` : tr('Waiting for the first bet')}</span>
                <strong>{spinning ? `${game.pending?.stake} ${tr('PTS AT PLAY')}` : `${typeof stake === 'number' ? stake : 0} ${tr('PTS SELECTED')}`}</strong>
              </div>
            </section>

            <section className="session-card">
              <div className="card-topline"><span>{tr('SESSION LEDGER')}</span><span>{tr('SIMULATION ONLY')}</span></div>
              <dl className="session-stats">
                <div><dt>{tr('Completed spins')}</dt><dd>{game.history.length}</dd></div>
                <div><dt>{tr('Points staked')}</dt><dd>{formattedNumber(totals.staked)}</dd></div>
                <div><dt>{tr('Points returned')}</dt><dd>{formattedNumber(totals.returned)}</dd></div>
                <div className={totals.net >= 0 ? 'positive' : 'negative'}><dt>{tr('Net practice change')}</dt><dd>{signed(totals.net)}</dd></div>
              </dl>
              <button type="button" className="reset-button" onClick={resetPractice} disabled={spinning}>{tr('Reset practice')}</button>
              <p>{tr('Resetting clears this session’s history and restores 1,000 imaginary points.')}</p>
            </section>

            <section className="scw-card">
              <span className="scw-badge">SCW</span>
              <div><strong>{tr('Safe code workflow')}</strong><p>{tr('A small, inspectable client-only state machine. No wallet, database, remote wager, or external AI service.')}</p></div>
            </section>
          </aside>
        </div>
      ) : (
        <section className="rules-panel" aria-labelledby="rules-title">
          <p className="eyebrow">{tr('THE PRACTICE PROTOCOL')}</p>
          <h2 id="rules-title">{tr('Simple rules. Explicit simulation.')}</h2>
          <div className="rules-grid">
            <article><span>01</span><h3>{tr('Choose your stake')}</h3><p>{tr('You begin with 1,000 points that have no financial value. Stakes must be positive whole points and cannot exceed your current balance.')}</p></article>
            <article><span>02</span><h3>{tr('Pick a color')}</h3><p>{tr('The practice draw picks one of three colors. Green returns 14× your stake on a match; red or black returns 2×. Otherwise, the staked points stay in the round.')}</p></article>
            <article><span>03</span><h3>{tr('Read the ledger')}</h3><p>{tr('Each completed round appends its selection, outcome, return, net change, and resulting balance. Pending bets lock the controls so none can be charged twice.')}</p></article>
            <article><span>04</span><h3>{tr('Reset at any time')}</h3><p>{tr('Reset starts a fresh local session with 1,000 points and clears the ledger. Preferences and completed rounds persist when the page is reloaded. Nothing is deposited, owed, transferred, or cashed out.')}</p></article>
          </div>
          <div className="honesty-box"><strong>{tr('What this app does not do')}</strong><p>{tr('No real-money bets. No casino connection. No probability or earning promise. No external AI call. The Gemini Flash label describes the intended Code Dev demo, not a hosted opponent.')}</p></div>
          <button className="spin-button rules-back" type="button" onClick={() => setTab('play')}>{tr('Back to the practice table')} <span aria-hidden="true">↗</span></button>
        </section>
      )}

      <section className="history-section" aria-labelledby="history-heading">
        <div className="history-heading">
          <div><p className="eyebrow">{tr('VERIFIABLE IN-SESSION LOG')}</p><h2 id="history-heading">{tr('Spin history')} <span>{game.history.length.toString().padStart(2, '0')}</span></h2></div>
          <p>{tr('Newest completed rounds first')}</p>
        </div>
        {game.history.length === 0 ? (
          <div className="history-empty" data-testid="history-empty"><span className="empty-symbol" aria-hidden="true">◇</span><div><h3>{tr('No completed spins yet.')}</h3><p>{tr('Your real session results will appear here after the first practice bet resolves.')}</p></div></div>
        ) : (
          <div className="history-table-wrap">
            <table className="history-table" data-testid="history-table">
              <thead><tr><th scope="col">{tr('Round')}</th><th scope="col">{tr('Your pick')}</th><th scope="col">{tr('Outcome')}</th><th scope="col">{tr('Stake')}</th><th scope="col">{tr('Returned')}</th><th scope="col">{tr('Net')}</th><th scope="col">{tr('Balance')}</th></tr></thead>
              <tbody>
                {game.history.map((round) => (
                  <tr key={round.id} data-round-id={round.id}>
                    <td data-label={tr('Round')}>#{String(round.id).padStart(3, '0')}</td>
                    <td data-label={tr('Your pick')}><span className={`table-outcome ${round.color}`}>{tr(round.color)}</span></td>
                    <td data-label={tr('Outcome')}><span className={`table-outcome ${round.outcome}`}>{tr(round.outcome)}</span></td>
                    <td data-label={tr('Stake')}>{formattedNumber(round.stake)} PTS</td>
                    <td data-label={tr('Returned')}>{formattedNumber(round.returned)} PTS</td>
                    <td data-label={tr('Net')} className={round.net >= 0 ? 'positive' : 'negative'}>{signed(round.net)}</td>
                    <td data-label={tr('Balance')}>{formattedNumber(round.bankrollAfter)} PTS</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <SessionAnalytics game={game} onBatch={runBatch} onExport={exportCsv} batchStatus={batchStatus} locale={locale} />

      <div className="storage-note" role="status">{storageWarning ? tr('Browser storage is unavailable; the active session lasts until reload.') : tr('This session is stored in this browser only.')}</div>

      <footer>
        <div><BrandMark /><strong>KyberSpar</strong></div>
        <p>{tr('Practice points, not currency. No real deal, financial stake, or external connection.')}<br />{tr('For Code Dev, on Codex and otherwise.')} {tr('Created by')} <a href="https://github.com/AgungPrabowo123" target="_blank" rel="noopener noreferrer">AGUNG PRABOWO</a>.</p>
        <button className="footer-about" type="button" onClick={() => setAboutOpen(true)}>{tr('About & Tech Stack ↗')}</button>
      </footer>
      <ProfileModal open={aboutOpen} onClose={() => setAboutOpen(false)} game={game} locale={locale} />
    </main>
  );
}
