import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { chromium, webkit } from "playwright";
const isWebKit=process.env.BREW_BROWSER==="webkit";
const engine=isWebKit?webkit:chromium;
const url="http://127.0.0.1:4173";
const server=spawn(process.execPath,["node_modules/vite/bin/vite.js","preview","--host","127.0.0.1","--port","4173","--strictPort"],{stdio:"inherit"});
let browser;
try{
 for(let i=0;i<100;i++){
  if(server.exitCode!==null)throw new Error("Preview exited");
  try{if((await fetch(url)).ok)break;}catch{}
  if(i===99)throw new Error("Preview not ready");
  await new Promise(r=>setTimeout(r,200));
 }
 browser=await engine.launch({headless:true});
 console.log("Browser engine:",engine.name(),browser.version());
 const context=await browser.newContext({viewport:{width:390,height:844}});
 const page=await context.newPage();
 const errors=[];page.on("pageerror",e=>errors.push(e.message));
 await page.addInitScript(()=>{
  window.assistCounts={requests:0,releases:0,tones:0};
  Object.defineProperty(navigator,"wakeLock",{configurable:true,value:{request:async()=>{
   window.assistCounts.requests++;
   const lock=new EventTarget();lock.released=false;
   lock.release=async()=>{if(lock.released)return;lock.released=true;window.assistCounts.releases++;lock.dispatchEvent(new Event("release"));};
   return lock;
  }}});
  window.AudioContext=class{
   state="suspended";currentTime=0;destination={};
   async resume(){this.state="running";}async close(){this.state="closed";}
   createOscillator(){return {frequency:{value:0},connect(){},disconnect(){},start(){window.assistCounts.tones++;},stop(){}};}
   createGain(){return {gain:{setValueAtTime(){},exponentialRampToValueAtTime(){}},connect(){},disconnect(){}};}
  };
 });
 await page.goto(url);
 // Check the actual served manifest and raster dimensions, without claiming OS installation.
 const manifestUrl=await page.locator('link[rel="manifest"]').evaluate(e=>e.href);
 const manifestResponse=await page.request.get(manifestUrl);
 assert.ok(manifestResponse.ok());
 const manifest=await manifestResponse.json();
 assert.equal(manifest.display,"standalone");
 assert.equal(new URL(manifest.start_url,manifestUrl).href,url+"/");
 for(const icon of manifest.icons){
  const asset=await page.request.get(new URL(icon.src,manifestUrl).href);
  assert.ok(asset.ok());
  const bytes=await asset.body(),size=Number(icon.sizes.split("x")[0]);
  assert.equal(bytes.readUInt32BE(16),size);assert.equal(bytes.readUInt32BE(20),size);
 }
 const apple=await page.request.get(await page.locator('link[rel="apple-touch-icon"]').evaluate(e=>e.href));
 assert.ok(apple.ok());assert.equal((await apple.body()).readUInt32BE(16),180);
 assert.equal(await page.evaluate(async()=>navigator.serviceWorker?(await navigator.serviceWorker.getRegistrations()).length:0),0);
 console.log("Online PWA manifest, icons and no service worker verified");
 await page.locator("[data-recipe-id]").first().waitFor();
 assert.equal(await page.locator("[data-recipe-id]").count(),18);
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 const density=await page.locator(".recipe-list .recipe-item").evaluateAll(rows=>rows.map(row=>({height:row.getBoundingClientRect().height,handleHeight:row.querySelector(".order-handle").getBoundingClientRect().height,handleWidth:row.querySelector(".order-handle").getBoundingClientRect().width,titleFits:row.querySelector("h2").scrollHeight<=row.querySelector("h2").clientHeight+1})));
 assert.ok(density.every(r=>r.height>=59&&r.handleHeight>=44&&r.handleWidth>=44&&r.titleFits));
 assert.ok(density.filter(r=>r.height<=72).length>=12,"Most rows should remain compact; long titles can wrap");
 console.log("Catalog row heights:",density.map(r=>Math.round(r.height)).join(", "));
 const star=page.locator(".recipe-item").filter({has:page.locator('[data-recipe-id="tetsu-neo-2026"]')}).locator(".favorite-star");
 await star.click();
 assert.equal(await star.getAttribute("aria-pressed"),"true");
 assert.equal(await page.locator("[data-recipe-id]").first().getAttribute("data-recipe-id"),"tetsu-neo-2026");
 await page.getByLabel(/즐겨찾기만 보기/).check();
 assert.equal(await page.locator("[data-recipe-id]").count(),1);
 await page.reload();
 await page.locator("[data-recipe-id]").first().waitFor();
 assert.equal(await page.locator("[data-recipe-id]").first().getAttribute("data-recipe-id"),"tetsu-neo-2026");
 assert.equal(await star.getAttribute("aria-pressed"),"true");
 const initial=await page.locator("[data-recipe-id]").evaluateAll(es=>es.map(e=>e.dataset.recipeId));
 assert.equal(await page.locator(".recipe-list .order-handle").count(),18);
 assert.equal(await page.getByRole("button",{name:/위로 이동|아래로 이동/}).count(),0);
 assert.equal(await page.getByRole("dialog").count(),0);
 const rows=page.locator(".recipe-list [data-order-id]");
 const handle=rows.first().locator(".order-handle");
 await handle.scrollIntoViewIfNeeded();
 const a=await handle.boundingBox(),z=await rows.nth(2).boundingBox();
 await page.mouse.move(a.x+a.width/2,a.y+a.height/2);
 await page.mouse.down();
 await page.mouse.move(z.x+z.width/2,z.y+z.height/2,{steps:8});
 await page.mouse.up();
 assert.equal(await page.locator("[data-recipe-id]").nth(2).getAttribute("data-recipe-id"),initial[0]);
 await page.reload();
 await page.locator("[data-recipe-id]").first().waitFor();
 assert.equal(await page.locator("[data-recipe-id]").nth(2).getAttribute("data-recipe-id"),initial[0]);
 assert.equal(await star.getAttribute("aria-pressed"),"true");
 await page.getByLabel(/즐겨찾기만 보기/).check();
 assert.equal(await page.locator("[data-recipe-id]").count(),1);
 assert.equal(await page.locator(".order-handle").isDisabled(),true);
 await page.getByLabel(/즐겨찾기만 보기/).uncheck();
 await page.locator('[data-order-id="'+initial[0]+'"] .order-handle').focus();
 await page.keyboard.press("ArrowUp");
 assert.equal(await page.locator("[data-recipe-id]").nth(1).getAttribute("data-recipe-id"),initial[0]);
 await page.getByRole("button",{name:"기본 순서 복원",exact:true}).click();
 assert.equal(await page.locator("[data-recipe-id]").first().getAttribute("data-recipe-id"),initial[0]);
 // CDP touch gestures are Chromium-only; WebKit still runs the mouse/keyboard and tap tests.
 if(!isWebKit){
 const touchPage=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
 try{
  await touchPage.goto(url);
  const touchRows=touchPage.locator(".recipe-list [data-order-id]");
  await touchRows.first().waitFor();
  const firstId=await touchRows.first().getAttribute("data-order-id");
  const h=touchRows.first().locator(".order-handle");
  await h.scrollIntoViewIfNeeded();
  const p=await h.boundingBox(),q=await touchRows.nth(2).boundingBox();
  const session=await touchPage.context().newCDPSession(touchPage);
  const x=p.x+p.width/2,y=p.y+p.height/2,tx=q.x+q.width/2,ty=q.y+q.height/2;
  await session.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[{x,y}]});
  for(let k=1;k<=8;k++)await session.send("Input.dispatchTouchEvent",{type:"touchMove",touchPoints:[{x:x+(tx-x)*k/8,y:y+(ty-y)*k/8}]});
  await session.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});
  assert.equal(await touchRows.nth(2).getAttribute("data-order-id"),firstId);
  await touchPage.reload();
  await touchRows.first().waitFor();
  assert.equal(await touchRows.nth(2).getAttribute("data-order-id"),firstId);
  assert.ok(await touchPage.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 }finally{await touchPage.close();}
 }else{
  const touch=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  try{await touch.goto(url);await touch.locator('[data-recipe-id="tetsu-neo-2026"]').tap();await touch.getByRole("button",{name:"추출 시작",exact:true}).waitFor();assert.ok(await touch.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));}finally{await touch.close();}
 }
 await page.locator('[data-recipe-id="tetsu-46"]').click();
 const temperature=page.locator(".water-temperature");
 assert.deepEqual(await temperature.locator("b").allTextContents(),["약배전 약 93℃","중배전 약 88℃","강배전 약 83℃"]);
 for(const width of [320,360,390,1280]){
  await page.setViewportSize({width,height:844});
  assert.equal(await temperature.evaluate(e=>getComputedStyle(e).gridColumn),"1 / -1");
  assert.ok(await temperature.locator("b").evaluateAll(es=>es.every(e=>e.getBoundingClientRect().height<=parseFloat(getComputedStyle(e).lineHeight)+1)),"Each roast temperature must fit a single line");
 }
 await page.setViewportSize({width:390,height:844});
 await page.getByRole("button",{name:"← 레시피"}).click();
 await page.getByRole("searchbox",{name:"레시피 검색"}).fill("10푸어");
 assert.equal(await page.locator("[data-recipe-id]").count(),1);
 await page.locator('[data-recipe-id="tetsu-neo-2026"]').click();
 await page.getByRole("heading",{name:"분쇄도",exact:true}).waitFor();
 await page.getByRole("heading",{name:"전체 타임라인",exact:true}).waitFor();
 assert.equal(await page.locator(".timer + .brew-timeline").count(),1);
 assert.equal(await page.locator(".brew-timeline .timeline li").count(),10);
 assert.equal(await page.locator(".brew-timeline .timeline li.current").count(),1);
 assert.equal(await page.locator(".timeline li[data-status=first]").count(),1);
 assert.equal(await page.locator(".timeline li[data-status=upcoming]").count(),9);
 for(const viewport of [{width:390,height:844},{width:1280,height:900}]){
  await page.setViewportSize(viewport);
  const timerBox=await page.locator(".timer").boundingBox(),timelineBox=await page.locator(".brew-timeline").boundingBox();
  assert.ok(timelineBox.y>=timerBox.y+timerBox.height-1,"Timeline must follow timer vertically");
  assert.ok(Math.abs(timelineBox.x-timerBox.x)<1&&Math.abs(timelineBox.width-timerBox.width)<1,"Timeline shares timer column");
 }
 await page.setViewportSize({width:390,height:844});
 assert.equal(await page.locator(".grind-main strong").innerText(),"10.0");
 assert.match(await page.locator(".setup").innerText(),/총 사용 물량 300g/);
 assert.doesNotMatch(await page.locator(".setup").innerText(),/명목|음료 수율|도징/);
 await page.getByLabel("내 분쇄도",{exact:true}).fill("9.7");
 await page.getByRole("button",{name:"저장",exact:true}).click();
 assert.equal(await page.locator(".grind-main strong").innerText(),"9.7");
 assert.match(await page.locator(".grind-main").innerText(),/내 저장값/);
 await page.reload();
 await page.locator(".grind-main strong").waitFor();
 assert.equal(await page.locator(".grind-main strong").innerText(),"9.7");
 await page.getByLabel("그라인더",{exact:true}).selectOption("encore");
 await page.getByLabel("내 분쇄도",{exact:true}).fill("41");
 assert.equal(await page.getByRole("button",{name:"저장",exact:true}).isDisabled(),true);
 await page.getByLabel("내 분쇄도",{exact:true}).fill("24");
 await page.getByRole("button",{name:"저장",exact:true}).click();
 assert.equal(await page.locator(".grind-main strong").innerText(),"24");
 await page.getByLabel("그라인더",{exact:true}).selectOption("k-ultra-no-rub");
 assert.equal(await page.locator(".grind-main strong").innerText(),"9.7");
 await page.locator(".personal-grind").getByRole("button",{name:"초기화",exact:true}).click();
 assert.equal(await page.locator(".grind-main strong").innerText(),"10.0");
 await page.getByRole("button",{name:"원두 1g 감소"}).click();
 assert.match(await page.locator(".metrics").innerText(),/285g/);
 await page.getByRole("button",{name:"기본값",exact:true}).click();
 assert.match(await page.locator(".metrics").innerText(),/300g/);
 await page.getByRole("button",{name:"← 레시피"}).click();
 await page.locator('[data-recipe-id="jis-ver2-hot"]').click();
 await page.getByRole("button",{name:"ICE",exact:true}).click();
 assert.match(await page.locator(".metrics").innerText(),/최소 60g/);
 assert.match(await page.locator(".setup").innerText(),/총량은 얼음 양에 따라 달라집니다/);
 assert.equal(await page.getByRole("button",{name:"추출 시작",exact:true}).isDisabled(),true);
 await page.locator(".preparation input[type=checkbox]").check();
 assert.equal(await page.getByRole("button",{name:"추출 시작",exact:true}).isEnabled(),true);
 await page.getByRole("button",{name:"← 레시피"}).click();
 await page.locator('[data-recipe-id="yong-reverse-2-serving-hot"]').click();
 assert.equal(await page.getByRole("button",{name:"원두 1g 증가"}).count(),0);
 await page.clock.install();
 await page.locator(".preparation input[type=checkbox]").check();
 await page.getByRole("button",{name:"추출 시작",exact:true}).click();
 await page.waitForFunction(()=>window.assistCounts.requests>0);
 await page.getByRole("button",{name:"소리 확인",exact:true}).click();
 await page.waitForFunction(()=>window.assistCounts.tones>=2);
 assert.equal(await page.getByLabel("내 분쇄도",{exact:true}).isDisabled(),true);
 assert.match(await page.locator(".active-step").innerText(),/40g/);
 assert.match(await page.locator(".active-step").innerText(),/저울 0g/);
 await page.clock.fastForward(12000);
 assert.equal(await page.locator('.timeline [data-step-id="preheat"]').getAttribute("data-status"),"confirmed");
 assert.equal(await page.locator('.timeline [data-step-id="prewater"]').getAttribute("data-status"),"elapsed");
 assert.equal(await page.locator('.timeline [data-step-id="tare"]').getAttribute("data-status"),"current");
 assert.match(await page.locator(".active-step").innerText(),/원두 넣기/);
 await page.getByRole("button",{name:"일시정지",exact:true}).click();
 const paused=await page.getByRole("timer").innerText();
 assert.equal(await page.locator(".timeline li[data-status=paused]").count(),1);
 await page.waitForFunction(()=>window.assistCounts.releases>0);
 await page.reload();
 await page.getByRole("button",{name:"계속",exact:true}).waitFor();
 await page.getByText("일시정지된 추출을 불러왔습니다.",{exact:false}).waitFor();
 assert.equal(await page.locator(".timeline li[data-status=paused]").count(),1);
 assert.equal(await page.getByRole("timer").innerText(),paused);
 await page.clock.fastForward(30000);
 assert.equal(await page.getByRole("timer").innerText(),paused);
 await page.getByRole("button",{name:"계속",exact:true}).click();
 await page.clock.fastForward(60000);
 await page.reload();
 await page.getByRole("button",{name:"일시정지",exact:true}).waitFor();
 assert.match(await page.getByRole("timer").innerText(),/^1:1[2-9]$/);
 await page.getByRole("button",{name:"소리 확인",exact:true}).click();
 await page.waitForFunction(()=>window.assistCounts.tones>=2);
 await page.clock.fastForward(170000);
 assert.match(await page.locator(".active-step").innerText(),/320g/);
 assert.match(await page.locator(".timer-status").innerText(),/추출 중/);
 await page.getByRole("button",{name:"추출 완료",exact:true}).click();
 assert.equal(await page.locator(".timeline li.current .timeline-state").innerText(),"마무리 중");
 assert.match(await page.locator(".active-step").innerText(),/25~50g/);
 const finalTime=await page.getByRole("timer").innerText();
 await page.reload();
 await page.getByRole("button",{name:"물 추가 생략",exact:true}).waitFor();
 await page.getByText("이전 추출의 남은 마무리 단계를 진행해 주세요.",{exact:true}).waitFor();
 assert.equal(await page.getByRole("timer").innerText(),finalTime);
 await page.getByRole("button",{name:"물 추가 생략",exact:true}).click();
 assert.equal(await page.locator(".timeline li[data-status=handled]").count(),1);
 assert.equal(await page.locator(".timeline li.current").count(),0);
 await page.getByRole("heading",{name:"추출 완료",exact:true}).waitFor();
 assert.equal(await page.getByLabel("내 분쇄도",{exact:true}).isEnabled(),true);
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 await page.getByLabel("단계 알림음",{exact:true}).uncheck();
 await page.getByLabel("화면 유지",{exact:true}).uncheck();
 await page.reload();
 await page.getByRole("heading",{name:"추출 완료",exact:true}).waitFor();
 await page.getByText("이전 추출이 완료되었습니다.",{exact:false}).waitFor();
 assert.equal(await page.getByText("진행 중인 추출을 이어갑니다.",{exact:false}).count(),0);
 assert.equal(await page.getByLabel("단계 알림음",{exact:true}).isChecked(),false);
 assert.equal(await page.getByLabel("화면 유지",{exact:true}).isChecked(),false);
 await page.getByRole("button",{name:"← 레시피"}).click();
 await page.reload();
 await page.locator("[data-recipe-id]").first().waitFor();
 assert.equal(await page.locator("[data-recipe-id]").count(),18);
 // Two tabs share the same browser storage. Changes to unrelated fields must survive.
 const tab=await context.newPage();
 tab.on("pageerror",e=>errors.push(e.message));
 try{
  await tab.goto(url);
  const id="tetsu-neo-2026";
  await tab.locator('[data-recipe-id="'+id+'"]').click();
  const mainStar=page.locator('[data-order-id="'+id+'"] .favorite-star');
  const before=await mainStar.getAttribute("aria-pressed");
  await mainStar.click();
  await tab.waitForFunction(({id,before})=>document.querySelector(".detail-favorite")?.getAttribute("aria-pressed")!==before,{id,before});
  await tab.getByLabel("내 분쇄도",{exact:true}).fill("9.6");
  await tab.getByRole("button",{name:"저장",exact:true}).click();
  await page.locator('[data-recipe-id="'+id+'"]').click();
  await page.waitForFunction(()=>document.querySelector(".grind-main strong")?.textContent==="9.6");
  assert.equal(await page.locator(".grind-main strong").innerText(),"9.6");
  assert.notEqual(await page.locator(".detail-favorite").getAttribute("aria-pressed"),before);
  await page.getByLabel("내 분쇄도",{exact:true}).fill("9.8");
  await page.getByRole("button",{name:"저장",exact:true}).click();
  await tab.waitForFunction(()=>document.querySelector(".grind-main strong")?.textContent==="9.8");
  await tab.waitForFunction(()=>document.querySelector("#personal-grind")?.value==="9.8");
  await tab.getByLabel("단계 알림음",{exact:true}).check();
  await page.waitForFunction(()=>[...document.querySelectorAll("label")].find(e=>e.textContent==="단계 알림음")?.querySelector("input")?.checked===true);
  await page.getByLabel("화면 유지",{exact:true}).check();
  await tab.waitForFunction(()=>[...document.querySelectorAll("label")].find(e=>e.textContent==="화면 유지")?.querySelector("input")?.checked===true);
  await tab.reload();
  await tab.getByText("이전 추출 준비 상태를 불러왔습니다.",{exact:true}).waitFor();
  assert.equal(await tab.getByLabel("단계 알림음",{exact:true}).isChecked(),true);
  assert.equal(await tab.getByLabel("화면 유지",{exact:true}).isChecked(),true);
  await page.getByRole("button",{name:"← 레시피"}).click();
  await page.getByRole("searchbox",{name:"레시피 검색"}).fill("클레버");
  assert.ok(await page.locator("[data-recipe-id]").count()>=3);
  await page.getByRole("searchbox",{name:"레시피 검색"}).fill("");
  await page.locator('[data-recipe-id="jis-484-15g-2026"]').click();
  await page.getByRole("button",{name:"추출 시작",exact:true}).click();
  await page.clock.fastForward(159000);
  assert.equal(await page.getByRole("button",{name:"드리퍼 분리 완료",exact:true}).isDisabled(),true);
  await page.clock.fastForward(1000);
  assert.equal(await page.getByRole("button",{name:"드리퍼 분리 완료",exact:true}).isEnabled(),true);
  await page.getByRole("button",{name:"드리퍼 분리 완료",exact:true}).click();
  await page.getByRole("button",{name:"이 단계 완료",exact:true}).waitFor();
 }finally{await tab.close();}
 if(isWebKit){
  // Native API smoke: no AudioContext or wakeLock mocking in this page.
  const native=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  native.on("pageerror",e=>errors.push(e.message));
  try{
   await native.goto(url);
   await native.locator('[data-recipe-id="tetsu-neo-2026"]').tap();
   console.log("Native WebKit API availability:",await native.evaluate(()=>({audioContext:typeof AudioContext,wakeLock:!!navigator.wakeLock,secure:isSecureContext})));
   await native.getByRole("button",{name:"소리 확인",exact:true}).tap();
   await native.waitForFunction(()=>/알림음: (켜짐|브라우저 미지원|소리 확인 버튼을 눌러 주세요)/.test(document.querySelector(".assist-status")?.textContent??""));
   console.log("Native sound:",await native.locator(".assist-status").innerText());
   await native.getByRole("button",{name:"추출 시작",exact:true}).tap();
   await native.waitForFunction(()=>/화면 유지: (사용 중|브라우저 미지원|현재 사용 불가)/.test(document.querySelector(".assist-status")?.textContent??""));
   console.log("Native wake lock:",await native.locator(".assist-status").innerText());
   await native.getByRole("button",{name:"일시정지",exact:true}).tap();
   await native.reload();
   await native.getByRole("button",{name:"계속",exact:true}).waitFor();
  }finally{await native.close();}
 }
 assert.deepEqual(errors,[]);
 console.log("Browser smoke passed: catalog, search, variants, scaling, prep, tare, pause, manual completion, mobile width");
}finally{await browser?.close();server.kill();}
