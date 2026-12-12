import test from "node:test";
import assert from "node:assert/strict";
import { auditCatalog, multiServingCandidates, additionalRecipes } from "../src/data/recipes/auditCatalog.ts";
import { validateRecipe, createBrewPlan } from "../src/features/recipes/recipe.ts";
const ids=["tetsu-46","tetsu-neo-2026","anstar-6888","jis-ver2-hot","jis-v60-4-serving-hot","jis-484-15g-2026","yong-light","yong-neo-reverse-switch-hot","yong-neo-reverse-switch-ice","switch-devil","hoffmann-clever-water-first","jis-clever-1-11"];
const get=id=>auditCatalog.find(r=>r.id===id);
test("all twelve stable legacy IDs and original order are preserved",()=>{
  assert.deepEqual(auditCatalog.map(r=>r.id),ids);
  for(const r of auditCatalog){validateRecipe(r);assert.equal(r.review,["tetsu-46","tetsu-neo-2026","anstar-6888","jis-ver2-hot","jis-v60-4-serving-hot","jis-484-15g-2026","yong-light","yong-neo-reverse-switch-hot","yong-neo-reverse-switch-ice","switch-devil","hoffmann-clever-water-first"].includes(r.id)?"confirmed":"draft");assert.ok(r.sources.length);}
});
test("every allowed integer dose reconciles exact cumulative water and pour amounts",()=>{
  for(const r of auditCatalog) {
    const doses=r.dosePolicy.type==="fixed"?[r.dose]:Array.from({length:r.dosePolicy.max-r.dosePolicy.min+1},(_,i)=>r.dosePolicy.min+i);
    for(const d of doses) {
      const p=createBrewPlan(r,d);
      assert.equal(p.steps.reduce((s,x)=>s+(x.waterDelta??0),0),p.water.brew);
      assert.equal(p.steps.at(-1).actualBrewTotal,p.water.brew);
      assert.deepEqual(p.temperature,r.temperature);assert.deepEqual(p.grind,r.grind);
      assert.ok(p.steps.every(s=>s.scaleTarget>=0));
    }
  }
});
test("484 and Anstar core parameters verified from transcripts",()=>{
  const a=get("anstar-6888");
  assert.deepEqual(a.steps.map(s=>s.waterDelta),[60,80,80,80]);
  assert.equal(a.temperature.status,"verified");assert.equal(a.temperature.display,"92℃");
  const j=get("jis-484-15g-2026");
  assert.equal(j.temperature.status,"verified");
  assert.equal(j.temperature.display,"96℃");
  assert.equal(j.review,"confirmed");
  assert.equal(j.brewer,"other");
  assert.deepEqual(j.steps.slice(0,-1).map(s=>s.waterDelta),[40,80,40]);
  assert.deepEqual(j.steps.slice(0,-1).map(s=>s.start),[0,60,120]);
  assert.equal(j.water.brew,160);
  assert.equal(createBrewPlan(j).totalInput,260);
  assert.equal(j.recommendedRoast.display,"약배전~강배전");
  assert.equal(j.recommendedRoast.source.status,"confirmed");
  assert.equal(j.steps.at(-1).trigger,"after-extraction");
  assert.equal(j.steps.at(-1).bypass,100);
  assert.deepEqual(j.timing.range,{min:160,max:180});
  assert.equal(j.timing.targetSeconds,170);
  assert.match(j.steps[2].cue,/40초~1분 뒤 드리퍼 분리/);
  assert.match(j.steps.at(-1).cue,/드리퍼를 분리한 후/);
  assert.match(j.notes.join(" "),/선택적으로/);
  assert.equal(j.grind.original,"공식 분쇄도 미확인");
  assert.ok(j.sources.some(s=>s.status==="confirmed"&&s.label.includes("스크립트 캡처")));
  assert.equal(createBrewPlan(j,18).water.brew,192);
  assert.equal(createBrewPlan(j,18).water.bypass,120);
  assert.deepEqual(createBrewPlan(j,18).timing.range,{min:160,max:180});
});
test("4:6 balanced variant distinct from competition and Devil temperature split unchanged",()=>{
  assert.deepEqual(get("tetsu-46").steps.map(s=>s.waterDelta),[60,60,60,60,60]);
  assert.match(get("tetsu-46").notes.join(" "),/50g\/70g/);
  assert.deepEqual(get("tetsu-46").steps.map(s=>s.start),[0,45,90,130,160]);
  assert.equal(get("tetsu-46").temperature.status,"verified");
  assert.match(get("tetsu-46").temperature.display,/93℃.*88℃.*83℃/);
  assert.equal(get("tetsu-neo-2026").recommendedRoast.display,"약배전");
  assert.equal(get("tetsu-neo-2026").temperature.status,"verified");
  assert.equal(get("tetsu-neo-2026").review,"confirmed");
  assert.match(get("jis-484-15g-2026").notes.join(" "),/40–80–40g/);
  const d=get("switch-devil");
  assert.deepEqual(d.steps.map(s=>s.start),[0,30,75,105]);
  assert.match(d.temperature.display,/75℃/);
});
test("only explicit roast evidence and labeled conversion are populated",()=>{
  assert.deepEqual(auditCatalog.filter(r=>r.recommendedRoast).map(r=>r.id),["tetsu-neo-2026","anstar-6888","jis-484-15g-2026","yong-light","yong-neo-reverse-switch-hot","yong-neo-reverse-switch-ice"]);
  const ref=get("yong-light").grind.references.encore;
  assert.equal(ref.basis,"conversion");assert.ok(ref.sources.some(s=>s.status==="partial"));assert.ok(ref.sources.some(s=>s.status==="confirmed"));
  assert.deepEqual(ref.value,{min:14,max:16});
  assert.equal(get("yong-light").temperature.status,"verified");
  assert.equal(get("yong-light").temperature.display,"92~93℃");
  assert.match(get("yong-light").grind.original,/K-Ultra 6.5~7/);
  assert.equal(get("yong-light").water.bypass,undefined);
  assert.equal(get("hoffmann-clever-water-first").temperature.status,"verified");
  assert.deepEqual(get("hoffmann-clever-water-first").timing.range,{min:195,max:225});
  assert.deepEqual(get("tetsu-46").grind.references.encore.value,{min:20,max:24});
  assert.equal(get("tetsu-46").grind.references.encore.basis,"usage");
  assert.deepEqual(get("yong-neo-reverse-switch-hot").grind.references.encore.value,{min:16,max:18});
  assert.equal(get("yong-neo-reverse-switch-ice").grind.references.encore.value,16);
  assert.deepEqual(auditCatalog.filter(r=>r.grind.references["k-ultra-no-rub"]).map(r=>r.id),["tetsu-neo-2026","anstar-6888","jis-ver2-hot","jis-v60-4-serving-hot"]);
  assert.equal(get("yong-light").grind.references["k-ultra-no-rub"],undefined);
  const e80=get("anstar-6888").grind.references.e80;
  assert.equal(e80.basis,"usage");assert.deepEqual(e80.value,{min:33,max:37});
  assert.deepEqual(auditCatalog.filter(r=>r.grind.references.e80).map(r=>r.id),["anstar-6888","jis-ver2-hot","jis-v60-4-serving-hot"]);
});
test("Hoffmann remains 15/250, 2:00 crust and 2:30 drain; range bypass and ice remain separate",()=>{
  const h=get("hoffmann-clever-water-first");
  assert.equal(h.dose,15);assert.equal(h.water.brew,250);
  assert.equal(h.review,"confirmed");
  assert.equal(h.steps[0].start,0);
  assert.equal(h.steps[0].end,120);
  assert.equal(h.steps[0].waterDelta,250);
  assert.deepEqual(h.steps[0].actions,["pour","add-coffee","stir","wait"]);
  assert.equal(h.recommendedRoast,undefined);
  assert.match(h.steps[0].cue,/섞은 뒤 타이머 시작/);
  assert.equal(h.steps.find(s=>s.id==="crust").start,120);
  assert.equal(h.steps.find(s=>s.id==="drain").start,150);
  assert.deepEqual(createBrewPlan(get("jis-ver2-hot")).totalInput,{min:280,max:300});
  assert.equal(createBrewPlan(get("yong-neo-reverse-switch-ice")).totalInput,null);
});

