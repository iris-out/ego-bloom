# EGO-BLOOM

제타 AI(zeta-ai.io) 제작자 통계 대시보드다. 제타에서 캐릭터(plot) 를 만드는 제작자의 공개 지표를 모아 랭킹, 티어, 업적, 태그 트렌드로 보여준다.
제타 공식 서비스가 아니다. 제타 공개 API 를 프록시해 읽고, 자체 Supabase 에 제작자 스냅샷을 쌓는다.

- 배포: Vercel, `https://ego-bloom.vercel.app`
- 스택: React 19, Vite 8 beta, Tailwind 4, react-router 7, three.js(@react-three/fiber), Supabase, vite-plugin-pwa, lucide-react
- 언어: JavaScript(JSX). TypeScript 와 JSDoc 타입이 없다.

## 명령

```
npm run dev       # vite dev. SUPABASE_* 가 있으면 시작 시 scripts/fetch_ranking.js 를 한 번 돌린다
npm run build
npm run lint
npm run test:world:unit # 오픈월드 데이터·카메라·비행·실시간 연결 단위 테스트
npm run test:api  # update-creator 쓰기 경로와 zetaSource 단위 테스트
npm run test:world      # 빌드 후 Playwright. WORLD_REALTIME_TEST=1이면 실제 Supabase 다중 접속도 검증
```

## 사용자에게 제공하는 기능

### 핵심 기능

- 제작자 프로필 대시보드 (`/profile?creator=@handle|uuid|url`)
  - 제작자의 ELO 점수, 티어(Bronze 부터 Champion, 각 4단계 division), 다음 티어까지 남은 점수를 보여준다.
  - 전날 스냅샷 대비 ELO, 대화 수, 팔로워 증감을 배지로 보여준다.
  - 탭 세 개를 둔다. 통계(창작 contribution graph, radar chart, 장르 분포, 글로벌 랭킹 캐릭터, word cloud), 업적(77개 칭호, 6개 카테고리), 캐릭터(검색, 정렬, 캐릭터 상세 모달).
  - 칭호를 최대 4개까지 골라 프로필에 단다.
- 메인 허브 (`/`), 탭 다섯 개
  - 메인: 넷플릭스형 화면이다. 자동 회전 spotlight hero 와 태그 그룹별 캐릭터 rail 7줄을 보여준다.
  - TOP 100: 제타 캐릭터 랭킹(trending, best, new) 을 순위, 성장률, 대화 수로 정렬한다. 순위 변동과 스냅샷 PNG 저장을 지원한다.
  - 제작자 랭킹: ELO 상위 100명을 podium 과 페이지 목록으로 보여준다.
  - 인기 태그: 태그별 점수, 변화량, 48시간 sparkline 을 보여준다.
  - 즐겨찾기: @handle 로 제작자를 저장한다(localStorage, 최대 20명).
- 제작자 검색: @handle 을 UUID 로 풀어 프로필로 이동한다. 검색 전에 이용 수칙 동의 모달을 거친다.
- 건물 제작자 카드: 거리 규칙은 `creatorProximity.labelReach` 한 곳이다. 탐색 260m, 주행 360m, 비행 400m 이고 높은 건물은 높이에 비례해 늘어난다. 주행 카드는 멀리서도 읽히게 더 크게 그린다.

### 세부 기능

