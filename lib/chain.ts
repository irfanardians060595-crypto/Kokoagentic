const RPC = process.env.ROBINHOOD_RPC_URL || 'https://rpc.mainnet.chain.robinhood.com';
const USDG = '0x5fc5360d0400a0fd4f2af552add042d716f1d168';
async function rpc(method:string, params:unknown[]) {
  const res = await fetch(RPC,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({jsonrpc:'2.0',id:1,method,params}),cache:'no-store'});
  const j = await res.json(); if(j.error) throw new Error(j.error.message); return j.result as string;
}
export async function chainStatus() {
  const [block,gas,chain] = await Promise.all([rpc('eth_blockNumber',[]),rpc('eth_gasPrice',[]),rpc('eth_chainId',[])]);
  return {chainId:parseInt(chain,16),block:parseInt(block,16).toLocaleString('en-US'),gasPrice:(Number(BigInt(gas))/1e9).toFixed(3),status:'RPC CONNECTED'};
}
export async function walletBalances(address:string) {
  if(!/^0x[0-9a-fA-F]{40}$/.test(address)) throw new Error('Invalid wallet address.');
  const [eth,usdg] = await Promise.all([rpc('eth_getBalance',[address,'latest']),rpc('eth_call',[{to:USDG,data:'0x70a08231'+address.slice(2).padStart(64,'0')},'latest'])]);
  return {address,eth:(Number(BigInt(eth))/1e18).toFixed(6),usdg:(Number(BigInt(usdg))/1e6).toFixed(4)};
}