test("Jung official four-serving and Clever descriptions preserve verified parameters",()=>{
  const f=get("jis-v60-4-serving-hot");
  assert.equal(f.review,"confirmed");
  assert.equal(f.temperature.status,"verified");
  assert.equal(f.dosePolicy.type,"fixed");
  assert.equal(f.water.brew,550);
  assert.deepEqual(f.water.bypass,{min:250,max:350});
  assert.deepEqual(f.steps.slice(0,-1).map(s=>s.waterDelta),[200,200,150]);
  assert.deepEqual(f.steps.slice(0,-1).map(s=>s.start),[0,60,120]);
  const cl=get("jis-clever-1-11");
  assert.equal(cl.review,"draft");
  assert.equal(cl.temperature.status,"app-default");
  assert.equal(cl.temperature.display,"96℃ (구버전 1:12 참고값)");
  assert.equal(cl.recommendedRoast,undefined);
  assert.deepEqual(cl.steps.filter(s=>s.waterDelta).map(s=>s.waterDelta),[40,180]);
  assert.deepEqual(cl.steps.filter(s=>s.waterDelta).map(s=>s.start),[0,30]);
  assert.equal(cl.steps.find(s=>s.actions.includes("open")).start,150);
  assert.deepEqual(cl.steps[0].actions,["add-coffee","close","pour","stir","wait"]);
  assert.equal(cl.steps.filter(s=>s.actions.includes("stir")).length,2);
  assert.equal(cl.steps.find(s=>s.id==="stir").start,60);
  assert.match(cl.steps.find(s=>s.id==="stir").cue,/뚜껑을 닫고/);
  assert.match(cl.steps.find(s=>s.id==="drain").cue,/완전히 빠질 때까지/);
  assert.match(cl.timing.note,/실제 배수 완료까지/);
  assert.match(cl.grind.original,/빠르면 가늘게, 느리면 굵게/);
  assert.equal(cl.steps.at(-1).trigger,"after-extraction");
  assert.match(cl.steps.at(-1).cue,/실제 완전 배수 이후/);
  assert.ok(cl.sources.some(s=>s.status==="confirmed"&&s.label.includes("스크립트 캡처 6장")));
  assert.deepEqual(cl.timing.range,{min:200,max:220});
  assert.deepEqual(createBrewPlan(cl,40).water,{brew:440,bypass:{min:160,max:200}});
  assert.equal(cl.dose,20);
  assert.equal(cl.water.brew,220);
  assert.deepEqual(cl.water.bypass,{min:80,max:100});
  assert.ok(cl.sources.some(s=>s.status==="confirmed"&&s.url.endsWith("JWHanqQ5MsQ")));
  assert.match(cl.notes.join(" "),/1–4인분/);
});