- 오픈월드 (`/world`, beta): ELO 상위 1000명을 3D 도시의 빌딩으로 그린다. 시간대, 날씨, 그래픽 품질을 바꾸고 WASD 나 모바일 조이스틱으로 돌아다닌다.
- 1인칭 총기: 정조준 자세는 `weaponSights.adsRest` 가 총마다 가늠쇠 자리에서 역산한다. 조준기가 화면 정중앙에 오므로 조준점과 조준선이 어긋나지 않는다. 기관총은 정조준하면 십자 대신 레드도트가 뜬다.
- 차량 충돌: 육상 차량끼리 부딪혀도 터지지 않는다. 그 자리에 막히고 HULL 이 깎인다. 자세한 규칙은 아래 실시간 접속 절에 있다.
- 도보 모드: 1인칭 FPS 다. 좌클릭 사격, 우클릭 정조준, Space 점프, Shift 달리기(지구력), Q/C 피킹, E 손전등, R 재장전, 1~5 무기다(주먹, 권총, 기관총, 저격총, 산탄총). 출발은 동쪽 공항 터미널 앞 에이프런이다. 출발점은 어떤 건물 상자 안에도 들어가지 않아야 하고(테스트가 검사한다) 벽에 비스듬히 닿으면 축 하나로 미끄러진다. 체력은 AI 차량에 치일 때만 깎이고 맞지 않으면 회복한다. HUD 는 오버워치 배치를 따른다.
- 산탄총: 한 발에 pellet 9개가 결정적 패턴으로 퍼진다. 관형 탄창이라 한 발씩 밀어 넣고 그 사이에 쏘면 장전이 끊긴다. 가까이서는 가장 세고 45m 밖은 맞지 않는다.
- 탈것 1인칭: 항공기 6종(제트, 전투기, 프로펠러 전투기, 요격기, 폭격기, 헬기) 과 차량 9종(세단, SUV, 오픈카, 트럭, 오토바이, 전차, 자주포, 장갑차, 대공포) 모두 전용 실내가 있다. 좌석, 스티어링이나 조종간을 쥔 손, 페달, 문 안쪽, 헤드라이너, 유리, 숫자 눈금 계기를 갖춘다. 승용차 넷은 룸미러와 사이드미러가, 오토바이는 좌우 거울이 뒤 카메라 한 대의 낮은 해상도 텍스처를 나눠 쓴다. 계기 화면은 캔버스 텍스처 한 장이고 전투기와 요격기는 combiner HUD 에 자세, 속도, 고도, 무장을 그린다. 차량 드라이브는 동쪽 공항에서 시작한다.
- 1인칭 외장: 외장을 통째로 끄지 않는다. 모델마다 `firstPerson` prop 이 눈을 감싸는 캐빈 group 만 숨기고 보닛, 기수, 날개, 프로펠러, 로터, 포신, 사이드미러는 남는다. 눈앞을 막는 조각(앞유리 틀, 맨틀릿, 캐노피 활대, 헬기 중앙 기둥) 은 캐빈 group 으로 옮겨 함께 숨긴다.
- 포탑 바스켓: 전차, 자주포, 대공포는 실내가 포탑과 함께 돈다. 눈도 `GROUND_GUNS.turret` 축으로 같이 돌아 실내가 시야에 고정되고 외장 포신만 앞에 남는다. 장갑차는 무인 포탑이 아니라 운전석 위 큐폴라에 차장이 앉아 돌지 않는다.
- 실내 품질: `quality` 가 low, medium, high 로 조각을 나눈다. 삼각형 상한은 1800, 4500, 9000 이고 `cockpits/triangles.js` 의 표가 실제 조각 수와 맞는지 테스트가 검사한다.
- AI 항공기 (`src/world/airTraffic.js`): 제트기와 헬기가 도시 상공의 원 궤도를 돈다. 무장이 없고 맞기만 한다. 위치는 시간만으로 정해져 모든 브라우저가 같은 하늘을 본다. 기체마다 빨간 점 표식을 달고, 맞으면 체력 막대가 뜬다. 기관총 14발이나 미사일 한 발이면 격추되고 25초 뒤 다시 뜬다. 격추 기록은 우상단에 뜨며 그 브라우저에만 남는다.
- 항공 무장은 지상 AI 차량도 부순다. 기관총, 미사일, 폭탄 모두 같다. 고도 420m 아래, 반경 320m 안쪽만 예비로 거른 뒤 실제 명중을 본다.
- 차량 명중 판정은 `carPhysics.hitsVehicle` 하나가 x, y, z 세 축으로 본다. AI 차량 상자는 `traffic.TRAFFIC_BODY` 가 바닥과 전고(승용차 1.6, 트럭 3.5) 를 채운다. 세로를 보지 않으면 허공을 쏜 탄이 그 아래 도로의 차를 부순다.
- 공중 충돌: 비행 중 기체가 서로 닿으면 둘 다 터진다. AI 항공기는 한 번에 격추되고, 다른 조종사와는 각자 브라우저가 같은 판정을 따로 해 양쪽이 동시에 떨어진다.
- 항공 무장: 전투기는 기관총과 미사일, 프로펠러기는 연사가 빠른 기관총, 요격기는 기수 기관포, 폭격기는 폭탄 24발이다. 탄약과 연료는 활주로에 착륙하면 자동으로 찬다.
- 미사일 포착 (전투기): 800m 안에서 기수 24도 원뿔에 적기를 담으면 화면에 큰 네모가 뜨고 2초 동안 좁아진다. 다 좁아지고 아직 800m 안이면 락온이다. 락온한 채로 쏜 미사일만 목표를 따라간다. 초당 3rad 까지 꺾어 탄속 120 에서 선회 반경이 40m 다. 뒤로 도는 적기는 놓친다. 쫓던 기체에 한해 근접 신관이 있어 피격 구에 12m 를 더한 자리를 스치면 터진다. 잡고 있던 목표는 더 가까운 적기가 지나가도 바뀌지 않고, 1040m 를 넘거나 원뿔을 벗어나야 풀린다. 규칙은 `src/world/missileLock.js` 한 곳이다.
- 기관총 사거리는 탄의 수명(390~540m) 과 맵 너비의 1/3 중 짧은 쪽이다(`weapons.cannonRange`). 큰 도시에서는 수명이 먼저 끊는다.
- 수렴 사격: 프로펠러기는 주익에 벌려 단 기관총 네 정이 기수 앞 260m 에서 한 점으로 모인다(`hardpoints.ARMAMENT.prop.converge`). 발사와 조준 표식이 `weapons.muzzleAim` 한 식을 같이 쓴다. 다른 기종은 평행이다.
- 상승 한계는 지면 기준 1000m 다(`flightPhysics.CEILING`). 고정익과 헬기가 같은 값을 쓴다.
- 계기 속도는 물리 속도에 `SPEED_DISPLAY`(1.2) 를 곱해 읽는다. 물리는 그대로고 눈금만 바뀐 것이다.
- 초음속: 계기 기준 음속을 1062km/h(고고도 음속) 로 두었다. 요격기만 부스트를 켜면 넘는다(1080km/h). 넘는 순간 소닉붐이 한 번 울리고 화면 효과가 세지며 연료가 2배로 준다. 부스트 배수(기본 1.3, 강화 2.5) 와 겹쳐 곱하지 않고 큰 쪽 하나만 쓴다.
- 요격기: 유일하게 연료가 있다. 연료량은 비행 구역 두 바퀴분이지만 소모가 1.2배라 실제로는 그보다 짧다. Shift 부스트는 단계가 둘이고 Q 로 바꾼다. 기본 단계는 계기 1080km/h 에 연료 1.3배, 강화 단계는 1340km/h(마하 1.26) 에 2.5배다. 고른 단계는 Shift 를 놓아도 남고 착륙하거나 기종을 바꾸면 기본 단계로 돌아간다. 요격기는 Q 가 단계 전환이라 왼쪽 러더가 Z 다.
- 명중과 격추 표시: 적기에 한 발 맞을 때마다 틱 소리가 나고 조준선에 흰 X 자 표식이 뜬다. 격추하면 빨간 X 자와 작은 해골이 뜨고 폭발음이 얹힌다. 격추 표식은 차량, 항공기, 도보 어느 모드에서나 뜬다(`ui/HitMarker.jsx`).
- 조준선은 화면 정중앙에 고정돼 있지 않다. `aimScreen.projectAim` 이 탄도 낙하점을 화면 좌표로 옮겨 `ui/Reticle` 이 그 자리로 움직인다. 포탑을 돌리거나 기수를 들면 조준선이 따라가고, 화면 밖이면 가장자리에 붙는다.
- 대공포 (`aa`): 장갑차 차대에 쌍열 대공포를 올린 자주 대공포다. 분당 750발을 쏘고 포신이 1.45rad(약 83도) 까지 올라간다. V 로 조준경 배율을 2, 4, 6, 8배로 돌린다. AI 항공기는 12발이면 떨어진다. 탄속 400 에 낙차가 가장 작다(`gravity` 3.36). 반동도 다른 전투 차량의 85% 다.
- 전투 차량 조준: 캔버스를 한 번 클릭해 포인터를 잠그면 버튼을 누르지 않은 마우스 이동만으로 포탑이 돈다. 1인칭과 3인칭 모두 같다. Escape 로 잠금을 푼다. 좌클릭을 누른 채 끄는 동안은 시점 조작이고, 끌지 않고 떼면 한 발 나간다. 계속 쏠 때는 Space 다. 방향키 조준도 그대로 남는다.
- 조준경: 오른쪽 버튼을 누른 동안 걸린다. 3인칭은 카메라가 포신 앞 광학 조준경 자리로 나가 차체가 시야에 들어오지 않는다. 1인칭은 포수석을 지키고 캐빈만 숨긴다.
- 전조등: H 로 꺼짐, 하향등, 상향등, 둘 다를 차례로 돈다. 밤에 타면 하향등으로 시작하고 낮에는 꺼진 채로 시작한다. 지금 상태와 H 키는 우하단에 뜬다. 하향등은 가까운 노면을 넓게 내리비추고 상향등은 멀리 좁게 곧게 나간다. 값은 `src/world/headlights.js` 한 곳이다.
- 전조등 광원은 스폿 하나뿐이다. 상태마다 각도, 사거리, 세기, 겨누는 자리만 바꾼다. 광원을 늘리면 그 순간 도시 재질이 통째로 다시 컴파일된다.
- 차량 3인칭: 좌하단에 속도계와 회전계를 둔다. 회전수는 주행 물리에 없는 값이라 속도에서 만든 파생값이다. 드래그로 시점을 돌리고 휠로 7.5~26m 범위에서 거리를 바꾼다.
- 타임어택: 무장한 차량이나 항공기를 고르면 탈것 선택 시트의 출발 옆에 타임어택 버튼이 뜬다. 3분 동안 부순 차량과 항공기 한 대가 1점이고 점수판은 우상단에 있다. 시간이 끝나면 점수판이 결과로 바뀐다.
- 빌딩 제작자 미공개 (월드 설정): 켜면 건물에 붙는 제작자 카드가 티어와 "사용자 N" 만 보여준다. 닉네임, 프로필 사진, ELO 를 가린다. N 은 ELO 순위다.
- 티어 안내 (`/tier`): 티어별 ELO 구간과 점수 공식을 보여준다.
- 리캡 카드 (`LiveViewModal`, 프로필의 CARD 버튼 또는 `#recap`): 스토리형 슬라이드 4장이다.
- 캐릭터 생일 배너: 캐릭터 생성 기념일(KST) 에 폭죽을 띄운다.
- 변속: 회전수는 기어마다 떨어지고 엔진 소리가 그 값을 읽으므로 단이 바뀔 때마다 음이 내려간다. 단이 바뀐 순간에는 `shift` 로 0.14초 동안 힘이 빠져 미끄러지는 소리가 아니라 변속으로 들린다.
- 엔진 소리 (`src/world/engineSound.js`): 음원 파일 없이 WebAudio 로 만든다. 터빈은 낮은 울림에 높은 휘파람, 프로펠러는 날개 통과음, 헬기는 그 통과음으로 잡음을 때리는 박동, 차량은 회전계 rpm 이 공회전과 레드존 사이를 오가는 폭발 간격이다(`bodyIdle`, `bodyRed`).
목소리 하나는 톱니 몸통, 한 옥타브 아래 사인(`sub`), 걸러 낸 잡음(`airHz`) 셋을 섞는다. 저역 통과 차단은 Hz 가 아니라 기본 주파수의 배수(`harmonics`, 5~8) 로 따라간다. Hz 로 고정하면 회전이 낮은 엔진이 고조파를 수십 개씩 내 앵앵거린다. 탈것마다 목소리 하나를 만들어 두고 매 프레임 값만 옮긴다. 주파수와 크기는 `engineTargets` 한 곳에서 나오는 순수 함수다.
- 제타 서버 상태: `emergency.zeta-ai.io` 를 5분마다 확인해 경고 toast 를 띄운다.
- 제타 공지 배너: 헤더 알림 popover 와 메뉴의 공지 목록으로 보여준다.
- PWA: 설치 배너, iOS 설치 안내, autoUpdate service worker.
- 데이터 수집 안내 모달: 무엇을 왜 모으는지와 opt-out 연락처를 안내한다.
- 관리자 (`/admin`): Supabase Auth 로 로그인해 제작자를 차단, 해제하고 이력을 본다. 차단된 제작자는 프로필이 "존재하지 않는 유저" 로 뜨고 모든 랭킹에서 빠진다.
- 라이트, 다크 테마: 헤더(모바일은 메뉴) 의 테마 버튼이 시스템, 라이트, 다크를 순서대로 바꾼다.

