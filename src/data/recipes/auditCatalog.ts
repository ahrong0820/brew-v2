import type { Recipe, Step, Source } from "../../features/recipes/recipe.ts";
import { neo, fourServing, clever, switchHot, switchIce } from "./draftFixtures.ts";

// Audit-stage catalog, NOT a production release. Unresolved source details stay draft.
const checkedOn = "2026-12-11";
const evidence = (url: string,label: string, status: Source["status"]="partial",location?: string): Source =>
  ({url,label,status,checkedOn,...(location?{location}:{})});
const unreviewed = (url:string,label:string): Source => ({url,label,status:"unreviewed"});
const scalable = {type:"scalable",min:8,max:40} as const;
const revision = "audit-2026-12-11.28";
const switchHotOfficial=evidence("https://www.youtube.com/watch?v=mEVvv-QWr0A","용챔 2026-02-19 공식 HOT 설명란","confirmed","15g/230g, 92℃, EK43 12/C40 26, 약배전 기준, 3:30–4:00, 기본 희석 10g; 0:00 선투입30g·영점, 0:30 원두, 1:00 저울30g, 1:30 오픈, 1:40 저울140g, 2:30 닫기·저울200g, 2:40 오픈");
const switchIceOfficial=evidence("https://www.youtube.com/watch?v=wGPYZ52lCg4","용챔 2026-04-12 공식 ICE 설명란","confirmed","15g/150g, 92℃, EK43 11.5/C40 25, 약배전 기준, 3:15–3:30; 0:00 선투입30g, 0:30 원두, 1:00 저울30g, 1:30 오픈, 1:40 저울90g, 2:15 닫기·저울120g, 2:30 오픈; 얼음량 없음");
const jis484Transcript=evidence("https://github.com/ahrong0820/brew/blob/rebuild/v2/v2/RECIPE_VERIFICATION.md#사용자-제공-자막--484-15g-2026-12-11","사용자 제공 유튜브 스크립트 캡처 2장 검토 기록","confirmed","영상 ID 미표시. 0:19–0:52에서 15g·96℃·40/80/40g·각 1분 간격·마지막 40–60초 후 분리·HOT 100g·ICE 약 100g, 0:52–1:22 선택 스월링·덮기 확인");
const jis484Official=evidence("https://www.youtube.com/watch?v=Q3CbFCF5CD4","정인성 공식 2026-02-14 484 개정판 설명란","confirmed","15g, Steadfast, 약배전~강배전, HOT 가수100g, ICE 얼음100g; 03:12 설명, 05:35 추출 영상");
const jis484Short=evidence("https://www.youtube.com/watch?v=ax1Pq4TpIdU","동일 채널 2026-02-21 저도징 484 개정판 설명란","confirmed","개정판 소개만 확인; 수치 미명시");
const jisFourOfficial=evidence("https://www.youtube.com/watch?v=Ymr2yWNomqY","정인성 공식 V60 4인분 영상 설명란","confirmed","50g/550g, 90℃ 이상, 1009.95μm, 200/200/150g, 1분±10초, HOT 300±50g");
const jisCleverOfficial=evidence("https://www.youtube.com/watch?v=JWHanqQ5MsQ","정인성 공식 2023-09-07 클레버 개정판 설명란","confirmed","20g/220g, 40+180g, 0:30/1:00/2:30, 3:20–3:40, HOT 80–100g, ICE100g, 1–4인분");
const kasuyaOfficialJA=evidence("https://philocoffea.com/pages/how-to-brew","PHILOCOFFEA 공식 일본어 4:6 기본형","confirmed","4:6 メソッドの詳細・ベーシックな淹れ方・抽出モデル");
const kasuyaOfficialEN=evidence("https://en.philocoffea.com/en-th/blogs/blog/coffee-brewing-method","PHILOCOFFEA 공식 영문 가이드, 2022-03-07","confirmed","The Water; Timing Each Pour");
const measuredSource=evidence("https://github.com/daniilr/grinder-converter/tree/f49effab558397126370b66afc8f191436bde897/src/grinders","공개 4구간 체분포 데이터; C40·Encore 실측 행 비교", "partial","comandante-c40.ts, baratza-encore.ts; normalized Bray–Curtis distance");
// Static estimates from v1 reference profiles, not runtime conversion.
const legacyCurve=evidence("https://github.com/ahrong0820/brew/blob/main/data/defaultCoffeeProfiles.ts","기존 Brew Desk 모델별 입도 참고 곡선","partial","K-Ultra 비접촉 영점 / 기본형 Encore / E80 제조사 표 기존 기록. E80 원본 제조사 자료 이번 독립 재확인 못함.");
const legacyCurvePolicy=evidence("https://github.com/ahrong0820/brew/blob/main/docs/grinder-micron-reference.md","기존 참고 곡선 적용 및 영점 기준","partial","K-Ultra와 Encore는 복수 자료 종합 추정, 직접 실측 아님.");
const personalNeo=evidence("https://github.com/ahrong0820/brew/blob/rebuild/v2/v2/RECIPE_VERIFICATION.md#사용자-제공-일본어-전체-스크립트--테츠-neo-10푸어-2026-12-11","사용자 직접 확인 K-Ultra 10.0 만족 추출 기록","confirmed","2026-12-11 사용자 피드백: 10푸어는 10.0에서 만족. 이전 8.5 기록보다 우선; 원두·도징 등 세부 조건 미제공. 바리스타 공식값 아님.");
const curveRef=(value:NonNullable<Recipe["grind"]["references"]["encore"]>["value"],calibration:string,source:Source,note:string):NonNullable<Recipe["grind"]["references"]["encore"]>=>({value,basis:"conversion",calibration,sources:[source,legacyCurve,legacyCurvePolicy],note});
const k46Usage=evidence("https://www.reddit.com/r/pourover/comments/1pmh1cy/how_do_you_approach_different_processes/","K-Ultra 4:6 워시드 사용 후기","partial","2025-12-14: 8.0~8.5, 1:15, Switch 사용. 영점 미기재.");
const k46FilterUsage=evidence("https://www.reddit.com/r/1zpresso/comments/1vk5zaw/k_ultra_and_4_6_method/","K-Ultra 4:6 필터별 사용자 설정","partial","2026-08-10: Hario 9.0~9.5, 빠른 Abaca 약8.5, 다른 사용자 6~7.5. 원본 푸어 시점과 동일하지 않을 수 있으며 영점 미기재.");
const k484Usage=evidence("https://gall.dcinside.com/mgallery/board/view/?id=coffee&no=527740","484 저도징 V60/UFO 비교 추출 후기","partial","2026-02-20 본문 4. 비교: K-Ultra 70클릭, 14.5g, TH3, 94℃, 40/80/40g, 가수80g. 영점 미기재. HOT 변형 사례.");
const kReverseUsage=evidence("https://gall.dcinside.com/mgallery/board/view/?id=coffee&no=515423","용챔 NEO 리버스 HOT 비교 후기","partial","검색 색인 본문: 70클릭, TH3, 92℃, 30/30/110/60g, 원본 타임라인. 전체 페이지 직접 열기 실패; 영점 미확인.");
const kReverseUsage2=evidence("https://gall.dcinside.com/mgallery/board/view/?id=coffee&no=563122","용챔 NEO 리버스 HOT 사용자 사례","partial","검색 색인: 7.5, 93℃, 가수15mL. 전체 페이지 직접 열기 실패, 영점·기타 조건 미확인.");
const goutte484=evidence("https://goutte.me/recipes/484-15g-yuoloe","구뜨 484 저도징 15g 외부 환산","partial","검색 색인: C40 25클릭, Encore 17~19. 원본 발화의 공식 분쇄도 아님. 페이지 직접 열기 실패, 환산 정의·보정 불명.");
const alphaDirect=evidence("https://gall.dcinside.com/mgallery/board/view/?id=coffee&no=543097","2026-03-14 공식 설명란 재인용 보존본: 원본 pBvfOuIn9b8, 온도·분쇄도·배전도·푸어 시점","confirmed","원문 재인용에서 확인한 항목에 한함. 영상 직접 재생 불가; 종료 시간·후가수는 별도 자료");
const hoffmannTranscript=evidence("https://lilys.ai/en/notes/670082","호프만 원본 발화 전사: 15g/250g, 끓인 직후, 2:00/2:30/약 1분 배수","confirmed","01:38, 03:55–04:14 물 먼저·즉시 원두·2분 침지; 04:32–05:44 크러스트·30초 대기·배수; 영상 직접 재생은 접근 제한");
const step = (id:string,label:string,start:number,end:number,actions:Step["actions"],cue:string,waterDelta?:number):Step =>
  ({id,label,start,end,actions,cue,...(waterDelta===undefined?{}:{waterDelta})});
const pours = (starts:number[],amounts:number[],end:number):Step[] =>
  starts.map((start,i)=>step("p"+(i+1),i===0?"뜸들이기":(i+1)+"차 푸어",start,starts[i+1]??end,["pour"],i===0?"전체를 고르게 적시기":i===starts.length-1?"푸어 후 배수 확인":"다음 목표량까지 붓기",amounts[i]));
const bypassStep=(at:number,amount:NonNullable<Recipe["water"]["bypass"]>):Step =>
  ({...step("bypass","HOT 후가수",at,at,["bypass"],"실제 추출 완료 후 농도 조절"),bypass:amount,trigger:"after-extraction"});
