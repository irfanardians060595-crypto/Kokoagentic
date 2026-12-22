'use client';

import { useEffect, useMemo, useState } from 'react';
import type { CSSProperties, FormEvent, KeyboardEvent } from 'react';

type OpenRouterModel = {
  id: string;
  name?: string;
  description?: string;
  context_length?: number;
  supported_parameters?: string[];
  pricing?: { prompt?: string | number; completion?: string | number };
};

type ChatLine = { role: 'user' | 'assistant'; text: string };
type ToolEvent = { name: string; detail: string };
type ChatMessage = {
  role: 'system' | 'user' | 'assistant' | 'tool';
  content: string | null;
  tool_calls?: Array<{ id: string; type: 'function'; function: { name: string; arguments: string } }>;
  tool_call_id?: string;
  name?: string;
};

const OPENROUTER_MODELS = 'https://openrouter.ai/api/v1/models';
const OPENROUTER_CHAT = 'https://openrouter.ai/api/v1/chat/completions';
const RPC = 'https://rpc.mainnet.chain.robinhood.com';
const KYBER = 'https://aggregator-api.kyberswap.com/robinhood/api/v1';
const SOURCIFY = 'https://sourcify.dev/server/v2/contract/4663';
const USDG = '0x5fc5360d0400a0fd4f2af552add042d716f1d168';
const ORACLE = '0x0e1289335e72a9e1799d691fc618656fa69f2ca1';
const MODEL_KEY = 'koko.openrouter.model';
const API_KEY = 'koko.openrouter.key';

const STOCKS: Record<string, string> = {
  NVDA: '0xd0601ce157db5bdc3162bbac2a2c8af5320d9eec',
  TSLA: '0x322f0929c4625ed5bad873c95208d54e1c003b2d',
  AAPL: '0xaf3d76f1834a1d425780943c99ea8a608f8a93f9',
  SPY: '0x117cc2133c37b721f49de2a7a74833232b3b4c0c',
  QQQ: '0xd5f3879160bc7c32ebb4dc785f8a4f505888de68',
  GLD: '0xc9a981fee1f9dec688bb123ccdecc63d0debfc4e',
  AMZN: '0x12f190a9f9d7d37a250758b26824b97ce941bf54',
  GOOGL: '0x2e0847e8910a9732eb3fb1bb4b70a580adad4fe3',
  META: '0xc0d6457c16cc70d6790dd43521c899c87ce02f35',
  MSFT: '0xe93237c50d904957cf27e7b1133b510c669c2e74',
  COIN: '0x6330d8c3178a418788df01a47479c0ce7ccf450b',
  MSTR: '0xec262a75e413fafd0df80480274532c79d42da09',
};

const TOOL_DEFINITIONS = [
  {
    type: 'function',
    function: {
      name: 'latest_block',
      description: 'Get the latest Robinhood Chain mainnet block number and timestamp (UTC).',
      parameters: { type: 'object', properties: {}, additionalProperties: false },
    },
  },
  {
    type: 'function',
    function: {
      name: 'wallet_balance',
      description: 'Read ETH and USDG balances for a public wallet address on Robinhood Chain. This is read-only.',
      parameters: { type: 'object', properties: { address: { type: 'string', description: 'Public 0x wallet address' } }, required: ['address'], additionalProperties: false },
    },
  },
  {
    type: 'function',
    function: {
      name: 'token_info',
      description: 'Read the symbol, decimals and total supply of an ERC-20 token contract on Robinhood Chain.',
      parameters: { type: 'object', properties: { address: { type: 'string', description: 'Token contract address' } }, required: ['address'], additionalProperties: false },
    },
  },
  {
    type: 'function',
    function: {
      name: 'token_price',
      description: 'Read a live indicative token price from a 100 USDG KyberSwap route quote on Robinhood Chain.',
      parameters: { type: 'object', properties: { address: { type: 'string', description: 'Token contract address' } }, required: ['address'], additionalProperties: false },
    },
  },
  {
    type: 'function',
    function: {
      name: 'contract_verified',
      description: 'Check whether a Robinhood Chain contract source is verified on Sourcify and list state-changing functions from its ABI.',
      parameters: { type: 'object', properties: { address: { type: 'string', description: 'Contract address' } }, required: ['address'], additionalProperties: false },
    },
  },
  {
    type: 'function',
    function: {
      name: 'stock_drift',
      description: 'Compare on-chain DEX route price with the oracle price for a stock token: NVDA, TSLA, AAPL, SPY, QQQ, GLD, AMZN, GOOGL, META, MSFT, COIN or MSTR.',
      parameters: { type: 'object', properties: { symbol: { type: 'string', description: 'Stock token symbol' } }, required: ['symbol'], additionalProperties: false },
    },
  },
];

