import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async rewrites() {
    return {
      beforeFiles: [
        // KOKO owns the root homepage; the retained original board is available at /board.
        { source: '/board', destination: '/koko/index.html' },
        { source: '/index.html', destination: '/koko/index.html' },
        { source: '/canopy.html', destination: '/koko/canopy.html' },
        { source: '/ledger.html', destination: '/koko/ledger.html' },
        { source: '/docs.html', destination: '/koko/docs.html' },
        { source: '/404.html', destination: '/koko/404.html' },
        { source: '/canopy', destination: '/koko/canopy.html' },
        { source: '/ledger', destination: '/koko/ledger.html' },
        { source: '/docs', destination: '/koko/docs.html' },
        { source: '/agent', destination: '/koko/agent/index.html' },
        { source: '/roots', destination: '/koko/roots/index.html' },
        { source: '/roots/shade', destination: '/koko/roots/shade/index.html' },
        { source: '/roots/sync', destination: '/koko/roots/sync/index.html' },
        { source: '/roots/whisper', destination: '/koko/roots/whisper/index.html' },
        { source: '/roots/deploy', destination: '/koko/roots/deploy/index.html' },
        { source: '/three.min.js', destination: '/koko/three.min.js' },
        { source: '/desk-bg.jpg', destination: '/koko/desk-bg.jpg' },
        { source: '/desk-bg-m.jpg', destination: '/koko/desk-bg-m.jpg' },
        { source: '/assets/:path*', destination: '/koko/assets/:path*' },
        { source: '/roots/:path*', destination: '/koko/roots/:path*' },
        { source: '/agent/:path*', destination: '/koko/agent/:path*' },
        { source: '/canopy-index.json', destination: '/koko/canopy-index.json' },
        { source: '/ledger.json', destination: '/koko/ledger.json' },
        { source: '/supply', destination: '/koko/index.html' },
        { source: '/swap', destination: '/koko/index.html' },
        { source: '/protocol', destination: '/koko/index.html' },
        { source: '/mcp', destination: '/koko/index.html' },
        { source: '/remotion-kit', destination: '/koko/index.html' },
        { source: '/model', destination: '/koko/index.html' },
        { source: '/console', destination: '/koko/index.html' },
        { source: '/memory', destination: '/koko/index.html' },
        { source: '/x402', destination: '/koko/index.html' },
        { source: '/night-shift', destination: '/koko/index.html' },
        { source: '/seal', destination: '/koko/index.html' },
        { source: '/privacy', destination: '/koko/index.html' },
        { source: '/checkout-button', destination: '/koko/index.html' },
        { source: '/smart-invoice', destination: '/koko/index.html' },
        { source: '/liquidity-depth', destination: '/koko/index.html' },
        { source: '/stock-drift', destination: '/koko/index.html' },
        { source: '/notary', destination: '/koko/index.html' },
        { source: '/source-check', destination: '/koko/index.html' },
        { source: '/token-gate', destination: '/koko/index.html' },
      ],
      afterFiles: [],
    };
  },
};

export default nextConfig;