const neoSource=evidence("https://www.youtube.com/watch?v=k0nsShguOsU","테츠 공식 영상 검색 설명: C40 40–45클릭, 10회 푸어");
const neoDetail=evidence("https://pourist.app/en/recipes/tetsu-kasuya-neo-brew","2차 레시피 전사: 20g/300g, 95–96℃, 10회, 3:30","partial","parameters and steps 1–10");
const neoRoast=evidence("https://yutura.net/channel/110487/video/k0nsShguOsU/","2026-05-25 공식 영상 설명란 보존본: 20g/300g·95~96℃·C40 40~45·약배전 권장·NEO/V60","confirmed","動画概要 [PARAMETERS] [THE BREW / TIMELINE]");
const neoTranscript=evidence("https://github.com/ahrong0820/brew/blob/rebuild/v2/v2/RECIPE_VERIFICATION.md#사용자-제공-자막--테츠-neo-10푸어-2026-12-11","사용자 제공 NEO 10푸어 번역 자막 캡처 검토 기록","confirmed","3:27–4:29 비율·분쇄도·온도·10회; 6:03–6:10 약3:30; 12:51–15:52 30g×10·뜸30초·이후15초·시연96℃·마지막2:30·약3:30 배수; 17:17–19:30 분쇄도 비교·약배전·V60 호환; 20:04–21:18 맛 특성. 영상 ID 미표시.");
const neoJapaneseTranscript=evidence("https://github.com/ahrong0820/brew/blob/rebuild/v2/v2/RECIPE_VERIFICATION.md#사용자-제공-일본어-전체-스크립트--테츠-neo-10푸어-2026-12-11","사용자 제공 일본어 전체 자동 전사 검토 기록","confirmed","0:00–27:12; 3:25–4:33 기본 조건, 12:51–15:58 실제 추출 안내, 17:17–21:43 시음·분쇄도·배전도·변형, 25:04–26:13 명칭·농도 조절·검증 드리퍼. 자동 전사 일부 오인식, 영상 ID 및 화면 자체 미확인.");
const auditedNeo:Recipe={
  ...neo,revision,review:"confirmed",
  temperature:{display:"95~96℃",status:"verified"},
  recommendedRoast:{display:"약배전",source:neoJapaneseTranscript},
  grind:{...neo.grind,original:"C40 40~45클릭 / 극굵은 분쇄 (40클릭이 안정적인 시작값, 45클릭 시연)",references:{"k-ultra-no-rub":{value:10.0,basis:"usage",calibration:"사용자 버 비접촉 영점(최신 개인 사용 기록)",sources:[personalNeo],note:"사용자가 만족한 10.0을 개인 기본값으로 채택. 이전 8.5는 이력으로 보존. C40 40~45클릭 환산 아님. 원두·배수에 따라 조정."}}},
  timing:{...neo.timing,note:"약 3:30 배수 완료 목표. 마지막 푸어 2:30 이후 실제 방울이 떨어지는 것이 끝날 때까지 대기."},
  steps:neo.steps.map((s,i)=>({...s,cue:i===0?"첫 물량을 붓고 30초 뜸들이기. 높은 물 온도 유지":i===9?"마지막 물량을 붓고 실제 배수 완료까지 대기(약 3:30 목표)":"15초 간격으로 다음 물량 주입. 드리퍼에 물이 고이지 않고 바로 흐르도록"})),
  sources:[neoJapaneseTranscript,neoTranscript,neoSource,neoDetail,neoRoast,evidence("https://www.recipio.kr/recipes/gBM6Okve","영상 기반 2차 자료: 30초 뜸, 15초 간격 푸어, 약 3:30 종료","partial","Step 3–4"),evidence("https://www.youtube.com/watch?v=1QLvuh2O7i8","2026-06-06 독립 재현: 30초 뜸 이후 15초 간격, 목표 3:30; 실제 3:10"),evidence("https://neobrew.tmcowork.com/","독립 타이머의 10회 시작 시점 교차대조","partial")],
  notes:["사용자 제공 번역 자막에서 20g/300g(1:15), C40 40~45클릭, 95~96℃, 30g씩 10회, 첫 뜸 30초 및 이후 15초 간격, 마지막 푸어 2:30, 약 3:30 배수 목표 확인. 0:00/0:30/0:45/1:00/1:15/1:30/1:45/2:00/2:15/2:30 기존 타임라인 유지. 일부 시점은 공식 간격으로 계산. 실제 배수까지 대기하며 3:30 강제 종료 아님.","96℃ 및 C40 45클릭은 영상 시연 조건. 40클릭이 상대적으로 안정적이라는 18:42 설명과 원두에 따라 45클릭은 너무 굵을 수 있다는 17:17~17:25 설명 보존. 온도를 높게 유지하며 물이 드리퍼에 고이지 않고 흐르는 것이 목표.","20g은 소량 주입과 계산의 편의를 위해 권장. 15g/225g도 가능하나 22.5g씩 주입해야 하므로 불편하다는 안내. 원본 비율은 유지하고 앱의 정수 물량 반올림은 별도 구현 정책.","약배전 권장, 강배전은 높은 온도 때문에 적합하지 않을 수 있음. NEO의 리브를 통한 소량 물 분배에 관한 제작자 설명과 일반 V60 호환 명시. 단맛·질감·바디 강조, 상대적으로 산미 강도가 줄어들 수 있으며 원두에 따라 농도가 얇아질 수 있다는 제작자 시음 설명. TDS 약 1.3%에 도달 가능하다는 설명은 보장 또는 고정 목표가 아님. 7~8회 푸어 변형도 언급하나 기본 10회와 분리.","제공 자막 캡처에 영상 ID 미표시. 기존 원본의 챕터/시각 및 공식 설명란과 일치. 영상 화면 직접 재생은 미확인. 개인 K-Ultra 사용값은 사용자 최신 피드백 10.0으로 갱신. 이전 8.5는 이력으로 보존하며 공식 환산값으로 취급하지 않음.","일본어 전체 자동 전사(0:00–27:12)로 핵심 수치 재확인. 25:48~26:04: 농도가 연하면 클릭 수를 줄여 더 곱게 분쇄하거나 추출 중 서버를 움직여 교반을 유도하는 방법을 제안. 자동 전사의 동작 관련 오인식 가능성 때문에 서버 조작의 정확한 방법·횟수는 영상 화면 확인 전 미확정. 필수 스월링·교반 단계로 추가하지 않음.","26:07~26:13: 제작자가 직접 검증한 드리퍼는 V60과 NEO이며 플랫바텀은 당시 미검증. 플랫바텀 사용 금지나 호환 확인으로 해석하지 않음. 25:04~25:43 명칭은 제안·논의 단계이며 Neo Brew도 후보. 기존 앱 이름 유지. 21:23~21:43의 7~8회 푸어는 별도 변형 가능성으로만 기록하고 기본 10회 조건을 바꾸지 않음."]
};

