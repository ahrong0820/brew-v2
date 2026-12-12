import { useCallback,useEffect,useRef,useState } from "react";
import type { Clock } from "./clock.ts";
export type WakeStatus="off"|"requesting"|"active"|"unsupported"|"unavailable";
export function useWakeLock(enabled:boolean):WakeStatus {
 const [status,setStatus]=useState<WakeStatus>("off");
 useEffect(()=>{
  if(!enabled){setStatus("off");return;}
  if(!("wakeLock" in navigator)||!navigator.wakeLock){setStatus("unsupported");return;}
  let disposed=false,pending=false,lock:WakeLockSentinel|null=null;
  const acquire=async()=>{
   if(disposed||pending||lock&&!lock.released||document.visibilityState!=="visible")return;
   pending=true;setStatus("requesting");
   try{
    const next=await navigator.wakeLock.request("screen");
    if(disposed||document.visibilityState!=="visible"){await next.release();return;}
    lock=next;setStatus("active");
    next.addEventListener("release",()=>{if(lock===next){lock=null;if(!disposed)setStatus("unavailable");}},{once:true});
   }catch{if(!disposed)setStatus("unavailable");}
   finally{pending=false;}
  };
  const visibility=()=>{if(document.visibilityState==="visible")void acquire();else if(lock&&!lock.released)void lock.release().catch(()=>{});};
  document.addEventListener("visibilitychange",visibility);
  void acquire();
  return()=>{disposed=true;document.removeEventListener("visibilitychange",visibility);if(lock&&!lock.released)void lock.release().catch(()=>{});};
 },[enabled]);
 return status;
}
export type SoundStatus="off"|"locked"|"ready"|"unsupported"|"unavailable";
export function useStageSound(enabled:boolean,phase:Clock["phase"],stage:string,target:boolean){
 const context=useRef<AudioContext|null>(null);
 const [status,setStatus]=useState<SoundStatus>("locked");
 const last=useRef({stage,target});
 const tone=useCallback((double=false)=>{
  const ctx=context.current;if(!ctx||ctx.state!=="running")return;
  for(let i=0;i<(double?2:1);i++){
   const at=ctx.currentTime+i*.20,osc=ctx.createOscillator(),gain=ctx.createGain();
   osc.type="sine";osc.frequency.value=i===0?660:880;
   gain.gain.setValueAtTime(.0001,at);gain.gain.exponentialRampToValueAtTime(.10,at+.025);gain.gain.exponentialRampToValueAtTime(.0001,at+.16);
   osc.connect(gain);gain.connect(ctx.destination);osc.start(at);osc.stop(at+.18);
   osc.onended=()=>{osc.disconnect();gain.disconnect();};
  }
 },[]);
 const unlock=useCallback(async(test=false)=>{
  if(!enabled)return;
  try{
   const C=window.AudioContext;
   if(!C){setStatus("unsupported");return;}
   if(!context.current||context.current.state==="closed")context.current=new C();
   const ctx=context.current;
   await ctx.resume();
   if(ctx.state!=="running"){setStatus("unavailable");return;}
   setStatus("ready");if(test)tone(true);
  }catch{setStatus("unavailable");}
 },[enabled,tone]);
 useEffect(()=>{
  const prev=last.current;last.current={stage,target};
  if(!enabled||phase!=="running"||document.visibilityState!=="visible")return;
  if(target&&!prev.target)tone(true);
  else if(stage!==prev.stage)tone();
 },[stage,target,enabled,phase,tone]);
 useEffect(()=>()=>{const c=context.current;context.current=null;if(c&&c.state!=="closed")void c.close().catch(()=>{});},[]);
 return {status:enabled?status:"off" as SoundStatus,unlock};
}