test("Anstar, Neo Switch and Devil transcript conditions and evidence boundaries",()=>{
  const a=get("anstar-6888"), h=get("yong-neo-reverse-switch-hot"), i=get("yong-neo-reverse-switch-ice"), d=get("switch-devil");
  assert.equal(d.review,"confirmed");
  assert.equal(d.temperature.status,"verified");
  assert.equal(d.recommendedRoast,undefined);
  assert.match(a.grind.original,/EK43 14.5/);
  assert.equal(a.review,"confirmed");
  assert.equal(a.recommendedRoast.display,"약배전~중배전");
  assert.equal(a.recommendedRoast.source.status,"confirmed");
  assert.ok(a.recommendedRoast.source.url.endsWith("/736817"));
  assert.deepEqual(a.steps.map(s=>s.start),[0,30,60,90]);
  assert.match(a.steps[0].cue,/자연 냉각/);
  assert.ok(a.steps.every(s=>!s.actions.includes("stir")));
  assert.match(a.notes.join(" "),/다크 로스팅 비권장/);
  assert.match(a.notes.join(" "),/ICE의 86℃와 혼동 금지/);
  assert.match(a.notes.join(" "),/80\/100\/120\/100g/);
  assert.deepEqual(createBrewPlan(a,40).steps.map(s=>s.waterDelta),[120,160,160,160]);
  assert.equal(createBrewPlan(a,40).temperature.display,"92℃");
  assert.deepEqual(a.timing.range,{min:130,max:160});
  assert.match(a.notes.join(" "),/3:20 초과 지양/);
  assert.deepEqual(h.steps.filter(s=>s.waterDelta).map(s=>s.waterDelta),[30,30,110,60]);
  assert.deepEqual(i.steps.filter(s=>s.waterDelta).map(s=>s.waterDelta),[30,30,60,30]);
  assert.deepEqual(h.timing.range,{min:210,max:240});
  assert.deepEqual(i.timing.range,{min:180,max:200});
  assert.equal(i.water.ice,null);
  assert.equal(h.review,"confirmed");
  assert.equal(i.review,"confirmed");
  assert.equal(i.dose,15);
  assert.equal(i.water.brew,150);
  assert.equal(i.timing.targetSeconds,195);
  assert.match(i.timing.note,/시연 약 3:15/);
  assert.equal(h.timing.targetSeconds,230);
  assert.match(h.timing.note,/3:50 드리퍼 분리/);
  assert.deepEqual(i.steps.filter(s=>s.waterDelta).map(s=>s.start),[0,60,100,135]);
  assert.equal(i.steps.find(s=>s.id==="release").start,90);
  assert.equal(i.steps.find(s=>s.id==="open").start,150);
  assert.match(i.steps.find(s=>s.id==="tare").cue,/영점 재설정/);
  assert.match(i.steps.find(s=>s.id==="ice").cue,/뜨거운 서버에 얼음을 직접 넣지 않음/);
  assert.equal(i.steps.at(-1).id,"ice");
  assert.equal(i.steps.at(-1).trigger,"after-extraction");
  assert.equal(i.steps.at(-1).ice,null);
  assert.match(i.grind.original,/3~4클릭 곱게/);
  assert.ok(i.sources.some(s=>s.status==="confirmed"&&s.label.includes("ICE 전체 자동 전사")));
  assert.ok(h.sources.some(s=>s.status==="confirmed"&&s.label.includes("HOT 전체 자동 전사")));
  for(const r of [h,i]){
    const plan=createBrewPlan(r);
    assert.deepEqual(r.steps.filter(s=>s.actions.includes("tare")).map(s=>s.start),[0,30]);
    assert.deepEqual(plan.steps.filter(s=>s.actions.includes("tare")).map(s=>s.scaleTarget),[0,0]);
    assert.equal(plan.steps.find(s=>s.id==="prewater-tare").actualBrewTotal,30);
    assert.equal(plan.steps.find(s=>s.id==="p2").scaleTarget,30);
    assert.equal(plan.steps.find(s=>s.id==="p4").scaleTarget,r.water.brew-30);
    assert.equal(createBrewPlan(r,30).steps.find(s=>s.id==="p4").scaleTarget,2*(r.water.brew-30));
  }
  assert.match(i.notes.join(" "),/01 사이즈 필터가 02보다/);
  assert.ok(i.sources.some(s=>s.status==="confirmed"&&s.label.includes("숏폼 전체 자동 전사")));
  for(const [r,url] of [[h,"mEVvv-QWr0A"],[i,"wGPYZ52lCg4"]]){
    assert.equal(r.temperature.status,"verified");
    assert.equal(r.temperature.display,"92℃");
    assert.equal(r.recommendedRoast.display,"약배전");
    assert.equal(r.recommendedRoast.source.status,"confirmed");
    assert.ok(r.recommendedRoast.source.url.endsWith(url));
    assert.match(r.grind.original,/0.5~1 더 곱게/);
    assert.equal(r.grind.references["k-ultra-no-rub"],undefined);
    assert.match(r.notes.join(" "),/영점 재설정/);
  }
  assert.equal(h.water.bypass,10);
  assert.equal(h.steps.at(-1).bypass,10);
  assert.equal(h.steps.at(-1).trigger,"after-extraction");
  assert.equal(createBrewPlan(h).totalInput,240);
  assert.equal(createBrewPlan(h,18).water.bypass,12);
  assert.equal(createBrewPlan(h).steps.find(s=>s.id==="p3").scaleTarget,140);
  assert.equal(createBrewPlan(i).steps.find(s=>s.id==="p4").scaleTarget,120);
  assert.match(i.notes.join(" "),/180–200g을 원본에 적용하지 않/);
  assert.equal(d.water.brew,280);
  assert.deepEqual(d.steps.filter(s=>s.waterDelta).map(s=>s.waterDelta),[60,60,160]);
  assert.match(d.temperature.display,/93℃.*75℃/);
  assert.match(d.grind.original,/20클릭/);
  assert.match(d.timing.note,/잔수가 남아 있어도 3:00에 추출 종료 가능/);
  assert.equal(d.timing.targetSeconds,180);
  assert.match(d.steps.at(-1).cue,/잔수가 남아 있어도 추출을 중단해도 됨/);
  assert.equal(d.water.bypass,undefined);
  assert.match(d.grind.original,/크랭크가 자연스럽게 멈추는 영점/);
  assert.match(d.notes.join(" "),/60\/60g 기본 배분은 공개 직후 재현 자료/);
  assert.ok(d.sources.some(s=>s.status==="confirmed"&&s.label.includes("자막 캡처")));
  assert.deepEqual(createBrewPlan(d,25).steps.filter(s=>s.waterDelta).map(s=>s.waterDelta),[75,75,200]);
  assert.equal(createBrewPlan(d,25).temperature.display,d.temperature.display);
  assert.ok(d.sources.some(s=>s.url.includes("M.1677064202.A.C4A")&&s.status==="partial"));
  assert.ok(d.sources.some(s=>s.url.includes("timer.coffee")&&s.status==="partial"));
  assert.ok(d.sources.some(s=>s.url==="https://philocoffea.com/products/145201449"&&s.status==="confirmed"));
  assert.ok(d.sources.some(s=>s.url.endsWith("gC8K40kZ_6E")&&s.status==="confirmed"));
  assert.ok(a.sources.some(s=>s.url.endsWith("uZs78TPm7ws")&&s.status==="confirmed"));
});

