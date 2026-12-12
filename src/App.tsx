import React, { useEffect, useMemo, useRef, useState } from "react";
import type { Amount, BrewPlan, Grinder, GrindReference, Recipe, ScaledStep } from "./features/recipes/recipe.ts";
import { createBrewPlan } from "./features/recipes/recipe.ts";
import { inputSummary, brewInstruction, temperatureLines } from "./features/recipes/displayText.ts";
import { dripperLabel, filterRecipes, recipes, variants } from "./data/recipes/catalog.ts";
import type { RecipeFilter } from "./data/recipes/catalog.ts";
import { finishExtraction, formatTime, initialClock, nextPost, partition, pause, seconds, start, stepTime, timerView, timelineProgress } from "./features/timer/clock.ts";
import { SESSION_KEY, PREFERENCES_KEY, defaultPreferences, parsePreferences, parseSession, saveSession, clearSession } from "./features/timer/session.ts";
import type { Preferences, Session } from "./features/timer/session.ts";
import { useWakeLock, useStageSound } from "./features/timer/useBrewAssist.ts";
import { LIBRARY_KEY, emptyLibrary, parseLibrary, parseGrindInput, saveLibrary, sortFavorites, toggleFavorite, setPersonalGrind, setRecipeOrder, moveVisibleOrder } from "./features/library/personalLibrary.ts";
import type { PersonalLibrary } from "./features/library/personalLibrary.ts";
import {useRecipeDrag} from "./features/library/useRecipeDrag.ts";
type LibraryProps={library:PersonalLibrary;onFavorite:(id:string)=>void;onGrind:(id:string,g:Grinder,n:number|null)=>boolean;libraryError:string;onOrder:(ids:string[]|null)=>boolean};

const grinderNames: Record<Grinder,string>={"k-ultra-no-rub":"K-Ultra · 비접촉 영점",encore:"Baratza Encore",e80:"Holzklotz E80"};
const brewerNames:Record<Recipe["brewer"],string>={v60:"V60",neo:"NEO",clever:"클레버",switch:"스위치","neo-switch":"NEO 스위치",other:"기타 드리퍼"};
const actionNames: Record<ScaledStep["actions"][number],string>={pour:"물 붓기",wait:"대기",stir:"저어 주기",open:"밸브 열기",close:"밸브 닫기",tare:"저울 0g 맞추기", "add-coffee":"원두 넣기",bypass:"후가수",ice:"얼음",finish:"마무리"};
const amount=(a:Amount|undefined|null,decimal=false)=>a===null?"정해진 양 없음":a===undefined?"—":typeof a==="number"?(decimal?a.toFixed(1):String(a)):(decimal?a.min.toFixed(1):a.min)+"~"+(decimal?a.max.toFixed(1):a.max);
const grams=(a:Amount|undefined|null)=>a==null?amount(a):amount(a)+"g";
const iceText=(w:BrewPlan["water"])=>w.iceMinimum!==undefined?"최소 "+w.iceMinimum+"g":grams(w.ice);
const basis=(r:GrindReference)=>r.basis==="direct"?"직접 추천":r.basis==="usage"?(r.calibration.includes("개인")?"개인 사용값":"실사용 참고"):"예상 분쇄도";
const optionalBypass=new Set(["yong-neo-reverse-switch-hot","yong-reverse-2-serving-hot"]);

