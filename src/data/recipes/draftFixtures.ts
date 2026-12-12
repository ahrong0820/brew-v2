import type { Recipe, Step, Source } from "../../features/recipes/recipe.ts";

// Migration fixtures only. Numbers are transcribed from the baseline repository,
// not newly verified against videos. No roast or grinder reference is invented.
const source = (url: string, label: string): Source => ({url,label,status:"unreviewed"});
const scalable = {type:"scalable",min:8,max:40} as const;
const revision = "migration-691a8013";
const step = (id: string,label: string,start: number,end: number,actions: Step["actions"],cue: string,waterDelta?: number): Step =>
  ({id,label,start,end,actions,cue,...(waterDelta === undefined ? {} : {waterDelta})});
const starts = [0,30,45,60,75,90,105,120,135,150];
export const neo: Recipe = {
  id:"tetsu-neo-2026",name:"테츠 카스야 NEO 10푸어 레시피",barista:"테츠 카스야",
  brewer:"neo",style:"hot",revision,review:"draft",dose:20,dosePolicy:scalable,
  water:{brew:300},temperature:{display:"95~96℃",status:"unreviewed"},
  grind:{original:"C40 40~45클릭 / 극굵은 분쇄",references:{}},
  timing:{targetSeconds:210},
  steps:starts.map((start,i)=>step("pour-"+(i+1),i===0?"뜸들이기":"푸어 "+(i+1),start,starts[i+1]??210,["pour"],i===0?"붓고 뜸들이기":i===9?"마지막 푸어 후 배수 확인":"붓고 빠른 배수 유지",30)),
  notes:["HARIO NEO 기준, V60에서도 사용 가능(기존 데이터)."],
  sources:[source("https://www.youtube.com/watch?v=k0nsShguOsU","기존 등록 공식 영상")]
};
export const fourServing: Recipe = {
  id:"jis-v60-4-serving-hot",name:"정인성 V60 4인분 HOT",barista:"정인성",
  brewer:"v60",style:"hot",revision,review:"draft",dose:50,dosePolicy:{type:"fixed"},
  water:{brew:550,bypass:{min:250,max:350}},temperature:{display:"90℃ 이상",status:"unreviewed"},
  grind:{original:"약 1009.95μm · 언스페셜티 가이드 기준",references:{}},
  timing:{targetSeconds:180,note:"목표 배수 상태 관찰 시점; 실제 완료 후 후가수"},
  steps:[
    step("p1","1차 추출",0,60,["pour"],"뜸 없이 바로 붓기",200),
    step("p2","2차 추출",60,120,["pour"],"완전히 빠지기 전에 다음 푸어",200),
    step("p3","3차 추출",120,180,["pour"],"배수 상태 확인",150),
    {...step("bypass","HOT 후가수",180,180,["bypass"],"실제 추출 완료 후 후가수. 기본 300g"),bypass:{min:250,max:350},trigger:"after-extraction"}
  ],notes:["V60 02 기준. 로스팅에 따라 푸어 간격 약 ±10초 조절(기존 데이터)."],
  sources:[source("https://www.youtube.com/watch?v=Ymr2yWNomqY","기존 조사 공식 영상")]
};
export const clever: Recipe = {
  id:"jis-clever-1-11",name:"정인성 클레버 1:11",barista:"정인성",
  brewer:"clever",style:"hot",groupId:"jis-clever-1-11",revision,review:"draft",dose:20,dosePolicy:scalable,
  water:{brew:220,bypass:{min:80,max:100}},temperature:{display:"90℃ 이상",status:"unreviewed"},
  grind:{original:"중간보다 살짝 굵게 시작값 (기존 앱 표기)",references:{}},
  timing:{targetSeconds:220,range:{min:200,max:220}},
  steps:[
    step("bloom","뜸들이기 + 1차 교반",0,30,["pour","stir"],"붓고 스푼으로 고르게 저은 뒤 뜸들이기",40),
    step("pour","본 물 붓기",30,60,["pour"],"추출수 추가",180),
    step("stir","2차 교반",60,150,["stir","wait"],"다시 젓고 침출"),
    step("drain","드로다운",150,220,["open","wait"],"서버에 올리고 배수"),
    {...step("bypass","농도 조절",220,220,["bypass"],"실제 배수 완료 후 뜨거운 물 추가"),bypass:{min:80,max:100},trigger:"after-extraction"}
  ],notes:["HOT 버전만 이관. ICE는 별도 공식 레시피 검토 대상."],
  sources:[source("https://www.youtube.com/watch?v=JWHanqQ5MsQ","기존 등록 공식 영상")]
};
function switchRecipe(iced: boolean): Recipe {
  const close = iced?135:150, open = iced?150:160, drain = iced?195:210, end = iced?210:240;
  const steps: Step[] = [
    ...(iced?[{...step("ice","얼음 준비",0,0,["ice"],"제공용 얼음 별도 준비 (양 미확인)"),ice:null,trigger:"before-extraction" as const}]:[]),
    step("prewater","물 선투입",0,30,["close","pour"],"스위치를 닫고 물 선투입",30),
    step("tare","커피 투입 · 영점",30,60,["add-coffee","tare"],"원두를 담고 저울 영점 재설정"),
    step("p2","2차 푸어",60,90,["pour"],"저울 목표값까지 붓기",30),
    step("release","10초 배출",90,100,["open","wait"],"스위치를 열어 배출"),
    step("p3","3차 푸어",100,close,["pour"],"저울 목표값까지 붓기",iced?60:110),
    step("p4","스위치 조작 및 4차 푸어",close,open,["close","pour"],"스위치를 닫고 저울 목표값까지 붓기",iced?30:60),
    step("open","최종 오픈",open,drain,["open"],"스위치를 열어 커피액 받기"),
    step("drain","드로다운",drain,end,["wait"],"배수 상태 확인"),
    ...(!iced?[{...step("dilute","선택 희석",end,end,["bypass"],"실제 배수 완료 후 취향에 따라 희석"),bypass:{min:0,max:10},trigger:"after-extraction" as const}]:[])
  ];
  return {
    id:iced?"yong-neo-reverse-switch-ice":"yong-neo-reverse-switch-hot",
    name:"용챔 15g 네오스위치 "+(iced?"ICE":"HOT"),barista:"용챔",brewer:"neo-switch",
    style:iced?"iced":"hot",groupId:"yong-neo-reverse-switch",revision,review:"draft",dose:15,dosePolicy:scalable,
    water:iced?{brew:150,ice:null}:{brew:230,bypass:{min:0,max:10}},
    temperature:{display:"92℃",status:"unreviewed"},
    grind:{original:iced?"EK43 11.5 / C40 25클릭":"EK43 12 / C40 26클릭",references:{}},
    timing:{targetSeconds:end,range:{min:drain,max:end}},
    steps,notes:["선투입 물은 영점 이후에도 실제 추출수에 포함.","기존 K-Ultra 상대 보정 문구와 권장 배전도는 원본 재검토 전 미등록."],
    sources:[source(iced?"https://www.youtube.com/watch?v=h_Y2D7Fppgw":"https://www.youtube.com/watch?v=8JD__5hwN0M","기존 등록 공식 영상")]
  };
}
export const switchHot = switchRecipe(false);
export const switchIce = switchRecipe(true);
export const draftRecipes = [neo,fourServing,clever,switchHot,switchIce] as const;
