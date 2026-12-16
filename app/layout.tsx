import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import './globals.css';

export const metadata: Metadata = {
  title: 'KyberSpar by AGUNG PRABOWO — Point-play roulette practice',
  description: 'KyberSpar by AGUNG PRABOWO. Safe roulette practice with simulated points and spin history. Code Dev only; no real money or external connection.',
  applicationName: 'KyberSpar',
  openGraph: {
    title: 'KyberSpar by AGUNG PRABOWO',
    description: 'Interactive point-play roulette practice. Client-side simulation, no real-money transaction.',
    type: 'website',
    siteName: 'KyberSpar',
    locale: 'en_US',
    alternateLocale: 'id_ID',
  },
  icons: { icon: '/favicon.svg' },
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#071a16',
  colorScheme: 'dark',
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