function SourceLinks({sources}:{sources:readonly Recipe["sources"][number][]}){
  return <ul className="sources">{sources.map((s,i)=><li key={s.url+i}><a href={s.url} target="_blank" rel="noreferrer">{brewInstruction(s.label)}</a><span className="source-status">{s.status==="confirmed"?"자료 확인":s.status==="partial"?"일부 확인":"확인 전"}</span>{s.location&&<small>{s.location}</small>}</li>)}</ul>;
}
function PersonalGrindEditor({grinder,value,disabled,onSave}:{grinder:Grinder;value:number|undefined;disabled:boolean;onSave:(n:number|null)=>boolean}){
  const [draft,setDraft]=useState(value===undefined?"":amount(value,grinder==="k-ultra-no-rub"));
  const [notice,setNotice]=useState("");
  const savedText=value===undefined?"":amount(value,grinder==="k-ultra-no-rub");
  const previousSaved=useRef(savedText);
  useEffect(()=>{
    const previous=previousSaved.current;
    previousSaved.current=savedText;
    if(previous!==savedText) setDraft(current=>current===previous?savedText:current);
  },[savedText]);
  const parsed=parseGrindInput(grinder,draft);
  return <form className="personal-grind" onSubmit={e=>{e.preventDefault();if(disabled||parsed===null)return;if(onSave(parsed)){setDraft(amount(parsed,grinder==="k-ultra-no-rub"));setNotice("개인 분쇄도를 저장했습니다.");}else setNotice("저장 실패 · 브라우저 저장소를 확인하세요.");}}>
    <label htmlFor="personal-grind">내 분쇄도</label>
    <div className="grind-edit-row"><input id="personal-grind" type="text" inputMode={grinder==="k-ultra-no-rub"?"decimal":"numeric"} value={draft} placeholder={grinder==="k-ultra-no-rub"?"예: 7.5":"예: 20"} disabled={disabled} maxLength={8} onChange={e=>{setDraft(e.target.value);setNotice("");}}/><button type="submit" disabled={disabled||parsed===null}>저장</button>{value!==undefined&&<button type="button" disabled={disabled} onClick={()=>{if(onSave(null)){setDraft("");setNotice("개인값을 초기화했습니다.");}else setNotice("초기화하지 못했습니다.");}}>초기화</button>}</div>
    <small className="muted">{grinder==="k-ultra-no-rub"?"비접촉 영점 · 소수 첫째 자리":grinder==="encore"?"기본형 Encore · 0~40 정수":"E80 · 정수 Step"} · 해당 레시피에만 저장</small>
    {draft.trim()&&parsed===null&&<p className="reference">유효한 분쇄도 숫자를 입력하세요.</p>}{notice&&<p role="status" className="muted">{notice}</p>}
  </form>;
}
function GrinderPanel({plan,grinder,setGrinder,disabled,editDisabled,personal,onSave}:{plan:BrewPlan;grinder:Grinder;setGrinder:(g:Grinder)=>void;disabled:boolean;editDisabled:boolean;personal:number|undefined;onSave:(n:number|null)=>boolean}){
  const ref=plan.grind.references[grinder];
  return <section className="panel"><div className="section-heading"><h2>분쇄도</h2><label className="sr-only" htmlFor="grinder">그라인더</label><select id="grinder" value={grinder} disabled={disabled} onChange={e=>setGrinder(e.target.value as Grinder)}>{Object.entries(grinderNames).map(([id,name])=><option key={id} value={id}>{name}</option>)}</select></div>
    <div className="grind-main"><span className="eyebrow">{personal!==undefined?"내 저장값":ref?basis(ref):"참고 분쇄도"}</span><strong>{personal!==undefined?amount(personal,grinder==="k-ultra-no-rub"):ref?amount(ref.value,grinder==="k-ultra-no-rub"):"미확인"}</strong><small>{personal!==undefined?grinderNames[grinder]:ref?.basis==="conversion"?"추정한 값입니다. 맛과 추출 시간에 맞춰 조절하세요.":ref?.basis==="usage"?"실제 사용 사례를 참고한 값입니다.":ref?"추천 출처를 아래에서 확인할 수 있습니다.":""}</small></div>
    {personal!==undefined&&<p className="muted">기존 참고값: {ref?amount(ref.value,grinder==="k-ultra-no-rub")+" · "+basis(ref):"미확인"}</p>}
    <PersonalGrindEditor key={plan.recipeId+":"+grinder} grinder={grinder} value={personal} disabled={editDisabled} onSave={onSave}/>
    {!ref&&<p className="muted">아직 이 그라인더의 참고값이 없습니다. 원본 분쇄도와 물이 빠지는 시간을 참고하세요.</p>}
    <p><b>바리스타의 분쇄도 안내</b><br/>{brewInstruction(plan.grind.original)}</p>
    {grinder==="k-ultra-no-rub"&&plan.grind.externalReferences?.map((r,i)=><div key={i} className="external"><b>다른 사용자 참고값 · 영점 다를 수 있음</b><strong>{amount(r.value,true)}</strong><small>{basis(r)} · 같은 숫자라도 영점에 따라 분쇄도가 다를 수 있습니다.</small><details><summary>사용 사례 및 출처</summary><p className="muted">{r.calibration}</p>{r.note&&<p className="muted">{r.note}</p>}<SourceLinks sources={r.sources}/></details></div>)}
    {ref&&<details><summary>분쇄도 출처 및 기준</summary><p className="muted">{ref.calibration}</p>{ref.note&&<p className="muted">{ref.note}</p>}<SourceLinks sources={ref.sources}/></details>}
  </section>;
}
function StepInfo({step,plan}:{step:ScaledStep;plan:BrewPlan}){
  return <div className="step-info">
    <div className="action-tags">{step.actions.map(a=><span key={a}>{actionNames[a]}</span>)}</div>
    {step.waterDelta!==undefined&&<div className="step-metrics"><div><small>이번에 부을 물</small><b>{step.waterDelta}g</b></div><div><small>저울 표시값</small><b>{step.scaleTarget}g</b></div><div><small>누적 물량</small><b>{step.actualBrewTotal}g</b></div></div>}
    {step.actions.includes("tare")&&<div className="tare">저울 0g으로 설정 <small>지금까지 부은 물 {step.actualBrewTotal}g</small></div>}
    {step.bypass!==undefined&&<div className="addition">후가수 <b>{grams(step.bypass)}</b>{optionalBypass.has(plan.recipeId)&&<small>취향에 따라 추가 · 생략 가능</small>}</div>}
    {step.ice!==undefined&&<div className="addition">얼음 <b>{step.iceMinimum!==undefined?"최소 "+step.iceMinimum+"g":grams(step.ice)}</b>{step.ice===null&&step.iceMinimum===undefined&&<small>레시피에 정해진 양 없음</small>}</div>}
    <p>{brewInstruction(step.cue)}</p>{plan.scaled&&<small className="muted">설명은 기본 레시피 기준입니다. 물과 얼음은 위에 표시된 양을 사용하세요.</small>}
  </div>;
}
function Catalog({onSelect,library,onFavorite,libraryError,onOrder}:{onSelect:(r:Recipe)=>void}&LibraryProps){
  const [filter,setFilter]=useState<RecipeFilter>({search:"",style:"all",brewer:"all"});
  const [onlyFavorites,setOnlyFavorites]=useState(false);
  const [notice,setNotice]=useState("");
  const list=sortFavorites(filterRecipes(filter),library,onlyFavorites);
  const visibleIds=list.map(r=>r.id);
  const fullIds=sortFavorites(recipes,library,false).map(r=>r.id);
  const dnd=useRecipeDrag(visibleIds,(id,target)=>{
    if(onOrder(moveVisibleOrder(fullIds,visibleIds,id,target))){
      setNotice("레시피 순서를 저장했습니다.");
    }
  });
  return <main className="shell catalog-shell"><header className="page-head"><div><span className="eyebrow">BREW DESK / 2.0</span><h1>레시피</h1></div><span className="count">{recipes.length}개</span></header>
    <section className="filters" aria-label="레시피 필터">
      <label className="sr-only" htmlFor="search">레시피 검색</label><input id="search" type="search" placeholder="레시피, 바리스타, 드리퍼 검색" value={filter.search} onChange={e=>setFilter({...filter,search:e.target.value})}/>
      <div className="filter-row"><div className="segments" aria-label="음료 종류">{(["all","hot","iced"] as const).map(s=><button key={s} type="button" aria-pressed={filter.style===s} onClick={()=>setFilter({...filter,style:s})}>{s==="all"?"전체":s==="hot"?"HOT":"ICE"}</button>)}</div><label className="sr-only" htmlFor="brewer">드리퍼</label><select id="brewer" value={filter.brewer} onChange={e=>setFilter({...filter,brewer:e.target.value as RecipeFilter["brewer"]})}><option value="all">모든 드리퍼</option>{Object.entries(brewerNames).map(([id,name])=><option key={id} value={id}>{name}</option>)}</select></div>
      <label className="favorite-filter"><input type="checkbox" checked={onlyFavorites} onChange={e=>setOnlyFavorites(e.target.checked)}/>즐겨찾기만 보기 ({library.favorites.length})</label>
    </section>
    {libraryError&&<p role="alert" className="reference">{libraryError}</p>}
    <div className="catalog-list-header"><p className="list-caption" aria-live="polite">{list.length}개 레시피</p>{library.order&&<button type="button" className="order-reset" onClick={()=>{if(onOrder(null))setNotice("기본 순서로 복원했습니다.");}}>기본 순서 복원</button>}</div>
    <p id="drag-instructions" className="drag-instructions">오른쪽 손잡이를 끌어 순서를 변경하세요.</p>
    <span className="sr-only" role="status">{notice}</span>
    <div className="recipe-list" ref={dnd.listRef}>{list.map(r=><div key={r.id} data-order-id={r.id} className={"recipe-item"+(dnd.drag===r.id?" dragging":"")+(dnd.target===r.id&&dnd.drag!==r.id?" drop-target":"")}>
      <button type="button" className="recipe-card" data-recipe-id={r.id} onClick={()=>onSelect(r)}><span className="row-brewer">{dripperLabel(r)}{r.style==="iced"&&!/ICE/i.test(r.name)?" · ICE":""}</span><h2>{r.name}</h2></button>
      <button type="button" className="favorite-star" aria-label={r.name+" 즐겨찾기"} aria-pressed={library.favorites.includes(r.id)} onClick={()=>onFavorite(r.id)}><svg viewBox="0 0 24 24" width="19" height="19" fill="currentColor" aria-hidden="true"><path d="M12 21s-8.5-4.9-10.3-10.1C.3 6.8 3 3.4 6.8 3.4c2.2 0 4.1 1.1 5.2 3 1.1-1.9 3-3 5.2-3 3.8 0 6.5 3.4 5.1 7.5C20.5 16.1 12 21 12 21Z"/></svg></button>
      <span className="recipe-time" aria-label={"목표 시간 "+formatTime(r.timing.targetSeconds)}>{formatTime(r.timing.targetSeconds)}</span>
      <button type="button" className="order-handle" aria-label={r.name+" 드래그 이동"} aria-describedby="drag-instructions" disabled={list.length<2} onPointerDown={e=>dnd.start(e,r.id)} onPointerMove={dnd.move} onPointerUp={dnd.drop} onPointerCancel={dnd.cancel} onLostPointerCapture={dnd.cancel} onKeyDown={e=>dnd.keyboard(e,r.id)} onContextMenu={e=>e.preventDefault()}><svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true">{[6,12,18].map(y=><g key={y}><circle cx="9" cy={y} r="1.8"/><circle cx="15" cy={y} r="1.8"/></g>)}</svg></button>
    </div>)}</div>
    {!list.length&&<p className="empty">{onlyFavorites?"조건에 맞는 즐겨찾기가 없습니다.":"검색 결과가 없습니다. 검색어 또는 필터를 변경하세요."}</p>}
    <footer>원본 레시피를 바탕으로 내 취향에 맞게 추출하세요.</footer>
  </main>;
}

