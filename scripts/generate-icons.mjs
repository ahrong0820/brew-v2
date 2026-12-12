// Deterministic PNG icons; no runtime or build-time dependency added.
import {mkdir,writeFile} from "node:fs/promises";
import {deflateSync} from "node:zlib";
const dir=new URL("../public/icons/",import.meta.url);
await mkdir(dir,{recursive:true});
const bg=[70,98,76],fg=[255,248,233];
function segment(x,y,ax,ay,bx,by){
 const dx=bx-ax,dy=by-ay,t=Math.max(0,Math.min(1,((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy)));
 return Math.hypot(x-ax-t*dx,y-ay-t*dy);
}
const lines=[[30,36,70,36],[30,36,42,59],[70,36,58,59],[42,59,58,59],[40,66,60,66],[35,72,65,72],[46,28,43,24],[43,24,46,19],[55,28,52,24],[52,24,55,19]];
function ink(x,y){return lines.some(l=>segment(x,y,...l)<=2);}
const table=Array.from({length:256},(_,i)=>{let c=i;for(let k=0;k<8;k++)c=c&1?0xedb88320^(c>>>1):c>>>1;return c>>>0;});
function chunk(type,data){
 const name=Buffer.from(type),len=Buffer.alloc(4),crc=Buffer.alloc(4);
 len.writeUInt32BE(data.length);
 let c=0xffffffff;for(const n of Buffer.concat([name,data]))c=table[(c^n)&255]^(c>>>8);
 crc.writeUInt32BE((c^0xffffffff)>>>0);
 return Buffer.concat([len,name,data,crc]);
}
function png(size){
 const raw=Buffer.alloc(size*(size*3+1));
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  let hit=0;
  for(const a of [.25,.75])for(const b of [.25,.75])if(ink((x+a)*100/size,(y+b)*100/size))hit++;
  const p=y*(size*3+1)+1+x*3;
  for(let k=0;k<3;k++)raw[p+k]=Math.round(bg[k]+(fg[k]-bg[k])*hit/4);
 }
 const h=Buffer.alloc(13);h.writeUInt32BE(size,0);h.writeUInt32BE(size,4);h[8]=8;h[9]=2;
 return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk("IHDR",h),chunk("IDAT",deflateSync(raw)),chunk("IEND",Buffer.alloc(0))]);
}
for(const [name,size] of [["icon-192.png",192],["icon-512.png",512],["apple-touch-icon.png",180]])await writeFile(new URL(name,dir),png(size));
