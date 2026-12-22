'use client';
import { useEffect, useRef, useState } from 'react';
import KokoIntro from '@/components/KokoIntro';
import HeroScrambleTitle from '@/components/HeroScrambleTitle';
import HeroQuickAsk from '@/components/HeroQuickAsk';
import kokoConfig from '@/config/koko.config.json';

type Chain = { chainId: number; block: string; gasPrice: string; status: string };
type KokoAppConfig = { tokenContractAddress: string | null; tokenExplorerBaseUrl: string; launchpadUrl: string; xProfileUrl: string };
const kokoSettings = kokoConfig as KokoAppConfig;
const KOKO_CA = typeof kokoSettings.tokenContractAddress === 'string' && /^0x[0-9a-fA-F]{40}$/.test(kokoSettings.tokenContractAddress) ? kokoSettings.tokenContractAddress : null;

const fourWays = [
  {
    number: '01',
    title: 'Trade',
    description: 'Swap at the best route, manage liquidity, and size a trade before you make it.',
    tools: [
      ['Protocol', '/protocol'],
      ['Liquidity Depth', '/liquidity-depth'],
      ['Stock Drift', '/stock-drift'],
      ['Checkout Button', '/checkout-button'],
    ],
  },
  {
    number: '02',
    title: 'Build agents',
    description: 'Give an AI the chain: tools, memory, a console and a schedule.',
    tools: [
      ['MCP', '/mcp'],
      ['Model', '/model'],
      ['Memory', '/memory'],
      ['Console', '/console'],
      ['Night Shift', '/night-shift'],
    ],
  },
  {
    number: '03',
    title: 'Get paid',
    description: 'Charge per call, send invoices that settle themselves, prove what you wrote.',
    tools: [
      ['x402', '/x402'],
      ['Smart Invoice', '/smart-invoice'],
      ['Seal', '/seal'],
      ['Remotion Kit', '/remotion-kit'],
    ],
  },
  {
    number: '04',
    title: 'Check anything',
    description: 'Read contracts and data straight from the chain before you trust them.',
    tools: [
      ['Source Check', '/source-check'],
      ['Notary', '/notary'],
      ['Token Gate', '/token-gate'],
      ['Privacy', '/privacy'],
    ],
  },
] as const;

const agents = [
  { id: 'agent', name: 'KOKO AGENT', role: 'Tool-calling on-chain agent', desc: 'KOKO plans on-chain actions, simulates the full bundle and asks your wallet to sign each step.', status: 'OPEN', symbol: '◉', href: '/agent' },
  { id: 'protocol', name: 'PROTOCOL', role: 'Swap and Uniswap v4 liquidity', desc: 'Swap, pool discovery, pool creation and liquidity positions.', status: 'OPEN', symbol: '⇄', href: '/swap' },
  { id: 'model', name: 'MODEL', role: '400+ OpenRouter models', desc: 'Use supported models with KOKO tools and your own provider key.', status: 'OPEN', symbol: '⌘', href: '/model' },
  { id: 'console', name: 'CONSOLE', role: 'Robinhood Chain command line', desc: 'Read blocks, gas, balances, token data, transactions and verification.', status: 'OPEN', symbol: '⌁', href: '/console' },
  { id: 'memory', name: 'MEMORY', role: 'Encrypted local memory vault', desc: 'Manage local encrypted memory, imports and sharing controls.', status: 'OPEN', symbol: '▤', href: '/memory' },
  { id: 'mcp', name: 'MCP', role: 'Six read-only chain tools', desc: 'Connect the integrated read-only KOKO MCP service to a compatible MCP client.', status: 'OPEN', symbol: '✳', href: '/mcp' },
];