const kasuya46:Recipe={
  id:"tetsu-46",name:"테츠 카스야 4:6 기본형",barista:"테츠 카스야",brewer:"v60",style:"hot",revision,review:"confirmed",
  dose:20,dosePolicy:scalable,water:{brew:300},temperature:{display:"약배전 약 93℃ / 중배전 약 88℃ / 강배전 약 83℃",status:"verified"},
  grind:{original:"중굵은~굵은 분쇄 (공식 가이드)",references:{encore:{value:{min:20,max:24},basis:"usage",calibration:"기본형 Encore 사용 후기; 내부 보정 미확인",sources:[evidence("https://www.reddit.com/r/Coffee/comments/igzw58","4:6 Encore 20 및 24 이상 사용 사례; 60g×5 제안","partial","2020-08-28 댓글")],note:"20 사용자는 50/70 변형, 24 사용자는 약배전 4:6. 균형형에서 검증된 동일 조건 범위는 아니며 시작 탐색용."}},externalReferences:[{grinder:"k-ultra",calibrationStatus:"unknown",value:{min:8.0,max:9.5},basis:"usage",calibration:"외부 사용자 영점 미상",sources:[k46Usage,k46FilterUsage],note:"워시드 Switch 8.0~8.5 및 Hario 필터 9.0~9.5 사례를 묶은 탐색 구간. 빠른 필터 8.5 또는 6~7.5 사례도 존재. 동일 원본 조건·개인 비접촉 영점 아님."}]},timing:{targetSeconds:210},
  steps:pours([0,45,90,130,160],[60,60,60,60,60],210),
  notes:["공식 일본어 기본형(60g×5, 2:10/2:40) 채택. 영문 2022 가이드는 2:15/2:45로 안내하며 온도는 해당 공식 영문 가이드에서 인용. 2016 대회 시연의 50g/70g과 별개. 물이 거의 빠졌을 때 다음 푸어. 강배전에서는 후반 60%를 2회로 나누는 변형도 공식 안내하나 이 레시피는 5푸어 기본형."],
  sources:[kasuyaOfficialJA,kasuyaOfficialEN,unreviewed("https://www.youtube.com/watch?v=lJNPp-onikk","기존 등록 공식 해설"),evidence("https://jp.kurasu.kyoto/en/blogs/kurasu-journal/2016-world-brewers-cup-champion-tetsu-kasuya","2016 대회 발표 전사: 20g/300g/92℃ 및 4:6 원리","partial","대회 발표와 마지막 추출 요약"),evidence("https://www.timer.coffee/recipes/v60/tetsu-kasuya-4-6-method/","균형형 60g×5 2차 자료")]
};
const anstarTranscript=evidence("https://lilys.ai/ko/notes/736817","안스타 원본 영상 전체 자동 발화 전사 (원본 연결 uZs78TPm7ws)","confirmed","01:10–01:19 배전도, 03:02 물량·92℃, 03:48–04:48 분쇄도, 06:37–08:29 준비, 08:31–09:44 푸어·배수. 직접 영상 재생은 미확인; 마지막 추가량은 누적 220→300g으로 계산.");
const anstar:Recipe={
  id:"anstar-6888",name:"안스타 6888",barista:"안스타",brewer:"v60",style:"hot",groupId:"anstar-6888",revision,review:"confirmed",
  dose:20,dosePolicy:scalable,water:{brew:300},temperature:{display:"92℃",status:"verified"},
  recommendedRoast:{display:"약배전~중배전",source:anstarTranscript},
  grind:{original:"1000~1100μm (언스페셜티 분쇄도 가이드) / EK43 14.5",references:{"k-ultra-no-rub":curveRef({min:8.1,max:8.7},"사용자 비접촉 영점용 기존 추정 곡선",anstarTranscript,"낮은 신뢰도: 기존 곡선 1000~1100μm 정적 보간, 입도 측정 정의·개체 차이. 실측 아님."),encore:curveRef({min:25,max:29},"기본형 Encore 출고 상태 기존 추정 곡선",anstarTranscript,"낮은 신뢰도: 기존 대표 입도 곡선 보간, 체분포 환산과 다른 방법. 실제 배수 및 맛으로 보정."),e80:{value:{min:33,max:37},basis:"usage",calibration:"후기 작성자의 E80; 버전·영점 불명",sources:[evidence("https://tankbuss.com/%ED%99%80%EC%B8%A0%ED%81%B4%EB%A1%9C%EC%B8%A0-e80-%EB%B6%84%EC%87%84%EB%8F%84-%EC%A4%91%EC%95%BD%EB%B0%B0%EC%A0%84-%EC%A4%91%EB%B0%B0%EC%A0%84/","6888 실제 추출 후기 (2026-02-19)","partial")],note:"중약배전 33, 중배전 35–37 사용 사례. 약 2:20–2:30 배수. 공식 입도 기준과 독립된 단일 기기 후기이며 E80 버전별 편차 주의."}}},timing:{targetSeconds:150,range:{min:130,max:160},note:"2:10~2:40 목표, 시연 2:30 완전 배수. 넓게 2~3분, 3:20 초과 지양. 실제 배수 상태 확인."},
  steps:[
    step("p1","뜸들이기",0,30,["pour","wait"],"중앙부터 원을 그리며 붓고 대기. 첫 푸어 후 케틀을 재가열하지 않고 자연 냉각",60),
    step("p2","2차 푸어",30,60,["pour","wait"],"물이 충분히 빠진 뒤 붓기. 약 10cm 높이에서 물을 얹듯 주입",80),
    step("p3","3차 푸어",60,90,["pour","wait"],"물이 충분히 빠진 뒤 다음 누적 목표량까지 붓기",80),
    step("p4","4차 푸어",90,150,["pour","wait"],"최종 누적 목표량까지 붓고 실제 완전 배수 확인",80)
  ],
  notes:["전체 자동 발화 전사와 연결 영상 ID를 대조해 20g/300g, 92℃, 1000~1100μm(언스페셜티 분쇄도 가이드), EK43 14.5, 6/8/8/8, 0/30/60/90초 및 2:10~2:40 배수 목표 확인. 마지막 푸어 80g은 발화의 누적 220→300g 및 6888 명칭으로 확정. 2:30 완전 배수 시연, 넓게 2~3분, 3:20 초과 지양. 평균 입도 실측의 소수점 숫자는 자동 전사 오류가 있어 사용하지 않음.","01:10~01:19 약배전·중약배전·중배전 권장, 다크 로스팅 비권장. V60 02 및 Hario 02 필터. 찬물 린싱 선호, 예열 필요시 이후 뜨거운 물 린싱 가능. 원두층을 평평하게 한 후 추출 중 스월링·교반 없음. 물이 충분히 빠진 뒤 다음 푸어, 케틀 자연 냉각. 고밀도 워시드 등은 배수가 느려질 수 있음.","40g HOT은 원본에서 2배 물량과 낮은 온도, 동일 분쇄도 사용을 설명. 120/160/160/160g 및 0/30/60/90초는 2배 안내와 누적량에서 도출. 정확한 HOT 시작 온도는 전사 누락으로 미확인(ICE의 86℃와 혼동 금지). 40g ICE는 86℃, 400g, 80/100/120/100g, 같은 간격, 2:25 시연, 추출 후 얼음컵에 따름. 얼음량 미명시. 별도 레시피 등록 보류. 40g은 약배전 대용량의 상한으로 제안한 원본 발화가 있으나 앱의 현재 도징 정책은 변경하지 않음.","핵심 20g HOT 조건 확인 완료(전체 자동 전사 기반이며 원본 화면 직접 재생은 미확인). E80 값은 기존 사용자 후기 기반으로 공식 분쇄도와 구분."],
  sources:[anstarTranscript,evidence("https://www.youtube.com/watch?v=uZs78TPm7ws","안스타 2024-09-16 공식 설명란: 2·4인분 HOT/ICE 소개","confirmed","설명란에 구체적 수치와 배전도 미기재; 상세 파라미터는 영상 확인 필요"),evidence("https://lilys.ai/ko/notes/736817","영상 자동 상세 요약: 92℃, 1000–1100μm, EK43 14.5, 목표 시간 및 배전도","partial","1.1 [16–19], 1.2 [37–55,81–116], 1.3 [149–190]; 숫자 오류 있어 원본 확인 필요"),evidence("https://inflfeed.com/ko/creators/creator-d133e99935e35a1a","2024-09-16 영상 요약: 20g/300g, 92℃, 약배전~중배전 권장","partial","2·4인분 영상 항목"),evidence("https://ohou.se/productions/3433921/used_card?selected_id=1006469535","사용자 추출기록: 60–80–80–80g, 92℃")]
};
const ver2Transcript=evidence("https://github.com/ahrong0820/brew/blob/rebuild/v2/v2/RECIPE_VERIFICATION.md#사용자-제공-자막--국룰-ver-20-2026-12-11","사용자 제공 국룰 Ver 2.0 스크립트 캡처 7장 검토 기록","confirmed","1:06–2:53 HOT 물량·시간·후가수, 2:53–3:52 ICE, 4:09–4:58 배전도 적용 범위·도구; 영상 ID 미표시");
const ver2Description=evidence("https://github.com/ahrong0820/brew/blob/rebuild/v2/v2/RECIPE_VERIFICATION.md#jung-ver2-description-full-transcript","사용자 제공 국룰 Ver 2.0 영상 설명란 검토 기록","confirmed","18g, HOT 220g/ICE 200g, 90℃ 이상, 950–1050μm, 0/40/70/100초, 2:30–2:50, HOT 60–80g 희석, ICE 물 희석 없음.");
const ver2FullTranscript=evidence("https://github.com/ahrong0820/brew/blob/rebuild/v2/v2/RECIPE_VERIFICATION.md#jung-ver2-description-full-transcript","사용자 제공 국룰 Ver 2.0 전체 자동 전사 검토 기록","confirmed","0:09–1:20 업데이트 및 HOT/ICE; 1:23–2:53 뜸·간격·배수·HOT 70g 선호; 2:53–3:58 ICE 최소60g·얼음컵 이동; 4:09–4:58 적용 원두·드리퍼. 제공 텍스트에 영상 ID 미표시.");
const ver2:Recipe={
  id:"jis-ver2-hot",name:"정인성 국룰 Ver 2.0 HOT",barista:"정인성",brewer:"v60",tags:["Steadfast","다양한 드리퍼 호환"],style:"hot",groupId:"jis-ver2",revision,review:"confirmed",
  dose:18,dosePolicy:scalable,water:{brew:220,bypass:{min:60,max:80}},temperature:{display:"90℃ 이상",status:"verified"},
  grind:{original:"950–1050μm (공식 설명란)",references:{"k-ultra-no-rub":curveRef({min:7.7,max:8.4},"사용자 비접촉 영점용 기존 추정 곡선",ver2Description,"낮은 신뢰도: 950–1050μm 정적 보간. 사용자의 실제 측정값 아님."),encore:curveRef({min:23,max:27},"기본형 Encore 출고 상태 기존 추정 곡선",ver2Description,"낮은 신뢰도: 대표 입도 곡선 정적 보간; 직접 체분포 비교 아님."),e80:curveRef({min:37,max:41},"기존 E80 제조사 표 기록 기준(버전·실측 미확인)",ver2Description,"낮은 신뢰도: 기존 앱에 보존된 30=795μm,40=1020μm,50=1245μm 표를 보간. 원본 제조사 표 이번 재확인 못함. 6888 실사용값 전용 아님.")}},timing:{targetSeconds:170,range:{min:150,max:170},note:"일반 배수 완료 2:30~2:50, 느린 경우 3:00 이내. 첫 뜸 40초, 이후 25~30초 간격(앱은 30초 기준)."},
  steps:[...pours([0,40,70,100],[40,60,60,60],170),{...bypassStep(170,{min:60,max:80}),cue:"실제 배수 완료 후 가수. 표시 범위 중앙값부터 시작하고 맛에 따라 조절"}],
  notes:["사용자 제공 스크립트에서 HOT 18g·220g·40/60/60/60g·첫 뜸 40초·이후 25~30초 간격·일반 2:30~2:50 배수(느린 경우 3:00 이내) 확인. 0:00/0:40/1:10/1:40은 공식 허용 범위 중 30초 간격을 선택한 앱 기준. 25초 간격도 가능.","HOT 후가수 70g부터 시작 권장(60~80g 범위, 원본 18g 기준). 원두량 변경 시 범위와 중앙값을 비례 적용. 220g은 투입수이며 음료 수율이 아님.","약배전~강배전 모두 적용 가능(4:09~4:25). 특정 배전도 우선 추천이 아니므로 recommendedRoast는 미등록. 룰커피 기준 드리퍼는 Steadfast이며 하리오·칼리타·디셈버·오리가미 등도 가능. 기존 v60 분류는 호환 필터 유지용.","사용자 제공 공식 설명란에서 90℃ 이상 및 950–1050μm, 0:00/0:40/1:10/1:40을 직접 확인. 기존 자막만으로는 온도·분쇄도 미확인이었으나 이번 설명란으로 해결. 양지원 영상의 C40 26클릭 및 EK43s 13.5–14.5는 재현자 수치로만 기록. 분쇄도는 목표 배수 시간에 맞춰 조정. 사용자 영점 기준 및 Encore/E80 신규 환산 없음.","ICE 18g/200g, 40/60/60/40g, 동일 뜸과 푸어 간격, 서버 얼음 최소 60g 이상(상한 미지정), 추출 후 얼음 섞고 얼음컵에 옮김. ICE 별도 레시피 등록. 이전 20g 4666과 혼합하지 않음. 제공 설명란·전사 텍스트에 영상 ID 자체는 없어 기존 영상 링크를 유지하고 영상 화면 직접 확인은 하지 않음."],
  sources:[ver2Description,ver2FullTranscript,ver2Transcript,unreviewed("https://www.youtube.com/watch?v=i7Q-pvahrXw","정인성 공식 Ver 2.0"),evidence("https://gall.dcinside.com/mgallery/board/view/?id=coffee&no=482301","공식 링크와 제목을 재인용한 게시물"),evidence("https://www.coffimer.com/","18g HOT 개정판 요약"),evidence("https://allsnsrank.com/youtube/video/4LVBUmpNbB8","양지원 바리스타 영상 설명: HOT 타임라인·온도·가수 교차확인","partial","2026-06-01 영상 설명; 정인성의 직접 발화가 아님"),evidence("https://community.unspecialty.com/recipe/c/8830953f-6ec2-47f0-bac1-ffe4c8923f9c","이전 4666 원본(20g, 30초 간격)과의 버전 구별","partial")]
};
const jis484FullSource=evidence("https://github.com/ahrong0820/brew/blob/rebuild/v2/v2/RECIPE_VERIFICATION.md#jung-484-description-full-transcript","사용자 제공 484 저도징 15g 설명란 및 전체 자동 전사 검토 기록","confirmed","설명란 Steadfast·약배전~강배전·HOT/ICE 100g; 발화 0:38–1:43 15g 저도징에서도 484 물량 유지, 1:46–3:06 96℃·40/80/40g·1분 간격·40~60초 후 분리·80℃ 후가수 권장·ICE, 3:14–4:37 선택 스월링·필터 덮기. 영상 ID 및 실제 화면 미확인.");
const jis484:Recipe={
  id:"jis-484-15g-2026",name:"정인성 484 15g (2026)",barista:"정인성",brewer:"other",tags:["Steadfast"],style:"hot",groupId:"jis-484-15g-2026",revision,review:"confirmed",
  dose:15,dosePolicy:scalable,water:{brew:160,bypass:100},temperature:{display:"96℃",status:"verified"},
  grind:{original:"공식 분쇄도 미확인",references:{encore:{value:{min:17,max:19},basis:"conversion",calibration:"외부 구뜨 환산 기준; 기본형 Encore 내부 보정 미확인",sources:[goutte484,measuredSource],note:"낮은 신뢰도: 외부 C40 25클릭 가정 기반 구뜨 17~19. 독립 체분포 비교는 C40 25→Encore16으로 차이 있음. 원본 숫자가 없으므로 공식값·실사용 검증 아님."}},externalReferences:[{grinder:"k-ultra",calibrationStatus:"unknown",value:7.0,basis:"usage",calibration:"외부 사용자 영점 미상",sources:[k484Usage],note:"HOT V60/UFO 비교 시연 14.5g/94℃/가수80g. 공식 15g 조건과 다름. ICE 검증값 아님."}]},recommendedRoast:{display:"약배전~강배전",source:jis484Official},timing:{targetSeconds:170,range:{min:160,max:180},minFinishSeconds:160,note:"마지막 푸어 후 40초~1분에 드리퍼 분리. 2:50은 앱의 범위 중앙 안내값이며 고정 공식 종료 시각 아님."},
  steps:[
    step("p1","뜸들이기",0,60,["pour","wait"],"뜸들이기 물을 부어 1분 대기. 선택적으로 드리퍼를 가볍게 원형으로 돌려 고르게 적시기",40),
    step("p2","1차 추출",60,120,["pour","wait"],"다음 물량을 붓고 1분 대기",80),
    step("p3","2차 추출",120,170,["pour","wait"],"마지막 물량을 붓고 40초~1분 뒤 드리퍼 분리. 완전 배수를 기다리는 조건이 아님",40),
    {...bypassStep(170,100),cue:"드리퍼를 분리한 후 뜨거운 물을 추가. 80℃ 후가수 권장, 원본 기준 100g부터 취향에 따라 증감"}
  ],
  notes:["사용자 제공 스크립트 캡처에서 15g·96℃·40–80–40g·0:00/1:00/2:00·2:40~3:00 드리퍼 분리·HOT 후가수100g·ICE 서버 얼음 약100g 확인. 2:50은 앱 목표 범위의 중앙값. 실제 드리퍼 분리 후 가수하며 완전 배수는 필수 조건이 아님.","선택적으로 첫 푸어 후 드리퍼를 가볍게 원형으로 돌리고, 추출 대기 중 종이 필터 등으로 덮을 수 있음. 필수 교반이나 덮개 단계로 강제하지 않음.","캡처에는 영상 ID가 표시되지 않으므로 기존 2/14 및 2/21 영상 중 어느 영상인지 미확인. 드리퍼 Steadfast 및 약배전~강배전은 이전 공식 설명란 근거 유지. 핵심 실행 조건은 확인 완료, 원본 분쇄도는 미확인으로 유지하며 C40 25클릭 등 2차 자료값을 공식값으로 승격하지 않음. 2022 원형의 40–80–40g 자료는 2026년 15g 버전의 직접 시연 근거는 아님.","사용자 제공 전체 설명란과 발화에서 기존 핵심 수치 재확인. 2:27~2:54: HOT 후가수는 80℃ 물 100g 권장(마시기 좋은 온도 목적), 농도 취향에 따라 증감 가능. 앱 물량 100g은 기준 안내값이지 강제 고정량 아님. ICE는 서버에 얼음 약100g을 먼저 넣고 동일하게 추출하며 별도 레시피 등록.","1:02~1:20: 제작자는 20g 원형에서 도징을 15g으로 줄일 때 물량 비례 축소 대신 40–80–40g을 유지하기로 결정. 앱의 다른 도징 비례 계산은 기존 설계 정책이며 제작자의 공식 20g 버전을 대체하지 않음. 전체 발화와 설명란에도 수치형 분쇄도 없음. 다른 드리퍼에서 분쇄도 조정 가능하다는 안내만 보존. 제공 설명란 챕터 03:12/05:35는 기존 원본 등록 설명란과 일치하나 텍스트 자체의 영상 ID 및 실제 화면은 미확인."],
  sources:[jis484FullSource,jis484Transcript,jis484Official,jis484Short,evidence("https://www.youtube.com/watch?v=OzSZU_psTxY","2021-02-07 공식 2인분 243 설명란에서 원형 40–80–40g 언급","confirmed","원형 명칭 확인용; 2026 15g 수치의 직접 근거 아님"),evidence("https://gall.dcinside.com/mgallery/board/view/?id=coffee&no=524872","영상 설명 재인용: 15g, 484, HOT 후가수100g"),evidence("https://gall.dcinside.com/mgallery/board/view/?id=coffee&no=712535","사용 도구·영상 링크 재인용"),evidence("https://goutte.me/recipes/484-15g-yuoloe","2차 전사: 40–80–40g, 96℃, 추출 2:50; 기존 수치와 충돌","partial","이번 재접속 제한. 이전 조사 기록이며 원본 확인 필요"),evidence("https://lounge.eoseye.com/STORIES/20221123.html","2022-11-23 룰커피 협업 매장: 20g 원형 40–80–40g 사용","partial","원형 확인용; 2026년 저도징 버전의 수치 증명 아님")]
};
const alphaTranscript=evidence("https://github.com/ahrong0820/brew/blob/rebuild/v2/v2/RECIPE_VERIFICATION.md#사용자-제공-스크립트--용챔-라이트로스트-15g-new-2026-12-11","사용자 제공 용챔 알파 전체 스크립트 검토 기록","confirmed","0:08–0:44 라이트~미디엄라이트 및 호환; 1:13–2:06 린싱·23/26클릭; 2:23–3:50 15g/230g·92~93℃·40초 뜸; 4:00–5:27 푸어·가변 배수·2:30 실연; 7:05–7:24 향미 적용. 영상 ID 자체는 제공 텍스트에 없음.");
const yongSource=alphaDirect;
const yongSecondary=evidence("https://goutte.me/recipes/15g-new-ver-hario-alpha-zs3vra","2차 레시피: 추출230g, 취향에 따른 가수10g, 2:30, C40 MK4 23클릭","partial","이번 조회 확인; 가수는 제공 발화에 없음");
const yongLight:Recipe={
  id:"yong-light",name:"용챔 라이트로스트 15g",barista:"용챔",brewer:"other",style:"hot",tags:["Hario Alpha"],revision,review:"confirmed",
  dose:15,dosePolicy:scalable,water:{brew:230},temperature:{display:"92~93℃",status:"verified"},
  grind:{original:"Comandante 23클릭(잘 녹지 않는 원두·시연), 농도가 잘 나오는 원두는 26클릭부터 / 이전 설명란 기록: EK43 11~11.5, C40 MK3 25·MK4 23~24클릭, K-Ultra 6.5~7 (영점 미명시·이번 발화 미언급)",references:{
    encore:{value:{min:14,max:16},basis:"conversion",calibration:"공개 체분포 측정 Encore 개체; 내부 보정 미확인",sources:[alphaTranscript,alphaDirect,measuredSource,yongSecondary],note:"기존 C40 23~25클릭 기준 환산 시작값 유지. 26클릭 권장 조건에 대한 신규 환산 아님. 실제 배수로 조정."}
  },externalReferences:[{grinder:"k-ultra",calibrationStatus:"unknown",value:{min:6.5,max:7.0},basis:"direct",calibration:"공식 설명란 재인용 자료의 영점 미상",sources:[alphaDirect],note:"바리스타 설명란 재인용에 나온 값이며 개인 비접촉 영점 변환 아님. 원본 영상 직접 재확인 제한."}]},recommendedRoast:{display:"약배전",source:alphaTranscript},
  timing:{targetSeconds:150,note:"알파 세라믹+T90 시연 2:30. 원두에 따라 2분 초반부터 2:50~3분 초반까지 달라질 수 있음. 2:30 강제 종료 아님; 실제 배수 완료 확인."},
  steps:[
    step("bloom","뜸들이기",0,40,["pour","wait"],"충분히 적셔 40초 뜸들이기",40),
    step("p2","1차 푸어링",40,75,["pour"],"굵은 물줄기로 빠른 템포",70),
    step("p3","2차 푸어링",75,105,["pour"],"가장 굵은 물줄기로 더 빠르게 원을 그리며 주입",80),
    step("p4","3차 푸어링",105,150,["pour","wait"],"가는 물줄기로 천천히 한 바퀴, 마지막 주입량의 3/4 지점부터 중앙 주입(원본 220→230g). 실제 배수 완료 확인",40)
  ],
  notes:["사용자 제공 전체 스크립트에서 15g/230g·92~93℃(시연92℃)·40초 뜸·40/70/80/40g·0/40/75/105초·알파 세라믹+T90 시연 2:30 확인. 발화상 1:15.2 비율은 실제 230/15≈15.33과 차이 있어 물량 기준 계산. 마지막 푸어는 220g까지 원형, 220→230g 중앙. 원두량 변경 시 중앙 주입 전환점도 비례(마지막 푸어의 3/4)한다는 앱 안내이며 공식 별도 도징 가이드는 아님.","린싱 물 50~60g으로 미지근한 정도까지 준비(추출수와 별개). 3:16~3:26의 블룸 도구 언급은 선택 사항이며 정확한 제품명은 확인하지 않아 특정 도구 또는 필수 교반으로 지정하지 않음.","23클릭은 잘 녹지 않는 원두 및 과테말라 타비 시연 기준. 농도가 잘 나오는 커피(발화 예: 에티오피아·케냐)는 26클릭부터 시작 가능. C40 세대별·EK43·K-Ultra 수치는 이전 설명란 검토 기록에 근거하고 이번 발화에는 없음. 사용자 K-Ultra 비접촉 영점으로 환산하지 않음. 기존 Encore 환산은 23~25클릭 조건용으로 유지.","2:30은 시연값으로 무산소 발효 커피는 2분 초반, 에티오피아·케냐·워시드 게이샤 등은 2:50~3분 초반까지 가능하다는 사례. 고정 범위/강제 중단으로 사용하지 않음. 밝은 약배전부터 미디엄라이트에 가까운 커피도 고려한 NEW 레시피, 꽃향·과일 향미가 풍부한 커피에 특히 추천. 다른 드리퍼 호환.","제공 발화에서는 230g 추출 완료 후 저어서 시음하며 가수 10g은 미언급. 이전 설명란 검토 기록 및 현재 구뜨 2차 자료에는 취향에 따른 10g 가수 안내가 있으나 원본 설명란 재접속 실패로 이번 직접 재확인 불가. 필수 가수 단계 제거, 10g은 선택적 참고로만 보존. 35초 뜸 허용도 이전 설명란 기록에만 존재하며 이번 발화의 40초 기준을 유지. 영상 ID 자체는 제공 텍스트에 없고 기존 링크·제목과 내용 일치. 핵심 실행 조건 확인 완료; 기존 운영 사이트 미변경."],
  sources:[alphaTranscript,unreviewed("https://www.youtube.com/watch?v=pBvfOuIn9b8","기존 등록 알파 원본 링크; 이번 직접 접속 실패"),yongSource,yongSecondary,unreviewed("https://www.youtube.com/watch?v=u7X9Okb3F4s","이전 등록 링크, 동일 영상 여부 미확인")]
};
const devilTranscript=evidence("https://github.com/ahrong0820/brew/blob/rebuild/v2/v2/RECIPE_VERIFICATION.md#사용자-제공-자막--테츠-악마의-레시피-2023-2026-12-11","사용자 제공 악마의 레시피 자막 캡처 검토 기록","confirmed","4:12–5:27 원두량·추천 물량·Comandante 20 및 영점; 8:12–8:54 초반 두 번 합계120g·93℃ 또는 90℃ 이상; 10:32–11:02 온도 약20℃ 낮춤; 12:23–13:52 30초 간격·75℃ 실연·1:15 닫기·1:45 열기; 14:40–15:09 3분 종료 가능·희석. 화면의 영상 ID 및 첫 두 푸어 개별 질량은 직접 확인되지 않음");
const devil:Recipe={
  id:"switch-devil",name:"테츠 카스야 악마의 레시피",barista:"테츠 카스야",brewer:"switch",style:"hot",revision,review:"confirmed",
  dose:20,dosePolicy:scalable,water:{brew:280},temperature:{display:"초반 93℃ 또는 90℃ 이상 → 후반 75℃ (시연값, 약 20℃ 낮춤)",status:"verified"},
  grind:{original:"조금 곱게 / Comandante 20클릭 (크랭크가 자연스럽게 멈추는 영점 기준, 과도하게 조이지 않음)",references:{encore:{value:{min:11,max:12},basis:"conversion",calibration:"공개 체분포 측정 Encore 개체; 내부 보정 미확인",sources:[devilTranscript,measuredSource],note:"C40 20 미실측: 인접 실측 19→Encore11 (거리0.0645), 21→Encore12 (0.0624). 영점 및 추출 차이 주의."}}},timing:{targetSeconds:180,note:"약 3:00에 배수 완료가 이상적이며, 잔수가 남아 있어도 3:00에 추출 종료 가능. 농도가 진하면 추출한 커피에 물을 추가해 희석(양 미지정)."},
  steps:[
    step("p1","첫 여과",0,30,["open","pour"],"밸브를 열고 93℃ 또는 90℃ 이상 물로 붓기",60),
    step("p2","두 번째 여과",30,75,["pour"],"초반 물로 붓고 케틀에 물을 더해 후반 물 온도를 약 20℃ 낮추기(시연 75℃)",60),
    step("p3","침지",75,105,["close","pour"],"밸브를 닫고 낮춘 온도의 물(시연 75℃)로 붓기",160),
    step("drain","배수",105,180,["open","wait"],"밸브를 열고 배수. 약 3:00에 종료하며 잔수가 남아 있어도 추출을 중단해도 됨. 필요하면 추출한 커피를 별도로 희석")
  ],notes:["사용자 제공 번역 자막에서 20g/280g 권장(300g도 가능), 조금 곱게, Comandante 20클릭, 초반 93℃ 또는 90℃ 이상, 후반 약 20℃ 낮추기 및 75℃ 시연, 0:30 두 번째 푸어, 1:15 밸브 닫기, 1:45 열기, 약 3:00 종료 가능 확인. 초반 120g을 두 번에 나눈다는 발화는 직접 확인되며 60/60g 기본 배분은 공개 직후 재현 자료와 교차 확인한 값. 두 푸어 비율을 바꾸는 맛 조절은 제작자가 연구 중인 변형으로 소개.","Comandante 영점은 크랭크가 자연스럽게 멈추는 지점이며 과도하게 조이지 말라는 원본 안내. 사용자 K-Ultra 비접촉 영점과 동일하다고 간주하지 않음. 자동 번역 자막의 농도 관련 분쇄도 문장은 모호하여 별도 수치/조정 규칙으로 등록하지 않음.","초반 투과 후 케틀에 물을 더하여 후반 온도를 낮춤. 낮은 온도와 침지의 조합은 제작자가 제시한 추출 의도. 3분에 잔수가 있어도 종료 가능하며, 농도가 진하면 추출된 커피에 물 추가 가능(고정 후가수량 없음). 3분까지 반드시 기다리거나 완전 배수를 강제하는 조건이 아님. 원본 설명란의 컵 예열 안내 유지.","추천 배전도는 제공 자막에서 명시되지 않아 미등록. 2023-02-09 기본형과 2025 개정판은 분리. 300g 허용 언급을 2025년 300g 레시피와 동일하게 취급하지 않음. 제공 캡처는 영상 ID 미표시이나 챕터·발화·시간 위치가 기존 원본 기록과 일치. 핵심 실행 조건 확인 완료, 첫 두 푸어의 개별량은 교차 자료에 근거. 영상 재생 화면을 직접 확인한 것은 아님."],
  sources:[devilTranscript,evidence("https://www.ptt.cc/bbs/Coffee/M.1677064202.A.C4A.html","2023-02-22 원본 링크 포함 재현 기록: 90→70℃, C40 20, 60/60/160g, 3:00 드리퍼 분리","partial","본문; 3:00 잔수와 무관한 제거는 직접 발화가 아님"),evidence("https://scrapbox.io/Nodewww/%E7%B2%95%E8%B0%B7%E5%BC%8F%E3%83%8F%E3%82%A4%E3%83%96%E3%83%AA%E3%83%83%E3%83%88%E3%83%A1%E3%82%BD%E3%83%83%E3%83%89","원본 링크 포함 재현 메모: 90℃ 이상→약70℃, C40 20, 3:00 잔수 시 밸브 닫기","partial"),evidence("https://www.timer.coffee/recipes/hario-switch/tetsu-kasuya-devil-recipe-for-hario-switch/","독립 재현: 90→70℃, 1:15 닫기, 1:45 열기, 완전 배수 대기","partial","종료 조건 충돌"),evidence("https://www.youtube.com/watch?v=gC8K40kZ_6E","테츠 2023-02-09 원본 영상 공식 설명란","confirmed","4:12 추출 개념과 레시피, 16:30 시음; 설명란은 수치 미기재, 완성 커피 온도가 낮아 컵 예열 안내"),evidence("https://philocoffea.com/products/145201449","PHILOCOFFEA 공식 상품 페이지: 원본 영상 링크 확인","confirmed","Product Story; 수치의 직접 근거 아님"),evidence("https://comoricoffee.com/kasuyas-hario-switch-recipe/","2023-02-12 원본 공개 직후 재현 자료","partial","20g/280g, 60/60/160g, 0:30/1:15/1:45/3:00, 약 90→70℃"),evidence("https://www.poru-coffee.com/2492/","영상 재현 가이드: 90℃ 이상(약 93℃), 후반 70–75℃, C40 약 20클릭","partial","HYBRID METHOD; 직접 재생 아님"),evidence("https://www.youtube.com/watch?v=4FeUp_zNiiY","2025-01-11 개정판 공식 설명란: 구형·개정판 순서 차이","confirmed","5:17 추출 레시피; 구형 수치 자체는 미확인"),evidence("https://outpostcoffee.com/blogs/brew-at-home/tetsu-kasuyas-hario-switch-recipe-for-perfect-coffee","로스터리 설명: 60–60–160g, 1:15 닫기, 1:45 열기"),evidence("https://goutte.me/recipes/bb8ftlgkduokbxzabe54","2차 자료: 93→75℃, C40 20클릭; 기존 온도와 충돌")]
};
const hoffmann:Recipe={
  id:"hoffmann-clever-water-first",name:"제임스 호프만 클레버 1:16.7",barista:"제임스 호프만",brewer:"clever",style:"hot",revision,review:"confirmed",
  dose:15,dosePolicy:scalable,water:{brew:250},temperature:{display:"끓인 직후",status:"verified"},
  grind:{original:"중간-고운 분쇄 (2컵 V60에 가까운 정도)",references:{encore:{value:{min:15,max:18},basis:"conversion",calibration:"기본형 Encore 추정 범위; 개체별 보정 차이",sources:[evidence("https://cherrybookcoffee.com/brew/methods/hoffmann-clever","독립 레시피 참고 사이트의 Encore 시작 범위 (실측 아님)"),evidence("https://www.reddit.com/r/Coffee/comments/mu0nlc","15 부근 사용 후기; 맛이 약하다는 사례")],note:"외부 시작 범위일 뿐 공식값이나 성공 실측 아님. 15 사용 후기는 만족한 결과가 아니므로 배수 및 맛 기준으로 조정."}}},timing:{targetSeconds:210,range:{min:195,max:225}},
  steps:[
    step("steep","물 먼저 · 원두 투입 후 2분 침출",0,120,["pour","add-coffee","stir","wait"],"린싱한 클레버에 물 먼저 붓고 즉시 원두를 넣어 가볍게 섞은 뒤 타이머 시작. 뚜껑 없이 2분 침출",250),
    step("crust","크러스트 깨기",120,150,["stir","wait"],"가볍게 젓거나 흔들고 가라앉히기"),
    step("drain","드로다운",150,210,["open","wait"],"서버에 올려 배출 시작")
  ],notes:["발화 전사 03:55~05:44로 물 먼저·뚜껑 없이·2:00 크러스트·30초 대기·45~75초 배수를 재확인. 이전 앱의 10/20초 경계 제거. 원두를 물에 섞은 직후부터 2분 침지하도록 0:00~2:00 단일 구간으로 표현. 0:00은 앱이 정한 침지 시계 기준이며 영상에 정밀한 타이머 시작 순간이 명시된 것은 아님. 추출 UI는 준비 완료 후 타이머 시작을 안내해야 함. 3:30은 목표값이며 실제 배수 시간에 따라 완료. 추천 배전도는 원문 명시 없음."],
  sources:[unreviewed("https://www.youtube.com/watch?v=RpOdennxP24","호프만 원본 영상"),hoffmannTranscript,evidence("https://www.timer.coffee/recipes/clever-dripper/james-hoffmann-ultimate-clever-dripper-recipe/","2차 자료: 15g/250g, 2:30 배수"),evidence("https://unpacking.coffee/recipes/58-james-hoffmanns-ultimate-clever-dripper-technique","2차 자료: 2:00 크러스트, 2:30 배수; 18g/300g 변형")]
};
const jisLargeTranscript=evidence("https://github.com/ahrong0820/brew/blob/rebuild/v2/v2/RECIPE_VERIFICATION.md#jung-large-serving-transcript","사용자 제공 정인성 V60 4인분 합본 자동 전사 검토 기록","confirmed","V60 1:07–4:18 기구·용량·50g/550g·90℃ 이상·200/200/150g·분쇄도·HOT/ICE. 합본 후반부는 사용자 요청에 따라 등록 제외. 합본 텍스트에 영상 ID 미표시.");
const auditedFour:Recipe={
  ...fourServing,revision,review:"confirmed",groupId:"jis-v60-4-serving",temperature:{display:"90℃ 이상",status:"verified"},
  grind:{original:"약 1009.95μm · 언스페셜티 가이드 기준(기존 공식 설명란); 일반 V60보다 약간 굵게(발화)",references:{"k-ultra-no-rub":curveRef({min:7.9,max:8.4},"사용자 비접촉 영점용 기존 추정 곡선",jisFourOfficial,"낮은 신뢰도: 기존 곡선 1009.95μm±35μm 정적 보간. 다인분 실제 배수 확인."),encore:curveRef({min:23,max:27},"기본형 Encore 출고 상태 기존 추정 곡선",jisFourOfficial,"낮은 신뢰도: 기존 곡선 1009.95μm±50μm 정적 보간. 다인분 실측 아님."),e80:curveRef(40,"기존 E80 제조사 표 기록 기준(버전·실측 미확인)",jisFourOfficial,"낮은 신뢰도: 기존 앱 40=1020μm 표 기록에서 가까운 시작값. 원본 제조사 표 이번 재확인 못함.")}},
  steps:[
    step("p1","1차 추출",0,60,["pour","wait"],"뜸 없이 중앙부터 나선형으로, 지나치게 가늘지 않은 물줄기",200),
    step("p2","2차 추출",60,120,["pour","wait"],"약 1분 간격으로 중앙부터 나선형 푸어",200),
    step("p3","3차 추출",120,180,["pour","wait"],"남은 물을 붓고 실제 배수 상태 확인. 약 3분 목표",150),
    {...bypassStep(180,{min:250,max:350}),id:"bypass",label:"HOT 후가수",cue:"실제 추출 완료 및 드리퍼 분리 후 뜨거운 물 기본 300g 추가(기존 설명란 250~350g)"}
  ],
  sources:[jisLargeTranscript,jisFourOfficial,evidence("https://goutte.me/recipes/v60-4-hot-opvam4","50g/550g·200/200/150g·후가수300g 교차확인")],
  notes:["기존 공식 설명란과 합본 자동 전사 대조. 플라스틱(폴리프로필렌) V60 02, 1L 서버, 50g/550g(1:11), 90℃ 이상, 일반 V60보다 약간 굵게. 60g 이상은 넘칠 수 있어 제작자는 최대 50g으로 설계. 고정 도징 유지.","뜸 없음, 200/200/150g 약 1분 간격. 기존 설명란의 ±10초 및 표면 물이 사라지고 방울이 떨어지는 상태 관찰, TDS 1.10~1.30% 안내 보존. 약 3분 목표, 실제 추출 완료 후 드리퍼 분리. 흰색 필터 무린싱, 갈색 필터 충분히 린싱.","발화는 기본 후가수 300g, 기존 설명란의 300±50g 범위 유지. 산미가 있는 원두와 적은 원두 모두 사용 가능하나 특정 배전도 권장 없음. ICE 서버 얼음 약300g 선투입은 별도 신규 레시피로 분리. 제공 합본 자체의 영상 ID·화면 미확인."]
};
const cleverTranscript=evidence("https://github.com/ahrong0820/brew/blob/rebuild/v2/v2/RECIPE_VERIFICATION.md#사용자-제공-자막--클레버-111-2026-12-11","사용자 제공 클레버 1:11 스크립트 캡처 6장 검토 기록","confirmed","1:13–3:09 원두량·물량·교반·뚜껑·배수·희석·얼음·분쇄도 조절, 6:35–6:51 여러 원두 테스트; 영상 ID 미표시");
const cleverFullSource=evidence("https://github.com/ahrong0820/brew/blob/rebuild/v2/v2/RECIPE_VERIFICATION.md#jung-clever-description-full-transcript","사용자 제공 클레버 1:11 개정판 설명란 및 전체 자동 전사 검토 기록","confirmed","설명란 1:11, 20g/220g, 40+180g, 0:30/1:00/2:30, 3:20–3:40, HOT 80–100g, ICE 약100g, 희석·얼음 4–5배 일반 가이드; 발화 1:13–3:09 단계·완전 배수·분쇄도 조절. 온도 및 수치형 분쇄도 없음. 영상 ID·화면 미확인.");
const cleverLegacyReference=evidence("https://github.com/ahrong0820/brew/blob/rebuild/v2/v2/RECIPE_VERIFICATION.md#jung-clever-legacy-temperature-reference","사용자 제공 구버전 클레버 1:12 설명란 및 전사: 개정판 참고 자료","confirmed","구버전 설명란: 끓고 바로 사용, 시연 기준96℃, 20g/240g, 국룰 분쇄도와 동일 또는 시연에서 아주 약간 굵게. 1:11에서 온도를 유지했다는 직접 수치 근거는 아님. 사용자 요청에 따라 참고값 적용. 구버전 영상 ID 미확인.");
const auditedClever:Recipe={
  ...clever,revision,
  temperature:{display:"96℃ (구버전 1:12 참고값)",status:"app-default"},
  grind:{original:"공식 수치 미확인; 3:20~3:40 완전 배수 기준. 너무 빠르면 가늘게, 느리면 굵게",references:{}},
  timing:{...clever.timing,note:"3:20~3:40은 적정 완전 배수 범위. 3:40 이후에도 물이 남으면 실제 배수 완료까지 기다리고 다음 추출에서 분쇄도를 조절."},
  steps:[
    step("bloom","뜸들이기 + 1차 교반",0,30,["add-coffee","close","pour","stir","wait"],"밸브가 닫힌 클레버에 원두를 먼저 넣고 뜸 물을 부은 뒤 스푼으로 잘 저어 대기",40),
    step("pour","본 물 붓기",30,60,["pour","wait"],"누적 목표량까지 물을 추가하고 대기",180),
    step("stir","2차 교반 · 뚜껑 닫기",60,150,["stir","wait"],"스푼으로 다시 잘 저은 뒤 뚜껑을 닫고 침지"),
    step("drain","드로다운",150,220,["open","wait"],"서버에 올려 밸브를 열고 물이 완전히 빠질 때까지 기다리기. 3:40은 강제 종료 시점이 아님"),
    {...bypassStep(220,{min:80,max:100}),id:"bypass",label:"농도 조절",cue:"실제 완전 배수 이후 컵 또는 서버에 물을 추가"}
  ],
  sources:[cleverFullSource,cleverTranscript,jisCleverOfficial,cleverLegacyReference,evidence("https://coffee4m.com/미스터-클레버-커피-레시피-정인성-바리스타/","2023-03-04 이전 1:12 전사와 버전 구별","partial")],
  notes:["사용자 자막에서 1:11, 원두 먼저, 스푼 교반 2회, 두 번째 교반 후 뚜껑 닫기, 2:30 배수 시작, 3:20~3:40 완전 배수 및 실제 배수 완료 후 가수 확인. 첫 대기 30초는 2:01 발화와 공식 설명란으로 교차 확인.","원두량의 2배 뜸 물과 9배 본 물, HOT 후가수 4–5배, ICE 서버에 미리 얼음 약 5배(20g 기준 약 100g). 충분히 큰 클레버라면 1–4인분 가능. 현재 8–40g 앱 정책은 드리퍼 용량 검토 전 유지.","분쇄도는 완전 배수 시각 기준으로 조절: 너무 빠르면 가늘게, 3:40 이후에도 배수가 끝나지 않으면 다음 추출에서 굵게. 현재 추출은 완전 배수까지 대기. 구버전 1:12 설명란은 당시 국룰 분쇄도와 동일하거나 시연에서 아주 약간 굵게 안내했으나 현재 국룰 Ver 2.0과 동일한 수치로 환산하지 않음.","기존 90℃ 이상 및 구버전 95–98℃ 2차 자료를 공식값으로 적용하지 않음. 이번 사용자 제공 구버전 1:12 설명란에서 끓고 바로 사용 및 시연 기준 96℃를 확인. 사용자가 두 버전의 큰 틀이 같다고 설명하며 온도 참고를 요청했으므로 앱 참고 시작값 96℃ 적용(status:app-default). 개정 1:11 자체에서 직접 검증된 온도는 아님. 공식 물 온도·수치형 분쇄도·추천 배전도 미확인. 룰커피의 여러 원두 테스트 언급은 특정 배전도 권장이 아님. 이번 사용자 제공 설명란 및 전체 발화에도 공식 온도·수치형 분쇄도 없음. 출처 텍스트 검토 완료. 96℃ 참고값으로 사용 가능하나 개정판 직접 온도 미확인으로 review는 draft 유지. ICE 별도 등록. 설명란의 일반 가이드 희석 또는 얼음 4–5배와 기본 ICE 약100g(5배)을 구분. 제공 자료 영상 ID 및 화면 미확인. 추가적인 그라인더 환산 없음."]
};
const switchHotFullTranscript=evidence("https://github.com/ahrong0820/brew/blob/rebuild/v2/v2/RECIPE_VERIFICATION.md#사용자-제공-전체-스크립트--용챔-neo-스위치-hotice-2026-12-11","사용자 제공 HOT 전체 자동 전사 검토 기록","confirmed","1:53–3:21 물 먼저·92℃·영점 조작·230g·1:30 오픈; 3:21–4:58 1:40 저울140g·2:30 닫고 저울200g·2:40 오픈·3:50 시연 분리; 4:58 이후 향미. 영상 ID 및 화면 미확인.");
const auditedSwitchHot:Recipe={
  ...switchHot,revision,review:"confirmed",
  water:{brew:230,bypass:10},temperature:{display:"92℃",status:"verified"},
  recommendedRoast:{display:"약배전",source:switchHotOfficial},
  grind:{original:"EK43 12 / C40 26클릭; K-Ultra 평소 따뜻한 커피 기준 0.5~1 더 곱게 (공식 상대 안내)",references:{encore:{value:{min:16,max:18},basis:"conversion",calibration:"공개 체분포 측정 Encore 개체; 내부 보정 미확인",sources:[switchHotOfficial,measuredSource],note:"C40 26의 인접 실측 25/27클릭에 대한 환산 시작값; 공식 Encore 권장값 아님."}},externalReferences:[{grinder:"k-ultra",calibrationStatus:"unknown",value:{min:7.0,max:7.5},basis:"usage",calibration:"외부 사용자 영점 미상",sources:[kReverseUsage,kReverseUsage2],note:"HOT 실사용 사례의 설정 범위. 7.0은 92℃/TH3, 7.5는 93℃/가수15mL. 동일 원두나 개인 영점 기준 아님."}]},
  timing:{targetSeconds:230,range:{min:210,max:240},note:"전체 발화 시연은 3:50 드리퍼 분리. 기존 공식 설명란 3:30~4:00 범위 유지. 침지 활용으로 시간이 조금 길어져도 괜찮다는 안내; 강제 종료 아님."},
  steps:[
    step("prewater","물 선투입",0,0,["close","pour"],"밸브 닫고 빈 드리퍼 상태에서 영점을 맞춘 후 물 선투입",30),
    step("prewater-tare","선투입 물 영점",0,30,["tare","wait"],"물 선투입 직후 영점 설정 후 30초 대기"),
    step("tare","원두 투입 · 영점",30,60,["add-coffee","tare","wait"],"원두 투입 직후 다시 영점 설정. 이후 영점 재설정하지 않음"),
    step("p2","2차 푸어",60,90,["pour","wait"],"저울 목표량까지 주입하고 대기",30),
    step("release","10초 배출",90,100,["open","wait"],"밸브 열고 배출"),
    step("p3","3차 푸어",100,150,["pour","wait"],"저울 목표량까지 주입 후 2:30까지 배수",110),
    step("p4","스위치 조작 및 4차 푸어",150,160,["close","pour"],"밸브 닫고 남은 물을 주입",60),
    step("open","최종 오픈 · 배수",160,230,["open","wait"],"밸브를 열고 배수 상태 확인. 시연 3:50 드리퍼 분리"),
    {...bypassStep(230,10),id:"dilute",label:"선택 희석",cue:"실제 추출 완료 후 취향에 따라 희석. 기존 공식 설명란 기본 10g 안내(전체 발화에서는 미언급)"}
  ],
  sources:[switchHotFullTranscript,switchHotOfficial,...switchHot.sources,evidence("https://gall.dcinside.com/mgallery/board/view/?id=coffee&no=515423","실제 비교 후기: 92℃, 30–30–110–60g, 밸브 시점 일치")],
  notes:["2026-02-19 동일 제작자의 공식 HOT 설명란에서 물량·온도·분쇄도·배전도·타임라인·기본 후가수 확인. 기존 8JD 영상의 재생 자체는 미확인. 공식 표기 1:15.2와 실제 230/15≈15.33은 차이가 있어 물량을 기준으로 계산.","전체 HOT 발화에서 빈 상태 영점, 물 선투입 직후 영점 재설정, 원두 투입 직후 영점 재설정을 직접 확인. 이후 추가 영점 금지. 실제 투입수 230g, 마지막 저울 목표200g. 영점 조작은 원본 지침이며 앱은 0초에 물 주입과 tare를 순서가 있는 별도 단계로 표현(추가 시간 미지정).","평소 따뜻한 커피 기준 K-Ultra 0.5~1 더 곱게라는 원문 상대 가이드만 보존. 비접촉 영점 절대값으로 변환하지 않음. 농도가 지나치게 진하면 소폭 굵게 조정 가능.","기본 후가수 10g은 기존 공식 설명란에 근거한 선택 안내이며 전체 HOT 발화에는 미언급. 기존 물량 유지, 취향에 따라 생략·증감 가능(상한 10g 아님).","HOT 전체 발화에서 3:50 시연 분리 및 침지 활용으로 시간이 조금 길어져도 괜찮다는 설명 확인. 3:50은 앱 목표 시각으로 채택한 시연값이지 고정 종료 규칙 아님. V60 리버스 대비 향미와 산미의 강도를 강조한다는 제작자 시음 설명. 제공 텍스트에 영상 ID 자체는 없음."]
};
const switchIceTranscript=evidence("https://github.com/ahrong0820/brew/blob/rebuild/v2/v2/RECIPE_VERIFICATION.md#사용자-제공-숏폼-스크립트--용챔-neo-스위치-ice-2026-12-11","사용자 제공 ICE 숏폼 전체 자동 전사 검토 기록","confirmed","0:00–0:58; 01 필터 선택 이유, 15g·92℃·30/30/60/30g·물 먼저·30초 후 원두·1:00 푸어·1:30 오픈(문맥 및 기존 설명란 대조)·1:40 푸어·2:15 닫기·2:30 오픈·3:15 시연 종료. 얼음량·투입 시점·영점 조작·분쇄도 미언급. 영상 ID 및 화면 미확인.");
const switchIceFullTranscript=evidence("https://github.com/ahrong0820/brew/blob/rebuild/v2/v2/RECIPE_VERIFICATION.md#사용자-제공-전체-스크립트--용챔-neo-스위치-hotice-2026-12-11","사용자 제공 ICE 전체 자동 전사(0:01–9:23) 검토 기록","confirmed","0:56–2:19 필터·도징; 2:23–4:10 물 먼저·영점 2회·원두 투입; 4:10–4:57 밸브·물량; 5:01–6:25 분쇄도·배수; 6:25–7:14 별도 얼음잔 급랭; 7:44–8:53 향미·도징. 영상 ID 및 화면 미확인.");
const auditedSwitchIce:Recipe={
  ...switchIce,revision,review:"confirmed",temperature:{display:"92℃",status:"verified"},
  timing:{targetSeconds:195,range:{min:180,max:200},note:"전체 발화 6:03~6:10: 시연 약 3:15, 일반적으로 약 3:10±10초(3:00~3:20). 이전 공식 설명란 3:15~3:30과 구분. 원두·그라인더에 따라 더 늦을 수 있으며 강제 종료 아님."},
  steps:[
    step("prewater","물 선투입",0,0,["close","pour"],"밸브를 닫고 물 선투입한 뒤 다음 영점 조작",30),
    step("prewater-tare","선투입 물 영점",0,30,["tare","wait"],"선투입 직후 저울 영점 설정. 기본 30초 대기(원두 투입은 10·20·30초 중 취향에 따라 실험 가능)"),
    step("tare","원두 투입 · 영점",30,60,["add-coffee","tare","wait"],"원두 투입 후 저울 영점 재설정. 이후 추출이 끝날 때까지 영점을 다시 누르지 않음"),
    step("p2","2차 푸어",60,90,["pour","wait"],"저울 목표량까지 붓고 대기",30),
    step("release","10초 배출",90,100,["open","wait"],"스위치를 열어 10초간 배출"),
    step("p3","3차 푸어",100,135,["pour","wait"],"저울 목표량까지 붓기",60),
    step("p4","스위치 조작 및 4차 푸어",135,150,["close","pour","wait"],"스위치를 닫고 남은 물을 골고루 주입",30),
    step("open","최종 오픈 · 배수",150,195,["open","wait"],"스위치를 열고 실제 추출 완료까지 대기. 약 3:15는 시연값"),
    {...step("ice","별도 얼음잔에 옮기기",195,195,["ice"],"추출 완료 후 별도 잔에 얼음을 가득 준비하고 뜨거운 커피를 옮겨 붓기. 뜨거운 서버에 얼음을 직접 넣지 않음. 얼음 질량은 원본 미지정"),ice:null,trigger:"after-extraction"}
  ],
  recommendedRoast:{display:"약배전",source:switchIceOfficial},
  grind:{original:"EK43 11.5 / C40 25클릭; 기존 설명란: K-Ultra 평소 따뜻한 커피 기준 0.5~1 더 곱게. 전체 발화: 리버스 HOT보다 약 반 칸 곱게, 평소 3회 푸어보다 C40 약 3~4클릭 곱게",references:{encore:{value:16,basis:"conversion",calibration:"공개 체분포 측정 Encore 개체; 내부 보정 미확인",sources:[switchIceOfficial,measuredSource],note:"C40 25 실측 행과 가장 가까운 Encore 실측 행 16; 거리 0.0486. 동일 추출 결과를 보장하지 않음."}}},
  sources:[switchIceFullTranscript,switchIceTranscript,switchIceOfficial,...switchIce.sources,evidence("https://gall.dcinside.com/mgallery/board/view/?id=coffee&no=520612","15g ICE 재전사 및 19g 변형 구별","partial","게시물 전반부 원본 재전사")],
  notes:["전체 발화 0:56~2:19: T3 필터(자동 전사 표기; 정확한 제품명 화면 미확인) 01 사이즈로 린싱. 01 사이즈 필터가 02보다 미세하게 빠른 배수를 유도한다는 제작자 설명. NEO의 빠른 배수를 살리고 15g의 섬세함을 유지.","2:23~4:10: 밸브 닫고 92℃ 물 선투입 후 영점 재설정, 기본 30초 후 원두 투입하고 다시 영점 설정. 이후 추가 주입부터 영점 재설정 금지. 10·20·30초 등 원두 투입 시점을 취향에 따라 실험할 수 있으나 앱 기본은 시연 30초. 앱 모델에서 첫 푸어와 첫 tare를 같은 0초의 별도 단계로 표현(물 주입 후 순서대로 실행); 추가 시간 미지정.","4:10~4:57: 1:30 오픈(자동 전사의 30초 표기를 문맥·설명란과 대조), 1:40 추가60g, 2:15 닫고 추가30g, 2:30 오픈. 실제 누적 물량 30/60/120/150g, 영점 이후 저울 목표는 30/90/120g. 기존 타임라인 유지.","5:01~6:25: 리버스 HOT보다 약 반 칸 곱게, 평소 세 번 나눠 붓는 분쇄보다 약 2칸(전사의 2K는 기종 표기가 불명확), C40 기준 약 3~4클릭 곱게. 서로 다른 기준을 합산하거나 K-Ultra 절대값으로 환산하지 않음. 에티오피아·케냐 및 미분이 많은 가정용 그라인더에서 배수가 느려지면 조금 굵게 조정 가능. 기존 공식 설명란 3:15~3:30과 달리 발화는 3:10±10초이며 시연은 3:15. 발화 범위를 우선하고 실제 배수 확인.","6:25~7:14: 서버에는 얼음 없이 뜨겁게 추출하고, 얼음을 가득 채운 별도 잔에 추출액을 옮김. 뜨거운 서버에 얼음을 직접 넣으면 희석이 커질 수 있다는 제작자 설명. 얼음량은 수치 미지정이므로 ice:null 유지. 19g 변형의 얼음 180–200g을 원본에 적용하지 않음. 총 투입량은 미확인 유지. 얼음 처리 단계는 실제 추출 완료 이후 수동으로 실행.","7:44~8:53: 게이샤처럼 향이 풍부하고 섬세한 커피에는 소량 도징을 제안하며 1g씩 줄이고 비율을 맞추어 실험하라는 안내. 꽃향의 지속성과 둥근 산미는 제작자 시음 설명. 기존 도징 범위 및 분쇄도 환산 변경 없음.","사용자 제공 전체 전사에서 영점 재설정과 얼음 처리 방식 확인 완료. 얼음 질량은 원본의 정성적 안내를 그대로 구현하며 임의의 숫자를 추가하지 않음. 핵심 실행 조건 confirmed. 기존 설명란의 수치형 분쇄도·배전도는 별도 근거로 유지. 제공 전사의 영상 ID 및 화면 직접 확인 없음."]
};

