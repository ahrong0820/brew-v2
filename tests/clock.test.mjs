import test from "node:test";
import assert from "node:assert/strict";
import { recipes, filterRecipes, variants } from "../src/data/recipes/catalog.ts";
import { createBrewPlan } from "../src/features/recipes/recipe.ts";
import { earliestFinish, timelineStatus, initialClock, elapsedMs, seconds, start, pause, partition, timerView, finishExtraction, nextPost, formatTime } from "../src/features/timer/clock.ts";

const get=id=>recipes.find(r=>r.id===id);
test("UI catalog exposes all 18 unique audited recipes, never French press",()=>{
 assert.equal(recipes.length,18);assert.equal(new Set(recipes.map(r=>r.id)).size,18);
 assert.ok(recipes.every(r=>!r.id.includes("french-press")));
 assert.equal(filterRecipes({search:"",style:"all",brewer:"all"}).length,18);
 assert.ok(filterRecipes({search:"정인성",style:"iced",brewer:"all"}).every(r=>r.barista==="정인성"&&r.style==="iced"));
 assert.equal(filterRecipes({search:"no-such-recipe",style:"all",brewer:"all"}).length,0);
 assert.deepEqual(variants(get("jis-ver2-hot")).map(r=>r.id),["jis-ver2-hot","jis-ver2-ice"]);
});
test("clock measures actual elapsed time, excludes paused time and never auto-completes",()=>{
 const plan=createBrewPlan(get("tetsu-neo-2026"));
 let c=initialClock();c=start(c,1000);
 assert.equal(seconds(c,31000),30);
 c=pause(c,31500);assert.equal(elapsedMs(c,100000),30500);
 c=start(c,100000);assert.equal(seconds(c,101500),32);
 assert.equal(c.phase,"running");
 assert.equal(finishExtraction(c,plan,101500),c);
 assert.ok(timerView(plan,240).overTarget);
 c=finishExtraction(c,plan,310000);assert.equal(c.phase,"done");
 assert.equal(seconds(c,999999),240);
 assert.equal(formatTime(245),"4:05");
});
test("two-serving HOT separates preheat, zero-time water and tare, then manual dilution",()=>{
 const plan=createBrewPlan(get("yong-reverse-2-serving-hot"));
 const p=partition(plan);assert.equal(p.pre.length,1);assert.equal(p.post.length,1);
 const v0=timerView(plan,0);
 assert.deepEqual(v0.instants.map(s=>s.id),["prewater"]);
 assert.equal(v0.instants[0].waterDelta,40);
 assert.equal(v0.active.id,"prewater-tare");assert.equal(v0.active.scaleTarget,0);
 assert.equal(timerView(plan,10).active.id,"tare");
 assert.equal(timerView(plan,40).active.scaleTarget,40);
 assert.equal(timerView(plan,90).active.id,"release");
 assert.equal(timerView(plan,110).active.scaleTarget,320);
 assert.equal(timerView(plan,245).active.id,"p3");
 let c=start(initialClock(),0);
 assert.equal(finishExtraction(c,plan,100000),c);
 c=finishExtraction(c,plan,245000);assert.equal(c.phase,"post");
 assert.equal(seconds(c,500000),245);
 c=nextPost(c,plan);assert.equal(c.phase,"done");
});
test("before and after ice remain distinct, unknown totals preserved",()=>{
 const a=createBrewPlan(get("jis-ver2-ice"),10),b=createBrewPlan(get("yong-neo-reverse-switch-ice"));
 assert.equal(partition(a).pre[0].iceMinimum,34);
 assert.equal(partition(a).post[0].id,"finish");
 assert.equal(a.totalInput,null);
 assert.equal(partition(b).pre.length,0);assert.equal(partition(b).post[0].ice,null);
 assert.equal(b.totalInput,null);
});
test("every plan has an active timed step and safe manual completion",()=>{
 for(const recipe of recipes){
  const p=createBrewPlan(recipe),{timed,post}=partition(p);
  assert.ok(timerView(p,0).active);
  for(const s of timed.filter(s=>s.start<s.end))assert.equal(timerView(p,s.start).active.id,s.id);
  let c=start(initialClock(),0);
  c=finishExtraction(c,p,(p.timing.targetSeconds+30)*1000);
  assert.equal(c.phase,post.length?"post":"done");
  for(const s of post)c=nextPost(c,p);
  assert.equal(c.phase,"done");
 }
});

test("484 explicit 40-second minimum applies to HOT and ICE without changing target",()=>{
 for(const id of ["jis-484-15g-2026","jis-484-15g-2026-ice"]){
  const p=createBrewPlan(get(id)),c=start(initialClock(),0);
  assert.equal(earliestFinish(p),160);
  assert.equal(p.timing.targetSeconds,170);
  assert.equal(finishExtraction(c,p,159999),c);
  assert.notEqual(finishExtraction(c,p,160000),c);
 }
});
test("dripper aliases match visible labels and retain filter constraints",()=>{
 const search=(q,brewer="all")=>filterRecipes({search:q,style:"all",brewer});
 for(const r of recipes.filter(r=>r.brewer==="switch"||r.brewer==="neo-switch"))assert.ok(search("스위치").includes(r));
 for(const r of recipes.filter(r=>r.brewer==="clever"))assert.ok(search("클레버").includes(r));
 for(const r of recipes.filter(r=>["v60","neo","switch","neo-switch"].includes(r.brewer)))assert.ok(search("하리오").includes(r));
 assert.ok(search("알파").some(r=>r.id==="yong-light"));
 assert.ok(search("스위치","clever").length===0);
});
test("timeline distinguishes preparation, elapsed timed steps and manual finishing",()=>{
 const p=createBrewPlan(get("jis-ver2-ice")),parts=partition(p),c=start(initialClock(),0);
 const [pre]=parts.pre,[first,second]=parts.timed,[post]=parts.post;
 assert.equal(timelineStatus(pre,p,initialClock(),0,[],[]),"current");
 assert.equal(timelineStatus(first,p,initialClock(),0,[],[]),"pending");
 assert.equal(timelineStatus(first,p,c,40,[pre.id],[]),"past");
 assert.equal(timelineStatus(second,p,c,40,[pre.id],[]),"current");
 assert.equal(timelineStatus(post,p,c,40,[pre.id],[]),"pending");
 const finished=finishExtraction(c,p,180000);
 assert.equal(timelineStatus(post,p,finished,180,[pre.id],[]),"current");
 assert.equal(timelineStatus(post,p,nextPost(finished,p),180,[pre.id],[]),"past");
});
