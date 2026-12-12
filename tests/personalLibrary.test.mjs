import test from "node:test";
import assert from "node:assert/strict";
import { recipes } from "../src/data/recipes/catalog.ts";
import { createBrewPlan } from "../src/features/recipes/recipe.ts";
import { LIBRARY_KEY,emptyLibrary,validGrind,parseGrindInput,parseLibrary,toggleFavorite,setPersonalGrind,sortFavorites,saveLibrary,reconcileOrder,moveOrder,setRecipeOrder,moveVisibleOrder } from "../src/features/library/personalLibrary.ts";
test("favorites prioritize stable recipe IDs without duplicating or mutating the catalog",()=>{
 const list=[...recipes],r=list.at(-1),l=toggleFavorite(emptyLibrary(),r.id);
 assert.equal(sortFavorites(list,l,false)[0].id,r.id);
 assert.equal(sortFavorites(list,l,false).length,18);
 assert.deepEqual(sortFavorites(list,l,true),[r]);
 assert.deepEqual(sortFavorites(list.slice(0,1),l,true),[]);
 assert.deepEqual(sortFavorites(list,toggleFavorite(l,r.id),false),list);
 assert.deepEqual(list,recipes);
});
test("personal grind is independent per recipe, HOT/ICE and grinder; reset preserves official data",()=>{
 const h=recipes.find(r=>r.id==="jis-ver2-hot"),i=recipes.find(r=>r.id==="jis-ver2-ice");
 const original=structuredClone(createBrewPlan(h));
 let l=setPersonalGrind(emptyLibrary(),h.id,"k-ultra-no-rub",7.5);
 l=setPersonalGrind(l,h.id,"encore",18);
 l=setPersonalGrind(l,i.id,"k-ultra-no-rub",6.8);
 assert.deepEqual(l.grinds[h.id],{"k-ultra-no-rub":7.5,encore:18});
 assert.equal(l.grinds[i.id]["k-ultra-no-rub"],6.8);
 l=setPersonalGrind(l,h.id,"k-ultra-no-rub",null);
 assert.deepEqual(l.grinds[h.id],{encore:18});
 assert.deepEqual(createBrewPlan(h),original);
 assert.throws(()=>setPersonalGrind(l,h.id,"encore",41),/Invalid personal grind/);
});
test("validate units and ignore corrupt stored entries or unknown recipe IDs",()=>{
 assert.equal(parseGrindInput("k-ultra-no-rub","10.0"),10);
 assert.equal(parseGrindInput("k-ultra-no-rub"," 7.5 "),7.5);
 for(const s of ["","-1","1e2","7.55","Infinity","NaN"])assert.equal(parseGrindInput("k-ultra-no-rub",s),null);
 assert.equal(validGrind("encore",40),true);assert.equal(validGrind("encore",40.1),false);
 assert.equal(validGrind("e80",65),true);assert.equal(validGrind("e80",65.5),false);
 const id=recipes[0].id;
 const raw=JSON.stringify({version:1,favorites:[id,id,"unknown",7],grinds:{[id]:{encore:17,e80:2.5,"k-ultra-no-rub":7.5,unknown:4},unknown:{encore:20}}});
 assert.deepEqual(parseLibrary(raw,recipes),{version:1,favorites:[id],grinds:{[id]:{encore:17,"k-ultra-no-rub":7.5}}});
 assert.deepEqual(parseLibrary("bad json",recipes),emptyLibrary());
 assert.deepEqual(parseLibrary('{"version":99}',recipes),emptyLibrary());
});
test("save to isolated key and surface blocked storage",()=>{
 const map=new Map([["brew.grinderProfiles.v1","legacy"]]);
 const l=toggleFavorite(emptyLibrary(),recipes[0].id);
 assert.equal(saveLibrary({setItem:(k,v)=>map.set(k,v)},l),true);
 assert.deepEqual(parseLibrary(map.get(LIBRARY_KEY),recipes),l);
 assert.equal(map.get("brew.grinderProfiles.v1"),"legacy");
 assert.equal(saveLibrary({setItem(){throw Error("blocked");}},l),false);
});

test("custom order overrides favorite grouping, filters retain relative order, reset preserves personal values",()=>{
 const ids=recipes.map(r=>r.id),first=ids[0],last=ids.at(-1);
 let l=toggleFavorite(emptyLibrary(),last);
 l=setPersonalGrind(l,last,"k-ultra-no-rub",7.5);
 assert.equal(sortFavorites(recipes,l,false)[0].id,last);
 const next=moveOrder(ids,first,ids[2]);
 assert.deepEqual(next.slice(0,3),[ids[1],ids[2],first]);
 assert.deepEqual(moveOrder(next,"missing",first),next);
 l=setRecipeOrder(l,next,recipes);
 assert.deepEqual(sortFavorites(recipes,l,false).map(r=>r.id),next);
 assert.deepEqual(sortFavorites(recipes.filter(r=>[first,last].includes(r.id)),l,false).map(r=>r.id),[first,last]);
 assert.deepEqual(sortFavorites(recipes,l,true).map(r=>r.id),[last]);
 assert.deepEqual(parseLibrary(JSON.stringify(l),recipes),l);
 assert.deepEqual(reconcileOrder([last,last,"unknown",1],ids),[last,...ids.filter(id=>id!==last)]);
 assert.deepEqual(reconcileOrder([last],["new",last]),[last,"new"]);
 const restored=setRecipeOrder(l,null,recipes);
 assert.equal(sortFavorites(recipes,restored,false)[0].id,last);
 assert.deepEqual(restored.grinds,l.grinds);assert.deepEqual(restored.favorites,l.favorites);
});

test("filtered drag moves only visible slots and leaves hidden recipes in place",()=>{
 const full=["a","hidden1","b","hidden2","c","hidden3"];
 assert.deepEqual(moveVisibleOrder(full,["a","b","c"],"a","c"),["b","hidden1","c","hidden2","a","hidden3"]);
 assert.deepEqual(moveVisibleOrder(full,["a","b","c"],"a","hidden1"),full);
 assert.deepEqual(moveVisibleOrder(full,["a"],"a","a"),full);
});
