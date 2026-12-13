# Brew Desk 2.0 — AI 개발·유지보수 인수인계

이 문서는 새로운 GPT 계정, Codex 또는 다른 개발자가 기존 대화 없이 작업을 이어가기 위한 프로젝트 규칙이다. README.md와 실제 main 소스가 기술적 기준이다. 문서와 코드가 다르면 최신 상태를 확인하고 사용자에게 차이를 알린다.

## 1. 프로젝트와 작업 대상
- 운영 저장소: https://github.com/ahrong0820/brew-v2 (main)
- 운영 사이트: https://ahrong0820.github.io/brew-v2/
- 이전 저장소: https://github.com/ahrong0820/brew ; 이전 v2 URL /brew/v2/는 별도 유지. 사용자 요청 없이는 수정·삭제·리다이렉트하지 않는다.
- 대상은 소유자와 소수 지인용 커피 추출 도구. 공개형 상용 서비스로 확대하지 않는다. 한국어 UI, 모바일 우선, 간결한 화면.
- 현재 React 19 + TypeScript 5.9 + Vite 8, Node 22.13+, 정적 GitHub Pages. 서버, API 키, DB, 로그인 없음. 의존성은 lockfile 고정.
- 1단계 안정화, 2단계 타임라인 시각화, 3단계 온라인 전용 홈 화면 설치까지 완료. 이후에는 레시피 추가·정정, 분쇄도 보정, 오류 수정 중심.
- 오프라인 기능, 서비스 워커·오프라인 캐싱, 원두 관리, 회원가입, 기기간 동기화, 백업·복원, 추출 기록 등을 사용자 요청 없이 추가하지 않는다.

## 2. 사용자 요구와 UI 불변 조건
- 원본 바리스타 레시피를 임의 최적화하지 않는다. 앱 도징 조정은 원본과 분리해 표현한다.
- 목록은 드리퍼/레시피명, 즐겨찾기, 목표 시간, 오른쪽 드래그 손잡이가 있는 얇은 행(대부분 60~70px). 위·아래 버튼이나 별도 정렬 모달을 넣지 않는다. 필터 중 보이는 항목만 이동; 기존 개인 순서 보존, 새 레시피는 마지막에 추가.
- 추출 타이머 바로 아래에 전체 타임라인을 둔다. 첫 단계, 진행 중, 일시정지, 지나감, 예정, 확인 완료, 확인 대기, 마무리 처리 완료를 구분한다. 시간 경과를 실제 푸어 완료로 표시하지 않는다.
- 물 온도가 여러 배전도별로 주어지면 각각 자연스럽게 한 줄로 정리. 한국어 번역투·불필요한 전문용어 금지(예: '총 사용 물량', '원두량', '추출 완료').
- 현재 UI와 계산·저장 동작을 유지하고 필요한 부분만 변경한다. 실기기 확인 없이 완벽한 호환성을 주장하지 않는다.