test("Neo and Alpha transcripts confirm timelines with source limits",()=>{
  const n=get("tetsu-neo-2026"), a=get("yong-light");
  assert.equal(n.review,"confirmed");
  assert.deepEqual(n.steps.map(s=>s.start),[0,30,45,60,75,90,105,120,135,150]);
  assert.deepEqual(n.steps.map(s=>s.waterDelta),Array(10).fill(30));
  assert.equal(n.timing.targetSeconds,210);
  assert.match(n.notes.join(" "),/첫 뜸 30초 및 이후 15초 간격/);
  assert.match(n.grind.original,/40클릭이 안정적인 시작값/);
  assert.match(n.timing.note,/실제 방울이 떨어지는 것이 끝날 때까지/);
  assert.match(n.steps[0].cue,/30초 뜸들이기/);
  assert.match(n.steps.at(-1).cue,/실제 배수 완료까지/);
  assert.equal(n.recommendedRoast.display,"약배전");
  assert.ok(n.sources.some(s=>s.status==="confirmed"&&s.label.includes("번역 자막 캡처")));
  assert.ok(n.sources.some(s=>s.status==="confirmed"&&s.label.includes("일본어 전체 자동 전사")));
  assert.match(n.recommendedRoast.source.label,/일본어 전체 자동 전사/);
  assert.match(n.notes.join(" "),/클릭 수를 줄여 더 곱게/);
  assert.match(n.notes.join(" "),/필수 스월링·교반 단계로 추가하지 않음/);
  assert.match(n.notes.join(" "),/V60과 NEO이며 플랫바텀은 당시 미검증/);
  assert.ok(n.steps.every(s=>!s.actions.includes("stir")));
  assert.equal(n.dose,20);
  assert.equal(n.water.brew,300);
  assert.equal(n.temperature.display,"95~96℃");
  assert.match(n.notes.join(" "),/15g\/225g/);
  assert.equal(createBrewPlan(n,15).water.brew,225);
  assert.equal(createBrewPlan(n,15).steps.reduce((sum,s)=>sum+(s.waterDelta??0),0),225);
  assert.deepEqual(createBrewPlan(n,15).grind,n.grind);
  assert.equal(a.review,"confirmed");
  assert.deepEqual(a.steps.map(s=>s.start),[0,40,75,105]);
  assert.deepEqual(a.steps.map(s=>s.waterDelta),[40,70,80,40]);
  assert.equal(a.timing.targetSeconds,150);
  assert.equal(a.timing.range,undefined);
  assert.match(a.timing.note,/강제 종료 아님/);
  assert.match(a.steps.at(-1).cue,/3\/4 지점부터 중앙 주입/);
  assert.equal(a.water.bypass,undefined);
  assert.equal(createBrewPlan(a).totalInput,230);
  assert.equal(createBrewPlan(a,30).totalInput,460);
  assert.ok(a.steps.every(s=>s.trigger!=="after-extraction"));
  assert.match(a.grind.original,/26클릭부터/);
  assert.match(a.notes.join(" "),/가수 10g은 미언급/);
  assert.ok(a.sources.some(s=>s.status==="confirmed"&&s.label.includes("전체 스크립트")));
  assert.ok(a.sources.some(s=>s.url.endsWith("pBvfOuIn9b8")&&s.status==="unreviewed"));
});