const SYSTEM_PROMPT = `You are KOKO AGENTIC, a concise Web3 assistant for Robinhood Chain mainnet (chain ID 4663). You may use the six KOKO read-only tools when live chain data is needed. Never sign, submit, prepare, or execute transactions. Never ask for private keys, seed phrases, or wallet connection. Ask only for public addresses when required. Do not invent live numbers; use the tools and state what source they returned. Token route prices are indicative KyberSwap quotes in USDG, not guaranteed execution prices. Contract verification is checked through Sourcify. Stock drift is a comparison between a DEX route quote and the configured oracle, not investment advice. For questions unrelated to the chain, answer normally without forcing a tool call.`;

async function fetchTimed(input: RequestInfo | URL, init: RequestInit = {}, timeoutMs = 18_000): Promise<Response> {
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(input, { ...init, signal: controller.signal });
  } catch (cause) {
    if (controller.signal.aborted) throw new Error(`Request timed out after ${Math.round(timeoutMs / 1000)} seconds.`);
    throw cause;
  } finally {
    window.clearTimeout(timeout);
  }
}

function escapeAddress(value: unknown): string {
  const address = String(value || '').trim();
  if (!/^0x[0-9a-fA-F]{40}$/.test(address)) throw new Error('Provide a valid public 0x address with 40 hexadecimal characters.');
  return address;
}

function padAddress(address: string): string {
  return address.toLowerCase().replace(/^0x/, '').padStart(64, '0');
}

async function rpc<T = string>(method: string, params: unknown[]): Promise<T> {
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 18_000);
  try {
    const response = await fetch(RPC, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }),
      signal: controller.signal,
    });
    if (!response.ok) throw new Error(`Robinhood RPC returned HTTP ${response.status}.`);
    const data = await response.json();
    if (data.error) throw new Error(data.error.message || 'Robinhood RPC request failed.');
    if (data.result === undefined) throw new Error('Robinhood RPC returned no result.');
    return data.result as T;
  } finally {
    window.clearTimeout(timeout);
  }
}

async function ethCall(address: string, data: string): Promise<string | null> {
  try {
    const result = await rpc('eth_call', [{ to: address, data }, 'latest']);
    return result === '0x' ? null : result;
  } catch {
    return null;
  }
}

function formatUnits(value: bigint, decimals: number, maxPlaces = 6): string {
  const places = Math.max(0, Math.min(36, decimals));
  const base = BigInt(10) ** BigInt(places);
  const whole = value / base;
  const fraction = (value % base).toString().padStart(places, '0').slice(0, maxPlaces).replace(/0+$/, '');
  return fraction ? `${whole.toString()}.${fraction}` : whole.toString();
}

function decodeAbiString(hex: string | null, fallback: string): string {
  if (!hex || hex.length < 66) return fallback;
  try {
    const body = hex.slice(2);
    const offset = Number(BigInt(`0x${body.slice(0, 64)}`));
    let bytesHex = '';
    if (Number.isFinite(offset) && offset >= 0 && offset * 2 + 64 <= body.length) {
      const start = offset * 2;
      const length = Number(BigInt(`0x${body.slice(start, start + 64)}`));
      if (Number.isFinite(length) && length >= 0 && length <= 128) bytesHex = body.slice(start + 64, start + 64 + length * 2);
    }
    if (!bytesHex) bytesHex = body.slice(0, 64).replace(/(00)+$/i, '');
    const bytes = new Uint8Array((bytesHex.match(/.{1,2}/g) || []).map((part) => parseInt(part, 16)));
    const decoded = new TextDecoder().decode(bytes).replace(/\0/g, '').trim();
    return decoded || fallback;
  } catch {
    return fallback;
  }
}

async function tokenMeta(address: string) {
  const [symbolData, decimalsData] = await Promise.all([
    ethCall(address, '0x95d89b41'),
    ethCall(address, '0x313ce567'),
  ]);
  const symbol = decodeAbiString(symbolData, address.slice(0, 8));
  let decimals = 18;
  try { if (decimalsData) decimals = Math.max(0, Math.min(36, Number(BigInt(decimalsData)))); } catch {}
  return { symbol, decimals };
}

