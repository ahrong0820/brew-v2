import type { BrewPlan, ScaledStep } from "../recipes/recipe.ts";
export type Clock = { phase:"ready"|"running"|"paused"|"post"|"done"; carriedMs:number; startedAt:number|null; postIndex:number };
export const initialClock = ():Clock => ({phase:"ready",carriedMs:0,startedAt:null,postIndex:0});
export function elapsedMs(c:Clock, now:number):number {
  return c.carriedMs + (c.phase==="running" && c.startedAt!==null ? Math.max(0,now-c.startedAt) : 0);
}
export const seconds = (c:Clock,now:number) => Math.floor(elapsedMs(c,now)/1000);
export function start(c:Clock,now:number):Clock {
  return c.phase==="ready"||c.phase==="paused" ? {...c,phase:"running",startedAt:now} : c;
}
export function pause(c:Clock,now:number):Clock {
  return c.phase==="running" ? {...c,phase:"paused",carriedMs:elapsedMs(c,now),startedAt:null} : c;
}
export function partition(plan:BrewPlan) {
  return {pre:plan.steps.filter(s=>s.trigger==="before-extraction"),timed:plan.steps.filter(s=>!s.trigger),post:plan.steps.filter(s=>s.trigger==="after-extraction")};
}
// Only impose a fixed minimum where the audited recipe explicitly requires a wait.
export function earliestFinish(plan:BrewPlan):number {
  const last=partition(plan).timed.at(-1)?.start??Infinity;
  return plan.recipeId.startsWith("jis-484-")?Math.max(last,160):last;
}
export function timerView(plan:BrewPlan, elapsed:number) {
  const {timed}=partition(plan);
  const active = timed.find(s=>s.end>s.start && s.start<=elapsed && elapsed<s.end)
    ?? timed.filter(s=>s.end>s.start).at(-1);
  const instants=active?timed.filter(s=>s.start===active.start&&s.end===s.start):[];
  const next=timed.find(s=>s.start>elapsed);
  return {active,instants,next,overTarget:elapsed>=plan.timing.targetSeconds,canFinish:elapsed>=earliestFinish(plan)};
}
export function finishExtraction(c:Clock,plan:BrewPlan,now:number):Clock {
  if ((c.phase!=="running"&&c.phase!=="paused")||!timerView(plan,seconds(c,now)).canFinish) return c;
  return {...c,phase:partition(plan).post.length?"post":"done",carriedMs:elapsedMs(c,now),startedAt:null,postIndex:0};
}
export function nextPost(c:Clock,plan:BrewPlan):Clock {
  if(c.phase!=="post")return c;
  const next=c.postIndex+1;
  return {...c,postIndex:next,phase:next>=partition(plan).post.length?"done":"post"};
}
export function formatTime(s:number) {
  const n=Math.max(0,Math.floor(s));
  return Math.floor(n/60)+":"+String(n%60).padStart(2,"0");
}
export function stepTime(s:ScaledStep) {return s.trigger==="before-extraction"?"준비":s.trigger==="after-extraction"?"추출 후":formatTime(s.start);}

// Timed steps that have elapsed are "past", not verified physical actions.
export function timelineStatus(step:ScaledStep,plan:BrewPlan,c:Clock,elapsed:number,checked:readonly string[],instantChecked:readonly string[]):"current"|"past"|"pending"{
 const {pre,post}=partition(plan);
 if(step.trigger==="before-extraction"){
  if(checked.includes(step.id))return "past";
  return c.phase==="ready"&&pre.find(s=>!checked.includes(s.id))?.id===step.id?"current":"pending";
 }
 if(step.trigger==="after-extraction"){
  const index=post.findIndex(s=>s.id===step.id);
  return c.phase==="done"||c.phase==="post"&&index<c.postIndex?"past":c.phase==="post"&&index===c.postIndex?"current":"pending";
 }
 if(c.phase==="post"||c.phase==="done")return "past";
 if(c.phase==="ready"&&pre.some(s=>!checked.includes(s.id)))return "pending";
 const view=timerView(plan,elapsed);
 if(step.start===step.end){
  if(instantChecked.includes(step.id)||step.start<elapsed)return "past";
  return step.start===elapsed?"current":"pending";
 }
 return view.active?.id===step.id?"current":step.end<=elapsed?"past":"pending";
}