test("Jung revision boundaries keep legacy and second-hand parameters out of official fields",()=>{
  const v=get("jis-ver2-hot"), j=get("jis-484-15g-2026"), cl=get("jis-clever-1-11");
  assert.equal(v.review,"confirmed");
  assert.equal(v.grind.original,"950–1050μm (공식 설명란)");
  assert.equal(v.recommendedRoast,undefined);
  assert.equal(v.temperature.status,"verified");
  assert.equal(v.temperature.display,"90℃ 이상");
  assert.equal(v.dose,18);
  assert.equal(v.water.brew,220);
  assert.deepEqual(v.water.bypass,{min:60,max:80});
  assert.deepEqual(v.timing.range,{min:150,max:170});
  assert.match(v.timing.note,/25~30초/);
  assert.match(v.timing.note,/3:00 이내/);
  assert.match(v.notes.join(" "),/70g부터 시작/);
  assert.match(v.notes.join(" "),/약배전~강배전 모두 적용 가능/);
  assert.match(v.notes.join(" "),/서버 얼음 최소 60g 이상/);
  assert.ok(v.tags.includes("Steadfast"));
  assert.ok(v.sources.some(s=>s.status==="confirmed"&&s.label.includes("스크립트 캡처 7장")));
  assert.deepEqual(createBrewPlan(v,36).water,{brew:440,bypass:{min:120,max:160}});
  assert.deepEqual(v.steps.slice(0,-1).map(s=>s.start),[0,40,70,100]);
  assert.deepEqual(v.steps.slice(0,-1).map(s=>s.waterDelta),[40,60,60,60]);
  assert.match(v.notes.join(" "),/950–1050μm/);
  assert.match(v.notes.join(" "),/C40 26클릭/);
  assert.equal(j.review,"confirmed");
  assert.equal(j.temperature.status,"verified");
  assert.equal(j.temperature.display,"96℃");
  assert.equal(j.grind.original,"공식 분쇄도 미확인");
  assert.ok(j.sources.some(s=>s.url==="https://lounge.eoseye.com/STORIES/20221123.html"&&s.status==="partial"));
  assert.match(j.notes.join(" "),/2026년 15g 버전의 직접 시연 근거는 아님/);
  assert.equal(cl.review,"draft");
  assert.match(cl.notes.join(" "),/95–98℃/);
  assert.match(cl.notes.join(" "),/4–5배/);
});