export const auditCatalog:readonly Recipe[]=[kasuya46,auditedNeo,anstar,ver2,auditedFour,jis484,yongLight,auditedSwitchHot,auditedSwitchIce,devil,hoffmann,auditedClever];

/** Separate official multi-serving candidates. Legacy auditCatalog stays exactly 12 recipes. */
const reverseTwoServingSource=evidence("https://github.com/ahrong0820/brew/blob/rebuild/v2/v2/RECIPE_VERIFICATION.md#yong-reverse-2-serving-hot-ice","사용자 제공 용챔 180도 리버스 2인분 HOT·ICE 전체 자동 전사 검토 기록","confirmed","ICE 1:07–3:00 준비, 3:52–5:49 물량·영점·밸브, 5:51–7:04 시간·수율·급랭, 8:12–8:34 호환; HOT 전체 발화(1:14.4·25g/360g·100→80℃·시연3:30). 원본 영상 ID 및 화면 미확인");
const reverseTwoServingHotDescription=evidence("https://github.com/ahrong0820/brew/blob/rebuild/v2/v2/RECIPE_VERIFICATION.md#용챔-리버스-2인분-사용자-제공-설명란","사용자 제공 25g HOT 영상 설명란 검토 기록","confirmed","약배전, EK43 12.5, C40 26, K-Ultra 평소 HOT보다 0.5~1 굵게, 100→80℃, 25~50g 희석, 4:30까지 허용. 최종 푸어 1:40 표기는 영상 발화 1:50 및 설명란 자체의 배출 종료 1:50과 충돌.");
const reverseTwoServingIceDescription=evidence("https://github.com/ahrong0820/brew/blob/rebuild/v2/v2/RECIPE_VERIFICATION.md#용챔-리버스-2인분-사용자-제공-설명란","사용자 제공 30g ICE 영상 설명란 검토 기록","confirmed","약배전, EK43 11.5, C40 24, K-Ultra 평소 HOT보다 0.5~1 곱게, 100→80℃. 최종 푸어 1:40 표기는 영상 발화 1:55 및 설명란 자체의 배출 종료 1:55와 충돌. 종료 문구 4분 / 30초는 모호.");
function reverseTwoServing(iced:boolean):Recipe{
  const dose=iced?30:25, brew=iced?300:360, last=iced?115:110, target=210;
  const description=iced?reverseTwoServingIceDescription:reverseTwoServingHotDescription;
  const steps:Step[]=[
    {...step("preheat","예열 · 린싱",0,0,["close","wait"],"밸브 닫고 100℃ 물 120g으로 린싱·예열한 뒤 바로 배출하고 버리기. 다시 밸브 닫기. 예열수는 추출수에 포함하지 않음"),trigger:"before-extraction"},
    step("prewater","물 선투입",0,0,["close","pour"],"밸브 닫고 100℃ 물 선투입",40),
    step("prewater-tare","선투입 물 영점",0,10,["tare","wait"],"물 선투입 직후 저울 영점 설정"),
    step("tare","원두 투입 · 영점",10,40,["add-coffee","tare","wait"],"원두 넣고 영점 다시 설정. 이후 영점 재설정하지 않음"),
    step("p2","추가 주입 · 침지 · 케틀 냉각",40,90,["pour","wait"],"밸브 닫힌 상태로 100℃ 물 추가 후 1:30까지 침지. 케틀의 남은 물은 상온수를 섞어 80℃로 낮춤",40),
    step("release","침지액 배출",90,last,["open","wait"],"밸브 열고 고여 있던 커피액을 충분히 배출. 후반 물 온도 80℃ 확인"),
    step("p3","80℃ 최종 푸어 · 배수",last,target,["pour","wait"],iced?"80℃ 물을 최종 저울 목표까지 주입하고 충분히 배수. 3:30~4:00 권장":"80℃ 물을 교반을 유도하며 붓고 저울 표시 290g부터 센터 푸어로 320g까지. 충분히 배수하고 시연은 3:30 밸브 닫아 종료",brew-80),
    iced?{...step("ice","별도 얼음잔에 급랭",target,target,["ice"],"추출 완료 후 두 잔 분량을 나누어 얼음잔에 옮김. 원본 얼음 질량 미지정"),ice:null,trigger:"after-extraction"}:{...bypassStep(target,{min:25,max:50}),id:"dilute",label:"선택 희석",cue:"맛이 잘 표현되었으나 진하면 약 25g부터 희석. 설명란 권장 25~50g, 기호에 따라 증량 가능. 미희석 가능"}
  ];
  return {
    id:iced?"yong-reverse-2-serving-ice":"yong-reverse-2-serving-hot",
    name:"용챔 리버스 180도 2인분 "+(iced?"ICE":"HOT"),barista:"용챔",brewer:"switch",
    style:iced?"iced":"hot",groupId:"yong-reverse-2-serving",tags:["2인분","180도","NEO Switch","Alpha Switch"],
    revision:"candidate-2026-12-11.3",review:"confirmed",dose,dosePolicy:{type:"fixed"},
    water:iced?{brew,ice:null}:{brew,bypass:{min:25,max:50}},
    temperature:{display:"초반 100℃ → 후반 80℃",status:"verified"},
    grind:{original:iced?"EK43 11.5 / Comandante 24클릭 기준. 평소 HOT 나눠 붓기 대비 K-Ultra 0.5~1 곱게; EK43 순정·Ode 2 0.5칸 곱게, K6·Kinu Classic 5~10 곱게. 기본 Hario 필터 사용 시 조금 굵게":"EK43 12.5 / Comandante 26클릭 기준. 평소 HOT 나눠 붓기 대비 K-Ultra 0.5~1 굵게; EK43 순정·Ode 2 0.5칸 굵게, K6·Kinu Classic 5~10 굵게. UFO 레시피와 유사",references:{encore:{value:iced?{min:14,max:16}:{min:16,max:18},basis:"conversion",calibration:"공개 체분포 측정 Encore 개체; 내부 보정 미확인",sources:[description,measuredSource],note:iced?"C40 24 미실측: 인접 23→Encore14, 25→16. 다인분 실제 배수 확인.":"C40 26 미실측: 인접 25→Encore16, 27→18. 다인분 실제 배수 확인."}}},
    recommendedRoast:{display:"약배전",source:description},
    timing:{targetSeconds:target,range:{min:210,max:240},note:iced?"3:30 시연, 발화 권장 3:30~4:00. 설명란 종료 문구 4분 / 30초는 모호하여 범위를 변경하지 않음. 원두에 따라 초과 가능.":"3:30 시연, 발화상 대체로 4분 전후. 설명란은 4:30까지 허용. 3:30~4:00은 앱의 기준 안내 범위이며 강제 종료 아님."},
    steps,sources:[description,reverseTwoServingSource],
    notes:[
      "사용자 제공 전체 자동 전사와 영상 설명란 텍스트로 핵심 조건 확인 완료. 영상 ID·공개일·실제 영상 화면은 미확인. 별도 다인분 후보 목록을 유지하며 기존 12개 카탈로그에 아직 합치지 않음. 15g NEO 리버스와 독립적.",
      "원본 다인분 도징 보존을 위해 앱은 고정 정책으로 모델링(제작자의 도징 변경 금지 발화 아님). 예열수120g은 버리므로 추출수 및 총 투입량에 불포함. 첫 두 푸어는 100℃, 마지막만 80℃. ICE 전반 100℃도 설명란에서 직접 확인.",
      "0초 첫 물 주입과 tare는 순차 동작, 10초 원두 투입 뒤 다시 tare. 이후 영점 금지. 저울 수치는 물만 포함. 온도 낮추는 상온수는 케틀에 넣는 준비용 물이고 추출수와 별도 합산하지 않음.",
      iced?"02 필터 기준(01도 가능), 빠른 T90 또는 TH3 권장. 900mL 포트 상온수 약300mL, 600mL 약250mL 준비 예시(영상 발화). 설명란은 상온수 15℃ 기준, 냉장수 약250mL라고 표기. 실제 80℃ 확인. 시연 추출액 약238g은 음료 수율이지 총 투입수가 아님. 얼음량 원본 미지정, 19g 또는 15g 레시피 수치 전용 금지.":"900mL 포트 최대 눈금 기준 상온수 약210~220mL, 600mL 약150~160mL(조건에 따라 약120mL) 예시. 실제 80℃ 확인 및 필요시 재가열. 후반 280g 중 마지막30g 중앙 주입. 설명란 희석 권장 25~50g, 발화 시작값 약25g. 미희석 시 총 투입수360g, 권장 희석 시385~410g. 상한·필수량 아님. 시연은 시음 후22g 희석. 설명란 냉각수는 15℃ 기준 약210~220mL(냉장수 약200mL), 600mL 포트 약150mL.",
      "설명란의 최종 푸어 1:40 표기는 같은 설명란의 침지액 배출 종료( HOT 1:50 / ICE 1:55 ) 및 영상 발화와 충돌. 앱은 발화의 1:50 / 1:55를 유지하고 원문 충돌을 기록. HOT 4:30 허용과 ICE 종료 문구 모호성도 구분.","K-Ultra 상대 가이드의 기준은 평소 따뜻한 커피 나눠 붓기이며 개인 비접촉 영점 기준 절대값이 아님. Encore는 인접 실측 체분포 비교 시작값만 제공, E80 환산 없음. V60 Switch 기준, NEO·Alpha Switch는 분쇄도 조정하여 사용 가능. 실제 배수에 따라 종료. 신규 배포 없음."
    ]
  };
}
const jisFourIce:Recipe={
  ...auditedFour,id:"jis-v60-4-serving-ice",name:"정인성 V60 4인분 ICE",style:"iced",
  water:{brew:550,ice:300},
  timing:{targetSeconds:180,note:"약 3분 배수 목표. 실제 추출 상태 확인"},
  steps:[
    {...step("ice","서버 얼음 준비",0,0,["ice"],"추출 전에 1L 서버 또는 컵에 얼음 약 300g 넣기. 얼음 위에 바로 추출"),ice:300,trigger:"before-extraction"},
    ...auditedFour.steps.filter(s=>s.id!=="bypass")
  ],
  notes:["사용자 제공 합본 3:41~3:56의 ICE 안내. 동일 50g/550g, 90℃ 이상, 200/200/150g, 1분 간격. 얼음 약300g을 미리 서버에 넣고 그 위에 추출. 후가수 없음. 얼음 포함 명목 투입수850g은 실제 음료 수율이 아님.","V60 02 폴리프로필렌 드리퍼, 1L 서버, 50g 고정. 60g 이상 넘침 가능. 흰 필터 린싱 생략, 갈색 필터 충분히 린싱. 일반 V60보다 약간 굵게; 1009.95μm는 기존 설명란 근거. 특정 추천 배전도 없음. 합본 영상 ID·화면 직접 확인하지 않음."]
};
export const multiServingCandidates:readonly Recipe[]=[reverseTwoServing(false),reverseTwoServing(true),jisFourIce];

