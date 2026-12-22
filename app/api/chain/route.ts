import { NextResponse } from 'next/server';
import { chainStatus, walletBalances } from '@/lib/chain';
export const dynamic = 'force-dynamic';
export async function GET() {
  try { return NextResponse.json(await chainStatus()); }
  catch(e) { return NextResponse.json({status:'RPC UNAVAILABLE',error:e instanceof Error?e.message:'RPC error'},{status:502}); }
}
export async function POST(req:Request) {
  try { const {address}=await req.json(); return NextResponse.json(await walletBalances(String(address||''))); }
  catch(e) { return NextResponse.json({error:e instanceof Error?e.message:'Lookup failed'},{status:400}); }
}
