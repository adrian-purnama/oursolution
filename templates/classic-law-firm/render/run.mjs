// node run.mjs out.png "v=hero&w=900&h=675&n=60" ...pairs
import {spawn} from "node:child_process";import {mkdtempSync,writeFileSync} from "node:fs";import {tmpdir} from "node:os";import {join,resolve} from "node:path";import {pathToFileURL} from "node:url";
const b=spawn("C:/Program Files/Google/Chrome/Application/chrome.exe",["--headless=new","--remote-debugging-port=0","--no-first-run","--use-angle="+(process.env.ANGLE??"vulkan"),"--enable-gpu","--ignore-gpu-blocklist","--force_high_performance_gpu","--allow-file-access-from-files","--disable-gpu-watchdog","--user-data-dir="+mkdtempSync(join(tmpdir(),"r-")),"about:blank"]);
const a=await new Promise(k=>{let t="";b.stderr.on("data",d=>{t+=d;const m=t.match(/ws:\/\/\S+/);m&&k(m[0])})});
const w=new WebSocket(a);await new Promise(k=>w.onopen=k);let n=0;const W=new Map();w.onmessage=e=>{const m=JSON.parse(e.data);W.get(m.id)?.(m);if(m.method==="Runtime.exceptionThrown")console.log("ERR",m.params.exceptionDetails.exception?.description?.slice(0,600));if(m.method==="Runtime.consoleAPICalled"&&m.params.type!=="warning")console.log(m.params.type,m.params.args.map(x=>x.value??x.description).join(" ").slice(0,500))};
const s=(method,params={},sessionId)=>new Promise(k=>{W.set(++n,k);w.send(JSON.stringify({id:n,method,params,sessionId}))});
const A=process.argv.slice(2);const LIMIT=+(process.env.LIMIT??600)*1000;
for(let i=0;i<A.length;i+=2){const t0=Date.now();const {result:{targetId}}=await s("Target.createTarget",{url:"about:blank"});const {result:{sessionId}}=await s("Target.attachToTarget",{targetId,flatten:true});
 await s("Runtime.enable",{},sessionId);await s("Page.enable",{},sessionId);await s("Page.navigate",{url:pathToFileURL(resolve(import.meta.dirname,"bundle.html")).href+"?"+A[i+1]},sessionId);
 const ev=x=>s("Runtime.evaluate",{expression:x,returnByValue:true},sessionId).then(r=>r.result?.result?.value);let v;
 while(!(v=await ev("window.done"))){if(Date.now()-t0>LIMIT){console.log("timeout",await ev("window.at"));break}await new Promise(k=>setTimeout(k,300))}
 if(v)writeFileSync(A[i],Buffer.from(v.split(",")[1],"base64"));console.log(A[i],await ev("window.gpu"),((Date.now()-t0)/1000).toFixed(1)+"s");await s("Target.closeTarget",{targetId})}
await Promise.race([s("Browser.close"),new Promise(k=>setTimeout(k,1500))]);b.kill();process.exit(0);