## 구조와 데이터 흐름

데이터 경로는 세 갈래다.

- 제타 API 직접 조회: 브라우저가 `/api/zeta/*` 를 부르면 Vercel rewrite 가 `https://api.zeta-ai.io/v1/*` 로 넘긴다. 프로필 페이지가 유저, 통계, 캐릭터 목록(최대 2000개) 을 이렇게 받는다. 이미지는 `/zeta-image/*`, `/zeta-s3/*` 로 프록시한다.
- 정적 랭킹 파일: GitHub Actions 가 매시 정각(`0 * * * *`) `scripts/fetch_ranking.js` 를 돌려 `public/data/ranking_latest.json` 을 커밋한다. 이 커밋이 Vercel 재배포를 부른다. git log 의 `[cron]` 커밋이 이것이다.
- Supabase: 프로필을 연 브라우저가 `POST /api/update-creator` 로 제작자 id 만 보내면 서버가 `shared/zetaSource.js` 로 제타 공개 API 를 다시 읽어 ELO 를 계산하고 `account_current` 에 upsert 한다. 같은 제작자를 10분 안에 다시 요청하면 건너뛴다. 제작자 랭킹은 누군가 그 프로필을 열어야 갱신된다. 같은 workflow 의 `scripts/snapshot_history.js` 가 `account_current` 를 `account_history` 로 일별 복사한다.