test("Yong 180-degree two-serving candidates preserve separate original doses and legacy catalog",()=>{
  assert.equal(auditCatalog.length,12);
  assert.equal(multiServingCandidates.length,3);
  const yong=multiServingCandidates.filter(r=>r.groupId==="yong-reverse-2-serving");
  const [h,i]=yong;
  assert.deepEqual(yong.map(r=>r.id),["yong-reverse-2-serving-hot","yong-reverse-2-serving-ice"]);
  for(const r of yong){
    validateRecipe(r);
    assert.equal(r.review,"confirmed");
    assert.equal(r.dosePolicy.type,"fixed");
    assert.equal(r.temperature.display,"초반 100℃ → 후반 80℃");
    assert.equal(r.recommendedRoast.display,"약배전");
    assert.equal(r.recommendedRoast.source.status,"confirmed");
    assert.match(r.notes.join(" "),/최종 푸어 1:40 표기/);
    assert.equal(r.grind.references.encore.basis,"conversion");
    assert.equal(r.grind.references["k-ultra-no-rub"],undefined);
    assert.equal(r.grind.references.e80,undefined);
    assert.equal(r.steps[0].trigger,"before-extraction");
    assert.equal(r.steps[0].waterDelta,undefined);
    assert.deepEqual(r.steps.filter(s=>s.actions.includes("tare")).map(s=>s.start),[0,10]);
    assert.deepEqual(r.timing.range,{min:210,max:240});
    assert.throws(()=>createBrewPlan(r,r.dose+1),/Dose outside/);
    const p=createBrewPlan(r);
    assert.equal(p.steps.reduce((sum,s)=>sum+(s.waterDelta??0),0),r.water.brew);
    assert.deepEqual(p.steps.filter(s=>s.actions.includes("tare")).map(s=>s.scaleTarget),[0,0]);
    assert.equal(p.steps.find(s=>s.id==="p2").scaleTarget,40);
    assert.equal(p.steps.find(s=>s.id==="p3").scaleTarget,r.water.brew-40);
    assert.equal(p.steps.at(-1).trigger,"after-extraction");
  }
  assert.equal(h.dose,25);assert.equal(i.dose,30);
  assert.equal(h.water.brew,360);assert.equal(i.water.brew,300);
  assert.deepEqual(h.steps.filter(s=>s.waterDelta).map(s=>s.waterDelta),[40,40,280]);
  assert.deepEqual(i.steps.filter(s=>s.waterDelta).map(s=>s.waterDelta),[40,40,220]);
  assert.deepEqual(h.steps.filter(s=>s.waterDelta).map(s=>s.start),[0,40,110]);
  assert.deepEqual(i.steps.filter(s=>s.waterDelta).map(s=>s.start),[0,40,115]);
  assert.match(h.steps.find(s=>s.id==="p3").cue,/290g부터 센터 푸어/);
  assert.deepEqual(h.water.bypass,{min:25,max:50});assert.deepEqual(createBrewPlan(h).totalInput,{min:385,max:410});
  assert.deepEqual(h.steps.at(-1).bypass,{min:25,max:50});
  assert.match(h.grind.original,/EK43 12.5.*26클릭.*0.5~1 굵게/);
  assert.match(i.grind.original,/EK43 11.5.*24클릭.*0.5~1 곱게/);
  assert.match(h.timing.note,/4:30까지 허용/);
  assert.match(i.timing.note,/4분 \/ 30초는 모호/);
  assert.match(h.steps.at(-1).cue,/미희석 가능/);
  assert.equal(i.water.ice,null);assert.equal(createBrewPlan(i).totalInput,null);
  assert.match(i.notes.join(" "),/238g/);
});

test("Jung V60 four-serving HOT and ICE stay distinct; excluded recipes do not enter catalog",()=>{
  const hot=get("jis-v60-4-serving-hot"), ice=multiServingCandidates.find(r=>r.id==="jis-v60-4-serving-ice");
  assert.equal(hot.groupId,ice.groupId);
  assert.match(hot.grind.original,/일반 V60보다 약간 굵게/);
  assert.equal(hot.water.brew,550);
  assert.deepEqual(hot.water.bypass,{min:250,max:350});
  assert.equal(ice.water.ice,300);
  assert.equal(ice.water.bypass,undefined);
  assert.equal(ice.steps[0].trigger,"before-extraction");
  assert.equal(createBrewPlan(ice).totalInput,850);
  assert.deepEqual(ice.steps.filter(s=>s.waterDelta).map(s=>s.waterDelta),[200,200,150]);
  assert.deepEqual(ice.steps.filter(s=>s.waterDelta).map(s=>s.start),[0,60,120]);
  validateRecipe(ice);
  assert.equal(ice.review,"confirmed");
  assert.equal(ice.dosePolicy.type,"fixed");
  assert.equal(ice.recommendedRoast,undefined);
  assert.throws(()=>createBrewPlan(ice,ice.dose+1),/Dose outside/);
  assert.ok(ice.sources.some(s=>s.status==="confirmed"&&s.label.includes("합본 자동 전사")));
  const combined=[...auditCatalog,...multiServingCandidates,...additionalRecipes];
  assert.equal(combined.length,18);
  assert.equal(new Set(combined.map(r=>r.id)).size,18);
  assert.equal(combined.filter(r=>r.review==="confirmed").length,16);
  assert.ok(combined.every(r=>r.brewer!=="french-press"&&!r.id.includes("french-press")));
});

