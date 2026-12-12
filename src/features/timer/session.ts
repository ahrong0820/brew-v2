import { createBrewPlan } from "../recipes/recipe.ts";
import type { Grinder, Recipe } from "../recipes/recipe.ts";
import { partition } from "./clock.ts";
import type { Clock } from "./clock.ts";

export const SESSION_KEY="brew-desk-v2:session:1";
export const PREFERENCES_KEY="brew-desk-v2:preferences:1";
export type Preferences={grinder:Grinder;sound:boolean;keepAwake:boolean};
export const defaultPreferences:Preferences={grinder:"k-ultra-no-rub",sound:true,keepAwake:true};
export type Session={version:1;recipeId:string;revision:string;dose:number;clock:Clock;checked:string[];instantChecked:string[];savedAt:number};
type Store=Pick<Storage,"getItem"|"setItem"|"removeItem">;
export function isGrinder(v:unknown):v is Grinder{return v==="k-ultra-no-rub"||v==="encore"||v==="e80";}
export function parsePreferences(raw:string|null):Preferences {
 try {
  const p=JSON.parse(raw??"null");
  return {grinder:isGrinder(p?.grinder)?p.grinder:defaultPreferences.grinder,sound:typeof p?.sound==="boolean"?p.sound:true,keepAwake:typeof p?.keepAwake==="boolean"?p.keepAwake:true};
 }catch{return {...defaultPreferences};}
}
const validMs=(v:unknown):v is number=>typeof v==="number"&&Number.isSafeInteger(v)&&v>=0;
export function parseSession(raw:string|null,recipes:readonly Recipe[],now:number):Session|null {
 try {
  const s=JSON.parse(raw??"null");
  if(!s||s.version!==1||!validMs(s.savedAt)||s.savedAt>now+60000)return null;
  const r=recipes.find(r=>r.id===s.recipeId&&r.revision===s.revision);
  if(!r||typeof s.dose!=="number"||!Number.isSafeInteger(s.dose))return null;
  const plan=createBrewPlan(r,s.dose),p=partition(plan),c=s.clock;
  if(!c||!["ready","running","paused","post","done"].includes(c.phase)||!validMs(c.carriedMs)||!validMs(c.postIndex))return null;
  if(c.phase==="running"?!validMs(c.startedAt)||c.startedAt>s.savedAt+1000:c.startedAt!==null)return null;
  if(c.phase==="ready"&&(c.carriedMs!==0||c.postIndex!==0))return null;
  if(["running","paused"].includes(c.phase)&&c.postIndex!==0)return null;
  if(c.phase==="post"&&c.postIndex>=p.post.length)return null;
  if(c.phase==="done"&&c.postIndex!==p.post.length)return null;
  const ids=(v:unknown,allowed:readonly string[]):string[]=>Array.isArray(v)?[...new Set(v.filter((x):x is string=>typeof x==="string"&&allowed.includes(x)))]:[];
  const checked=ids(s.checked,p.pre.map(x=>x.id));
  if(c.phase!=="ready"&&!p.pre.every(x=>checked.includes(x.id)))return null;
  return {version:1,recipeId:r.id,revision:r.revision,dose:plan.dose,clock:{phase:c.phase,carriedMs:c.carriedMs,startedAt:c.startedAt,postIndex:c.postIndex},checked,instantChecked:ids(s.instantChecked,p.timed.filter(x=>x.start===x.end).map(x=>x.id)),savedAt:s.savedAt};
 }catch{return null;}
}
export function loadSession(store:Store,recipes:readonly Recipe[],now:number):Session|null{return parseSession(store.getItem(SESSION_KEY),recipes,now);}
export function saveSession(store:Store,s:Session):boolean{try{store.setItem(SESSION_KEY,JSON.stringify(s));return true;}catch{return false;}}
export function clearSession(store:Store):boolean{try{store.removeItem(SESSION_KEY);return true;}catch{return false;}}