```
api/            Vercel serverless 함수 (Supabase service role 사용)
scripts/        cron 이 돌리는 수집 스크립트
src/routes/     페이지 5개 (Home, Profile, Tier, World, Admin) 와 dev 전용 DesignSandbox
src/components/ 페이지 조각. home/ 은 메인 허브 전용, ui/ 는 디자인 시스템 공용 컴포넌트
src/design/     tiers.js(제작자 티어, 캐릭터 레어도의 이름과 색 변수)
src/hooks/      useTheme, useRankingData, useCreatorRankings, useServerStatus 등
src/data/       badges.js(칭호 정의와 판정), changelog.js, mediaFranchises.json
src/utils/      tierCalculator.js(ELO, 티어), storage.js(localStorage), tagCharacters.js(rail 구성)
vite.config.js  dev 서버용 api mock middleware 포함
```

### API

| 경로 | 용도 | 프론트 호출처 |
|---|---|---|
| `update-creator` POST | id 로 제타 지표를 다시 읽어 upsert, ELO 서버 계산 | ProfilePage |
| `get-rankings` | ELO 상위 100명과 전날 대비 순위 변동 | CreatorRankingList, ProfileHeader, TierPage |
| `get-creator-history` | 오늘 이전 최신 스냅샷(증감 baseline) | ProfilePage |
| `resolve-handle` | `zeta-ai.io/@handle` 리다이렉트를 따라가 UUID 추출 | ProfilePage, FavoritesPanel |
| `check-blocked` | 차단 여부 | ProfilePage |
| `get-world-data` | 오픈월드 빌딩 좌표 | WorldPage |
| `server-status` | 제타 서버 상태 | useServerStatus |
| `admin-block` GET/POST/DELETE | 차단 목록, 차단, 해제, 이력. Bearer JWT 와 `admin_users` 확인 | AdminPage |
| `get-growth-ranking`, `get-season-rankings`, `search-rank`, `get-blocked` | 성장, 시즌 랭킹, 순위 검색 | 호출처 없음 |