test("Jung Ver2 description confirms HOT and separate ICE with unbounded ice minimum",()=>{
  const h=get("jis-ver2-hot"), i=additionalRecipes.find(r=>r.id==="jis-ver2-ice");
  assert.equal(additionalRecipes.length,3);
  for(const r of [h,i]){
    validateRecipe(r);
    assert.equal(r.review,"confirmed");
    assert.equal(r.groupId,"jis-ver2");
    assert.equal(r.temperature.display,"90℃ 이상");
    assert.equal(r.grind.original,"950–1050μm (공식 설명란)");
    assert.equal(r.recommendedRoast,undefined);
    assert.ok(r.sources.some(s=>s.status==="confirmed"&&s.label.includes("영상 설명란")));
    assert.deepEqual(r.steps.filter(s=>s.waterDelta).map(s=>s.start),[0,40,70,100]);
  }
  assert.deepEqual(i.steps.filter(s=>s.waterDelta).map(s=>s.waterDelta),[40,60,60,40]);
  assert.equal(i.water.brew,200);
  assert.equal(i.water.bypass,undefined);
  assert.equal(i.water.ice,null);
  assert.equal(i.water.iceMinimum,60);
  assert.equal(i.steps[0].trigger,"before-extraction");
  assert.equal(i.steps.at(-1).trigger,"after-extraction");
  assert.match(i.steps.at(-1).cue,/물로 희석하지 않음/);
  assert.equal(createBrewPlan(i).totalInput,null);
  assert.equal(createBrewPlan(i,36).water.iceMinimum,120);
  assert.equal(createBrewPlan(i,10).water.iceMinimum,34);
  assert.equal(createBrewPlan(i,10).steps[0].iceMinimum,34);
  for(let dose=8;dose<=40;dose++){
    const p=createBrewPlan(i,dose);
    assert.equal(p.steps.reduce((sum,s)=>sum+(s.waterDelta??0),0),p.water.brew);
    assert.equal(p.water.iceMinimum,Math.ceil(60*dose/18));
    assert.equal(p.steps[0].iceMinimum,p.water.iceMinimum);
    assert.equal(p.totalInput,null);
  }
});

test("Jung Clever separate ICE and HOT use explicitly labeled legacy temperature reference",()=>{
  const h=get("jis-clever-1-11"), i=additionalRecipes.find(r=>r.id==="jis-clever-1-11-ice");
  for(const r of [h,i]){
    validateRecipe(r);
    assert.equal(r.review,"draft");
    assert.equal(r.groupId,"jis-clever-1-11");
    assert.equal(r.temperature.status,"app-default");
    assert.equal(r.temperature.display,"96℃ (구버전 1:12 참고값)");
    assert.ok(r.sources.some(s=>s.status==="confirmed"&&s.label.includes("구버전 클레버 1:12")));
    assert.deepEqual(r.grind.references,{});
    assert.equal(r.recommendedRoast,undefined);
    assert.match(r.grind.original,/공식 수치 미확인/);
    assert.ok(r.sources.some(s=>s.status==="confirmed"&&s.label.includes("설명란 및 전체 자동 전사")));
    assert.deepEqual(r.timing.range,{min:200,max:220});
    assert.deepEqual(r.steps.filter(s=>s.waterDelta).map(s=>s.waterDelta),[40,180]);
    assert.deepEqual(r.steps.filter(s=>s.waterDelta).map(s=>s.start),[0,30]);
    assert.equal(r.steps.find(s=>s.id==="stir").start,60);
    assert.equal(r.steps.find(s=>s.id==="drain").start,150);
    assert.match(r.steps.find(s=>s.id==="drain").cue,/완전히 빠질 때까지/);
  }
  assert.deepEqual(h.water.bypass,{min:80,max:100});
  assert.equal(i.water.ice,100);
  assert.equal(i.water.bypass,undefined);
  assert.equal(i.steps[0].trigger,"before-extraction");
  assert.equal(createBrewPlan(i).totalInput,320);
  assert.deepEqual(createBrewPlan(i,30).water,{brew:330,ice:150});
  for(let dose=8;dose<=40;dose++){
    const p=createBrewPlan(i,dose);
    assert.equal(p.water.brew,11*dose);
    assert.equal(p.water.ice,5*dose);
    assert.equal(p.totalInput,16*dose);
    assert.equal(p.steps[0].ice,5*dose);
    assert.deepEqual(p.steps.filter(s=>s.waterDelta).map(s=>s.waterDelta),[2*dose,9*dose]);
  }
  assert.throws(()=>createBrewPlan(i,80),/Dose outside/);
});