async function tokenPrice(address: string, decimals: number): Promise<number | null> {
  const url = `${KYBER}/routes?tokenIn=${USDG}&tokenOut=${address}&amountIn=100000000`;
  const response = await fetchTimed(url, { headers: { 'x-client-id': 'koko-agentic' } }, 18_000);
  if (!response.ok) throw new Error(`KyberSwap returned HTTP ${response.status}.`);
  const data = await response.json();
  const amountOut = data?.data?.routeSummary?.amountOut;
  if (!amountOut) return null;
  const tokensOut = Number(amountOut) / (10 ** decimals);
  return tokensOut > 0 ? 100 / tokensOut : null;
}

async function runReadonlyTool(name: string, rawArgs: unknown): Promise<string> {
  const args = (rawArgs && typeof rawArgs === 'object' ? rawArgs : {}) as Record<string, unknown>;
  switch (name) {
    case 'latest_block': {
      const block = await rpc<{ number: string; timestamp: string }>('eth_getBlockByNumber', ['latest', false]);
      const number = Number(BigInt(block.number));
      const timestamp = new Date(Number(BigInt(block.timestamp)) * 1000).toISOString().replace('T', ' ').slice(0, 19);
      return `Robinhood Chain mainnet (chain ID 4663): latest block ${number.toLocaleString('en-US')} at ${timestamp} UTC.`;
    }
    case 'wallet_balance': {
      const address = escapeAddress(args.address);
      const [eth, usdg] = await Promise.all([
        rpc('eth_getBalance', [address, 'latest']),
        ethCall(USDG, `0x70a08231${padAddress(address)}`),
      ]);
      const ethValue = formatUnits(BigInt(eth), 18, 6);
      const usdgValue = usdg ? formatUnits(BigInt(usdg), 6, 4) : '0';
      return `${address}: ${ethValue} ETH and ${usdgValue} USDG on Robinhood Chain.`;
    }
    case 'token_info': {
      const address = escapeAddress(args.address);
      const meta = await tokenMeta(address);
      const totalSupply = await ethCall(address, '0x18160ddd');
      const supply = totalSupply ? formatUnits(BigInt(totalSupply), meta.decimals, 6) : 'unknown';
      return `${meta.symbol}: ${meta.decimals} decimals; total supply ${supply}; contract ${address}.`;
    }
    case 'token_price': {
      const address = escapeAddress(args.address);
      const meta = await tokenMeta(address);
      const price = await tokenPrice(address, meta.decimals);
      return price === null
        ? `No KyberSwap DEX route is available for ${meta.symbol} right now.`
        : `Indicative route quote: 1 ${meta.symbol} ≈ ${price.toPrecision(7)} USDG (100 USDG input quote on KyberSwap).`;
    }
    case 'contract_verified': {
      const address = escapeAddress(args.address);
      const response = await fetchTimed(`${SOURCIFY}/${address}?fields=abi`, {}, 18_000);
      if (!response.ok) throw new Error(`Sourcify returned HTTP ${response.status}.`);
      const data = await response.json();
      if (!data.match) return `Contract ${address} is not verified on Sourcify for chain 4663.`;
      const stateChanging = (data.abi || [])
        .filter((entry: { type?: string; stateMutability?: string; name?: string }) => entry.type === 'function' && !['view', 'pure'].includes(entry.stateMutability || ''))
        .map((entry: { name?: string }) => entry.name)
        .filter(Boolean);
      return `Contract ${address} is verified on Sourcify (${data.match}). State-changing ABI functions: ${stateChanging.join(', ') || 'none listed'}.`;
    }
    case 'stock_drift': {
      const symbol = String(args.symbol || '').trim().toUpperCase();
      const address = STOCKS[symbol];
      if (!address) throw new Error(`Unknown symbol. Supported: ${Object.keys(STOCKS).join(', ')}.`);
      const [oracleRaw, dexPrice] = await Promise.all([
        ethCall(ORACLE, `0xb3596f07${padAddress(address)}`),
        tokenPrice(address, 18),
      ]);
      const oraclePrice = oracleRaw ? Number(BigInt(oracleRaw)) / 1e8 : null;
      const drift = dexPrice && oraclePrice ? ((dexPrice / oraclePrice) - 1) * 100 : null;
      return `${symbol}: DEX route ${dexPrice === null ? 'unavailable' : `${dexPrice.toPrecision(7)} USDG`}; oracle ${oraclePrice === null ? 'unavailable' : `${oraclePrice.toPrecision(7)} USDG`}; drift ${drift === null ? 'unavailable' : `${drift.toFixed(2)}%`}.`;
    }
    default:
      throw new Error(`Unsupported read-only tool: ${name}.`);
  }
}