### Supabase 테이블

- `account_current`: 제작자 현재 지표. `is_blocked`, `blocked_reason`, `blocked_at` 포함.
- `account_history`: `(id, record_date)` 일별 스냅샷. writer 는 `snapshot_history.js` 하나다.
- `plot_history`, `tag_history`: 캐릭터 순위와 태그 점수 시계열. 48시간 지나면 지운다.
- `admin_users`, `block_history`: 관리자 목록과 차단 이력.

### 점수 규칙

- 제작자 ELO(V4.2): 대화 수, 팔로워, 상위 20개 캐릭터 대화 수, 캐릭터당 평균 대화 수, 음성 재생 수의 가중합에 소수 캐릭터 보너스와 짧은 활동 기간 보너스를 더한다. 화면에는 1/1000 로 줄여 보여준다.
- 같은 공식이 `src/utils/tierCalculator.js` 와 `api/update-creator.js` 에 따로 있다. 하나를 고치면 다른 쪽도 고친다.
- 티어 최저 점수: Silver 12,000, Gold 85,000, Platinum 868,500, Diamond 3,908,250, Master 17,370,000, Champion 78,165,000.
- 캐릭터 티어는 대화 수로 정한다. B, A(1천), S(1만), R(10만), SR(100만), X(1000만).
- 태그 점수: 랭킹 순위마다 `101 - rank` 를 태그에 더하고 trending 3배, best 2배, new 1배로 합친다.

## 디자인 시스템 (Binder / Velvet)

캐릭터는 레어도 테두리를 두른 카드, 제작자는 선수 카드로 보여주는 "바인더" 방향이다. 다크(Velvet, 자두색 바탕)와 라이트(라일락 종이 바탕) 두 테마를 둔다.

- 글꼴: 제목, 소제목, 카드 이름, 큰 숫자는 더잠실체(`public/fonts/TheJamsil-*.woff2`, 500과 700, 한글 음절과 라틴으로 subset) 를 쓴다. 본문과 UI 는 Pretendard dynamic subset 을 쓴다. 다른 글꼴을 추가하지 않는다.
- 테마: `index.html` 의 inline script 가 첫 페인트 전에 `localStorage['eb-theme']`(light, dark, system) 와 OS 설정을 읽어 `<html data-theme>` 을 정한다. `src/hooks/useTheme.js` 와 `ui/ThemeToggle.jsx` 가 바꾼다.
- 토큰: `src/index.css` 에 `--bg --surface --surface-2 --line --fg --fg-2 --fg-3 --accent --accent-ink --accent-soft --up --down --warn --t-<tier> --c-<rarity>` 등을 테마별로 정의하고, `@theme inline` 으로 `bg-surface`, `text-fg-2`, `border-line`, `rounded-tile`, `shadow-hard`, `font-display` 같은 Tailwind 유틸리티에 연결했다.
- 타입 역할과 공용 클래스: `.t-display .t-h1 .t-h2 .t-h3 .t-card-name .t-figure .t-body .t-small .t-label`, `.eb-panel .eb-tile .eb-btn(-primary|-secondary|-icon) .eb-chip .eb-seg .eb-input .eb-row .eb-skel .eb-scroll-x`.
- 공용 컴포넌트(`src/components/ui/`): TierMark(육각 엠블럼), RarityTab, CharCard, PlayerCard, Num(숫자와 단위 분리), Delta, Sparkline, Segmented, Modal(데스크톱 dialog, 모바일 bottom sheet), ThemeToggle. 티어 이름과 색 변수는 `src/design/tiers.js` 한 곳에 있다.
- 데이터 hook: `useRankingData`(ranking_latest.json), `useCreatorRankings`(/api/get-rankings) 가 module 단위로 캐시한다. 화면마다 따로 fetch 하지 않는다.
- dev 서버에서 `/dev/design` 을 열면 모든 컴포넌트를 두 테마로 확인한다. production 번들에는 들어가지 않는다.