export default function Home() {
  const [chain, setChain] = useState<Chain | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const mascotVideoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    fetch('/api/chain')
      .then((response) => response.json())
      .then(setChain)
      .catch(() => setChain(null));
  }, []);

  useEffect(() => {
    const video = mascotVideoRef.current;
    if (!video) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) return;

    let introFinished = false;
    let inView = false;
    const playWhenReady = () => {
      if (!introFinished || !inView || document.hidden || reducedMotion) return;
      if (!video.paused) return;
      void video.play().catch(() => {
        // Keep the poster visible if the browser declines playback.
      });
    };

    const onIntroComplete = () => {
      introFinished = true;
      playWhenReady();
    };
    const onVisibilityChange = () => {
      if (document.hidden) video.pause();
      else playWhenReady();
    };

    const observer = typeof IntersectionObserver !== 'undefined'
      ? new IntersectionObserver(([entry]) => {
          inView = Boolean(entry?.isIntersecting);
          if (inView) playWhenReady();
          else video.pause();
        }, { threshold: 0.05 })
      : null;

    observer?.observe(video);
    if (!observer) inView = true;
    window.addEventListener('koko:intro:complete', onIntroComplete);
    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      window.removeEventListener('koko:intro:complete', onIntroComplete);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      observer?.disconnect();
      video.pause();
    };
  }, []);

  return <>
    <KokoIntro />
    <main className="shell">
      <nav className={`nav${mobileMenuOpen ? ' nav-open' : ''}`}>
        <a className="brand" href="/">
          <img className="brand-avatar koko-logo-motion" src="/koko-favicon.png" alt="Koko Agentic mascot" />
          <span>KOKO<span className="muted"> AGENTIC</span></span>
        </a>
        <div className="navright">
          <a href="/board">TOOLS BOARD ↗</a>
          <a href="/docs">DOCS ↗</a>
          <a href="/docs">EXPLORE ↗</a>
          <a className="nav-social" href="https://x.com/Kokoagentic" target="_blank" rel="noopener noreferrer" aria-label="KOKO AGENTIC on X" title="@Kokoagentic on X">
            <svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true"><path fill="currentColor" d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>
          </a>
        </div>
        <div className="nav-mobile-controls">
          <button
            className="nav-menu-toggle"
            type="button"
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            aria-controls="koko-mobile-menu"
            onClick={() => setMobileMenuOpen((open) => !open)}
          >
            <span></span><span></span><span></span>
          </button>
          <a className="nav-social nav-social-mobile" href="https://x.com/Kokoagentic" target="_blank" rel="noopener noreferrer" aria-label="KOKO AGENTIC on X" title="@Kokoagentic on X">
            <svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true"><path fill="currentColor" d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17L10.956 14.933 4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>
          </a>
        </div>
        <div className="nav-mobile-menu" id="koko-mobile-menu" aria-hidden={!mobileMenuOpen}>
          <a href="/board" onClick={() => setMobileMenuOpen(false)}>TOOLS BOARD <span>↗</span></a>
          <a href="/docs" onClick={() => setMobileMenuOpen(false)}>DOCS <span>↗</span></a>
          <a href="/docs" onClick={() => setMobileMenuOpen(false)}>EXPLORE <span>↗</span></a>
        </div>
      </nav>

      <section className="hero">
        <div className="hero-main">
          <div className="hero-copy">
            <div className="eyebrow"><span className="pulse" /> AGENTIC WEB3 / SYSTEM ONLINE</div>
            <HeroScrambleTitle />
            <div className="hero-ca" aria-label={KOKO_CA ? `KOKO token contract ${KOKO_CA}` : 'KOKO token contract address not deployed yet'}>
              <span className="hero-ca-label">CA</span>
              <code>{KOKO_CA || 'NULL'}</code>
              <span className="hero-ca-status">{KOKO_CA ? 'KOKO TOKEN CONTRACT' : 'CONTRACT ADDRESS · NOT DEPLOYED'}</span>
              {KOKO_CA && <a className="hero-ca-link" href={`${kokoSettings.tokenExplorerBaseUrl}${KOKO_CA}`} target="_blank" rel="noopener noreferrer">VIEW ↗</a>}
            </div>
            <div className="heroactions">
              <a className="primary" href="/board">EXPLORE AGENTS <span>↗</span></a>
              <span className="subtle">KOKO AGENTIC · v0.3.0</span>
            </div>
          </div>
          <div className="mascot-stage">
            <div className="mascot-glow" />
            <video
              ref={mascotVideoRef}
              className="hero-mascot hero-mascot-video"
              muted
              loop
              playsInline
              preload="none"
              poster="/hero-koko-poster.webp"
              aria-label="Koko Agentic mascot animation"
            >
              <source src="/hero-koko-transparent.webm" type="video/webm" />
            </video>
            <div className="mascot-caption"><span className="pulse" /> MEET KOKO <small>YOUR AGENTIC COMPANION</small></div>
          </div>
        </div>
        <HeroQuickAsk />
      </section>

      <section className="metrics">
        <div><small>NETWORK</small><b>ROBINHOOD</b><span>Chain ID 4663</span></div>
        <div><small>LATEST BLOCK</small><b>{chain?.block || '—'}</b><span>{chain?.status || 'Connecting to RPC'}</span></div>
        <div><small>GAS PRICE</small><b>{chain?.gasPrice || '—'}</b><span>Gwei</span></div>
        <div><small>INTEGRATED TOOLS</small><b>17</b><span>Connected KOKO toolset</span></div>
      </section>

      <section className="ways-section" aria-labelledby="ways-title">
        <div className="ways-heading">
          <span className="ways-eyebrow">FOUR WAYS IN</span>
          <h2 id="ways-title">Start with what you <em>need.</em></h2>
        </div>
        <div className="ways-grid">
          {fourWays.map((way) => <article className="way-card" key={way.number}>
            <span className="way-number">{way.number}</span>
            <h3>{way.title}</h3>
            <p>{way.description}</p>
            <ul>
              {way.tools.map(([name, href]) => <li key={href}><a href={href}>{name}<span aria-hidden="true">→</span></a></li>)}
            </ul>
          </article>)}
        </div>
      </section>

      <section id="agents" className="section">
        <div className="sectionhead">
          <div><div className="eyebrow">01 / AGENT NETWORK</div><h2>KOKO modules, <em>connected.</em></h2></div>
          <p>These shortcuts open the integrated on-chain tools. KOKO Agent handles research and planning while transaction simulation and wallet signing remain in the connected tool flows.</p>
        </div>
        <div className="agentgrid">
          {agents.map((agent) => <a className="agent" key={agent.id} href={agent.href}>
            <div className="agenttop"><span className="agentsymbol">{agent.symbol}</span><span className={`state ${agent.status.toLowerCase()}`}>{agent.status}</span></div>
            <h3>{agent.name}</h3>
            <b>{agent.role}</b>
            <p>{agent.desc}</p>
            <div className="agentfoot"><span>NODE / {agent.id.toUpperCase()}</span><span>↗</span></div>
          </a>)}
        </div>
      </section>

      <footer>
        <a className="brand" href="/"><img className="brand-avatar koko-logo-motion" src="/koko-favicon.png" alt="Koko Agentic mascot" /><span>KOKO<span className="muted"> AGENTIC</span></span></a>
        <span>BUILT FOR THE ON-CHAIN FRONTIER.</span>
        <span>KOKO AGENTIC · ROBINHOOD CHAIN</span>
      </footer>
    </main>
  </>;
}
