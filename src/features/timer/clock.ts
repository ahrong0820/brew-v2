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
export function timerView(plan:BrewPlan, elapsed:number) {
  const {timed}=partition(plan);
  const active = timed.find(s=>s.end>s.start && s.start<=elapsed && elapsed<s.end)
    ?? timed.filter(s=>s.end>s.start).at(-1);
  const instants=active?timed.filter(s=>s.start===active.start&&s.end===s.start):[];
  const next=timed.find(s=>s.start>elapsed);
  const minFinish = Math.max(timed.at(-1)?.start ?? Infinity, plan.timing.minFinishSeconds ?? 0);
  return {active,instants,next,overTarget:elapsed>=plan.timing.targetSeconds,minFinish,canFinish:elapsed>=minFinish};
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

export type TimelineStatus = "upcoming"|"first"|"current"|"paused"|"elapsed"|"confirmed"|"due"|"handled";
export function timelineProgress(plan:BrewPlan,c:Clock,elapsed:number,checked:readonly string[],instantChecked:readonly string[]):Map<string,TimelineStatus> {
  const {pre,timed,post}=partition(plan);
  const result=new Map<string,TimelineStatus>();
  const active=timerView(plan,elapsed).active;
  for(const s of pre) result.set(s.id,checked.includes(s.id)?"confirmed":"upcoming");
  for(const s of timed){
    let status:TimelineStatus="upcoming";
    const instant=s.start===s.end;
    if(instant&&instantChecked.includes(s.id))status="confirmed";
    else if(c.phase==="post"||c.phase==="done")status="elapsed";
    else if(c.phase==="ready"){
      if(s.id===active?.id&&pre.every(p=>checked.includes(p.id)))status="first";
    }else if(s.id===active?.id)status=c.phase==="paused"?"paused":"current";
    else if(instant&&s.start===active?.start&&s.start<=elapsed)status="due";
    else if(s.end<=elapsed)status="elapsed";
    result.set(s.id,status);
  }
  for(const [i,s] of post.entries()){
    result.set(s.id,c.phase==="done"||(c.phase==="post"&&i<c.postIndex)?"handled":c.phase==="post"&&i===c.postIndex?"current":"upcoming");
  }
  return result;
}