지키는 규칙:

- JSX 에 hex, rgb, `text-white`, `bg-white/*` 를 쓰지 않는다. 색은 토큰으로만 쓴다. 예외는 WebGL 과 canvas 2D 가 CSS 변수를 못 읽는 `WorldPage.jsx` 의 티어 색 표 둘이다.
- `--accent`(노랑) 는 채움 전용이다. 글자, 아이콘, 선을 강조색으로 칠할 때는 `--accent-ink` 를 쓴다. 라이트 테마에서 노랑 글자가 읽히지 않는다.
- 그라데이션, glow, blur 는 owner 가 정한 자리에만 쓴다. X 레어도 테두리의 `--foil`, 상위 티어 TierMark 의 glow(SVG radialGradient), 페이지 배경의 glow 와 별 레이어(`body` 가상 요소, `--bg-glow-1 --bg-glow-2 --star --star-opacity` 토큰), 프로필 대표 캐릭터 타일의 이미지 blur 와 비네팅이 전부다. `backdrop-filter`, drop-shadow filter, text-shadow, mix-blend 는 쓰지 않는다.
- 애니메이션은 transform 과 opacity 만 쓴다. UI 전환은 120-200ms 다. 무한 애니메이션은 skeleton pulse, 배경 별 레이어의 opacity, 마스터와 챔피언 TierMark 의 반짝임(56px 이상) 뿐이고 모두 `prefers-reduced-motion` 에서 멈춘다.
- TierMark 는 육각 배지에 두께와 별을 두고, 티어가 오를수록 날개, 왕관 가시, 리본, glow, 반짝임이 차례로 붙는다. 32px 미만에서는 glow 와 반짝임을 뺀다.
- 이미지 위 글자는 대표 캐릭터 타일처럼 비네팅이 있는 곳에만 올린다. 메인의 캐릭터 카드는 레어도 탭을 숨긴다(`CharCard showRarity={false}`). 이모지는 업적 카드와 칭호 칩에만 쓴다.
- 한 화면을 모바일용, 데스크톱용 두 벌 렌더하고 CSS 로 숨기지 않는다. grid 로 재배치한다.

## 환경변수

- `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`: api 함수, scripts, GitHub Actions secrets
- `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`: 관리자 로그인 및 오픈월드 Realtime. 브라우저에는 publishable/anon 키만 사용한다.
- `RANK_BLACKLIST`(선택, 쉼표로 구분한 UUID), `ALLOWED_ORIGINS`(선택, update-creator 의 CSRF 성격 Origin 검사)

## 오픈월드 도로와 AI 차량

