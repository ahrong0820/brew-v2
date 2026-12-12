import {readFile,writeFile} from "node:fs/promises";
import {createHash} from "node:crypto";
const hash=b=>createHash("sha256").update(b).digest("hex");
const commit=process.env.GITHUB_SHA;
if(!commit)throw Error("GITHUB_SHA missing");
if(!process.argv.includes("--verify")){
 const html=await readFile("dist/index.html");
 const paths=[...new Set([...html.toString().matchAll(/(?:src|href)="(\.\/assets\/[^"]+)"/g)].map(m=>m[1]))];
 if(!paths.some(p=>p.endsWith(".js"))||!paths.some(p=>p.endsWith(".css")))throw Error("Missing relative JS or CSS assets");
 const assets=await Promise.all(paths.map(async path=>({path,sha256:hash(await readFile("dist/"+path))})));
 await writeFile("dist/deployment.json",JSON.stringify({commit,htmlSha256:hash(html),assets},null,2)+"\n");
 await writeFile("dist/.nojekyll","");
}else{
 const base=new URL(process.env.SITE_URL.endsWith("/")?process.env.SITE_URL:process.env.SITE_URL+"/");
 if(base.protocol!=="https:"||base.hostname!=="ahrong0820.github.io"||base.pathname!=="/brew-v2/")throw Error("Unexpected Pages URL "+base);
 const get=async path=>{const url=new URL(path,base);url.searchParams.set("verify",commit);const r=await fetch(url,{cache:"no-store",signal:AbortSignal.timeout(15000)});if(!r.ok)throw Error(r.status+" "+url);return Buffer.from(await r.arrayBuffer());};
 let stable=0;
 for(let i=0;i<20;i++){
  try{
   const manifest=JSON.parse(await get("deployment.json"));
   if(manifest.commit!==commit||hash(await get("index.html"))!==manifest.htmlSha256||!Array.isArray(manifest.assets)||manifest.assets.length<2)throw Error("Version or manifest mismatch");
   for(const a of manifest.assets){if(!/^\.\/assets\/[\w.-]+$/.test(a.path)||hash(await get(a.path))!==a.sha256)throw Error("Asset mismatch "+a.path);}
   if(++stable>=2){console.log("Verified "+base+" at "+commit);break;}
  }catch(e){stable=0;console.log(String(e));}
  if(i===19)throw Error("Live verification did not stabilize");
  await new Promise(r=>setTimeout(r,5000));
 }
}