test("Jung 484 full transcript confirms 80-degree optional dilution and independent ICE",()=>{
  const h=get("jis-484-15g-2026"), i=additionalRecipes.find(r=>r.id==="jis-484-15g-2026-ice");
  for(const r of [h,i]){
    validateRecipe(r);
    assert.equal(r.review,"confirmed");
    assert.equal(r.groupId,"jis-484-15g-2026");
    assert.equal(r.dose,15);
    assert.equal(r.water.brew,160);
    assert.equal(r.temperature.display,"96℃");
    assert.equal(r.grind.original,"공식 분쇄도 미확인");
    assert.equal(r.recommendedRoast.display,"약배전~강배전");
    assert.deepEqual(r.timing.range,{min:160,max:180});
    assert.deepEqual(r.steps.filter(s=>s.waterDelta).map(s=>s.waterDelta),[40,80,40]);
    assert.deepEqual(r.steps.filter(s=>s.waterDelta).map(s=>s.start),[0,60,120]);
    assert.match(r.steps.find(s=>s.id==="p3").cue,/완전 배수를 기다리는 조건이 아님/);
    assert.ok(r.sources.some(s=>s.status==="confirmed"&&s.label.includes("설명란 및 전체 자동 전사")));
  }
  assert.match(h.steps.at(-1).cue,/80℃ 후가수 권장/);
  assert.match(h.steps.at(-1).cue,/취향에 따라 증감/);
  assert.equal(h.water.bypass,100);
  assert.equal(i.water.ice,100);
  assert.equal(i.water.bypass,undefined);
  assert.equal(i.steps[0].trigger,"before-extraction");
  assert.equal(createBrewPlan(i).totalInput,260);
  assert.deepEqual(createBrewPlan(i,30).water,{brew:320,ice:200});
  assert.equal(createBrewPlan(h).totalInput,260);
  assert.match(h.notes.join(" "),/20g 원형에서 도징을 15g으로 줄일 때 물량 비례 축소 대신/);
});

test("static grinder references preserve source distinctions and original recipe scaling",()=>{
  const all=[...auditCatalog,...multiServingCandidates,...additionalRecipes];
  const find=id=>all.find(r=>r.id===id);
  assert.equal(all.length,18);
  assert.equal(find("tetsu-neo-2026").grind.references["k-ultra-no-rub"].value,10.0);
  assert.equal(find("tetsu-neo-2026").grind.references["k-ultra-no-rub"].sources[0].status,"confirmed");
  assert.equal(find("tetsu-neo-2026").grind.references["k-ultra-no-rub"].basis,"usage");
  assert.equal(find("tetsu-neo-2026").grind.references.encore,undefined);
  assert.deepEqual(find("switch-devil").grind.references.encore.value,{min:11,max:12});
  assert.deepEqual(find("yong-reverse-2-serving-hot").grind.references.encore.value,{min:16,max:18});
  assert.deepEqual(find("yong-reverse-2-serving-ice").grind.references.encore.value,{min:14,max:16});
  assert.deepEqual(find("anstar-6888").grind.references.e80.value,{min:33,max:37});
  assert.equal(find("anstar-6888").grind.references.e80.basis,"usage");
  for(const [hot,ice] of [["jis-ver2-hot","jis-ver2-ice"],["jis-v60-4-serving-hot","jis-v60-4-serving-ice"]]){
    assert.deepEqual(find(hot).grind,find(ice).grind);
    for(const ref of Object.values(find(hot).grind.references)){
      assert.equal(ref.basis,"conversion");
      assert.match(ref.note,/낮은 신뢰도/);
      assert.ok(ref.sources.some(s=>s.url.includes("defaultCoffeeProfiles.ts")&&s.status==="partial"));
    }
  }
  for(const id of ["jis-clever-1-11","jis-clever-1-11-ice"])assert.deepEqual(find(id).grind.references,{});
  for(const id of ["jis-484-15g-2026","jis-484-15g-2026-ice"])assert.deepEqual(find(id).grind.references.encore.value,{min:17,max:19});
  for(const r of all){
    validateRecipe(r);
    assert.deepEqual(createBrewPlan(r).grind,r.grind);
    if(r.dosePolicy.type==="scalable")assert.deepEqual(createBrewPlan(r,r.dosePolicy.min).grind,r.grind);
  }
});

test("uncalibrated external K-Ultra settings never become personal defaults",()=>{
 const all=[...auditCatalog,...multiServingCandidates,...additionalRecipes];
 const find=id=>all.find(r=>r.id===id);
 for(const [id,value] of [["tetsu-46",{min:8,max:9.5}],["jis-484-15g-2026",7],["yong-light",{min:6.5,max:7}],["yong-neo-reverse-switch-hot",{min:7,max:7.5}]]){
  const r=find(id);validateRecipe(r);
  assert.equal(r.grind.references["k-ultra-no-rub"],undefined);
  assert.equal(r.grind.externalReferences[0].calibrationStatus,"unknown");
  assert.deepEqual(r.grind.externalReferences[0].value,value);
  assert.deepEqual(createBrewPlan(r).grind,r.grind);
 }
 assert.equal(find("jis-484-15g-2026-ice").grind.externalReferences,undefined);
 assert.equal(find("yong-neo-reverse-switch-ice").grind.externalReferences,undefined);
 assert.equal(find("tetsu-neo-2026").grind.references["k-ultra-no-rub"].value,10);
 const invalid=structuredClone(find("tetsu-46"));invalid.grind.externalReferences[0].calibrationStatus="confirmed";
 assert.throws(()=>validateRecipe(invalid),/Invalid external grind calibration/);
});