도로는 다섯 계층이다. 고가 순환 고속도로 0.75e 와 남북 방사선이 최상위고 센트럴 구간은 터널이다. 여백 간선 세 줄(x=±0.33e, z=-0.40e)이 지구 격자를 정의한다. 외곽 순환로(모서리는 자연지대를 도는 반전 곡선)와 강변 집산로 한 쌍, 동쪽 공항로가 그 다음이다. 베이 지선과 골목이 내부를 채운다. 나들목 여섯 개는 다이아몬드형이고 분기점은 두 개, 로터리는 두 개다. 진입 램프는 `shared/urbanPlan.js` 의 `rampAlignment()` 가 내는 폴리라인 하나다. 평면은 3차 베지어라 양 끝 접선이 간선, 상판과 나란하고 종단은 양 끝 포물선 곡선에 경사 7.8% 안쪽이다. 메시, 노면 표본, 가드레일, 교각, 건물 제외가 같은 배열을 읽는다. 남북 방사선 고가 양 끝에는 `portalAlignment()` 경사로가 지면까지 내려온다. 교량은 실제 도하 자리에만 서고 지천을 건너는 도로에는 지천교가 선다. 네 모서리는 자연지대 반경 0.40e 에서 건물을 두지 않는다. 연못은 plan.ponds 에 있다. AI 차량은 `plan.routes` 의 지상 경로를 달린다. 고가와 램프는 그 목록에 없다.
- 건물과 벽은 차를 막는다. 제작자 건물, 배경 건물, 랜드마크 몸통, 가드레일, 교각, 공항 건물이 모두 `solidIndex` 의 같은 상자 판정을 쓴다(`WorldScene` 의 `solids` 한 배열). 비스듬히 닿으면 벽을 따라 미끄러지고 정면으로 박으면 선다.
- 가드레일은 조각으로 끊어 놓는다. 다른 도로 노면에 걸치는 조각은 만들지 않아 교차로를 가로막지 않는다.
- 도로는 종류마다 차선 수가 다르다. 표는 `src/world/models/roadStructures.js` 의 `LANE_PLAN` 이고 중앙선은 노랑(`PALETTE.centerline`), 차선 구분선과 가장자리선은 흰 점선이다. 교차로에는 도색을 깔지 않는다.
- 도시는 우측통행이다. `createCarState` 의 시작 차선, `trafficPose` 의 차선 오프셋, `eyePoints` 의 운전석 좌우가 모두 이 기준을 따른다.
- 뒤따라오는 AI 차량은 앞의 주인공 차를 보고 선다(`trafficYield.js`). 반경 밖 판정은 두 축 중 하나만 넘어도 건너뛴다. 도로가 축에 나란해 같은 줄에 선 차가 많으므로 두 축을 and 로 묶으면 500대가 매 프레임 판정을 탄다. 자리를 미는 대신 그 차만 시간을 늦춰 제 차선 위에서 뒤로 남는다. 간격 8 에 닿으면 완전히 서고 브레이크등이 켜진다. 늦춤은 최대 20초이고 앞이 비면 초당 0.5초씩 되돌려 따라붙는다. 차에서 내리면 `clearTrafficYield` 가 푼다. 늦춤은 브라우저마다 다르다. 주인공 차가 브라우저마다 다른 자리에 있기 때문이다.
- AI 차량은 instancedMesh 여섯 개(차체, 유리, 적재함, 후미등, 바퀴, 전조등) 로 그린다. 낮은 품질은 바퀴와 전조등을 뺀다. 반경 밖 차량은 슬롯에서 빼고 쓴 만큼만 GPU 로 올린다.
- AI 차량은 차선마다 속도 프로파일 하나를 함께 쓰고 시간만 어긋나게 탄다. 같은 차선의 앞차를 뚫고 지나가지 않는다. 곡률과 교차로에서 속도가 줄고 브레이크등은 실제 감속으로 켜진다. 열린 경로 끝에서는 반원으로 유턴해 반대 차선으로 돌아온다.
- 차는 도시 전체 차선 길이에 비례해 뿌린다. 긴 순환로는 많이, 짧은 공항로는 적게 받는다. 위치는 (차 번호, 시간, 도시 크기) 의 순수 함수라 품질이 달라도 같은 번호는 같은 자리에 있다. `trafficPose` 는 상태를 들고 있지 않아야 같은 시간에 같은 배치가 나온다.
- 한 프레임의 차량 위치는 `trafficFrame` 이 한 번만 계산한다. 렌더, 도보 위협, 주행 충돌, 항공 공격이 같은 한 벌을 읽는다.
- 가로 시설은 `roadFurniture.js` 의 간격표를 따른다. 가로등은 간선 양쪽 36 간격 엇갈림, 집산로 한쪽 48, 지선 한쪽 72, 골목은 경로 끝만. 가로수는 간선 18 양쪽, 집산로 24, 강변 2줄. 가드레일은 강변 집산로 강쪽, 순환로 호 바깥쪽, 공항로 둑 양쪽, 로터리 연석. 간선 중앙분리대는 중간 화질 이상.

## 작업할 때 조심할 것

- 새 api 함수를 추가하면 `vite.config.js` 의 dev mock 에도 같은 경로를 만들어야 dev 에서 동작한다. 대부분은 아직 두 구현이 따로 있어 조금씩 다르다(`admin-block` 이력, blacklist 처리). `update-creator` 만 dev 가 `api/update-creator.js` 의 `createUpdateCreatorHandler` 를 Connect 어댑터로 부른다. 새 함수는 이 방식을 따른다.
- `ranking_latest.json` 은 cron 이 매시간 덮어쓴다. 손으로 고치지 않는다.
- `update-creator` 는 요청 본문에서 id 만 읽는다. 지표를 클라이언트가 보내도 무시한다. Origin 검사는 CSRF 성격의 방어로만 남는다.
- 실내를 고치면 15종을 1인칭으로 찍어 본다. 좌표 계산만으로는 시야를 막는 조각과 부호 반전을 잡지 못한다. 계약은 `src/world/AGENTS.md` 에 있고 요약은 다음과 같다. 정적 조각은 `StaticBatch` 가 합치고 움직이는 가지만 `userData.dynamic` 이다. 매 프레임 값은 ref 로 읽는다. 광원을 더하지 않는다. 앞바퀴 조향 부호는 `models/carGeometry.steerAngle` 한 곳이 정한다. 차량 명중은 `carPhysics.hitsVehicle` 하나만 쓰고 상자에 높이를 채운다.

