'use client';

import { useEffect, useRef, useState } from 'react';
import type { GameState } from '../../lib/roulette';
import type { Locale } from '../../lib/preferences';
import { localizedSessionSummary, t } from '../../lib/i18n';
import { copySessionText } from '../../lib/share';

interface Props {
  open: boolean;
  onClose: () => void;
  game: GameState;
  locale: Locale;
}

export default function ProfileModal({ open, onClose, game, locale }: Props) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const [shareStatus, setShareStatus] = useState<'copied' | 'failed' | null>(null);

  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus();
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose();
    }
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', onKeyDown);
      previous?.focus();
    };
  }, [open, onClose]);

  useEffect(() => setShareStatus(null), [open]);

  if (!open) return null;

  async function shareResult() {
    const copied = await copySessionText(localizedSessionSummary(game, locale));
    setShareStatus(copied ? 'copied' : 'failed');
  }

  const bio = locale === 'id'
    ? 'Dibangun oleh AGUNG PRABOWO — pengembang web yang berfokus pada aplikasi modern, eksplorasi probabilitas interaktif, dan standar kualitas rekayasa perangkat lunak.'
    : 'Built by AGUNG PRABOWO — a web developer focused on modern web applications, interactive probability simulations, and solid software engineering practices.';

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <section className="profile-modal" role="dialog" aria-modal="true" aria-labelledby="profile-title" onClick={(event) => event.stopPropagation()}>
        <div className="modal-heading">
          <div><p className="eyebrow">{t(locale, 'ABOUT & TECH STACK')}</p><h2 id="profile-title">KyberSpar by AGUNG PRABOWO</h2></div>
          <button ref={closeRef} type="button" className="modal-close" aria-label={t(locale, 'Close About and Tech Stack')} onClick={onClose}>×</button>
        </div>
        <p className="profile-bio">{bio}</p>
        <a className="profile-link" href="https://github.com/AgungPrabowo123" target="_blank" rel="noopener noreferrer">{t(locale, 'View AGUNG PRABOWO on GitHub ↗')}</a>
        <div className="tech-grid">
          <article><span>{t(locale, 'FRONTEND')}</span><strong>Next.js + TypeScript</strong><p>{t(locale, 'Accessible React controls and native CSS/SVG visuals with no heavy chart or audio package.')}</p></article>
          <article><span>{t(locale, 'DEPLOYMENT')}</span><strong>AWS Amplify Gen 3</strong><p>{t(locale, 'Amplify adapter, scoped builds, Cognito-gated preview, and separately reviewed production rollout.')}</p></article>
          <article><span>{t(locale, 'QUALITY')}</span><strong>Playwright E2E</strong><p>{t(locale, 'Type-safe game logic, unit tests, desktop/mobile browser checks, and responsive screenshots.')}</p></article>
          <article><span>{t(locale, 'POLICY')}</span><strong>{t(locale, 'Client-side simulation')}</strong><p>{t(locale, 'Local practice points only. No real money, wallet, backend database, external AI call, or client-side secret.')}</p></article>
        </div>
        <div className="session-share">
          <div><span>{t(locale, 'SHARE RESULT')}</span><strong>{localizedSessionSummary(game, locale).replaceAll('\n', ' · ')}</strong></div>
          <button type="button" className="share-button" onClick={shareResult}>{t(locale, 'Copy session summary')}</button>
          {shareStatus && <p role="status" className={shareStatus === 'copied' ? 'positive' : 'negative'}>{shareStatus === 'copied' ? t(locale, 'Summary copied to clipboard.') : t(locale, 'Clipboard unavailable. Your session is still intact; please copy the summary manually.')}</p>}
        </div>
        <p className="modal-footnote">{t(locale, 'The model label is a display-only Code Dev demo. Browser RNG powers the spin, not an external model.')}</p>
      </section>
    </div>
  );
}