function Brew({recipe,preferences,setPreferences,snapshot,onBack,onVariant,library,onFavorite,onGrind,libraryError}:{recipe:Recipe;preferences:Preferences;setPreferences:React.Dispatch<React.SetStateAction<Preferences>>;snapshot:Session|null;onBack:()=>void;onVariant:(r:Recipe)=>void}&LibraryProps){
  const grinder=preferences.grinder;
  const setGrinder=(g:Grinder)=>setPreferences(p=>({...p,grinder:g}));
  const [dose,setDose]=useState(snapshot?.dose??recipe.dose);
  const [clock,setClock]=useState(()=>snapshot?.clock??initialClock());
  const [now,setNow]=useState(()=>Date.now());
  const [checked,setChecked]=useState<string[]>(snapshot?.checked??[]);
  const [instantChecked,setInstantChecked]=useState<string[]>(snapshot?.instantChecked??[]);
  const [storageOK,setStorageOK]=useState(true);
  const [showRestore,setShowRestore]=useState(Boolean(snapshot));
  const plan=useMemo(()=>createBrewPlan(recipe,dose),[recipe,dose]);
  const {pre,timed,post}=partition(plan);
  const elapsed=seconds(clock,now),view=timerView(plan,elapsed);
  const progress=timelineProgress(plan,clock,elapsed,checked,instantChecked);
  const ready=clock.phase==="ready",locked=!ready;
  const preReady=pre.every(s=>checked.includes(s.id));
  const siblings=variants(recipe);
  const wakeStatus=useWakeLock(preferences.keepAwake&&(clock.phase==="running"||clock.phase==="post"));
  const sound=useStageSound(preferences.sound,clock.phase,view.active?.id??"",view.overTarget);
  useEffect(()=>{
    try{setStorageOK(saveSession(sessionStorage,{version:1,recipeId:recipe.id,revision:recipe.revision,dose,clock,checked,instantChecked,savedAt:Date.now()}));}catch{setStorageOK(false);}
  },[recipe,dose,clock,checked,instantChecked]);
  useEffect(()=>{
    if(clock.phase!=="running")return;
    const tick=()=>setNow(Date.now());
    tick();const handle=window.setInterval(tick,100);
    document.addEventListener("visibilitychange",tick);
    return ()=>{clearInterval(handle);document.removeEventListener("visibilitychange",tick);};
  },[clock.phase]);
  const act=(fn:(n:number)=>void)=>{setShowRestore(false);const n=Date.now();setNow(n);fn(n);};
  const reset=()=>{setShowRestore(false);setClock(initialClock());setChecked([]);setInstantChecked([]);setNow(Date.now());};
  const goBack=()=>{if(ready||clock.phase==="done"||window.confirm("진행 중인 추출을 종료하고 목록으로 돌아갈까요?"))onBack();};
  const toggle=(id:string)=>setChecked(prev=>prev.includes(id)?prev.filter(x=>x!==id):[...prev,id]);
  const completionLabel=recipe.id.startsWith("jis-484-")?"드리퍼 분리 완료":recipe.id==="switch-devil"?"추출 종료":"추출 완료";
  const total=inputSummary(plan,optionalBypass.has(recipe.id));
  return <main className="shell brew-shell">
    <nav className="top-nav"><button className="text-button" onClick={goBack}>← 레시피</button><span className="eyebrow">BREW DESK / 2.0</span></nav>
    <header className="page-head"><div><div className="card-top"><span className={"style-pill "+recipe.style}>{recipe.style==="hot"?"HOT":"ICE"}</span><span>{brewerNames[recipe.brewer]} · {recipe.barista}</span></div><h1>{recipe.name}</h1>{recipe.temperature.status==="app-default"&&<p className="reference">이전 레시피의 물 온도를 참고했습니다.</p>}</div><button type="button" className="detail-favorite" aria-label={recipe.name+" 즐겨찾기"} aria-pressed={library.favorites.includes(recipe.id)} onClick={()=>onFavorite(recipe.id)}>{library.favorites.includes(recipe.id)?"★":"☆"}</button></header>{libraryError&&<p role="alert" className="reference">{libraryError}</p>}
    {siblings.length>1&&<div className="segments variant" aria-label="HOT·ICE 선택">{siblings.map(r=><button key={r.id} disabled={locked} aria-pressed={r.id===recipe.id} onClick={()=>onVariant(r)}>{r.style==="hot"?"HOT":"ICE"}</button>)}</div>}
    <div className="brew-layout">
      <div className="brew-main">
        <section className="panel setup"><div className="section-heading"><h2>추출 준비</h2><span className="muted">기본 원두량 {recipe.dose}g</span></div>
          <div className="dose-row"><div><span className="eyebrow">원두량</span><strong>{dose}g</strong></div>{recipe.dosePolicy.type==="scalable"?<div className="dose-buttons"><button aria-label="원두 1g 감소" disabled={locked||dose<=recipe.dosePolicy.min} onClick={()=>{setDose(d=>d-1);setChecked([]);}}>−</button><button aria-label="원두 1g 증가" disabled={locked||dose>=recipe.dosePolicy.max} onClick={()=>{setDose(d=>d+1);setChecked([]);}}>+</button><button className="small-button" disabled={locked||dose===recipe.dose} onClick={()=>{setDose(recipe.dose);setChecked([]);}}>기본값</button></div>:<span className="muted">다인분 레시피 · 원두량 고정</span>}</div>
          <div className="metrics"><div><small>추출수</small><b>{plan.water.brew}g</b></div><div><small>추출 비율</small><b>1:{(plan.water.brew/plan.dose).toFixed(2)}</b></div><div className={"water-temperature"+(temperatureLines(plan.temperature.display).length>1||plan.temperature.display.length>18?" wide":"")}><small>물 온도</small><div className="temperature-values">{temperatureLines(plan.temperature.display).map((line,i)=><b key={i}>{line}</b>)}</div></div>{plan.water.bypass!==undefined&&<div><small>후가수{optionalBypass.has(recipe.id)?" · 선택":""}</small><b>{grams(plan.water.bypass)}</b></div>}{plan.water.ice!==undefined&&<div><small>얼음</small><b>{iceText(plan.water)}</b></div>}{recipe.recommendedRoast&&<div><small>추천 배전도</small><b>{recipe.recommendedRoast.display}</b></div>}</div>
          <p className="muted">{total.amount!==null&&<><b>{total.label} {total.amount}</b><br/></>}{total.note}</p>
          {plan.adjustment&&<p className="reference">원두량에 맞춰 물의 양을 조절했습니다. {brewInstruction(plan.adjustment)}</p>}
        </section>
        <section className="panel timer" aria-label="추출 타이머"><div className="section-heading"><h2>추출 타이머</h2><span className="timer-status">{({ready:"준비",running:"추출 중",paused:"일시정지",post:"마무리 중",done:"완료"} as const)[clock.phase]}</span></div>
          <div className="assist-controls"><label><input type="checkbox" checked={preferences.keepAwake} onChange={e=>setPreferences(p=>({...p,keepAwake:e.target.checked}))}/>화면 유지</label><label><input type="checkbox" checked={preferences.sound} onChange={e=>setPreferences(p=>({...p,sound:e.target.checked}))}/>단계 알림음</label><button className="small-button" disabled={!preferences.sound} onClick={()=>void sound.unlock(true)}>소리 확인</button></div>
          <p className="assist-status" aria-live="polite">화면 유지: {({off:preferences.keepAwake?"추출 시작 시 켜짐":"꺼짐",requesting:"켜는 중",active:"사용 중",unsupported:"브라우저 미지원",unavailable:"현재 사용 불가 · 화면 설정 확인"})[wakeStatus]} · 알림음: {({off:"꺼짐",locked:"시작/계속 또는 소리 확인을 누르세요",ready:"켜짐",unsupported:"브라우저 미지원",unavailable:"소리 확인 버튼을 눌러 주세요"})[sound.status]}</p>
          {snapshot&&showRestore&&<p className="reference">{({
            ready:"이전 추출 준비 상태를 불러왔습니다.",
            running:"진행 중인 추출을 이어갑니다. 새로고침 중에도 시간이 흘렀습니다. 알림음은 소리 확인을 눌러 다시 켤 수 있습니다.",
            paused:"일시정지된 추출을 불러왔습니다. 계속을 누르면 시간이 다시 흐릅니다.",
            post:"이전 추출의 남은 마무리 단계를 진행해 주세요.",
            done:"이전 추출이 완료되었습니다. 다시 추출을 누르면 새로 시작합니다."
          } as const)[snapshot.clock.phase]}</p>}
          {!storageOK&&<p className="reference" role="alert">이 브라우저에서 추출 상태를 저장할 수 없습니다. 새로고침하면 복원되지 않을 수 있습니다.</p>}
          <div className="timer-face"><span className="eyebrow">{ready?"시작 전":clock.phase==="post"||clock.phase==="done"?"실제 추출 시간":"경과 시간"}</span><strong role="timer" aria-live="off">{formatTime(elapsed)}</strong><span>목표 {plan.timing.range?formatTime(plan.timing.range.min)+"~"+formatTime(plan.timing.range.max):formatTime(plan.timing.targetSeconds)}</span></div>
          <progress aria-label="목표 시간 진행률" max={plan.timing.targetSeconds} value={Math.min(elapsed,plan.timing.targetSeconds)}/>
          {ready&&pre.length>0&&<div className="preparation"><h3>시작 전 확인</h3>{pre.map(s=><div className="prep-item" key={s.id}><label><input type="checkbox" checked={checked.includes(s.id)} onChange={()=>toggle(s.id)}/><b>{brewInstruction(s.label)}</b></label><StepInfo step={s} plan={plan}/></div>)}</div>}
          {(ready||clock.phase==="running"||clock.phase==="paused")&&view.active&&<div className="active-step" aria-live="polite">
            {view.instants.map(s=><div key={s.id} className="instant"><h3>{stepTime(s)} · {brewInstruction(s.label)}</h3><StepInfo step={s} plan={plan}/>{!ready&&<label className="inline-check"><input type="checkbox" checked={instantChecked.includes(s.id)} onChange={()=>setInstantChecked(p=>p.includes(s.id)?p.filter(x=>x!==s.id):[...p,s.id])}/>이 동작 확인</label>}</div>)}
            <span className="eyebrow">{ready?"첫 단계":view.overTarget?"목표 시간 도달 · 추출 상태 확인":"현재 단계"}</span><h3>{brewInstruction(view.active.label)}</h3><StepInfo step={view.active} plan={plan}/>
            {view.next&&!view.overTarget&&<p className="next">다음 {formatTime(view.next.start)} · {brewInstruction(view.next.label)}</p>}
          </div>}
          {clock.phase==="post"&&post[clock.postIndex]&&<div className="active-step" aria-live="polite"><span className="eyebrow">마무리 {clock.postIndex+1}/{post.length}</span><h3>{brewInstruction(post[clock.postIndex].label)}</h3><StepInfo step={post[clock.postIndex]} plan={plan}/></div>}
          {clock.phase==="done"&&<div className="active-step"><h3>추출 완료</h3><p>총 추출 시간 {formatTime(elapsed)} · 원두 {plan.dose}g</p></div>}
          {plan.timing.note&&<p className="muted">{brewInstruction(plan.timing.note)}</p>}
          {(clock.phase==="running"||clock.phase==="paused")&&<>
            {plan.timing.minFinishSeconds!==undefined&&!view.canFinish&&<p className="muted">{formatTime(view.minFinish)}부터 드리퍼를 분리할 수 있습니다.</p>}
            {view.canFinish&&completionLabel==="드리퍼 분리 완료"&&<p className="muted">마지막 푸어 후 40초~1분 사이에 드리퍼를 분리하고 완료를 누르세요.</p>}
            {view.canFinish&&completionLabel==="추출 완료"&&<p className="muted">물이 다 빠지면 추출 완료를 누르세요.</p>}
            {view.canFinish&&completionLabel==="추출 종료"&&<p className="muted">물이 다 빠지면 종료하세요. 잔수가 남아 있어도 3:00부터 종료할 수 있습니다.</p>}
          </>}
          <div className="timer-buttons">
            {ready&&<button className="primary" disabled={!preReady} onClick={()=>{void sound.unlock();act(n=>setClock(c=>start(c,n)));}}>추출 시작</button>}
            {clock.phase==="running"&&<button className="secondary" onClick={()=>act(n=>setClock(c=>pause(c,n)))}>일시정지</button>}
            {clock.phase==="paused"&&<button className="secondary" onClick={()=>{void sound.unlock();act(n=>setClock(c=>start(c,n)));}}>계속</button>}
            {(clock.phase==="running"||clock.phase==="paused")&&<button className="primary" disabled={!view.canFinish} onClick={()=>act(n=>setClock(c=>finishExtraction(c,plan,n)))}>{completionLabel}</button>}
            {clock.phase==="post"&&<><button className="primary" onClick={()=>{setShowRestore(false);setClock(c=>nextPost(c,plan));}}>이 단계 완료</button>{post[clock.postIndex]?.bypass!==undefined&&optionalBypass.has(recipe.id)&&<button className="secondary" onClick={()=>{setShowRestore(false);setClock(c=>nextPost(c,plan));}}>물 추가 생략</button>}</>}
            {clock.phase==="done"&&<button className="primary" onClick={reset}>다시 추출</button>}
            {locked&&clock.phase!=="done"&&<button className="text-button" onClick={()=>{if(window.confirm("타이머를 초기화할까요?"))reset();}}>초기화</button>}
          </div>
          {!ready&&view.overTarget&&(clock.phase==="running"||clock.phase==="paused")&&<p className="reference">목표 시간이 지나도 타이머는 계속됩니다. 레시피의 마무리 안내에 따라 종료해 주세요.</p>}
        </section>
        <section className="panel brew-timeline" aria-labelledby="timeline-heading"><h2 id="timeline-heading">전체 타임라인</h2><ol className="timeline">{[...pre,...timed,...post].map(s=>{
          const status=progress.get(s.id)??"upcoming";
          const isCurrent=status==="current"||status==="paused"||status==="first";
          const label=({upcoming:"예정",first:"첫 단계",current:s.trigger==="after-extraction"?"마무리 중":"진행 중",paused:"일시정지",elapsed:"지나감",confirmed:"확인 완료",due:"확인 대기",handled:"처리 완료"} as const)[status];
          return <li key={s.id} data-step-id={s.id} data-status={status} className={"timeline-step "+status+(isCurrent&&status!=="current"?" current":"")} aria-current={isCurrent?"step":undefined}>
          <div className="timeline-marker"><span className="timeline-dot" aria-hidden="true">{status==="confirmed"||status==="handled"?"✓":status==="elapsed"?"–":status==="paused"?"Ⅱ":status==="current"?"●":status==="due"?"!":""}</span><span>{stepTime(s)}</span></div><div className="timeline-content"><div className="timeline-title"><b>{brewInstruction(s.label)}</b><span className="timeline-state">{label}</span></div>{s.waterDelta!==undefined&&<small>+{s.waterDelta}g · 저울 {s.scaleTarget}g</small>}{s.actions.includes("tare")&&<small>저울 0g · 누적 물량 {s.actualBrewTotal}g</small>}{s.bypass!==undefined&&<small>{grams(s.bypass)}</small>}{s.ice!==undefined&&<small>{s.iceMinimum!==undefined?"최소 "+s.iceMinimum+"g":grams(s.ice)}</small>}<details><summary>안내</summary><p>{brewInstruction(s.cue)}</p></details></div></li>})}</ol><p className="timeline-note">지나간 단계는 타이머 기준이며, 실제 동작 완료를 뜻하지 않습니다.</p></section>
      </div>
      <div className="brew-side">
        <GrinderPanel plan={plan} grinder={grinder} setGrinder={setGrinder} disabled={locked} editDisabled={!ready&&clock.phase!=="done"} personal={library.grinds[recipe.id]?.[grinder]} onSave={n=>onGrind(recipe.id,grinder,n)}/>
        <section className="panel"><details><summary>원본 안내 및 출처</summary>{recipe.notes.map((n,i)=><p className="muted" key={i}>{n}</p>)}<SourceLinks sources={recipe.sources}/></details></section>
      </div>
    </div><footer>같은 탭에서 새로고침하면 추출을 이어갈 수 있습니다. 탭을 닫으면 기록이 사라질 수 있으며, 화면 유지와 소리는 기기 설정에 따라 제한될 수 있습니다.</footer>
  </main>;
}
export function App(){
  const [snapshot,setSnapshot]=useState<Session|null>(()=>{try{return parseSession(sessionStorage.getItem(SESSION_KEY),recipes,Date.now());}catch{return null;}});
  const [recipe,setRecipe]=useState<Recipe|null>(()=>recipes.find(r=>r.id===snapshot?.recipeId)??null);
  const [preferences,setPreferenceState]=useState<Preferences>(()=>{try{return parsePreferences(localStorage.getItem(PREFERENCES_KEY));}catch{return {...defaultPreferences};}});
  const [library,setLibrary]=useState<PersonalLibrary>(()=>{try{return parseLibrary(localStorage.getItem(LIBRARY_KEY),recipes);}catch{return emptyLibrary();}});
  const [libraryError,setLibraryError]=useState("");
  // Storage events only update local state; they must never write the old snapshot back.
  useEffect(()=>{
    const refresh=(key:string|null)=>{
      try{
        if(key===null||key===PREFERENCES_KEY)setPreferenceState(parsePreferences(localStorage.getItem(PREFERENCES_KEY)));
        if(key===null||key===LIBRARY_KEY)setLibrary(parseLibrary(localStorage.getItem(LIBRARY_KEY),recipes));
      }catch{}
    };
    const onStorage=(e:StorageEvent)=>{if(e.storageArea===localStorage)refresh(e.key);};
    const onVisible=()=>{if(document.visibilityState==="visible")refresh(null);};
    window.addEventListener("storage",onStorage);
    document.addEventListener("visibilitychange",onVisible);
    return ()=>{window.removeEventListener("storage",onStorage);document.removeEventListener("visibilitychange",onVisible);};
  },[]);
  const setPreferences:React.Dispatch<React.SetStateAction<Preferences>>=change=>{
    let next=typeof change==="function"?change(preferences):change;
    try{
      const latest=parsePreferences(localStorage.getItem(PREFERENCES_KEY));
      // Apply only fields changed by this interaction, retaining other tabs' edits.
      next={grinder:next.grinder!==preferences.grinder?next.grinder:latest.grinder,sound:next.sound!==preferences.sound?next.sound:latest.sound,keepAwake:next.keepAwake!==preferences.keepAwake?next.keepAwake:latest.keepAwake};
      localStorage.setItem(PREFERENCES_KEY,JSON.stringify(next));
    }catch{}
    setPreferenceState(next);
  };
  const commitLibrary=(change:(latest:PersonalLibrary)=>PersonalLibrary)=>{
    try{
      const next=change(parseLibrary(localStorage.getItem(LIBRARY_KEY),recipes));
      if(saveLibrary(localStorage,next)){setLibrary(next);setLibraryError("");return true;}
    }catch{}
    setLibraryError("개인 설정을 저장하지 못했습니다. 브라우저 저장소를 확인하세요.");return false;
  };
  const libraryProps:LibraryProps={library,libraryError,onFavorite:id=>{
    const desired=!library.favorites.includes(id);
    commitLibrary(latest=>latest.favorites.includes(id)===desired?latest:toggleFavorite(latest,id));
  },onGrind:(id,g,n)=>commitLibrary(latest=>setPersonalGrind(latest,id,g,n)),onOrder:ids=>commitLibrary(latest=>setRecipeOrder(latest,ids,recipes))};
  const select=(r:Recipe|null)=>{try{clearSession(sessionStorage);}catch{}setSnapshot(null);setRecipe(r);window.scrollTo({top:0,behavior:"instant"});};
  return recipe?<Brew {...libraryProps} key={recipe.id} recipe={recipe} preferences={preferences} setPreferences={setPreferences} snapshot={snapshot} onBack={()=>select(null)} onVariant={select}/>:<Catalog {...libraryProps} onSelect={select}/>;
}
