import { mkdir, readFile, readdir, rm, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { inflateRawSync } from 'node:zlib';
const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const WEB_REF='a0571ff896b3e6d0b5626c5846a128a77add854e';
const MCP_REF='b8cfceba331f5484167537dc4bd69d706c3cec43';
const WEB_DEST=path.join(ROOT,'public','koko');
const MCP_DEST=path.join(ROOT,'packages','koko-agentic-mcp');
const MAX_ARCHIVE_BYTES=80*1024*1024;
const log=m=>console.log(`[KOKO AGENTIC] ${m}`);
async function getArchive(owner,repo,ref){
  const url=`https://codeload.github.com/${owner}/${repo}/zip/${ref}`;
  log(`Downloading pinned implementation ${owner}/${repo} @ ${ref.slice(0,7)}…`);
  const response=await fetch(url,{headers:{'User-Agent':'KOKO-AGENTIC-source-sync'},redirect:'follow'});
  if(!response.ok)throw new Error(`GitHub returned HTTP ${response.status} for ${owner}/${repo}.`);
  const bytes=Buffer.from(await response.arrayBuffer());
  if(bytes.length>MAX_ARCHIVE_BYTES)throw new Error(`Archive for ${owner}/${repo} is larger than the safety limit.`);
  if(bytes.length<22||bytes.readUInt32LE(0)!==0x04034b50)throw new Error(`GitHub did not return a valid ZIP for ${owner}/${repo}.`);
  return bytes;
}
export async function extractZip(buffer,destination){
  let eocd=-1;for(let i=buffer.length-22;i>=Math.max(0,buffer.length-65557);i--){if(buffer.readUInt32LE(i)===0x06054b50){eocd=i;break;}}
  if(eocd<0)throw new Error('Invalid ZIP: end-of-central-directory record not found.');
  const entries=buffer.readUInt16LE(eocd+10);let cursor=buffer.readUInt32LE(eocd+16),rootPrefix=null;const pending=[];
  for(let i=0;i<entries;i++){
    if(buffer.readUInt32LE(cursor)!==0x02014b50)throw new Error('Invalid ZIP central directory.');
    const method=buffer.readUInt16LE(cursor+10),compressedSize=buffer.readUInt32LE(cursor+20),uncompressedSize=buffer.readUInt32LE(cursor+24),nameLength=buffer.readUInt16LE(cursor+28),extraLength=buffer.readUInt16LE(cursor+30),commentLength=buffer.readUInt16LE(cursor+32),localOffset=buffer.readUInt32LE(cursor+42);
    const name=buffer.toString('utf8',cursor+46,cursor+46+nameLength).replaceAll('\\','/');cursor+=46+nameLength+extraLength+commentLength;
    if(!rootPrefix)rootPrefix=name.split('/')[0]+'/';const relative=name.startsWith(rootPrefix)?name.slice(rootPrefix.length):name;if(!relative)continue;
    const normalized=path.posix.normalize(relative);if(normalized.startsWith('../')||normalized==='..'||path.posix.isAbsolute(normalized))throw new Error(`Unsafe archive path: ${name}`);
    const target=path.join(destination,...normalized.split('/'));if(name.endsWith('/')){pending.push(mkdir(target,{recursive:true}));continue;}
    if(buffer.readUInt32LE(localOffset)!==0x04034b50)throw new Error(`Invalid local ZIP header for ${name}`);
    const nameLen=buffer.readUInt16LE(localOffset+26),extraLen=buffer.readUInt16LE(localOffset+28),start=localOffset+30+nameLen+extraLen,part=buffer.subarray(start,start+compressedSize);
    const content=method===0?part:method===8?inflateRawSync(part):null;if(!content)throw new Error(`Unsupported compression method ${method}`);if(content.length!==uncompressedSize)throw new Error(`ZIP size mismatch for ${name}`);
    pending.push((async()=>{await mkdir(path.dirname(target),{recursive:true});await writeFile(target,content);})());
  }
  await Promise.all(pending);
}
async function walk(dir){const out=[];for(const e of await readdir(dir,{withFileTypes:true})){const f=path.join(dir,e.name);if(e.isDirectory())out.push(...await walk(f));else if(e.isFile())out.push(f);}return out;}
function replaceAll(s,a,b){return s.split(a).join(b);}
function replaceCaseWord(s,a,b){return s.replace(new RegExp(`\\b${a}\\b`,'gi'),b);}
function neutralLedger(){return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>KOKO AGENTIC · Ledger</title><link rel="icon" href="/koko-favicon.png"><link rel="stylesheet" href="/koko-brand.css"><style>body{margin:0;background:#11151D;color:#E5E8ED;font:16px Inter,system-ui,sans-serif}.wrap{max-width:900px;margin:10vh auto;padding:32px}.card{background:#252E3A;border:1px solid #465260;border-radius:18px;padding:28px}h1{font-size:42px}p{color:#AEB7C4;line-height:1.7}a{color:#4D8FEA}</style></head><body><main class="wrap"><div class="card"><h1>KOKO Ledger</h1><p>This module is not configured yet. The earlier ledger depended on a third-party token and treasury. KOKO will only display burn verification after its own token contract, fee source, treasury wallet and burn rule have been configured and verified.</p><a href="/">← Back to KOKO AGENTIC</a></div></main></body></html>`;}
function addParticleGridAssets(html){
  if(!html.includes('/koko-particle-grid.css'))html=html.replace(/<\/head>/i,'<link rel="stylesheet" href="/koko-particle-grid.css"></head>');
  if(!html.includes('/koko-particle-grid.js'))html=html.replace(/<\/body>/i,'<script defer src="/koko-particle-grid.js"></script></body>');
  return html;
}

function patchBoardCA(html){
  // Idempotently replace the upstream token slot with the shared KOKO config loader.
  if(html.includes('KOKO token CA is sourced only from /koko-config.json'))return html;
  const marker='// hero: a real fingerprint, right on the first screen';
  const start=html.indexOf(marker),end=html.indexOf('// ---------- live lines on the tiles',start);
  if(start<0||end<0)throw new Error('Could not locate the original CA slot in the synced Board.');
  const caBlock=String.raw`// KOKO token CA is sourced only from /koko-config.json (generated from config/koko.config.json).
(async()=>{
  const el=$("ca");if(!el)return;
  const defaults={tokenContractAddress:null,launchpadUrl:"https://ponsfamily.com/launchpad/",tokenExplorerBaseUrl:"https://robinhoodchain.blockscout.com/token/",xProfileUrl:"https://x.com/Kokoagentic"};
  let cfg=defaults;try{const response=await fetch("/koko-config.json",{cache:"no-store"});if(response.ok)cfg={...defaults,...await response.json()};}catch{}
  const raw=typeof cfg.tokenContractAddress==="string"?cfg.tokenContractAddress.trim():"";
  const address=/^0x[0-9a-fA-F]{40}$/.test(raw)?raw:"";
  const safeUrl=(value,fallback)=>{try{const u=new URL(value,fallback);return /^https?:$/.test(u.protocol)?u.href:fallback;}catch{return fallback;}};
  const pons=safeUrl(cfg.launchpadUrl,defaults.launchpadUrl),xurl=safeUrl(cfg.xProfileUrl,defaults.xProfileUrl),explorer=safeUrl(cfg.tokenExplorerBaseUrl,defaults.tokenExplorerBaseUrl);
  const safeAddress=address.replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  el.innerHTML=address?'<b>CA</b><code>'+safeAddress+'</code><button type="button" id="cacp">Copy</button><a href="'+pons+address+'" target="_blank" rel="noopener">Pons ↗</a><a href="'+explorer+address+'" target="_blank" rel="noopener">Explorer ↗</a>':'<b>CA</b><code>NULL</code><span>contract address · not deployed</span><a href="'+pons+'" target="_blank" rel="noopener">Pons ↗</a><a href="'+xurl+'" target="_blank" rel="noopener">follow @Kokoagentic</a>';
  const copy=$("cacp");if(copy)copy.onclick=()=>{navigator.clipboard?.writeText(address);copy.textContent="Copied ✓";};
})();
`;
  return html.slice(0,start)+caBlock+html.slice(end);
}

function patchCommandOrbit(html){
  // Replace only the tree visualization. All original nav, Four Ways In, tool list,
  // category filters, menu builders and page handlers remain after the menu marker.
  if(html.includes('KOKO AGENTIC: Command Orbit renderer'))return html;
  html=html.replace('aria-label="The ATLAS tree: one leaf for every tool"','aria-label="KOKO AGENTIC Command Orbit: connected tool nodes"');
  const marker='// ===== ATLAS v2 home: the tree, four ways in =====';
  const menuMarker='  // tool menu: one row per tool, filtered by the category buttons';
  const start=html.indexOf(marker),end=html.indexOf(menuMarker,start);
  if(start<0||end<0)throw new Error('Could not locate the original Board tree-renderer boundaries.');
  const orbit=String.raw`// ===== KOKO AGENTIC: Command Orbit renderer =====
(() => {
  const svg=document.getElementById("ntree");
  const NS="http://www.w3.org/2000/svg", reduceM=matchMedia("(prefers-reduced-motion: reduce)").matches;
  const tools=B.map((b,i)=>({name:b[1],slug:SL[i],cat:b[2],what:b[4],icon:(typeof I!=="undefined"&&I[b[0]])||""}));
  const cnt=document.getElementById("nhcount");if(cnt)cnt.textContent=tools.length;
  if(svg){
    const CX=310,CY=326;
    const esc=(v)=>String(v??"").replace(/[&<>\"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
    let markup='<defs><radialGradient id="ko-core-glow"><stop offset="0" stop-color="#4D8FEA" stop-opacity=".34"/><stop offset=".58" stop-color="#4D8FEA" stop-opacity=".10"/><stop offset="1" stop-color="#4D8FEA" stop-opacity="0"/></radialGradient><linearGradient id="ko-core-fill" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2B3B50"/><stop offset="1" stop-color="#1A202A"/></linearGradient></defs>';
    markup+='<circle class="ko-ring ko-ring-outer" cx="'+CX+'" cy="'+CY+'" r="252"/><circle class="ko-ring ko-ring-inner" cx="'+CX+'" cy="'+CY+'" r="145"/><circle class="ko-ring ko-ring-dash" cx="'+CX+'" cy="'+CY+'" r="198"/>';
    tools.forEach((tool,i)=>{
      const inner=i<8,slot=inner?i:i-8,total=inner?8:tools.length-8,radius=inner?145:252;
      const angle=-Math.PI/2+(slot*2*Math.PI/total)+(inner?0:Math.PI/total),x=CX+Math.cos(angle)*radius,y=CY+Math.sin(angle)*radius;
      markup+='<path class="ko-link" data-i="'+i+'" d="M'+CX+' '+CY+' L'+x.toFixed(1)+' '+y.toFixed(1)+'" style="--delay:'+((i%7)*.21)+'s"/>';
      markup+='<a class="ko-node" href="/'+esc(tool.slug)+'" data-i="'+i+'" aria-label="Open '+esc(tool.name)+'" style="--delay:'+((i%9)*.055)+'s"><circle class="ko-node-halo" cx="'+x.toFixed(1)+'" cy="'+y.toFixed(1)+'" r="18"/><circle class="ko-node-dot" cx="'+x.toFixed(1)+'" cy="'+y.toFixed(1)+'" r="6.2"/><circle class="ko-node-core" cx="'+x.toFixed(1)+'" cy="'+y.toFixed(1)+'" r="2.1"/><title>'+esc(tool.name)+' — '+esc(tool.what)+'</title></a>';
    });
    markup+='<g class="ko-core"><circle class="ko-core-glow" cx="'+CX+'" cy="'+CY+'" r="108"/><circle class="ko-core-halo" cx="'+CX+'" cy="'+CY+'" r="72"/><circle class="ko-core-disc" cx="'+CX+'" cy="'+CY+'" r="58"/><circle class="ko-core-inner" cx="'+CX+'" cy="'+CY+'" r="46"/><text class="ko-core-kicker" x="'+CX+'" y="'+(CY-10)+'" text-anchor="middle">KOKO</text><text class="ko-core-label" id="ko-core-name" x="'+CX+'" y="'+(CY+9)+'" text-anchor="middle">AGENT CORE</text><text class="ko-core-meta" id="ko-core-meta" x="'+CX+'" y="'+(CY+26)+'" text-anchor="middle">'+tools.length+' TOOLS CONNECTED</text></g>';
    svg.innerHTML=markup;
    const tip=document.getElementById("ntip"),box=svg.parentElement,coreName=document.getElementById("ko-core-name"),coreMeta=document.getElementById("ko-core-meta");
    const show=(anchor)=>{const t=tools[+anchor.dataset.i];if(!t)return;if(coreName)coreName.textContent=t.name.toUpperCase();if(coreMeta)coreMeta.textContent=(String(t.cat||"TOOL").toUpperCase()+" · OPEN MODULE").slice(0,28);if(tip){const a=anchor.getBoundingClientRect(),b=box.getBoundingClientRect();tip.textContent=t.name+" · "+t.what;tip.style.left=(a.left+a.width/2-b.left)+"px";tip.style.top=(a.top-b.top)+"px";tip.style.opacity=1;}};
    const reset=()=>{if(coreName)coreName.textContent="AGENT CORE";if(coreMeta)coreMeta.textContent=tools.length+" TOOLS CONNECTED";if(tip)tip.style.opacity=0;};
    svg.querySelectorAll(".ko-node").forEach((a)=>{a.addEventListener("mouseenter",()=>show(a));a.addEventListener("focus",()=>show(a));a.addEventListener("mouseleave",reset);a.addEventListener("blur",reset);a.addEventListener("click",(e)=>{e.preventDefault();go("/"+tools[+a.dataset.i].slug);});});
    const pulse=()=>{if(reduceM||document.hidden||document.body.classList.contains("on-page"))return;const all=svg.querySelectorAll(".ko-node");if(!all.length)return;const node=all[Math.floor(Math.random()*all.length)];node.classList.add("ko-chain-ping");setTimeout(()=>node.classList.remove("ko-chain-ping"),1200);};
    let last=0;const blk=document.getElementById("nblk");
    async function poll(){if(document.hidden||document.body.classList.contains("on-page")){setTimeout(poll,8000);return;}try{const response=await fetch("https://rpc.mainnet.chain.robinhood.com",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({jsonrpc:"2.0",id:1,method:"eth_blockNumber",params:[]})});if(!response.ok)throw new Error("RPC unavailable");const body=await response.json(),n=parseInt(body.result,16);if(n&&n!==last){if(last)pulse();last=n;if(blk)blk.innerHTML='block <b>#'+n.toLocaleString("en-US")+'</b> · KOKO network pulse';}}catch{if(blk&&!last)blk.textContent="Robinhood Chain · live block feed reconnecting";}setTimeout(poll,document.hidden?8000:4000);}
    poll();
  }
`;
  html=html.slice(0,start)+orbit+html.slice(end);
  const css=`
#ntree .ko-ring{fill:none;stroke:#9BA9BA;stroke-opacity:.22;stroke-width:1.1}
#ntree .ko-ring-outer{stroke-dasharray:2 10;stroke-opacity:.30}
#ntree .ko-ring-inner{stroke-opacity:.19}
#ntree .ko-ring-dash{stroke:#4D8FEA;stroke-opacity:.26;stroke-dasharray:2 12;animation:koRingDash 58s linear infinite;transform-origin:310px 326px}
#ntree .ko-link{fill:none;stroke:#4D8FEA;stroke-opacity:.27;stroke-width:1;stroke-dasharray:3 9;animation:koSignalLine 13s linear infinite;animation-delay:var(--delay,0s)}
#ntree .ko-node{cursor:pointer;opacity:0;animation:koNodeIn .55s cubic-bezier(.2,.8,.2,1) forwards;animation-delay:var(--delay,0s)}
#ntree .ko-node-halo{fill:#4D8FEA;fill-opacity:.07;stroke:#8DB7F2;stroke-opacity:.18;stroke-width:1;transition:fill-opacity .2s,stroke-opacity .2s}
#ntree .ko-node-dot{fill:#557A64;filter:drop-shadow(0 0 4px #557A64);transition:fill .2s,filter .2s}
#ntree .ko-node-core{fill:#E5E8ED;fill-opacity:.78;pointer-events:none}
#ntree .ko-node:hover .ko-node-halo,#ntree .ko-node:focus-visible .ko-node-halo{fill-opacity:.28;stroke-opacity:.95}
#ntree .ko-node:hover .ko-node-dot,#ntree .ko-node:focus-visible .ko-node-dot{fill:#A9C9F3;filter:drop-shadow(0 0 9px #8EBBFF)}
#ntree .ko-chain-ping .ko-node-halo{fill-opacity:.45;stroke-opacity:1;filter:drop-shadow(0 0 10px #4D8FEA)}
#ntree .ko-core-glow{fill:url(#ko-core-glow);animation:koCoreGlow 4.5s ease-in-out infinite;transform-origin:310px 326px}
#ntree .ko-core-halo{fill:none;stroke:#4D8FEA;stroke-opacity:.58;stroke-width:1.1;stroke-dasharray:4 8;animation:koCoreSpin 36s linear infinite;transform-origin:310px 326px}
#ntree .ko-core-disc{fill:url(#ko-core-fill);stroke:#8AB5EA;stroke-opacity:.7;stroke-width:1.4;filter:drop-shadow(0 0 14px #4D8FEA55)}
#ntree .ko-core-inner{fill:none;stroke:#E5E8ED;stroke-opacity:.24;stroke-width:1}
#ntree .ko-core-kicker{fill:#E5E8ED;font:800 17px 'JetBrains Mono',monospace;letter-spacing:.14em}
#ntree .ko-core-label{fill:#9EBCE0;font:700 7.6px 'JetBrains Mono',monospace;letter-spacing:.07em}
#ntree .ko-core-meta{fill:#9BA9BA;font:500 6.8px 'JetBrains Mono',monospace;letter-spacing:.07em}
@keyframes koRingDash{to{stroke-dashoffset:-280}}
@keyframes koSignalLine{to{stroke-dashoffset:-72}}
@keyframes koNodeIn{from{opacity:0}to{opacity:1}}
@keyframes koCoreGlow{50%{opacity:.62;transform:scale(1.08)}}
@keyframes koCoreSpin{to{transform:rotate(360deg)}}
@media(prefers-reduced-motion:reduce){#ntree .ko-ring-dash,#ntree .ko-link,#ntree .ko-node,#ntree .ko-core-glow,#ntree .ko-core-halo{animation:none!important}#ntree .ko-node{opacity:1}}
`;
  if(!html.includes('id="koko-command-orbit-css"'))html=html.replace(/<\/head>/i,'<style id="koko-command-orbit-css">'+css+'</style></head>');
  return html;
}

function patchModelIndexHtml(html){
  // Keep the original Model demo/catalogue/tool runner; share BYOK + model selection with Hero Quick Ask per tab.
  html=html.replace('DEMO.aimodel = (el) => {\n  let key = "";','DEMO.aimodel = (el) => {\n  let key = (() => { try { return sessionStorage.getItem("koko.openrouter.key") || ""; } catch { return ""; } })();');
  html=html.replace('<input id="aik" type="password" placeholder="your OpenRouter key sk-or-… (stays in this tab)" autocomplete="off">','<input id="aik" type="password" value="${esc2(key)}" placeholder="${key ? "key set for this tab ✓" : "your OpenRouter key sk-or-… (stays in this tab)"}" autocomplete="off">');
  html=html.replace('modelWall(ms, free); } catch {','modelWall(ms, free); try { const savedModel = sessionStorage.getItem("koko.openrouter.model"); if (savedModel && ms.some((m) => m.id === savedModel)) { $("aim").value = savedModel; $("mwr").querySelectorAll(".mw-c").forEach((card) => card.classList.toggle("sel", card.dataset.id === savedModel)); } } catch {} $("aim").addEventListener("change", () => { try { sessionStorage.setItem("koko.openrouter.model", $("aim").value); } catch {} $("mwr").querySelectorAll(".mw-c").forEach((card) => card.classList.toggle("sel", card.dataset.id === $("aim").value)); }); } catch {');
  html=html.replace('const chat = $("aic"), add = (h, cls) => { chat.insertAdjacentHTML("beforeend", `<div class="ai-m ${cls}">${h}</div>`); chat.scrollTop = chat.scrollHeight; };','const chat = $("aic"), add = (h, cls) => { chat.insertAdjacentHTML("beforeend", `<div class="ai-m ${cls}">${h}</div>`); chat.scrollTop = chat.scrollHeight; }; $("aik").addEventListener("input", () => { key = $("aik").value.trim(); try { if (key) sessionStorage.setItem("koko.openrouter.key", key); else sessionStorage.removeItem("koko.openrouter.key"); } catch {} });');
  html=html.replace('key = $("aik").value.trim() || key; $("aik").value = "";','key = $("aik").value.trim() || (() => { try { return sessionStorage.getItem("koko.openrouter.key") || ""; } catch { return ""; } })() || key; try { if (key) sessionStorage.setItem("koko.openrouter.key", key); } catch {} $("aik").value = "";');
  html=html.replace('$("aim").value = id;\n        $("mwr").querySelectorAll(".mw-c")','$("aim").value = id; try { sessionStorage.setItem("koko.openrouter.model", id); } catch {}\n        $("mwr").querySelectorAll(".mw-c")');
  html=html.replaceAll('six ATLAS tools','six KOKO tools').replaceAll('ATLAS adds nothing.','KOKO adds nothing.').replaceAll('ATLAS Model','KOKO AGENTIC Model');
  return html;
}
function patchAgentHtml(html){
  // Share the Hero Quick Ask BYOK key and model with the original Agent console for this tab only.
  html=html.replace('let me=null,key="",plan=null,sim=null,history=[],busy=false;', 'let me=null,key=sessionStorage.getItem("koko.openrouter.key")||"",plan=null,sim=null,history=[],busy=false;$("key").addEventListener("input",()=>{const value=$("key").value.trim();try{if(value)sessionStorage.setItem("koko.openrouter.key",value);else sessionStorage.removeItem("koko.openrouter.key")}catch{}});if(key)$("key").placeholder="key set for this tab ✓";');
  html=html.replace('key=$("key").value.trim()||key;$("key").value="";if(key)$("key").placeholder="key set for this tab ✓";', 'key=$("key").value.trim()||sessionStorage.getItem("koko.openrouter.key")||key;if(key)sessionStorage.setItem("koko.openrouter.key",key);$("key").value="";if(key)$("key").placeholder="key set for this tab ✓";');
  html=html.replace('const p=pref.find(x=>ms.some(m=>m.id===x));if(p)$("model").value=p}catch', 'const p=pref.find(x=>ms.some(m=>m.id===x));if(p)$("model").value=p;try{const saved=sessionStorage.getItem("koko.openrouter.model");if(saved&&ms.some(m=>m.id===saved))$("model").value=saved}catch{};$("model").addEventListener("change",()=>{try{sessionStorage.setItem("koko.openrouter.model",$("model").value)}catch{}})}catch');
  // Replace only user-facing copy and remove the third-party treasury recipe.
  html=html.replaceAll("Do this hour's ATLAS burn",'Create a token burn plan');
  html=html.replaceAll('Swap 0.001 ETH to ATLAS and burn what I get','Swap 0.001 ETH to USDG');
  html=html.replaceAll("Recipe: this hour's ATLAS burn",'Build a token burn plan');
  html=html.replace(/<button[^>]*id="recipe"[\s\S]*?<\/button>/i,'');
  html=html.replace(/<option value="burn">ATLAS burn is due[^<]*<\/option>/i,'');
  html=html.replace(/<div class="row" id="oburn"[\s\S]*?<\/div>/i,'');
  html=html.replace('id="owatch" style="margin-top:8px;display:none"','id="owatch" style="margin-top:8px"');
  html=html.replaceAll('atlas.agent.log','koko.agent.log').replaceAll('atlas.agent.orders','koko.agent.orders');
  // Ignore any old saved treasury-burn standing orders left by a previous local version.
  html=html.replace('function drawOrders(){const o=store.get(ORDK,[]);','function drawOrders(){const o=store.get(ORDK,[]).filter(x=>x.type==="watch");');
  html=html.replace('async function tick(){const o=store.get(ORDK,[]);','async function tick(){const o=store.get(ORDK,[]).filter(x=>x.type==="watch");');
  // Generic user-selected token burn remains available through plan_burn, but no automatic treasury recipe.
  html=html.replace(/\$\("recipe"\)\.onclick=async\(\)=>\{[\s\S]*?\};/,'');
  html=html.replace(/document\.querySelectorAll\("#chips button"\)\.forEach\(b=>b\.onclick=\(\)=>\{[\s\S]*?\}\);/,'document.querySelectorAll("#chips button").forEach(b=>b.onclick=()=>ask(b.textContent));');
  html=html.replaceAll('ATLAS Agent','KOKO AGENTIC');
  html=html.replaceAll('ATLAS team wallet','KOKO wallet');
  return html;
}
function patchMcp(source){
  source=source.replace(/process\.env\.ATLAS_RPC/g,'process.env.KOKO_RPC');
  source=source.replace(/name: "atlas"/g,'name: "koko-agentic"');
  source=source.replace(/ATLAS reads Robinhood Chain/g,'KOKO AGENTIC reads Robinhood Chain');
  source=source.replace(/ATLAS MCP/g,'KOKO AGENTIC MCP');
  source=source.replace(/\b(latest_block|wallet_balance|token_info|token_price|contract_verified|stock_drift)\b/g,'koko_$1');
  return source;
}
function patchAgentBundle(source){
  source=source.replaceAll('You are ATLAS Agent','You are KOKO AGENTIC');
  source=source.replaceAll('ATLAS Agent','KOKO AGENTIC');
  source=source.replaceAll('For the ATLAS hourly burn rule, call plan_atlas_burn; it claims, buys exactly the owed share and burns it.','Do not use any platform treasury burn rule. A burn requires an explicit user-selected token contract, amount and destination.');
  source=source.replaceAll('Tokens: ETH, ATLAS, USDG or a 0x address.','Assets: ETH, USDG or an explicit 0x token contract address.');
  source=source.replaceAll('ATLAS team wallet','legacy external wallet');
  source=source.replaceAll('"x-client-id":"atlas"','"x-client-id":"koko-agentic"');
  source=source.replaceAll('"x-title":"ATLAS Model"','"x-title":"KOKO AGENTIC Model"');
  source=source.replace('if(/^atlas$/i.test(t))return c.atlas;','');
  source=source.replace('case"read_wallet":{let o=U(t.address)?u(t.address):r,[a,s,i,p]=await Promise.all([S(c.native,o),S(c.usdg,o),S(c.atlas,o),m("eth_call",[{to:c.escrow,data:b("balanceOf(address)")+w(o)},"latest"])]);return{address:o,ETH:await g(c.native,a),USDG:await g(c.usdg,s),ATLAS:await g(c.atlas,i),claimable_pons_fees:await g(c.native,BigInt(p))}}','case"read_wallet":{let o=U(t.address)?u(t.address):r,[a,s,p]=await Promise.all([S(c.native,o),S(c.usdg,o),m("eth_call",[{to:c.escrow,data:b("balanceOf(address)")+w(o)},"latest"])]);return{address:o,ETH:await g(c.native,a),USDG:await g(c.usdg,s),claimable_pons_fees:await g(c.native,BigInt(p))}}');
  source=source.replace(/,\{name:"atlas_burn_status",description:"[^"]*",parameters:\{type:"object",properties:\{\}\}\}/,'');
  source=source.replace(/,\{name:"plan_atlas_burn",description:"[^"]*",parameters:\{type:"object",properties:\{slippage_percent:\{type:"number"\}\}\}\}/,'');
  // Remove the treasury-only helpers and switch branches, not the generic user-directed plan_burn tool.
  const cut=(text,begin,end)=>{const a=text.indexOf(begin);if(a<0)return text;const b=text.indexOf(end,a);return b<0?text:text.slice(0,a)+text.slice(b);};
  source=source.replace('burnPlan:()=>ot,burnStatus:()=>P,','');
  source=source.replace('atlas:"0x95dd0f4943ab2c9304004f87efcfab325c360da3",','');
  source=source.replace('team:"0x5834e044c11aaecca82ebbdfe9e64a45d526ce20",','');
  source=source.replace('atlasFrom:125606452,burnShare:25,','');
  source=cut(source,'async function P(e=c.team){','async function H(');
  source=cut(source,'async function ot(e=c.team,','async function zt(');
  source=cut(source,'case"disabled_legacy_burn_status":{','case"quote_swap":{');
  source=cut(source,'case"disabled_legacy_treasury_burn":{','case"clear_plan":');
  source=source.replaceAll('atlas_burn_status','disabled_legacy_burn_status').replaceAll('plan_atlas_burn','disabled_legacy_treasury_burn');
  source=source.replace('Connected wallet: ${l.plan.from}. ATLAS team wallet: ${c.team}.','Connected wallet: ${l.plan.from}.');
  return source;
}
function patchCoreSource(source){
  source=source.replace(/^\s*atlas:\s*"0x95dd0f4943ab2c9304004f87efcfab325c360da3",?\s*$/m,'');
  source=source.replace(/^\s*team:\s*"0x5834e044c11aaecca82ebbdfe9e64a45d526ce20",?[^\n]*$/m,'');
  source=source.replace(/^\s*atlasFrom:\s*125606452,?\s*$/m,'');
  source=source.replace(/^\s*burnShare:\s*25,?[^\n]*$/m,'');
  source=source.replace(/\s*if \(\/\^atlas\$\/i\.test\(s\)\) return CFG\.atlas;\n/,'\n');
  source=source.replace(/\/\/ ---------- the ATLAS burn rule ----------[\s\S]*?\/\/ ---------- KyberSwap/,'// ---------- KyberSwap');
  source=source.replace(/\/\/ ---------- recipes ----------[\s\S]*?\/\/ ---------- execution/,'// ---------- execution');
  source=source.replace('unknown token \"${s}\": use ETH, ATLAS, USDG or a 0x address','unknown token \"${s}\": use ETH, USDG or a 0x contract address');
  source=source.replaceAll('\"x-client-id\": \"atlas\"','\"x-client-id\": \"koko-agentic\"');
  source=source.replaceAll('ATLAS','KOKO');
  return source;
}
function patchAgentSource(source){
  source=source.replaceAll('You are ATLAS Agent','You are KOKO AGENTIC');
  source=source.replaceAll('ATLAS Agent','KOKO AGENTIC');
  source=source.replaceAll('ATLAS hourly burn','treasury-specific burn');
  source=source.replaceAll('ATLAS team wallet','external treasury wallet');
  source=source.replaceAll('atlas_burn_status','disabled_legacy_burn_status');
  source=source.replaceAll('plan_atlas_burn','disabled_legacy_treasury_burn');
  source=source.replace('Tokens: ETH, ATLAS, USDG or a 0x address.','Assets: ETH, USDG or an explicit 0x token contract address.');
  source=source.replace('For the treasury-specific burn rule, call disabled_legacy_treasury_burn; it claims, buys exactly the owed share and burns it.','Do not use any platform treasury burn rule.');
  // The generic agent can read ETH/USDG and claimable fees; it does not report another project's token as KOKO.
  source=source.replace(/case "read_wallet": \{[\s\S]*?\n    \}\n    case "read_token":/,`case "read_wallet": {
      const who = A.isAddr(args.address) ? A.lc(args.address) : me;
      const [eth, usdg, fees] = await Promise.all([A.balanceOf(A.CFG.native, who), A.balanceOf(A.CFG.usdg, who), A.rpc("eth_call", [{ to: A.CFG.escrow, data: A.sel("balanceOf(address)") + A.pad32(who) }, "latest"])]);
      return { address: who, ETH: await money(A.CFG.native, eth), USDG: await money(A.CFG.usdg, usdg), claimable_pons_fees: await money(A.CFG.native, BigInt(fees)) };
    }
    case "read_token":`);
  source=source.replace(/\{ name: "disabled_legacy_burn_status", description: "[^"]*", parameters: \{ type: "object", properties: \{\} \} \},?\s*/,'');
  source=source.replace(/\{ name: "disabled_legacy_treasury_burn", description: "[^"]*", parameters: \{ type: "object", properties: \{ slippage_percent: \{ type: "number" \} \} \} \},?\s*/,'');
  source=source.replace(/case "disabled_legacy_burn_status": \{[\s\S]*?\n    \}\n    case "quote_swap":/,'case "quote_swap":');
  source=source.replace(/case "disabled_legacy_treasury_burn": \{[\s\S]*?\n    \}\n    case "clear_plan":/,'case "clear_plan":');
  source=source.replace(/Connected wallet: \$\{state\.plan\.from\}\. ATLAS team wallet: \$\{A\.CFG\.team\}\./,'Connected wallet: ${state.plan.from}.');
  return source;
}
async function applyKokoBranding(){
  const files=await walk(WEB_DEST);
  for(const file of files){
    const ext=path.extname(file).toLowerCase();
    if(ext==='.html'){
      let html=await readFile(file,'utf8');
      // Detach public pages from the old project's product domains and social handles.
      html=html.replaceAll('https://atlasboard.dev','').replaceAll('http://atlasboard.dev','');
      html=html.replaceAll('https://github.com/atlasboard/atlasboard.github.io','/docs').replaceAll('https://github.com/atlasboard/atlas-mcp','/mcp').replaceAll('https://github.com/atlasboard','/docs');
      html=html.replace(/https?:\/\/(?:www\.)?(?:x\.com|twitter\.com)\/atlasboard_\/?/gi,'https://x.com/Kokoagentic');
      html=html.replaceAll('@atlasboard_','@Kokoagentic').replaceAll('ATLAS on X','KOKO AGENTIC on X').replaceAll('atlasboard_ on X','@Kokoagentic on X');
      html=html.replaceAll('npx -y github:atlasboard/atlas-mcp','npm run mcp:koko').replaceAll('claude mcp add atlas -- npx -y github:atlasboard/atlas-mcp','npm run mcp:koko');
      html=html.replaceAll('github.com/atlasboard','KOKO AGENTIC').replaceAll('@atlasboard_','KOKO AGENTIC').replaceAll('atlasboard.dev','KOKO AGENTIC');
      html=html.replace(/\"x-client-id\"\s*:\s*\"atlas\"/g,'\"x-client-id\":\"koko-agentic\"').replace(/\"x-title\"\s*:\s*\"ATLAS Model\"/g,'\"x-title\":\"KOKO AGENTIC Model\"');
      html=html.replaceAll('git clone https://github.com/atlasboard/atlasboard.github.io','git clone <your KOKO-AGENTIC repository URL>');
      if(file.endsWith(path.join('agent','index.html')))html=patchAgentHtml(html);
      // Avoid publishing a third-party token's burn ledger under KOKO branding.
      if(file===path.join(WEB_DEST,'ledger.html')){await writeFile(file,addParticleGridAssets(neutralLedger()));continue;}
      if(file===path.join(WEB_DEST,'roots','index.html')){
        html=html.replace('<main class="wrap">','<main class="wrap"><div class="note">KOKO AGENTIC is the interface brand. This module may call previously deployed public contracts; KOKO does not claim ownership of those contracts.</div>');
      }
      if(file===path.join(WEB_DEST,'roots','shade','index.html')){await writeFile(file,addParticleGridAssets(neutralLedger().replace('KOKO Ledger','KOKO Shade').replace('This module is not configured yet. The earlier ledger depended on a third-party token and treasury. KOKO will only display burn verification after its own token contract, fee source, treasury wallet and burn rule have been configured and verified.','Zero-knowledge holder proofs need a token contract and membership circuit configured for KOKO. The source circuit in this upstream module was built for a different token, so this page stays inactive rather than presenting that token as KOKO.')));continue;}
      // Token supply page is disabled until a KOKO token contract actually exists.
      if(file===path.join(WEB_DEST,'index.html')){
        // The shared square-particle matrix replaces the old 6,000-particle portal loop.
        html=html.replace(/\bportalBG\(\);/g,'/* KOKO square-particle matrix is the shared background renderer. */');
        html=patchBoardCA(html);
        html=html.replaceAll('atlasboard_','#');
        html=patchModelIndexHtml(html);
        html=patchCommandOrbit(html);
        html=html.replace(/supply: \(\) => `([\s\S]*?)`,\s*status:/,'supply: () => `<div class="info"><div class="pg-k">SUPPLY</div><h2>KOKO token supply</h2><p class="lead">No KOKO token contract has been configured. This panel will become active after an official KOKO token contract and supply rules are published.</p></div>`, status:');
        html=html.replace(/if \(s === "supply"\) supplyLoad\(\);/g,'/* KOKO supply remains inactive until a verified KOKO token is configured. */');
        html=html.replace(/const cfg = `[^`]*`;/,'const cfg = `{"mcpServers":{"koko-agentic":{"command":"node","args":["/absolute/path/to/KOKO-AGENTIC/packages/koko-agentic-mcp/index.mjs"]}}}`;');
        html=html.replaceAll("claude mcp add atlas -- npx -y github:atlasboard/atlas-mcp", "npm run mcp:koko");
        html=html.replace(/ATLAS MCP · 6 READ-ONLY TOOLS/g,'KOKO AGENTIC MCP · 6 READ-ONLY TOOLS');
        html=html.replaceAll("github:atlasboard/atlas-mcp", "local KOKO AGENTIC MCP package");
        html=html.replaceAll('claude mcp add atlas -- npx -y github:atlasboard/atlas-mcp','npm run mcp:koko');
      }
      if(file===path.join(WEB_DEST,'canopy.html')){
        html=html.replace('["ATLAS"].forEach(s=>{const t=trees.find(x=>x.s===s);if(t)t.label=true});','');
      }
      if(file===path.join(WEB_DEST,'docs.html')){
        html=html.replace('ATLAS is always included.','No external token is force-included by KOKO.');
        html=html.replace('ATLAS is always kept.','No external token is force-included by KOKO.');
        html=html.replace(/<section id="burn">[\s\S]*?<\/section>/,'<section id="burn"><h2>Token burn workflows</h2><p>Generic user-directed token burns are available in the KOKO Agent. The former automated team-wallet fee/burn policy is not part of KOKO. Any KOKO treasury or token-specific burn rule requires its own verified configuration.</p></section>');
        html=html.replace(/<section id="contracts">[\s\S]*?<\/section>/,'<section id="contracts"><h2>Protocol contracts</h2><p>KOKO reads public Robinhood Chain contracts and third-party protocol infrastructure. No KOKO token contract or treasury wallet is configured in this release. Always verify a contract address and token ticker from its on-chain source before transacting.</p></section>');
      }
      // Rebrand page titles/meta but do not rewrite source scripts or on-chain data.
      html=html.replace(/<title>([\s\S]*?)<\/title>/i,(_m,t)=>`<title>${replaceCaseWord(t,'ATLAS','KOKO AGENTIC')}</title>`);
      if(!html.includes('/koko-brand.css'))html=html.replace(/<\/head>/i,'<link rel="icon" type="image/png" href="/koko-favicon.png"><link rel="stylesheet" href="/koko-brand.css"><script defer src="/koko-brand.js"></script></head>');
      html=html.replace(/--bg:#0a110d/g,'--bg:#11151D').replace(/--card:#101912/g,'--card:#252E3A').replace(/--card2:#152018/g,'--card2:#1B2430').replace(/--ink:#f3efe4/g,'--ink:#E5E8ED').replace(/--mute:#a3ab9f/g,'--mute:#AEB7C4').replace(/--dim:#6f786c/g,'--dim:#7D8999').replace(/--line:#1f2a22/g,'--line:#3A4553').replace(/--bd:#2b382e/g,'--bd:#465260').replace(/--hi:#a9c98f/g,'--hi:#4D8FEA');
      for (const [oldColor,newColor] of Object.entries({'#0a110d':'#11151D','#101912':'#252E3A','#152018':'#1B2430','#f3efe4':'#E5E8ED','#a3ab9f':'#AEB7C4','#6f786c':'#7D8999','#1f2a22':'#3A4553','#2b382e':'#465260','#a9c98f':'#4D8FEA','#77bb90':'#557A64','#121416':'#11151D','#07090b':'#11151D','#0a0c0e':'#11151D'})) html=html.replaceAll(oldColor,newColor);
      html=html.replaceAll('rgba(119,187,144','rgba(85,122,100').replaceAll('rgba(169,201,143','rgba(77,143,234');
      // Every retained browser-tool page gets the same low-cost square-particle grid background layer.
      // The original tool markup, routes, controls and action handlers remain untouched.
      html=addParticleGridAssets(html);
      // Static and dynamically inserted user-facing text is rebranded by koko-brand.js; keep scripts/data untouched.
      // Keep external ticker/contract data as chain truth; supply/burn-specific surfaces were neutralized above.
      await writeFile(file,html);
    }
  }
  const agentBundle=path.join(WEB_DEST,'agent','agent.min.js');
  let bundle=await readFile(agentBundle,'utf8');bundle=patchAgentBundle(bundle);await writeFile(agentBundle,bundle);
  const agentSource=path.join(WEB_DEST,'agent','source','src','agent.js');
  let agentSrc=await readFile(agentSource,'utf8');
  agentSrc=agentSrc.replaceAll('You are ATLAS Agent','You are KOKO AGENTIC');
  agentSrc=agentSrc.replaceAll('atlas_burn_status','disabled_legacy_burn_status').replaceAll('plan_atlas_burn','disabled_legacy_treasury_burn');
  agentSrc=agentSrc.replaceAll('ATLAS Agent','KOKO AGENTIC');
  agentSrc=agentSrc.replaceAll('ETH, USDG and ATLAS balances of an address','ETH and USDG balances of an address');
  agentSrc=agentSrc.replace('For the ATLAS hourly burn rule, call disabled_legacy_treasury_burn; it claims, buys exactly the owed share and burns it.','Do not use a platform treasury burn rule.');
  agentSrc=patchAgentSource(agentSrc);
  await writeFile(agentSource,agentSrc);
  const coreSource=path.join(WEB_DEST,'agent','source','src','core.js');
  let coreSrc=await readFile(coreSource,'utf8');coreSrc=patchCoreSource(coreSrc);await writeFile(coreSource,coreSrc);
  const canopyTool=path.join(WEB_DEST,'tools','canopy-index.mjs');
  let canopySource=await readFile(canopyTool,'utf8');
  canopySource=canopySource.replace('const ALWAYS = [\"0x95dd0f4943ab2c9304004f87efcfab325c360da3\"]; // ATLAS','const ALWAYS = []; // KOKO does not force-include an external token');
  canopySource=canopySource.replace('ATLAS is always kept.','no external token is force-included');
  await writeFile(canopyTool,canopySource);
  const canopyDataPath=path.join(WEB_DEST,'canopy-index.json');
  try {
    const canopyData=JSON.parse(await readFile(canopyDataPath,'utf8'));
    if(Array.isArray(canopyData.tokens)) canopyData.tokens=canopyData.tokens.filter(t=>String(t.c||'').toLowerCase()!=='0x95dd0f4943ab2c9304004f87efcfab325c360da3');
    await writeFile(canopyDataPath,JSON.stringify(canopyData));
  } catch {}
  await writeFile(path.join(WEB_DEST,'ledger.json'),JSON.stringify({product:'KOKO AGENTIC',status:'not_configured',message:'No KOKO treasury/burn ledger is published until a verified KOKO token and fee rule exist.'}));
  const mcpIndex=path.join(MCP_DEST,'index.mjs');
  let mcp=await readFile(mcpIndex,'utf8');mcp=patchMcp(mcp);await writeFile(mcpIndex,mcp);
  const mcpPkg=path.join(MCP_DEST,'package.json');
  const pkg=JSON.parse(await readFile(mcpPkg,'utf8'));pkg.name='koko-agentic-mcp';pkg.bin={'koko-agentic-mcp':'index.mjs'};pkg.description='KOKO AGENTIC read-only tools for Robinhood Chain mainnet.';pkg.homepage='';pkg.version='0.3.0';pkg.license='MIT';await writeFile(mcpPkg,JSON.stringify(pkg,null,2)+'\n');
  await writeFile(path.join(MCP_DEST,'README.md'),'# KOKO AGENTIC MCP\\n\\nSix read-only tools for Robinhood Chain mainnet (chain 4663): `koko_latest_block`, `koko_wallet_balance`, `koko_token_info`, `koko_token_price`, `koko_contract_verified`, `koko_stock_drift`. Uses stdio. No wallet, key or signing. Start locally with `npm run mcp:koko`.\n');
  log(`Applied KOKO branding to ${files.filter(f=>f.endsWith('.html')).length} HTML pages and KOKO MCP identity.`);
}

async function writeKokoPublicConfig(){
  const source=path.join(ROOT,'config','koko.config.json');
  const target=path.join(ROOT,'public','koko-config.json');
  const data=JSON.parse(await readFile(source,'utf8'));
  const address=data.tokenContractAddress;
  if(address!==null && (typeof address!=='string' || !/^0x[0-9a-fA-F]{40}$/.test(address)))throw new Error('config/koko.config.json tokenContractAddress must be null or a valid 0x address.');
  await writeFile(target,JSON.stringify(data,null,2)+'\n');
  log('Published shared KOKO configuration to public/koko-config.json.');
}

async function writeWorkflow(){const d=path.join(ROOT,'.github','workflows');await mkdir(d,{recursive:true});await writeFile(path.join(d,'koko-live-data.yml'),`name: KOKO AGENTIC live data\\non:\\n  schedule:\\n    - cron: "17 * * * *"\\n  workflow_dispatch:\\npermissions:\\n  contents: write\\njobs:\\n  canopy:\\n    runs-on: ubuntu-latest\\n    steps:\\n      - uses: actions/checkout@v4\\n      - uses: actions/setup-node@v4\\n        with:\\n          node-version: 22\\n      - run: node public/koko/tools/canopy-index.mjs public/koko/canopy-index.json\\n      - run: |\\n          git config user.name "koko-agentic-bot"\\n          git config user.email "41898282+github-actions[bot]@users.noreply.github.com"\\n          git add public/koko/canopy-index.json\\n          if git diff --cached --quiet; then echo "no data change"; exit 0; fi\\n          git commit -m "koko: refresh Canopy data"\\n          git push\\n`);}
async function main(){
 const webReady=await stat(path.join(WEB_DEST,'index.html')).then(()=>true).catch(()=>false);
 const mcpReady=await stat(path.join(MCP_DEST,'index.mjs')).then(()=>true).catch(()=>false);
 if(!webReady){const a=await getArchive('atlasboard','atlasboard.github.io',WEB_REF);await rm(WEB_DEST,{recursive:true,force:true});await mkdir(WEB_DEST,{recursive:true});await extractZip(a,WEB_DEST);if(!await stat(path.join(WEB_DEST,'index.html')).then(()=>true).catch(()=>false))throw new Error('The synchronized browser tool source is missing index.html.');}
 if(!mcpReady){const a=await getArchive('atlasboard','atlas-mcp',MCP_REF);await rm(MCP_DEST,{recursive:true,force:true});await mkdir(MCP_DEST,{recursive:true});await extractZip(a,MCP_DEST);if(!await stat(path.join(MCP_DEST,'index.mjs')).then(()=>true).catch(()=>false))throw new Error('The synchronized MCP source is missing index.mjs.');}
 await applyKokoBranding();await writeKokoPublicConfig();await writeWorkflow();
 await writeFile(path.join(WEB_DEST,'KOKO-SOURCE-NOTES.txt'),`KOKO AGENTIC product brand. Browser tools source pinned at ${WEB_REF}. Read-only MCP source pinned at ${MCP_REF}. This application uses original MIT-licensed source with preserved copyright and license notices.\\n`);
 log('Source sync and KOKO transformation completed.');
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url))main().catch(e=>{console.error('\n[KOKO SYNC ERROR]',e?.message||e);console.error('Check internet access and rerun npm run koko:sync.');process.exitCode=1;});