function extractText(content: unknown): string {
  if (typeof content === 'string') return content;
  if (Array.isArray(content)) return content.map((part) => (part && typeof part === 'object' && 'text' in part ? String((part as { text: unknown }).text) : '')).filter(Boolean).join('\n');
  return '';
}

function isFreeModel(model: OpenRouterModel): boolean {
  return /:free$/.test(model.id) || (Number(model.pricing?.prompt || 0) === 0 && Number(model.pricing?.completion || 0) === 0);
}

function formatPricePerMillion(value: string | number | undefined): string {
  const price = Number(value || 0) * 1_000_000;
  if (!Number.isFinite(price) || price === 0) return '$0';
  return `$${price < 0.01 ? price.toFixed(4) : price.toFixed(2)}`;
}

function formatModelPrice(model: OpenRouterModel): string {
  const input = Number(model.pricing?.prompt || 0);
  const output = Number(model.pricing?.completion || 0);
  if (isFreeModel(model)) return 'FREE';
  return `${formatPricePerMillion(input)} / ${formatPricePerMillion(output)}`;
}

function formatModelContext(value: number | undefined): string {
  if (!value) return '—';
  return value >= 1_000_000 ? `${(value / 1_000_000).toFixed(1)}M` : `${Math.round(value / 1000)}K`;
}

function modelCostTier(model: OpenRouterModel): number {
  if (isFreeModel(model)) return 0;
  const total = (Number(model.pricing?.prompt || 0) + Number(model.pricing?.completion || 0)) * 1_000_000;
  return total < 1 ? 1 : total < 5 ? 2 : total < 20 ? 3 : 4;
}

