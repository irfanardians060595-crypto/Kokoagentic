import { NextResponse } from 'next/server';
import { chainStatus, walletBalances } from '@/lib/chain';
export const dynamic = 'force-dynamic';
export async function POST(req:Request) {
  try {
    const {message}=await req.json();
    if(typeof message!=='string'||!message.trim()) return NextResponse.json({error:'Message is required.'},{status:400});
    const key=process.env.OPENROUTER_API_KEY;
    if(!key) return NextResponse.json({reply:'Agent API is connected, but OPENROUTER_API_KEY is not configured. Add it to .env.local on the server to enable LLM responses. The live chain API remains available.'});
    const status=await chainStatus().catch(()=>null);
    const system=`You are KOKO AGENTIC, an agentic Web3 assistant focused on Robinhood Chain mainnet (chain ID 4663). Be concise and transparent. Never claim to have executed transactions. All tools in this foundation are read-only. Current chain status: ${JSON.stringify(status)}. If asked for wallet-specific information, request a public wallet address; do not request private keys or seed phrases.`;
    const r=await fetch('https://openrouter.ai/api/v1/chat/completions',{method:'POST',headers:{Authorization:`Bearer ${key}`,'Content-Type':'application/json','HTTP-Referer':process.env.NEXT_PUBLIC_SITE_URL||'http://localhost:3000','X-Title':'KOKO AGENTIC'},body:JSON.stringify({model:process.env.OPENROUTER_MODEL||'anthropic/claude-3.5-sonnet',messages:[{role:'system',content:system},{role:'user',content:message}],temperature:0.3}),cache:'no-store'});
    const data=await r.json(); if(!r.ok) return NextResponse.json({error:data?.error?.message||'OpenRouter request failed.'},{status:502});
    return NextResponse.json({reply:data?.choices?.[0]?.message?.content||'No response from model.'});
  } catch(e) { return NextResponse.json({error:e instanceof Error?e.message:'Agent request failed.'},{status:500}); }
}
