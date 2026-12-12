import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
test("online-only web app manifest stays scoped to the standalone project",async()=>{
 const m=JSON.parse(await readFile(new URL("../public/manifest.webmanifest",import.meta.url),"utf8"));
 const base=new URL("https://ahrong0820.github.io/brew-v2/manifest.webmanifest");
 assert.equal(m.display,"standalone");
 for(const key of ["id","start_url","scope"])assert.equal(new URL(m[key],base).href,"https://ahrong0820.github.io/brew-v2/");
 assert.ok(m.icons.some(x=>x.sizes==="192x192"&&x.type==="image/png"));
 assert.ok(m.icons.some(x=>x.sizes==="512x512"&&x.type==="image/png"));
 for(const icon of m.icons)assert.ok(new URL(icon.src,base).pathname.startsWith("/brew-v2/icons/"));
 const html=await readFile(new URL("../index.html",import.meta.url),"utf8");
 assert.match(html,/rel="manifest"/);assert.match(html,/rel="apple-touch-icon"/);
 assert.match(html,/apple-mobile-web-app-capable" content="yes"/);
});