export default function HeroQuickAsk() {
  const [models, setModels] = useState<OpenRouterModel[]>([]);
  const [modelId, setModelId] = useState('');
  const [filter, setFilter] = useState<'all' | 'free' | 'under1' | 'context'>('all');
  const [search, setSearch] = useState('');
  const [modelsLoading, setModelsLoading] = useState(true);
  const [modelsError, setModelsError] = useState('');
  const [apiKey, setApiKey] = useState('');
  const [question, setQuestion] = useState('');
  const [busy, setBusy] = useState(false);
  const [answer, setAnswer] = useState('');
  const [error, setError] = useState('');
  const [thread, setThread] = useState<ChatLine[]>([]);
  const [toolEvents, setToolEvents] = useState<ToolEvent[]>([]);
  const [wallPaused, setWallPaused] = useState(false);

  useEffect(() => {
    try {
      setApiKey(sessionStorage.getItem(API_KEY) || '');
      setModelId(sessionStorage.getItem(MODEL_KEY) || '');
    } catch {}

    const controller = new AbortController();
    let cancelled = false;
    const catalogueTimeout = window.setTimeout(() => controller.abort(), 18_000);
    async function loadModels() {
      setModelsLoading(true);
      setModelsError('');
      try {
        // This is the same live tool-capable OpenRouter catalogue used by the original Model module.
        const response = await fetch(OPENROUTER_MODELS, { cache: 'no-store', signal: controller.signal });
        if (!response.ok) throw new Error(`OpenRouter model catalogue returned HTTP ${response.status}.`);
        const payload = await response.json();
        const supported = (payload.data || []).filter((model: OpenRouterModel) =>
          Array.isArray(model.supported_parameters) && model.supported_parameters.includes('tools')
        ) as OpenRouterModel[];
        // Match the original board Model module: preserve the OpenRouter catalogue order.
        setModels(supported);
        const savedModel = (() => { try { return sessionStorage.getItem(MODEL_KEY) || ''; } catch { return ''; } })();
        const firstFree = supported.find(isFreeModel);
        setModelId(supported.some((item) => item.id === savedModel) ? savedModel : (firstFree?.id || supported[0]?.id || ''));
      } catch (cause) {
        if (!cancelled) setModelsError(controller.signal.aborted ? 'OpenRouter model catalogue timed out. Try refreshing the page.' : (cause instanceof Error ? cause.message : 'Unable to load the live model catalogue.'));
      } finally {
        window.clearTimeout(catalogueTimeout);
        if (!cancelled) setModelsLoading(false);
      }
    }
    loadModels();
    return () => { cancelled = true; window.clearTimeout(catalogueTimeout); controller.abort(); };
  }, []);

  useEffect(() => {
    if (!modelId) return;
    try { sessionStorage.setItem(MODEL_KEY, modelId); } catch {}
  }, [modelId]);

  const freeModels = useMemo(() => models.filter(isFreeModel), [models]);
  const freeCount = freeModels.length;
  const visibleModels = useMemo(() => models.filter((model) => {
    const isFree = isFreeModel(model);
    const totalPerMillion = (Number(model.pricing?.prompt || 0) + Number(model.pricing?.completion || 0)) * 1_000_000;
    const isUnderOne = !isFree && totalPerMillion < 1;
    const isLongContext = Number(model.context_length || 0) >= 1_000_000;
    const matchesFilter = filter === 'all' || (filter === 'free' && isFree) || (filter === 'under1' && isUnderOne) || (filter === 'context' && isLongContext);
    const needle = search.trim().toLowerCase();
    const matchesSearch = !needle || `${model.name || ''} ${model.id}`.toLowerCase().includes(needle);
    return matchesFilter && matchesSearch;
  }), [models, filter, search]);
  const selectedModel = models.find((model) => model.id === modelId);
  const wallModels = useMemo(() => visibleModels.slice(0, 24), [visibleModels]);

  useEffect(() => {
    if (visibleModels.length > 0 && !visibleModels.some((item) => item.id === modelId)) {
      setModelId(visibleModels[0].id);
      try { sessionStorage.setItem(MODEL_KEY, visibleModels[0].id); } catch {}
    }
  }, [visibleModels, modelId]);

  const selectModel = (id: string) => {
    setModelId(id);
    try { sessionStorage.setItem(MODEL_KEY, id); } catch {}
  };

  const setKey = (value: string) => {
    setApiKey(value);
    try {
      if (value.trim()) sessionStorage.setItem(API_KEY, value.trim());
      else sessionStorage.removeItem(API_KEY);
    } catch {}
  };

  async function submitQuestion(text = question) {
    const prompt = text.trim();
    if (!prompt || busy) return;
    if (!apiKey.trim() || !apiKey.trim().startsWith('sk-or-')) {
      setError('Add your OpenRouter API key (sk-or-…) to ask KOKO. It stays in this browser tab.');
      return;
    }
    if (!modelId || !visibleModels.some((item) => item.id === modelId)) {
      setError('Choose a model from the current filter first.');
      return;
    }

    setBusy(true);
    setError('');
    setAnswer('');
    setToolEvents([]);
    setQuestion('');
    const nextThread = [...thread, { role: 'user' as const, text: prompt }].slice(-8);
    setThread(nextThread);

    const messages: ChatMessage[] = [
      { role: 'system', content: SYSTEM_PROMPT },
      ...thread.slice(-6).map((line) => ({ role: line.role, content: line.text } as ChatMessage)),
      { role: 'user', content: prompt },
    ];

    try {
      let finalAnswer = '';
      let totalToolCalls = 0;
      for (let step = 0; step < 6; step += 1) {
        const response = await fetchTimed(OPENROUTER_CHAT, {
          method: 'POST',
          headers: {
            'content-type': 'application/json',
            authorization: `Bearer ${apiKey.trim()}`,
            'HTTP-Referer': window.location.origin,
            'X-Title': 'KOKO AGENTIC',
          },
          body: JSON.stringify({
            model: modelId,
            messages,
            tools: TOOL_DEFINITIONS,
            tool_choice: 'auto',
            temperature: 0.25,
            max_tokens: 1200,
          }),
        }, 60_000);
        const payload = await response.json().catch(() => ({}));
        if (!response.ok || payload.error) {
          const detail = payload.error?.message || payload.message || `OpenRouter returned HTTP ${response.status}.`;
          throw new Error(detail);
        }
        const assistant = payload.choices?.[0]?.message;
        if (!assistant) throw new Error('The selected model returned an empty response.');
        const calls = Array.isArray(assistant.tool_calls) ? assistant.tool_calls : [];
        if (!calls.length) {
          finalAnswer = extractText(assistant.content) || 'The model did not return a text answer.';
          break;
        }

        messages.push({
          role: 'assistant',
          content: typeof assistant.content === 'string' ? assistant.content : null,
          tool_calls: calls.map((call: { id: string; function: { name: string; arguments: string } }) => ({
            id: call.id,
            type: 'function' as const,
            function: { name: call.function.name, arguments: call.function.arguments },
          })),
        });

        for (const call of calls) {
          totalToolCalls += 1;
          if (totalToolCalls > 8) throw new Error('The model requested too many tool reads in one answer. Please narrow the question.');
          const name = String(call.function?.name || 'unknown');
          let args: unknown = {};
          try { args = JSON.parse(call.function?.arguments || '{}'); } catch { args = {}; }
          setToolEvents((current) => [...current, { name: name.replaceAll('_', ' '), detail: 'Reading Robinhood Chain…' }]);
          let result: string;
          try {
            result = await runReadonlyTool(name, args);
          } catch (cause) {
            result = `Read failed: ${cause instanceof Error ? cause.message : 'Unknown tool error.'}`;
          }
          setToolEvents((current) => current.map((event, index) =>
            index === current.length - 1 && event.name === name.replaceAll('_', ' ')
              ? { ...event, detail: result.slice(0, 220) }
              : event
          ));
          messages.push({ role: 'tool', tool_call_id: call.id, name, content: result });
        }
      }

      if (!finalAnswer) throw new Error('KOKO could not finish the answer within the tool-call limit. Try a more specific question.');
      setAnswer(finalAnswer);
      const assistantLine: ChatLine = {
        role: 'assistant',
        text: finalAnswer,
      };
      setThread((current: ChatLine[]): ChatLine[] =>
        [...current, assistantLine].slice(-8)
      );
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'The request could not be completed.');
      setThread((current) => current.slice(0, -1));
    } finally {
      setBusy(false);
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void submitQuestion();
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      void submitQuestion();
    }
  }

  const suggestions = [
    'What block is Robinhood Chain on?',
    'Is this contract verified? 0x…',
    'Compare NVDA and SPY drift.',
  ];

  return <section className="hero-quickask" aria-label="Ask KOKO with a selected AI model">
    <div className="quickask-head">
      <div className="quickask-title"><span className="quickask-live-dot" /> THE MODELS · LIVE PRICES</div>
      <div className="quickask-catalog">{modelsLoading ? 'Reading OpenRouter…' : modelsError ? 'OPENROUTER OFFLINE' : <><b>{models.length}</b> tool-capable models · <b>{freeCount}</b> free</>}</div>
      <button type="button" className="quickask-pause" onClick={() => setWallPaused((value) => !value)} aria-pressed={wallPaused}>{wallPaused ? '▶ PLAY' : 'Ⅱ PAUSE'}</button>
    </div>

    <div className="quickask-filters" role="group" aria-label="Filter live models">
      <button type="button" className={filter === 'all' ? 'is-active' : ''} onClick={() => setFilter('all')}>ALL</button>
      <button type="button" className={filter === 'free' ? 'is-active' : ''} onClick={() => setFilter('free')}>FREE</button>
      <button type="button" className={filter === 'under1' ? 'is-active' : ''} onClick={() => setFilter('under1')}>UNDER $1</button>
      <button type="button" className={filter === 'context' ? 'is-active' : ''} onClick={() => setFilter('context')}>1M+ CONTEXT</button>
      <input className="quickask-search" type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search models" aria-label="Search models" />
    </div>

    <div className={`quickask-wall${wallPaused ? ' is-paused' : ''}`} aria-label="Live model selection">
      {modelsLoading ? <div className="quickask-wall-empty">LOADING LIVE MODEL CATALOGUE…</div> : modelsError ? <div className="quickask-wall-empty">{modelsError}</div> : wallModels.length === 0 ? <div className="quickask-wall-empty">No models match this filter.</div> : <div className="quickask-wall-track" style={{ '--quickask-duration': `${Math.max(22, wallModels.length * 3.2)}s` } as CSSProperties}>
        {[...wallModels, ...wallModels].map((model, index) => {
          const free = isFreeModel(model);
          const provider = model.id.split('/')[0]?.replace(/-/g, ' ') || 'OPENROUTER';
          const name = (model.name || model.id).replace(/^[^:]{1,40}:\s*/, '');
          const context = formatModelContext(model.context_length);
          const tier = modelCostTier(model);
          return <button type="button" key={`${model.id}-${index}`} className={`quickask-model-card${free ? ' is-free' : ''}${model.id === modelId ? ' is-selected' : ''}`} onClick={() => selectModel(model.id)} title={`Use ${model.id}`}>
            <i>{provider}</i><b>{name}</b><strong>{free ? 'FREE' : formatModelPrice(model)}</strong><span className="quickask-cost-meter" aria-hidden="true">{[1, 2, 3, 4].map((level) => <u key={level} className={level <= Math.max(1, tier) && !free ? 'is-on' : ''} />)}</span><small>{free ? 'no credit needed' : 'per 1M · in / out'} · {context}</small>
          </button>;
        })}
      </div>}
    </div>

    <div className="quickask-modelrow">
      <label className="quickask-model-label" htmlFor="koko-quick-model">SELECT MODEL</label>
      <select id="koko-quick-model" value={modelId} onChange={(event) => selectModel(event.target.value)} disabled={modelsLoading || visibleModels.length === 0}>
        {!modelsLoading && visibleModels.length === 0 && <option value="">No matching models</option>}
        {visibleModels.map((model) => <option value={model.id} key={model.id}>{model.name || model.id}{isFreeModel(model) ? ' · FREE' : ` · ${formatModelPrice(model)}`}</option>)}
      </select>
      <input
        className="quickask-key"
        type="password"
        value={apiKey}
        onChange={(event) => setKey(event.target.value)}
        placeholder="OpenRouter key · sk-or-…"
        autoComplete="off"
        spellCheck={false}
        aria-label="OpenRouter API key, stored only in this tab"
      />
    </div>
    <div className="quickask-modelmeta">
      <span>{selectedModel?.id || (modelsLoading ? 'OPENROUTER MODEL CATALOGUE' : 'SELECT A MODEL')}</span>
      <span>{selectedModel?.context_length ? `${formatModelContext(selectedModel.context_length)} CONTEXT` : ''}</span>
      <span>{selectedModel ? `${formatModelPrice(selectedModel)} · per 1M in / out` : ''}</span>
    </div>

    <form className="quickask-form" onSubmit={handleSubmit}>
      <textarea
        value={question}
        onChange={(event) => setQuestion(event.target.value)}
        onKeyDown={handleKeyDown}
        rows={2}
        maxLength={4000}
        placeholder="Ask about a wallet, token contract, or Robinhood Chain…"
        aria-label="Ask KOKO a question"
      />
      <button type="submit" disabled={busy || modelsLoading || !modelId || !visibleModels.some((item) => item.id === modelId) || !question.trim()}>
        {busy ? 'READING…' : 'ASK KOKO'} <span aria-hidden="true">↗</span>
      </button>
    </form>

    <div className="quickask-foot">
      <span>BYOK · KEY STAYS IN THIS TAB · 6 READ-ONLY TOOLS</span>
      <span>{selectedModel ? `${formatModelPrice(selectedModel)} MODEL` : 'OPENROUTER'}</span>
    </div>

    <div className="quickask-suggestions">
      {suggestions.map((suggestion) => <button key={suggestion} type="button" onClick={() => setQuestion(suggestion)}>{suggestion}</button>)}
    </div>

    {(busy || toolEvents.length > 0 || answer || error) && <div className="quickask-response" aria-live="polite">
      <div className="quickask-response-head">
        <span>{busy ? 'KOKO IS WORKING' : error ? 'REQUEST ISSUE' : 'KOKO RESPONSE'}</span>
        <button type="button" onClick={() => { setAnswer(''); setError(''); setToolEvents([]); setThread([]); }}>CLEAR</button>
      </div>
      {toolEvents.length > 0 && <div className="quickask-tool-events">
        {toolEvents.map((event, index) => <div key={`${event.name}-${index}`}><b>{event.name}</b><span>{event.detail}</span></div>)}
      </div>}
      {busy && <div className="quickask-thinking"><i /> Asking {selectedModel?.name || modelId}…</div>}
      {answer && <p className="quickask-answer">{answer}</p>}
      {error && <p className="quickask-error">{error}</p>}
    </div>}
  </section>;
}