## 3. 코드 위치
| 경로 | 역할 |
|---|---|
| src/data/recipes/auditCatalog.ts | 실제 운영 레시피와 검증 근거. auditCatalog, multiServingCandidates, additionalRecipes |
| src/data/recipes/draftFixtures.ts | 일부 원본 데이터의 기반. 이를 직접 수정할 경우 운영 오버라이드 확인 |
| src/data/recipes/catalog.ts | 통합 목록, validateRecipe, ID 중복 검사, 검색/드리퍼/변형 |
| src/features/recipes/recipe.ts | Recipe 타입, 검증 및 createBrewPlan 계산 |
| src/features/recipes/displayText.ts | 자연스러운 한국어/총량/온도 표기 |
| src/features/timer/clock.ts | 경과 시간, 단계, 완료 조건, timelineProgress |
| src/features/timer/session.ts | 같은 탭 세션 및 환경설정 검증 |
| src/features/timer/useBrewAssist.ts | 화면 유지와 Web Audio |
| src/features/library/personalLibrary.ts | 즐겨찾기, 분쇄도, 사용자 정렬 |
| src/features/library/useRecipeDrag.ts | 포인터 및 키보드 드래그 |
| src/App.tsx, src/styles.css | UI 및 조립 |
| public/manifest.webmanifest, index.html, scripts/generate-icons.mjs | 온라인 전용 설치 설정·아이콘 |
| tests/*.test.mjs, tests/browser-smoke.mjs | 단위·브라우저 회귀 테스트 |
| .github/workflows/pages.yml, scripts/deployment.mjs | CI, Pages 배포와 배포 파일 해시 검증 |

## 4. 공식 레시피 추가·수정 절차
1. 테츠 카스야, 정인성, 용챔, 안스타, 제임스 호프만 등의 요청된 공식 원본을 먼저 확인한다. 공개일/개정판, 공식 영상 설명란·직접 발화·사용자 제공 자막을 구별한다. 원본을 볼 수 없으면 제한을 밝히고 필요한 스크립트를 요청한다. 2차 요약과 재현 후기를 공식값으로 바꾸지 않는다.
2. 기존 ID와 HOT/ICE groupId를 확인. 신규 레시피는 고유한 안정적 ID, 실제 변경 시 revision 갱신(기존 세션 복원에 영향). 기존 ID는 함부로 바꾸지 않는다.
3. 원두량, 고정/가변 정책, 추출수, 후가수, 얼음, 물 온도, 원본 분쇄도, 시간과 각 동작, 종료 조건을 출처별로 대조. 후가수·얼음은 별도 필드. 미지정 얼음은 null, 확인된 최소량은 iceMinimum. 총 투입량은 음료 수율이 아니다. 원본 정보가 없으면 미확인 처리.
4. 추천 배전도는 명시된 근거가 있을 때만 recommendedRoast를 추가한다. Source에는 URL, label, location(영상 타임코드/설명란 등), checkedOn, status(confirmed/partial/unreviewed)를 남긴다. confirmed도 명시된 확인 범위에 한하며 영상 전체 검증을 의미하지 않는다.
5. waterDelta 합계=원본 추출수, 타임라인의 연속 구간, 마지막 end=targetSeconds를 검증. 0초 선투입/영점 동작과 준비/추출 후 작업은 별도로 유지. 저울 누적값은 createBrewPlan에서 계산하며 직접 중복 입력하지 않는다. 누적 반올림·가변 비율·얼음 최소량 올림 정책 유지.
6. 목표 시간은 자동 종료 시각이 아니다. 일반 레시피는 마지막 단계 시작 이후 실제 배수 확인 후 수동 완료. 정인성 484 HOT/ICE는 마지막 2:00 푸어 후 40~60초 분리 안내, 최소 2:40, 목표 안내 2:50. 카스야 악마 레시피는 실제 배수 또는 3:00 이후 잔수 상태에서도 종료 가능. 후가수·급랭 등은 수동 마무리. 선택 후가수 정책은 App.tsx의 optionalBypass 확인.
7. 기존 18개 기준의 테스트 개수·ID·레이아웃 단정은 새 레시피 추가 시 의도적으로 갱신하되 실패를 숨기지 않는다. 원본 도징 및 변경 도징, HOT/ICE, 준비/영점/마무리/최소 종료 등 관련 회귀 테스트를 추가한다.

## 5. 분쇄도 정책
- 사용자 기준: 1Zpresso K-Ultra 버 비접촉 영점(k-ultra-no-rub), 기본형 Baratza Encore(encore, ESP 아님), E80(e80). 입력 형식은 K-Ultra 소수 첫째 자리, Encore 정수 0~40, E80 정수. K-Ultra/E80 방어 범위 0~999는 실제 기계 조절 범위가 아니다.
- 원본 분쇄도와 모델별 시작 추천값을 분리. 레시피 등록 시 출처·보정 조건을 기록한 정적 참고값으로 저장. 런타임 범용 환산기를 추가하지 않는다.
- 우선순위: 개인 저장값 > 근거 있는 직접/실사용/환산 참고값. 근거 없는 값은 비운다. 사용 후기의 영점·버전·원두·필터·추출 조건 차이 명시. 외부 K-Ultra 영점 불명값은 externalReferences에 표시만 하며 사용자 영점으로 자동 환산하지 않는다.
- NEO 10푸어 K-Ultra 10.0은 사용자의 실제 만족 시작값. 이전 8.5보다 우선, C40 40~45클릭 공식 환산값 아님.
- 이전 검증 기록: https://github.com/ahrong0820/brew/blob/rebuild/v2/v2/RECIPE_VERIFICATION.md
- 기존 참고 곡선: https://github.com/ahrong0820/brew/blob/main/docs/grinder-micron-reference.md 및 data/defaultCoffeeProfiles.ts. 곡선은 추정이며 실측 등가 보장 아님.

## 6. 저장 및 실행 상태
- localStorage: brew-desk-v2:preferences:1 (그라인더/소리/화면 유지), brew-desk-v2:library:1 (즐겨찾기/정렬/개인 분쇄도). sessionStorage: brew-desk-v2:session:1 (현재 추출). 기존 키, 스키마, 레시피 ID를 유지한다.
- 같은 origin의 기존 /brew/v2/와 저장 키가 공유된다. 다른 브라우저·기기·설치 웹앱은 별도 저장일 수 있다. 기존 v1 데이터 이관은 제외. 초기화나 데이터 삭제는 사용자 요청 없이 하지 않는다.
- 최신 저장값을 읽고 수정 항목만 반영하며 storage/visibilitychange로 갱신. 완전 동시 쓰기의 원자성은 보장하지 않음. 같은 탭 새로고침은 복원; 앱/탭 완전 종료 복원은 보장하지 않음.
- 실제 경과 시간은 Date.now 기준, 일시정지 시간 제외. 화면 유지와 소리는 지원 여부에 따라 제한되며 화면이 잠긴 상태에서의 알림은 보장하지 않는다.
- PWA는 /brew-v2/ 범위의 manifest, 독립 모드, 192/512 PNG, 180 iOS 아이콘 및 favicon만 제공한다. 네트워크 접속 필요. 생성 아이콘은 predev/prebuild로 생성; 캐시나 별도 의존성 추가하지 않는다.

## 7. 작업·검증·배포 절차
1. GitHub 읽기/쓰기 연결과 실제 repo 접근 여부를 확인. main 최신 SHA, 열린 PR, Actions, 운영 deployment.json을 조회한다. 이전 GPT의 말만 믿지 않는다.
2. 사용자 요청 범위만 변경. main에서 별도 브랜치 생성, 기존 소스와 테스트 확인, 최소 변경. 직접 main 덮어쓰기/force push 금지. PR을 만들고 검증을 확인한다.
3. Node 22.13+ 환경에서 npm ci, npm audit --audit-level=low, npm audit --omit=dev --audit-level=low, npm test, npm run build. Chromium 및 WebKit 브라우저 검증은 아래 명령으로 실행(해당 테스트가 main에 병합된 상태인지 확인).
   ```sh
   npx playwright install --with-deps chromium webkit
   npm run test:browser
   BREW_BROWSER=webkit npm run test:browser
   ```
   CI에서 확인 가능한 경우 실제 Actions 로그를 읽는다. Windows에서는 환경변수 설정 방식이 다르다. 통과 후에만 요청받은 변경을 병합한다.
4. main push는 Actions에서 검증 후 GitHub Pages 배포. scripts/deployment.mjs는 dist/deployment.json에 SHA와 HTML/JS/CSS/PWA 파일 해시를 기록하고 실제 사이트를 검증한다. https://ahrong0820.github.io/brew-v2/deployment.json 및 Actions 배포 로그에서 최신 SHA 일치 확인.
5. 최종 보고: 변경된 파일/레시피, 출처와 불확실성, 테스트 통과/실패, PR, 병합 SHA, 배포 완료 여부, 실제 기기 미검증을 구분. 미완료를 완료로 보고하지 말고 실행할 수 없는 권한이나 환경을 알린다.
6. 문제 발생 시 원인 수정 및 재검증. 필요 시 이전 안정 커밋으로 revert PR을 만들고 동일한 CI/배포 검증을 수행. 공개 저장소에 토큰·비밀번호·개인 데이터 파일을 넣지 않는다.

## 8. 인수인계 기준 스냅샷 (2026-12-14 확인)
- main 운영 기준(문서 추가 전): 4b9c48b928d599972c51aa0e8eb87b5358a68fb8. 18개 레시피, 52개 단위 테스트 통과. https://github.com/ahrong0820/brew-v2/actions/runs/48976552591 성공, 사이트 SHA 검증 완료.
- Chromium 및 WebKit 26.0 추가 검증: PR #6, 기존 검증 head 65ffe6c7fbd463b231f1bbdee97509bbcff19398, https://github.com/ahrong0820/brew-v2/actions/runs/48977535199 성공. WebKit에서 레시피·검색·계산·타이머·타임라인·저장/복원·모바일 화면 검증 및 별도 페이지의 native AudioContext/Wake Lock 활성화 성공. 이 문서는 그 PR에 함께 추가한다. 현재 PR 병합/배포 여부는 실제 상태를 다시 조회할 것.
- 실물 iPhone Safari의 홈 화면 설치, 화면 잠금, 실제 청취, 터치 드래그는 미검증. CDP 실제 터치 드래그 자동화는 Chromium 전용. 지인 공유에 필요한 핵심 기능 위주로 검증하고 추가 기능 확대 불필요.
- 기존 원본 출처 중 일부는 직접 영상 재생 미확인/접근 제한. 완전히 재검증되었다고 단정하지 않는다.
- 문서 작성 시점 이후의 실제 main/Actions/deployment.json이 항상 우선한다.