## 알려진 문제

- `src/data/badges.js:78` 의 `harem` 칭호 제목이 `fantasy` 와 같은 "판타지" 다.
- `/world` 는 React 셸과 지연 로딩하는 `src/world/WorldScene.jsx`로 분리돼 있다. 소프트웨어 GPU에서 1000명 도시의 프레임 속도는 낮으므로 실제 기기 성능도 확인해야 한다.
- `vite.config.js` 의 dev mock 이 `update-creator` 를 뺀 나머지 경로에서 `api/*.js` 와 따로 구현돼 있어 둘이 조금씩 다르다.
- `account_history` 가 일별 스냅샷밖에 없어 성장, 시즌 랭킹 API 는 만들어졌지만 화면에 붙어 있지 않다.
- `src/data/changelog.js` 가 v1.4.0(2026-03-24) 에서 멈췄다.
- 오픈월드 단위·브라우저 테스트와 WebGL error boundary가 있다. 전체 저장소의 기존 lint 오류는 별도로 남아 있다.
- 새 도로망은 픽셀 테스트가 없어 실제 모양은 브라우저에서 확인해야 한다.
- AI 차량은 램프와 고가를 달리지 않는다. `plan.routes` 가 지상 경로만 담는다. 램프를 경로에 넣으면 상판 위 열린 경로 끝에서 유턴한다.
- 조준경 카메라가 차체보다 앞에 서므로 벽에 바짝 붙어 조준경을 켜면 벽 안으로 들어갈 수 있다. 충돌 판정을 넣지 않았다.
- 실내 치수는 외장과 정확히 같지 않다. 1인칭에서 외장 캐빈이 숨으므로 실내 지붕을 외장보다 높게 두어 시야를 확보했다.

## 오픈월드 실시간 접속

- `src/world/multiplayer.js`: Supabase 공개 채널 `ego-bloom-world-v1`. Presence로 접속 세션 수와 타고 있는 탈것을 세고, Broadcast로 위치, 방향, 단계, 탈것, 체력, 누적 발사 수를 100ms 간격으로 전송한다. DB 테이블·service secret은 사용하지 않는다.
- `useWorldMultiplayer.js`: 월드 진입 시 연결, 이탈 시 채널 정리. 접속 수는 로그인 계정 수가 아니라 탭별 접속 세션 수다.
- `RemoteActors.jsx`: 상대 항공기와 지상 차량, 익명 PILOT 표식을 보간 렌더링한다. 비행과 주행 종료, 충돌은 기체를 숨기고, 퇴장 또는 5초간 수신이 없으면 오래된 기체를 제거한다. 탈것끼리 충돌시키지는 않는다. 도보는 전용 모델이 없어 자세를 보내지 않는다.
- `RemoteCombat.jsx` / `remoteCombat.js`: 네트워크로는 누적 발사 수만 오고 탄도는 각 브라우저가 같은 식으로 다시 계산한다. 포구 좌표는 `muzzlePoint` 한 곳에서 나온다.
- 피해 판정은 맞는 쪽만 한다. 내 화면에서 내 차체에 닿은 포탄이 내 체력을 깎고, 깎인 체력을 다시 broadcast 해 남이 내 게이지를 본다.
- `health.js`: 무기 피해는 전차, 자주포, 장갑차, 대공포, 전투기, 프로펠러 전투기, 폭격기, 요격기만 받는다. 제트, 헬기, 도보, 민간 차량은 어떤 무기로도 부서지지 않는다. 전차가 민간 차량을 겨눠도 아무 일이 없다. 마지막 피격 후 8초가 지나면 초당 6%씩 수리된다.
- 민간 지상 차량은 무기에는 안 다치지만 부딪힘 내구도 100 을 갖는다. 차끼리 세게(5m/s 이상) 부딪히면 20 씩 깎이고 1.3초 동안은 다시 깎이지 않는다. 다섯 번이면 차가 선다. 마지막 충돌 후 20초가 지나면 초당 4%씩 찬다. 천천히 닿은 것은 막히기만 하고 깎이지 않는다.
- 연결 실패 시 접속 숫자를 숨기고 재연결 상태를 표시한다. Realtime 재연결 시 Presence를 다시 등록한다.
- 실제 다중 브라우저 테스트는 WebSocket 토픽을 테스트 전용 채널로 치환하여 실제 이용자와 격리한다.

모델링 수정 지침은 Git 추적 대상인 `src/world/AGENTS.md`와 `src/world/README.md`를 먼저 읽는다. Jet/공항 시각 원본은 `src/world/models/`에 있고 비행 제어는 `FlightMode.jsx`에 있다.