const ver2Ice:Recipe={
  ...ver2,id:"jis-ver2-ice",name:"정인성 국룰 Ver 2.0 ICE",style:"iced",
  water:{brew:200,ice:null,iceMinimum:60},
  timing:{...ver2.timing,note:"설명란 공통 가이드 2:30~2:50. HOT 발화는 느릴 경우 3:00 이내; ICE 별도 실측 종료 시간은 미제시. 뜸40초, 이후25~30초(앱 기본30초). 실제 배수 확인."},
  steps:[
    {...step("ice","서버 얼음 준비",0,0,["ice"],"서버에 최소 표시량 이상의 얼음을 준비. 원본 최대량은 미지정"),ice:null,iceMinimum:60,trigger:"before-extraction"},
    ...pours([0,40,70,100],[40,60,60,40],170),
    {...step("finish","얼음 섞고 잔에 옮기기",170,170,["finish"],"실제 배수 완료 후 드리퍼 분리, 서버 얼음과 잘 섞어 얼음컵으로 옮기기. 물로 희석하지 않음"),trigger:"after-extraction"}
  ],
  notes:["사용자 제공 공식 설명란·전체 발화에서 18g/200g, 90℃ 이상, 950–1050μm, 40/60/60/40g, 뜸40초 및 이후25~30초 간격(설명란 30초), 공통 2:30~2:50 목표 확인. HOT의 느린 경우3분 이내는 ICE 별도 실측값으로 단정하지 않음.","원본 18g 기준 서버 얼음 최소60g 이상. 최대량 및 최종 얼음컵 추가 얼음 질량 미지정. ice:null과 iceMinimum:60을 분리하고 총 투입량은 미확인 유지. 변경 도징에서 최소량을 비례 올림하는 것은 앱 계산 정책이며 공식 별도 도징 수치 아님. 추출 후 얼음과 잘 섞어 얼음컵에 옮기고 물 희석 없음.","약배전~강배전 모두 적용 가능, 특정 배전도 우선 권장 없음. Steadfast 등 여러 드리퍼 호환. 기존 20g 4666과 구분. 제공 텍스트 영상 ID 및 실제 화면 미확인. 새 분쇄도 환산 없음."]
};
const cleverIce:Recipe={
  ...auditedClever,id:"jis-clever-1-11-ice",name:"정인성 클레버 1:11 ICE",style:"iced",
  water:{brew:220,ice:100},
  steps:[
    {...step("ice","서버 얼음 준비",0,0,["ice"],"별도 서버에 얼음을 약 100g(원본 20g 기준, 앱 표시량에 맞게) 준비. 2:30에 클레버를 이 서버에 올려 배수"),ice:100,trigger:"before-extraction"},
    ...auditedClever.steps.filter(s=>s.id!=="bypass")
  ],
  notes:["사용자 제공 개정판 설명란과 전체 발화에서 20g/220g, 원두 먼저, 40g 뜸·즉시 교반, 0:30 추가180g, 1:00 교반 후 뚜껑, 2:30 서버에 올림, 3:20~3:40 완전 배수 확인.","ICE는 별도 서버에 원본 기준 얼음 약100g을 준비하고 2:30에 클레버를 올려 배수. 물 후가수 없음. 설명란 일반 희석/얼음 4–5배 가이드와 기본 ICE 5배를 구분하여 기록. 앱은 원본 100g을 도징에 비례 계산. 총 투입수는 음료 수율이 아님.","충분히 큰 클레버라면 1–4인분 가능. 앱 8–40g 도징 정책 유지(용량 확인 필요). 공식 온도·수치형 분쇄도·추천 배전도 미제시. 사용자 요청에 따라 구버전 설명란의 96℃를 HOT과 동일한 앱 참고값으로 표시(개정판 직접 확인값 아님). 구버전 국룰 분쇄도 동일 또는 아주 약간 굵게라는 안내는 참고만 하며 현재 국룰 Ver 2.0의 수치와 동일하다고 단정하지 않음. 현재 추출은 완전 배수까지 대기; 다음 추출에서 너무 빠르면 가늘게, 느리면 굵게 조정. 자료 검토 완료, 참고 온도 제공. 개정판 직접 온도 미확인으로 review draft 유지. 영상 ID·화면 미확인."]
};
const jis484Ice:Recipe={
  ...jis484,id:"jis-484-15g-2026-ice",name:"정인성 484 15g ICE (2026)",style:"iced",
  grind:{...jis484.grind,externalReferences:undefined},
  water:{brew:160,ice:100},
  steps:[
    {...step("ice","서버 얼음 준비",0,0,["ice"],"추출 전 서버에 원본 기준 얼음 약100g 준비(변경 도징은 앱 표시량 참조). 얼음 위에 추출"),ice:100,trigger:"before-extraction"},
    ...jis484.steps.filter(s=>s.bypass===undefined)
  ],
  notes:["사용자 제공 484 저도징 전체 발화 및 설명란에서 15g/160g, 96℃, 40/80/40g, 0/60/120초, 마지막 푸어 후 40~60초에 드리퍼 분리 확인. 2:50은 앱 안내 중앙값, 완전 배수 필수 아님.","ICE는 추출 전 서버에 얼음 약100g을 준비하고 동일한 484 추출을 진행. 물 후가수 없음. 원본 15g에서 얼음100g 기준, 변경 도징의 비례 계산은 앱 정책. 총 투입수260g은 음료 수율이 아님.","첫 뜸 후 가벼운 스월링과 푸어 대기 중 종이 필터 덮기는 선택적 업그레이드 기술. Steadfast 기준, 다른 드리퍼 사용 시 분쇄도 조절. 약배전~강배전 사용 권장. 수치형 분쇄도 미제시, 기존 20g 원형과 구분. 제공 영상 ID 및 실제 화면 미확인. 신규 분쇄도 환산 없음."]
};
export const additionalRecipes:readonly Recipe[]=[ver2Ice,cleverIce,jis484Ice];
