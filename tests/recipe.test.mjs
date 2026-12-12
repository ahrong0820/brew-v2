import test from "node:test";
import assert from "node:assert/strict";
import { createBrewPlan, validateRecipe } from "../src/features/recipes/recipe.ts";
import { neo, fourServing, clever, switchHot, switchIce, draftRecipes } from "../src/data/recipes/draftFixtures.ts";

test("five draft fixtures pass schema invariants and keep stable IDs",()=>{
  for (const recipe of draftRecipes) {
    validateRecipe(recipe);
    assert.equal(recipe.review,"draft");
    assert.deepEqual(recipe.grind.references,{});
    assert.equal(recipe.recommendedRoast,undefined);
    assert.equal(createBrewPlan(recipe).adjustment,null);
  }
  assert.equal(new Set(draftRecipes.map(r=>r.id)).size,5);
});
test("20g -> 25g rounds cumulative water, not each pour",()=>{
  const plan=createBrewPlan(neo,25);
  assert.equal(plan.water.brew,375);
  assert.deepEqual(plan.steps.map(s=>s.actualBrewTotal),[38,75,113,150,188,225,263,300,338,375]);
  assert.deepEqual(plan.steps.map(s=>s.waterDelta),[38,37,38,37,38,37,38,37,38,37]);
  assert.equal(plan.steps.reduce((sum,s)=>sum+(s.waterDelta??0),0),375);
});
test("scaling is pure, changes no grind/temp/timing, restores original",()=>{
  const before=structuredClone(neo);
  const p=createBrewPlan(neo,25);
  assert.deepEqual(p.grind,neo.grind);
  assert.deepEqual(p.temperature,neo.temperature);
  assert.deepEqual(p.timing,neo.timing);
  assert.deepEqual(p.steps.map(s=>[s.start,s.end]),neo.steps.map(s=>[s.start,s.end]));
  assert.match(p.adjustment,/굵게/);
  assert.match(createBrewPlan(neo,15).adjustment,/가늘게/);
  assert.equal(createBrewPlan(neo,20).water.brew,300);
  assert.deepEqual(neo,before);
});
test("dose constraints reject fractional, nonfinite, negative or out-of-range values",()=>{
  for(const d of [0,-1,7,41,20.5,Infinity,NaN])assert.throws(()=>createBrewPlan(neo,d),/Dose/);
  assert.equal(createBrewPlan(neo,8).water.brew,120);
  assert.equal(createBrewPlan(neo,40).water.brew,600);
});
test("50g fixed: 550g brew, 250–350g manual bypass; no 40g clamp",()=>{
  const p=createBrewPlan(fourServing);
  assert.equal(p.dose,50);
  assert.deepEqual(p.totalInput,{min:800,max:900});
  assert.deepEqual(p.steps.at(-1).bypass,{min:250,max:350});
  assert.equal(p.steps.at(-1).trigger,"after-extraction");
  assert.equal(p.steps.at(-1).actualBrewTotal,550);
  assert.throws(()=>createBrewPlan(fourServing,40),/Dose/);
});
test("Clever scales brew and bypass independently; no dilution before extraction ends",()=>{
  const p=createBrewPlan(clever,25);
  assert.deepEqual(p.water,{brew:275,bypass:{min:100,max:125}});
  assert.deepEqual(p.totalInput,{min:375,max:400});
  assert.equal(p.steps[0].waterDelta,50);
  assert.equal(p.steps[1].waterDelta,225);
  assert.equal(p.steps.at(-1).trigger,"after-extraction");
});
test("Neo Switch tare subtracts rounded prewater, never physical water",()=>{
  const p=createBrewPlan(switchHot);
  assert.equal(p.steps[1].scaleTarget,0);
  assert.equal(p.steps[1].actualBrewTotal,30);
  assert.equal(p.steps[4].scaleTarget,140);
  assert.equal(p.steps[5].scaleTarget,200);
  assert.equal(p.steps[5].actualBrewTotal,230);
  assert.deepEqual(p.totalInput,{min:230,max:240});
  const scaled=createBrewPlan(switchHot,18);
  assert.equal(scaled.water.brew,276);
  assert.equal(scaled.steps[5].scaleTarget,240);
  assert.deepEqual(scaled.totalInput,{min:276,max:288});
});
test("ICE unknown ice mass remains unknown; extraction water and tare still scale",()=>{
  const p=createBrewPlan(switchIce,18);
  assert.equal(p.water.brew,180);
  assert.equal(p.water.ice,null);
  assert.equal(p.totalInput,null);
  assert.equal(p.steps[0].trigger,"before-extraction");
  assert.equal(p.steps[0].ice,null);
  assert.equal(p.steps.find(s=>s.id==="p4").scaleTarget,144);
});
test("known ice quantity scales independently",()=>{
  const r=structuredClone(switchIce);
  r.water.ice=100;r.steps[0].ice=100;
  const p=createBrewPlan(r,18);
  assert.equal(p.water.ice,120);
  assert.equal(p.steps[0].ice,120);
  assert.equal(p.totalInput,300);
});
test("all allowed integer doses reconcile cumulative and step sums",()=>{
  for(const r of draftRecipes) {
    const doses=r.dosePolicy.type==="fixed"?[r.dose]:Array.from({length:r.dosePolicy.max-r.dosePolicy.min+1},(_,i)=>r.dosePolicy.min+i);
    for(const d of doses) {
      const p=createBrewPlan(r,d);
      assert.equal(p.steps.reduce((s,x)=>s+(x.waterDelta??0),0),p.water.brew);
      assert.equal(p.steps.at(-1).actualBrewTotal,p.water.brew);
      assert.ok(p.steps.every(s=>s.scaleTarget>=0));
    }
  }
});
test("rejects wrong water sums, gaps, duplicate IDs, unconfirmed roast and invalid bypass",()=>{
  let r=structuredClone(neo);r.water.brew=301;
  assert.throws(()=>validateRecipe(r),/mismatch/);
  r=structuredClone(neo);r.steps[1].start=31;
  assert.throws(()=>validateRecipe(r),/Gap/);
  r=structuredClone(neo);r.steps[1].id=r.steps[0].id;
  assert.throws(()=>validateRecipe(r),/duplicate/);
  r=structuredClone(neo);r.recommendedRoast={display:"약배전",source:r.sources[0]};
  assert.throws(()=>validateRecipe(r),/Roast/);
  r=structuredClone(clever);r.steps.at(-1).bypass={min:90,max:100};
  assert.throws(()=>validateRecipe(r),/Bypass mismatch/);
});

test("open-ended ice minimum scales upward without inventing a maximum",()=>{
  const r=structuredClone(switchIce);
  r.water.iceMinimum=60;r.steps[0].iceMinimum=60;
  const p=createBrewPlan(r,16);
  assert.equal(p.water.ice,null);
  assert.equal(p.water.iceMinimum,64);
  assert.equal(p.steps[0].iceMinimum,64);
  assert.equal(p.totalInput,null);
  const fractional=createBrewPlan(r,11);
  assert.equal(fractional.water.iceMinimum,44);
  const q=structuredClone(r);q.steps[0].iceMinimum=61;
  assert.throws(()=>validateRecipe(q),/Ice minimum mismatch/);
  const missing=structuredClone(r);delete missing.steps[0].iceMinimum;
  assert.throws(()=>validateRecipe(missing),/Ice mismatch/);
  const fixed=structuredClone(r);fixed.water.ice=60;
  assert.throws(()=>validateRecipe(fixed),/Invalid ice minimum/);
  const invalid=structuredClone(r);invalid.water.iceMinimum=-1;
  assert.throws(()=>validateRecipe(invalid),/Invalid ice minimum/);
});
