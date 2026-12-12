import {useEffect,useRef,useState} from "react";
import type {PointerEvent as ReactPointerEvent,KeyboardEvent as ReactKeyboardEvent} from "react";

type Drag={id:string;pointerId:number;x:number;y:number;startX:number;startY:number;active:boolean;target:string|null;frame:number};
export function useRecipeDrag(visible:readonly string[],onMove:(id:string,target:string)=>void){
 const listRef=useRef<HTMLDivElement>(null);
 const ref=useRef<Drag|null>(null);
 const [drag,setDrag]=useState<string|null>(null);
 const [target,setTarget]=useState<string|null>(null);
 const stop=()=>{if(ref.current)cancelAnimationFrame(ref.current.frame);ref.current=null;setDrag(null);setTarget(null);};
 useEffect(()=>()=>{if(ref.current)cancelAnimationFrame(ref.current.frame);ref.current=null;},[]);
 const locate=(p:Drag)=>{
  const list=listRef.current;
  if(!list){p.target=null;return;}
  const item=document.elementFromPoint(p.x,p.y)?.closest<HTMLElement>("[data-order-id]");
  const id=item?.dataset.orderId;
  p.target=item&&list.contains(item)&&id&&visible.includes(id)?id:null;
  setTarget(p.target);
 };
 const start=(e:ReactPointerEvent<HTMLButtonElement>,id:string)=>{
  if(!e.isPrimary||e.button!==0||ref.current)return;
  e.preventDefault();
  e.currentTarget.setPointerCapture(e.pointerId);
  const p:Drag={id,pointerId:e.pointerId,x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY,active:false,target:null,frame:0};
  ref.current=p;
  const tick=()=>{
   if(ref.current!==p)return;
   if(p.active){
    const edge=72;
    if(p.y<edge)window.scrollBy(0,-Math.min(18,Math.max(0,(edge-p.y)/3)));
    else if(p.y>window.innerHeight-edge)window.scrollBy(0,Math.min(18,Math.max(0,(p.y-window.innerHeight+edge)/3)));
    locate(p);
   }
   p.frame=requestAnimationFrame(tick);
  };
  p.frame=requestAnimationFrame(tick);
 };
 const move=(e:ReactPointerEvent<HTMLButtonElement>)=>{
  const p=ref.current;if(!p||p.pointerId!==e.pointerId)return;
  p.x=e.clientX;p.y=e.clientY;
  if(!p.active&&Math.hypot(p.x-p.startX,p.y-p.startY)>=7){p.active=true;setDrag(p.id);}
  if(p.active)locate(p);
 };
 const drop=(e:ReactPointerEvent<HTMLButtonElement>)=>{
  const p=ref.current;if(!p||p.pointerId!==e.pointerId)return;
  p.x=e.clientX;p.y=e.clientY;if(p.active)locate(p);
  const to=p.target;stop();if(p.active&&to&&to!==p.id)onMove(p.id,to);
 };
 const cancel=(e:ReactPointerEvent<HTMLButtonElement>)=>{if(ref.current?.pointerId===e.pointerId)stop();};
 const keyboard=(e:ReactKeyboardEvent<HTMLButtonElement>,id:string)=>{
  if(e.key!=="ArrowUp"&&e.key!=="ArrowDown")return;
  e.preventDefault();
  const i=visible.indexOf(id),to=visible[i+(e.key==="ArrowUp"?-1:1)];
  if(to)onMove(id,to);
 };
 return {listRef,drag,target,start,move,drop,cancel,keyboard};
}
