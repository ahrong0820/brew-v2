import type { Grinder, Recipe } from "../recipes/recipe.ts";
import { isGrinder } from "../timer/session.ts";

export const LIBRARY_KEY="brew-desk-v2:library:1";
export type PersonalLibrary={version:1;favorites:string[];order?:string[];grinds:Record<string,Partial<Record<Grinder,number>>>};
export const emptyLibrary=():PersonalLibrary=>({version:1,favorites:[],grinds:{}});
export function validGrind(grinder:Grinder,value:unknown):value is number{
 if(typeof value!=="number"||!Number.isFinite(value)||value<0||value>999)return false;
 if(grinder==="encore")return Number.isInteger(value)&&value<=40;
 if(grinder==="e80")return Number.isInteger(value);
 return Math.abs(value*10-Math.round(value*10))<1e-8;
}
export function parseGrindInput(grinder:Grinder,input:string):number|null{
 const s=input.trim();
 if(!/^\d+(?:\.\d)?$/.test(s))return null;
 const n=Number(s);
 return validGrind(grinder,n)?n:null;
}
export function parseLibrary(raw:string|null,recipes:readonly Recipe[]):PersonalLibrary{
 const result=emptyLibrary();
 try{
  const v=JSON.parse(raw??"null");
  if(v?.version!==1)return result;
  const ids=new Set(recipes.map(r=>r.id));
  if(Array.isArray(v.favorites))result.favorites=[...new Set<string>(v.favorites.filter((id:unknown):id is string=>typeof id==="string"&&ids.has(id)))];
  if(Array.isArray(v.order)){const order=reconcileOrder(v.order,recipes.map(r=>r.id));if(order.length)result.order=order;}
  for(const r of recipes){
   const entry=v.grinds?.[r.id];
   if(!entry||typeof entry!=="object"||Array.isArray(entry))continue;
   const grinds:Partial<Record<Grinder,number>>={};
   for(const [g,n] of Object.entries(entry))if(isGrinder(g)&&validGrind(g,n))grinds[g]=n;
   if(Object.keys(grinds).length)result.grinds[r.id]=grinds;
  }
 }catch{return emptyLibrary();}
 return result;
}
export function toggleFavorite(l:PersonalLibrary,id:string):PersonalLibrary{
 return {...l,favorites:l.favorites.includes(id)?l.favorites.filter(x=>x!==id):[...l.favorites,id]};
}
export function setPersonalGrind(l:PersonalLibrary,id:string,g:Grinder,n:number|null):PersonalLibrary{
 if(n!==null&&!validGrind(g,n))throw new Error("Invalid personal grind");
 const entry={...l.grinds[id]};
 if(n===null)delete entry[g];else entry[g]=n;
 const grinds={...l.grinds};
 if(Object.keys(entry).length)grinds[id]=entry;else delete grinds[id];
 return {...l,grinds};
}
export function reconcileOrder(stored:readonly unknown[],current:readonly string[]):string[]{
 const valid=new Set(current);
 return [...new Set([...stored.filter((id):id is string=>typeof id==="string"&&valid.has(id)),...current])];
}
export function moveOrder(order:readonly string[],id:string,target:string):string[]{
 const from=order.indexOf(id),to=order.indexOf(target);
 if(from<0||to<0||from===to)return [...order];
 const next=[...order];next.splice(from,1);next.splice(to,0,id);return next;
}
// Reorder only visible slots; hidden recipes keep their positions.
export function moveVisibleOrder(full:readonly string[],visible:readonly string[],id:string,target:string):string[]{
 const visibleSet=new Set(visible);
 const orderedVisible=full.filter(x=>visibleSet.has(x));
 const moved=moveOrder(orderedVisible,id,target);
 let i=0;
 return full.map(x=>visibleSet.has(x)?moved[i++]:x);
}
export function setRecipeOrder(l:PersonalLibrary,order:readonly string[]|null,recipes:readonly Recipe[]):PersonalLibrary{
 const next={...l};
 if(order===null)delete next.order;
 else next.order=reconcileOrder(order,recipes.map(r=>r.id));
 return next;
}
export function sortFavorites(list:readonly Recipe[],l:PersonalLibrary,only:boolean):Recipe[]{
 const ids=new Set(l.favorites);
 let ordered:Recipe[];
 if(l.order){
  const map=new Map(list.map(r=>[r.id,r]));
  ordered=reconcileOrder(l.order,list.map(r=>r.id)).map(id=>map.get(id)!);
 }else ordered=[...list.filter(r=>ids.has(r.id)),...list.filter(r=>!ids.has(r.id))];
 return only?ordered.filter(r=>ids.has(r.id)):ordered;
}
export function saveLibrary(store:Pick<Storage,"setItem">,l:PersonalLibrary):boolean{
 try{store.setItem(LIBRARY_KEY,JSON.stringify(l));return true;}catch{return false;}
}
