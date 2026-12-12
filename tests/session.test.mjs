import test from "node:test";
import assert from "node:assert/strict";
import {recipes} from "../src/data/recipes/catalog.ts";
import {createBrewPlan} from "../src/features/recipes/recipe.ts";
import {initialClock,start,pause,finishExtraction,nextPost,seconds} from "../src/features/timer/clock.ts";
import {SESSION_KEY,parsePreferences,parseSession,saveSession,loadSession,clearSession} from "../src/features/timer/session.ts";
const r=recipes.find(r=>r.id==="yong-reverse-2-serving-hot");
const p=createBrewPlan(r);
const base={version:1,recipeId:r.id,revision:r.revision,dose:r.dose,checked:["preheat"],instantChecked:["prewater"],savedAt:10000,clock:start(initialClock(),1000)};
const parse=(s,now=20000)=>parseSession(JSON.stringify(s),recipes,now);
test("running reload uses elapsed wall clock; paused and manual post state stay fixed",()=>{
 const running=parse(base);assert.equal(seconds(running.clock,20000),19);
 const stopped={...base,clock:pause(base.clock,9000)};
 assert.equal(seconds(parse(stopped).clock,20000),8);
 const post={...base,savedAt:250000,clock:finishExtraction(base.clock,p,250000)};
 assert.equal(parse(post,300000).clock.phase,"post");
 assert.equal(seconds(parse(post,300000).clock,300000),249);
 const done={...post,clock:nextPost(post.clock,p)};
 assert.equal(parse(done,300000).clock.phase,"done");
});
test("corrupt, stale, impossible and mismatched saved states are rejected",()=>{
 for(const x of [{version:2},{recipeId:"no"},{revision:"stale"},{dose:26},{dose:undefined},{savedAt:999999},{checked:[]},{clock:{...base.clock,carriedMs:-1}},{clock:{...base.clock,startedAt:null}},{clock:{...base.clock,phase:"post",startedAt:null,postIndex:1}}])assert.equal(parse({...base,...x}),null);
 assert.equal(parseSession("broken",recipes,20000),null);
 assert.deepEqual(parse({...base,instantChecked:["prewater","prewater","not-step"]}).instantChecked,["prewater"]);
});
test("namespaced storage and preference validation; unavailable storage fails safely",()=>{
 const map=new Map([["legacy","unchanged"]]);
 const store={getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)};
 assert.equal(saveSession(store,base),true);
 assert.ok(map.has(SESSION_KEY));assert.equal(loadSession(store,recipes,20000).recipeId,r.id);
 assert.equal(clearSession(store),true);assert.equal(map.get("legacy"),"unchanged");
 assert.equal(saveSession({setItem(){throw Error("blocked")}},base),false);
 assert.deepEqual(parsePreferences('{"grinder":"encore","sound":false,"keepAwake":false}'),{grinder:"encore",sound:false,keepAwake:false});
 assert.deepEqual(parsePreferences('{"grinder":"other","sound":0}'),{grinder:"k-ultra-no-rub",sound:true,keepAwake:true});
});
