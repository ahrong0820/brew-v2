import test from "node:test";
import assert from "node:assert/strict";
import { recipes, filterRecipes, variants } from "../src/data/recipes/catalog.ts";
import { createBrewPlan } from "../src/features/recipes/recipe.ts";
import { initialClock, elapsedMs, seconds, start, pause, partition, timerView, finishExtraction, nextPost, formatTime, timelineProgress } from "../src/features/timer/clock.ts";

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

test("484 HOT and ICE enforce the documented 2:40 separation threshold without auto-ending",()=>{
 for(const id of ["jis-484-15g-2026","jis-484-15g-2026-ice"]){
  const plan=createBrewPlan(get(id));
  assert.equal(plan.timing.minFinishSeconds,160);
  assert.equal(plan.timing.targetSeconds,170);
  const c=start(initialClock(),0);
  for(const t of [120,159]){
   assert.equal(timerView(plan,t).canFinish,false);
   assert.equal(finishExtraction(c,plan,t*1000),c);
  }
  assert.equal(timerView(plan,160).canFinish,true);
  assert.equal(finishExtraction(c,plan,160000).phase,partition(plan).post.length?"post":"done");
  assert.equal(c.phase,"running");
 }
});
test("other recipes preserve flexible manual drawdown and never force the target time",()=>{
 for(const r of recipes.filter(r=>!r.id.startsWith("jis-484-"))){
  const p=createBrewPlan(r),last=partition(p).timed.at(-1).start;
  assert.equal(p.timing.minFinishSeconds,undefined);
  assert.equal(timerView(p,last).canFinish,true);
  if(last>0)assert.equal(timerView(p,last-1).canFinish,false);
 }
});
test("dripper search supports Korean and English aliases with filters",()=>{
 const search=(q,style="all",brewer="all")=>filterRecipes({search:q,style,brewer}).map(r=>r.id);
 assert.deepEqual(search("클레버"),search("CLEVER"));
 assert.deepEqual(search("스위치"),search("SWITCH"));
 assert.deepEqual(search("네오"),search("NEO"));
 assert.deepEqual(search("하리오"),search("HARIO"));
 for(const r of recipes.filter(r=>["v60","neo","switch","neo-switch"].includes(r.brewer)||r.tags?.includes("Hario Alpha")))assert.ok(search("하리오").includes(r.id));
 assert.ok(search("스테드패스트").includes("jis-484-15g-2026"));
 assert.ok(search("알파").includes("yong-light"));
 assert.ok(search("클레버","iced","clever").length>0);
 assert.ok(search("클레버","iced","clever").every(id=>get(id).style==="iced"&&get(id).brewer==="clever"));
});

test("timeline distinguishes upcoming, elapsed, active, paused, post and finished without auto completion",()=>{
 const plan=createBrewPlan(get("jis-ver2-hot")),p=partition(plan);
 const status=(c,t)=>timelineProgress(plan,c,t,[],[]);
 const ready=initialClock();
 assert.equal(status(ready,0).get(p.timed[0].id),"first");
 assert.equal(status(ready,0).get(p.timed[1].id),"upcoming");
 const running=start(ready,0);
 assert.equal(status(running,70).get(p.timed[0].id),"elapsed");
 assert.equal(status(running,70).get(p.timed[2].id),"current");
 assert.equal(status(running,70).get(p.timed[3].id),"upcoming");
 assert.equal(status(pause(running,70000),70).get(p.timed[2].id),"paused");
 assert.equal(status(running,999).get(p.timed.at(-1).id),"current");
 assert.equal(status(running,999).get(p.post[0].id),"upcoming");
 const finishing=finishExtraction(running,plan,150000);
 assert.ok(p.timed.every(s=>status(finishing,150).get(s.id)==="elapsed"));
 assert.equal(status(finishing,150).get(p.post[0].id),"current");
 const done=nextPost(finishing,plan);
 assert.equal(status(done,150).get(p.post[0].id),"handled");
 assert.equal(status(initialClock(),0).get(p.timed[0].id),"first");
});
test("timeline tracks confirmed prep and same-time instant actions independently",()=>{
 const plan=createBrewPlan(get("yong-reverse-2-serving-hot")),p=partition(plan);
 const ready=initialClock(),running=start(ready,0);
 assert.equal(timelineProgress(plan,ready,0,[],[]).get(p.pre[0].id),"upcoming");
 assert.equal(timelineProgress(plan,ready,0,[p.pre[0].id],[]).get(p.pre[0].id),"confirmed");
 assert.equal(timelineProgress(plan,running,0,[p.pre[0].id],[]).get("prewater"),"due");
 assert.equal(timelineProgress(plan,running,0,[p.pre[0].id],["prewater"]).get("prewater"),"confirmed");
 assert.equal(timelineProgress(plan,running,12,[p.pre[0].id],[]).get("prewater"),"elapsed");
 assert.equal(timelineProgress(plan,running,12,[p.pre[0].id],[]).get("tare"),"current");
});
