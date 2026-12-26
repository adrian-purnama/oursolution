// node run.mjs out.png "l=0&s=500&n=16" ...pairs, all in one Chrome
import {spawn} from "node:child_process";import {mkdtempSync,writeFileSync} from "node:fs";import {tmpdir} from "node:os";import {join,resolve} from "node:path";import {pathToFileURL} from "node:url";
const b=spawn("C:/Program Files/Google/Chrome/Application/chrome.exe",["--headless=new","--remote-debugging-port=0","--no-first-run","--use-angle="+(process.env.ANGLE??"d3d11"),"--enable-gpu","--force_high_performance_gpu","--force-high-performance-gpu","--disable-gpu-watchdog","--ignore-gpu-blocklist","--allow-file-access-from-files","--user-data-dir="+(process.env.PROFILE??mkdtempSync(join(tmpdir(),"r-"))),"about:blank"]);
const a=await new Promise(k=>{let t="";b.stderr.on("data",d=>{t+=d;const m=t.match(/ws:\/\/\S+/);m&&k(m[0])})});
const w=new WebSocket(a);await new Promise(k=>w.onopen=k);let n=0;const W=new Map();w.onmessage=e=>{const m=JSON.parse(e.data);W.get(m.id)?.(m)};
const s=(method,params={},sessionId)=>new Promise(k=>{W.set(++n,k);w.send(JSON.stringify({id:n,method,params,sessionId}))});
const A=process.argv.slice(2),page=process.env.PAGE??"window.html";const t0=Date.now();
for(let i=0;i<A.length;i+=2){const {result:{targetId}}=await s("Target.createTarget",{url:pathToFileURL(resolve(import.meta.dirname,page)).href+"?"+A[i+1]});const {result:{sessionId}}=await s("Target.attachToTarget",{targetId,flatten:true});
 const ev=x=>s("Runtime.evaluate",{expression:x,returnByValue:true},sessionId).then(r=>r.result.result.value);let v;
 while(!(v=await ev("window.done"))){if(Date.now()-t0>(+process.env.T||110)*1000){console.log("timeout");break}await new Promise(k=>setTimeout(k,200))}
 if(v)writeFileSync(A[i],Buffer.from(v.split(",")[1],"base64"));console.log(await ev("(window.log||[]).join(\"\\n\")"),A[i].split("/").pop(),await ev("window.gpu"),((Date.now()-t0)/1000).toFixed(1)+"s");await s("Target.closeTarget",{targetId})}
s("Browser.close");setTimeout(()=>process.exit(0),500);
