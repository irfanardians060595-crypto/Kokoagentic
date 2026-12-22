import type { Metadata } from 'next';
import Script from 'next/script';
import { GeistSans } from 'geist/font/sans';
import './globals.css';
import './koko-particle-grid.css';

export const metadata: Metadata = {
  title: 'KOKO AGENTIC — Agentic tools for Robinhood Chain',
  description: 'KOKO AGENTIC brings on-chain agents, discovery, liquidity, AI models and payments together on Robinhood Chain.',
  icons: { icon: '/koko-favicon.png', shortcut: '/koko-favicon.png', apple: '/koko-favicon.png' },
  openGraph: {
    title: 'KOKO AGENTIC',
    description: 'Your agentic command center for Robinhood Chain.',
    images: ['/koko-mascot.png'],
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  // Keep the root markup deterministic; intro visibility is handled entirely
  // by the client component after hydration, avoiding server/client drift.
  return <html lang="en"><body className={`${GeistSans.className} ${GeistSans.variable}`}>
    <Script src="/koko-particle-grid.js" strategy="afterInteractive" />
    {children}
  </body></html>;
}
