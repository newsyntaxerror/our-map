# 🤝 HANDOFF — 우리끼리 (`our-map`)

다른 AI/개발자가 이 프로젝트를 **바로 이어받을 수 있도록** 정리한 인수인계 문서입니다.

- **마지막 업데이트**: 2026-12-03
- **현재 라이브 버전**: `v26a` (`our-map` · <https://newsyntaxerror.github.io/our-map/>)
- **테스트판**: `v26a` (`test` · <https://newsyntaxerror.github.io/test/>) — 라이브와 같은 코드
- **읽는 순서**: 1 → 4 → 5(다음 할 일) → 6(운영 규칙). 코드만 급하면 2번과 6번만 봐도 됩니다.
- 사용자용 상세 설명은 같은 저장소의 [`README.md`](./README.md)에 있습니다.

---

## 1. 프로젝트 개요

| 항목 | 내용 |
| --- | --- |
| 서비스명 | **우리끼리** (repo: `our-map`) |
| 한 줄 소개 | 광고 없는 **지인·가족 전용** 위치 공유 + 1:1·그룹 실시간 채팅 |
| 라이브 URL | <https://newsyntaxerror.github.io/our-map/> |
| 현재 라이브 버전 | **`v26a`** (`app.js`의 `APP_VERSION`, `sw.js`의 `urikkiri-v26a`) |
| 테스트(다음 버전) URL | <https://newsyntaxerror.github.io/test/> — **`v26a`** (repo `test`, `gh-pages` 브랜치) |
| 안드로이드 앱 | `test` 저장소 `android/`의 WebView 껍데기 앱 (**백그라운드 위치 공유**) · 디버그 APK <https://newsyntaxerror.github.io/test/download/urikkiri-v24.apk> |
| 배포 | `main` 브랜치 루트 → **GitHub Pages** 자동 배포 (push 후 약 1분) |
| 저장소 공개 범위 | **공개(Public)** — 7번 보안 규칙 필독 (`test` 저장소도 공개) |

**기술 스택**

- 순수 **HTML / CSS / Vanilla JS** (프레임워크·빌드 도구·번들러 없음, 파일을 직접 수정)
- 지도
  - **현재 라이브 `v26a` = 테스트판과 같은 코드**: **MapLibre GL** + **OpenFreeMap 벡터 지도** (`vendor/maplibre/`, `styles/*.json`) — **키·가입 불필요**, WebGL이 없으면 OSM 타일로 자동 대체
  - `v21`까지는 **Leaflet.js** + **OpenStreetMap** 타일이었고, 그 자산(`vendor/leaflet/`)은 오프라인 대체용으로 그대로 남아 있습니다.
- 장소·업종: OSM **Nominatim** 역지오코딩(`/reverse`) + **Overpass API** 보강 (결과 30일 캐시)
- 백엔드: **Supabase** — PostgreSQL + `SECURITY DEFINER` RPC + Realtime broadcast
  (라이브·테스트가 **같은 Supabase 프로젝트**를 씁니다. 테스트판에서 만든 계정·위치는 라이브에서도 보입니다.)
- 안드로이드: **Kotlin WebView 껍데기 + 포그라운드 위치 서비스** (`LocationManager`, Google Play 서비스 불필요, minSdk 26 / target 34), GitHub Actions에서 APK 빌드
- 호스팅: **GitHub Pages**, 서비스 워커(`sw.js`)로 껍데기 캐시 → 홈 화면 앱(PWA)

**설계 원칙**

- 안드로이드는 APK를 설치하면 **화면이 꺼져도** 위치가 공유됩니다(`v24-android-1.0`).
- **고스트 모드 없음** — 앱이 켜져 있는 동안(안드로이드 앱은 자동 갱신 ON인 동안)에는 항상 위치를 공유한다.
- 위치·동선·채팅은 **친구(accepted) 또는 같은 그룹** 안에서만 보인다.
- 클라이언트는 표를 직접 읽고 쓰지 못하고, **RPC만** 호출한다.

---

## 2. 저장소 구조와 DB 스키마

### 2-1. 배포되는 파일 (라이브 `v26a` · `our-map/main` 루트)

```
index.html            화면 뼈대 (시작 화면·지도·친구/채팅/그룹 탭·상세 시트·채팅)
styles.css            모바일 퍼스트 스타일
app.js                앱 로직 전부 (프로필·친구·위치·체류·동선·채팅·실시간·알림)
config.js             Supabase URL + Publishable key, REFRESH_SECONDS
sw.js                 서비스 워커 (껍데기 캐시, CACHE = 'urikkiri-vNN')
manifest.json         PWA 매니페스트 (홈 화면 추가용)
styles/               OpenFreeMap 벡터 지도 스타일 4종 (지명 한국어 우선)
subway-lines.geojson  지하철 호선별 선로 36개 노선 (v26)
vendor/maplibre/ · vendor/maplibre-gl-leaflet/
                      벡터 지도 라이브러리 + Leaflet 연결
vendor/leaflet/       Leaflet 라이브러리 로컬 사본 (OSM 대체용)
download/version.json 안드로이드 앱 최신 버전 안내 (앱 안에서만 조회)
icons/                앱 아이콘 (192 / 512 / apple-touch)
```

배포에 쓰이지 않는 것: `README.md`, `HANDOFF.md`, `preview*.png`, `screenshots/`, `tools/`, `*.sql`

### 2-1b. 테스트판에서 쓰던 파일 — `v26a`부터는 **라이브에도 같은 파일이 있습니다**

```
styles/liberty.json · positron.json · bright.json · dark.json
                      OpenFreeMap 벡터 지도 스타일 4종 (지명을 한국어 우선으로 다듬은 사본)
vendor/maplibre/maplibre-gl.js · maplibre-gl.css
vendor/maplibre-gl-leaflet/leaflet-maplibre-gl.js
                      Leaflet 위에 벡터 지도를 얹는 조합 (v21 자산은 그대로 둠)
android/              안드로이드 껍데기 앱 (Kotlin · WebView + LocationForegroundService)
.github/workflows/build-apk.yml
                      APK 빌드 워크플로 (JDK17 + Gradle 8.7, assembleDebug → 아티팩트)
```

- `android/`·워크플로는 `test` 저장소에만 있습니다(라이브 `our-map`은 웹 파일만 배포).
- `test` 저장소의 `main`은 **다음 버전 소스**, `gh-pages` 브랜치가 **실제 서빙되는 사이트**입니다(`/test/` 루트에 `v26a`, `/test/daily-trend-viewer/`, `/test/office/`, `/test/edito/`, `/test/remix/`, `/test/download/urikkiri-v24.apk`).
- 즉 `test`는 여러 프로젝트가 한 사이트에 모여 있는 **개발·미리보기 저장소**이고, `our-map`은 **우리끼리만 배포하는 라이브 저장소**입니다.

`config.js`에는 실제 프로젝트 URL과 **publishable 키**가 들어 있습니다. 이 값은 배포되는 공개 파일에 원래 포함되는 종류의 키이지만, **문서·이슈·커밋 메시지에 옮겨 적지 마세요**(7번 참고). 그 외의 키(`service_role`, DB 비밀번호, Management/Personal Access Token)는 이 저장소에 절대 넣지 않습니다.

### 2-2. SQL 마이그레이션 (Supabase SQL Editor에서 **아래 순서대로**)

1. `supabase_schema.sql` — 기본 표 + RPC + RLS/권한 회수 + Realtime 설정
2. `supabase_auth.sql` — 아이디·비밀번호 로그인 함수 (`auth_register`, `auth_login`, `auth_logout`, `auth_link_existing`, `auth_username_state`)
3. `supabase_group.sql` — 그룹 표 + 함수 (`group_create`, `group_join`, `group_feed`, `group_send_message`, `group_messages`, `group_mark_read`, `group_toggle_hide`, `group_history` 등)
4. `supabase_v19.sql` — v19 추가분 (프로필 사진·이모지 콕·그룹 위치 숨김·그룹 안 읽음/읽은 사람 수)

모두 `if not exists` / `create or replace` 형태라 **여러 번 실행해도 안전**합니다.
`v20` ~ `v26a`는 **서버 표·함수 변경이 없습니다**(앱 코드만 바뀜). 이미 v19까지 적용된 프로젝트라면 SQL을 다시 실행할 필요가 없습니다.

### 2-3. 표(table) 구성

| 표 | 내용 |
| --- | --- |
| `friend_profiles` | 닉네임·친구 코드·아이디·비밀번호 해시(bcrypt)·비밀 토큰·색·프로필 사진 |
| `friend_locations` | 현재 위치·배터리·속도·체류 시작 시각 |
| `friend_history` | 이동 경로 좌표 (동선·타임라인용) |
| `friendships` | 친구 요청/수락 상태 (`pending`·`accepted`·`declined`) |
| `friend_messages` | 1:1 메시지 + 읽은 시각 |
| `friend_pokes` | 이모지 콕(찌르기) + 확인 시각 |
| `auth_sessions` | 아이디 로그인 세션 토큰(1년, 로그아웃 시 폐기) |
| `share_groups` · `group_members` · `group_messages` | 그룹(초대 코드)·그룹 멤버(위치 숨김·마지막 읽은 시각)·그룹 단체 채팅 |

구버전 표(`rooms`, `locations`, `location_history`)는 v3 시절 잔재입니다. **건드리지 마세요**(충돌 방지).

### 2-4. 보안 원칙 (깨지 말 것)

- 표는 **RLS + 권한 회수**로 잠겨 있어 클라이언트가 직접 읽기/쓰기 할 수 없습니다. 모든 조회·수정은 `SECURITY DEFINER` RPC로만 처리합니다.
- 모든 RPC는 `p_user` + `p_secret`(내 브라우저에만 있는 세션 토큰 또는 비밀 토큰)을 검증하고, 위치·기록·메시지는 **서로 `accepted`인 친구일 때만** 돌려줍니다.
- 클라이언트에서 표를 직접 쓰는 코드(`supabase.from('...').insert(...)`)를 **추가하지 마세요**. 서버 함수 안에서만 씁니다.
- 비밀번호는 pgcrypto **bcrypt**(`crypt` / `gen_salt('bf',10)`) 해시만 저장하고, 해시는 앱으로 내려보내지 않습니다.
- Realtime은 **broadcast로 "새 소식 있음" 신호만** 보냅니다(내용 없음). 신호를 받은 앱이 RPC로 실제 내용을 다시 받아옵니다. 신호가 끊겨도 10초 주기 갱신으로 복구됩니다.
- 새로 만드는 RPC도 같은 패턴(토큰 검증 → 관계 확인 → `SECURITY DEFINER`)을 지켜 주세요.
- **안드로이드 앱도 같은 RPC만** 씁니다. 서비스가 위치를 보낼 때 쓰는 `friend_publish` · `friend_log_point` 외에 표에 직접 접근하는 코드를 넣지 마세요. 로그인 토큰(`secret`)은 WebView → 브리지로만 넘기고 알림·로그에 남기지 않습니다.

---

## 3. 현재 구현 완료된 기능

아래 목록은 **라이브 `v26a`** 기준입니다(2026-12-03부로 테스트판 기능이 라이브에 모두 반영됨).

**계정·로그인**

- 이메일 없는 **아이디 + 비밀번호**(4자 이상) 가입/로그인. 아이디는 소문자 유일, `lower(username)` 유니크.
- **3중 저장 자동 로그인**: `localStorage` + 쿠키(`urikkiri_sess`, 1년) + `IndexedDB`(`urikkiri-auth`). 사파리가 저장소를 비워도 다시 열면 자동 로그인.
- 기존 사용자에게 아이디를 **나중에 붙이기**(`auth_link_existing`) — 친구·채팅·동선 보존.
- 계정 전환 / 로그아웃, 기기·브라우저를 바꿔도 같은 데이터.

**친구·그룹**

- **친구 코드** 방식 (방 코드 없음). 초대 링크 `?add=내코드`, 친구 요청/수락/거절, 서로 동시에 요청하면 즉시 친구.
- **그룹**: 그룹 만들기 → 초대 코드·초대 링크 `?group=코드` 자동 발급, 코드로 참여. **1:1 친구가 아니어도** 같은 그룹이면 서로 위치·동선이 보임(그룹 밖에는 안 보임).
- 하단 **친구 / 그룹 탭별로 지도 핀 완전 분리** — 친구 탭은 나와 1:1 친구만, 그룹 탭은 선택한 그룹 멤버만.
- 그룹별 **[내 위치 공개/숨김]** 스위치(그 그룹에서만 숨김, 채팅은 계속 가능).
- 친구 끊기(`friend_remove`) — 서로의 위치·동선이 사라지고 둘 사이 대화도 정리됨.

**위치·동선**

- 실시간 위치·배터리·머문 시간·이동 속도·경로선.
- **체류 판정**: 같은 자리에서 **5분 이상**(반경 `STAY_RADIUS_M = 60m`) 머물면 구간을 끊어 '체류'로 기록. 머무는 동안에도 1분(10분 이후 5분) 간격으로 기록해 시작·종료 시각이 남음.
- 체류 지점에 OSM 기반 **장소명·업종** 표시(예: `스타벅스 · 카페` / `○○아파트 · 집/아파트`). 30일 캐시.
- **[동선 보기]** → 지도 위 상세 동선, 방향 화살표, 핀 팝업, **[타임라인]**(구간별 이동/체류).
- **[⌖ 내 위치]** 바로가기, 하단 시트 **[⌄ 메뉴]** 접기/열기.
- 위치를 못 받으면 서울시청 기준 좌표로 표시, PC·와이파이에서 정밀 위치 실패 시 네트워크 위치로 재시도.
- 브라우저 기록은 최근 **6시간 / 240점**으로 트리밍, 서버에서 최근 24시간을 불러옴.

**채팅·알림**

- 1:1 채팅 + 그룹 단체 채팅, 실시간 반영.
- **카톡식 안 읽음 숫자**: 내 말풍선 왼쪽 노란 숫자. 1:1은 `1` → 상대가 열면 사라지고 `읽음` 표시, 그룹은 안 읽은 멤버 수(`3 → 2 → 1 → 사라짐`).
- 알림: 새 채팅 / 친구·그룹 멤버 **온라인 전환** / **근처(반경 `NEAR_M = 300m`)** 진입 시 배너 + (권한 허용 기기에서) 브라우저 알림음·진동.
  - 근처 알림은 같은 사람 **30분에 한 번**, **500m(`NEAR_EXIT_M`) 넘게 벗어났다가** 다시 들어오면 재알림.
  - 실제 위치를 받기 전(서울시청 임시 좌표 상태)에는 근처 알림을 계산하지 않음.
- **개인별·그룹별 알림 끄기**(`muted`, 기기에 저장) — 끄면 그 사람의 채팅·온라인·근처 알림이 모두 오지 않음.

**프로필·표현**

- 프로필 사진 업로드 → 정사각 크롭 후 **180×180 JPEG**(약 15~30KB)로 압축, 핀·목록·멤버 칩·채팅에 원형 표시.
- **이모지 콕**(`👋 ❤️ ☕ 📍 😆`) — 상대 화면에 이모지가 날아다니고 알림 표시(같은 사람에게 3초에 한 번).
- **자동 상태** — 상태 문구를 비워 두면 5분 이상 머문 곳의 장소·업종으로 `☕ ○○ · 12분째`처럼 대신 표시.
- **온라인 초록 링 · `ON` 배지**(10분 넘게 갱신 없으면 오프라인 처리).

**지도 (라이브 `v26a`)**

- 지도를 **OpenFreeMap 무료 벡터 지도(MapLibre GL)** 로 교체 — 확대해도 도로·건물·한글 지명이 선명하고 **키·가입이 필요 없음**(v22에서 문제였던 CARTO 무료 키 요구가 사라짐).
- 오른쪽 아래 레이어 버튼 → **파스텔(Liberty, 기본) · 미니멀(Positron) · 밝게(Bright) · 다크(Dark)** 4종. 고른 스타일은 `localStorage`(`urikkiri.mapStyle.v1`)에 저장.
- **지하철 호선 선로(v26)** — `subway-lines.geojson`(36개 노선, 14,719점)을 스타일 위·지명 라벨 아래에 얹어 호선별 색으로 그립니다. 줌 9 미만에서는 숨김.
- **아파트·주거지 음영 제거(v26a)** — 4종 스타일 모두 `landuse=residential` 채움을 `fill-opacity: 0` 으로 두어 아파트 단지 위에 회색·베이지 덮개가 없습니다.
- **아파트 단지명 우선(v26)** — 장소 판별 시 단지 내 상가보다 `landuse=residential`·`building=apartments` 단지명을 먼저 사용(Overpass 보강 + 미러 폴백).
- 다크 지도에서는 핀 이름·상태·저작권 표시 색도 어두운 배경에 맞게 바뀜.
- 벡터 지도를 못 그리는 환경(WebGL 꺼짐 등)에서는 **OSM 타일로 자동 대체**하고 메뉴 아래에 안내 문구를 띄움.

**안드로이드 앱 (`test` 저장소)**

- `https://newsyntaxerror.github.io/test/`를 띄우는 **WebView 껍데기 앱** + **포그라운드 위치 서비스**.
- 웹앱의 `syncNativeSharing()`이 앱 안에서만 `window.AndroidBridge.startSharing(...)` / `stopSharing()`을 호출(일반 브라우저에서는 아무 일도 없음). 자동 갱신 **ON** + 로그인 상태일 때 시작, **OFF** 또는 로그아웃이면 종료.
- 권한: 위치(**항상 허용 필수**)·알림, 첫 실행 때 위치+알림을 한 번에 요청. 상단 고정 알림 `우리끼리 · 실시간 위치 공유 중` → `공유 끄기` 가능.
- 전송 간격 **10~20초**, 이동 기록은 **60초**마다. Google Play 서비스 없이 표준 `LocationManager` 사용, `WAKE_LOCK`으로 화면 꺼짐 유지.
- APK 빌드: `.github/workflows/build-apk.yml` (`workflow_dispatch` 또는 `android/**` 푸시) → 아티팩트 `urikkiri-v23-android-debug` / 결과 `app-debug.apk`. **2026-11-30 빌드 성공**(디버그 APK).

**설정·기타**

- 내 정보 하단·시작 화면에 **앱 버전 표시**.
- 알림 권한 요청(**내 정보 → 알림 → [알림 켜기]**).
- iOS는 `navigator.getBattery` 미지원 → **배터리 직접 입력** UI 제공(안드로이드 크롬·안드로이드 앱은 자동).

---

## 4. 현재 진행 중 / 막힌 부분 & 주의사항

### 4-1. 지도 — 벡터 지도(`v26a`)로 **라이브 반영 완료**

- **v22의 문제**: 기본으로 쓰던 **CARTO 래스터 타일**이 2026-09-25부터 무료 API 키를 요구 → 키 없이 부르면 워터마크 타일. v22는 `CARTO_KEY`(있으면 사용, 없으면 OSM + CSS 필터)와 스타일 4종 스위처로 임시 대응했습니다.
- **v23에서 종결**: 지도를 **OpenFreeMap 벡터 지도**로 바꿔 **키 자체가 필요 없어졌습니다.** v22의 `CARTO_KEY` / CSS 필터 방식은 더 이상 쓰지 않습니다.
- **2026-12-03 라이브 반영 완료**(`our-map/main`, `v26a`): `styles/` 4개, `subway-lines.geojson`, `vendor/maplibre/`, `vendor/maplibre-gl-leaflet/`, `download/version.json`이 라이브 저장소에도 들어갔고, `sw.js` SHELL·`index.html` 스크립트 태그도 함께 맞췄습니다.
- **v26a에서 정리한 것**: 4종 스타일 모두 아파트·주거지(`landuse=residential`) 채움을 투명(`fill-opacity: 0`)으로 바꿔 음영이 보이지 않습니다. 처음부터 다시 넣지 마세요.
- **주의**: OpenFreeMap도 공용 무료 서비스입니다. 개인 지인 규모를 넘겨 트래픽이 커지면 자체 타일 서버나 유료 제공처를 검토하세요.

### 4-2. Supabase 절전(일시정지) 방지 — 파일 준비 완료, **웹 UI로 추가만 하면 됨**

- 무료 플랜은 일정 기간(7일) 요청이 없으면 프로젝트가 잠깁니다. 지금은 잠금을 막는 자동화가 **없습니다**.
- 준비된 워크플로: **`supabase-keepalive.yml`**
  - 대상: `newsyntaxerror/our-map` · `main` · `.github/workflows/supabase-keepalive.yml`
  - 내용: **2일마다**(`cron: 17 3 */2 * *`) ① `GET /auth/v1/health` ② `POST /rest/v1/rpc/auth_username_state` — 둘 다 200이 아니면 워크플로 실패로 표시되어 문제를 알 수 있음. 수동 실행(`workflow_dispatch`)도 있음.
  - URL·publishable 키는 **`config.js`에서 읽어 옵니다**(문서·워크플로에 키를 옮겨 적지 않음, 키를 재발급해도 자동 반영). 시크릿 등록 불필요.
  - 두 엔드포인트는 2026-11-30에 실제로 호출해 **200 응답을 확인**했습니다.
- 파일을 **저장소에 push하는 것은 막혀 있습니다**(4-3). 사용자가 GitHub **웹 UI**로 붙여 넣으면 끝입니다.
- 대안: 외부 무료 cron(UptimeRobot, cron-job.org 등)으로 같은 URL을 2~3일마다 호출해도 됩니다.

### 4-3. 워크플로 파일(`.github/workflows/*.yml`) push 차단 — 계속 막힘

- 이 저장소에 연결된 **GitHub App 토큰에 `workflows` 권한이 없어**, 워크플로 파일이 포함된 push는 거부됩니다(`refusing to allow a GitHub App to create or update workflow ... without workflows permission`).
- 그래서 **`supabase-keepalive.yml`·`daily-trend-viewer.yml` 두 파일은 저장소에 없고**, 작업 공간의 `downloads/`에 붙여 넣기용으로 준비되어 있습니다.
- **해결 방법**: 사용자가 **GitHub 웹 UI**(`Add file → Create new file`)로 직접 추가(본인 계정 권한이라 문제 없음). 이미 `build-apk.yml`은 이 방법으로 추가되어 정상 동작 중입니다.
- **주의**: 워크플로 파일과 함께 `.github/`를 커밋하면 같은 이유로 push 전체가 거부될 수 있습니다. `HANDOFF.md` 같은 일반 파일만 커밋하면 영향 없음.

### 4-4. 데일리 트렌드 뷰어 자동 수집 — 파일 준비 완료, **웹 UI로 추가만 하면 됨**

- `test` 저장소의 `daily-trend-viewer` 브랜치에 **데일리 트렌드 뷰어**(유튜브·쇼츠·릴스·X·스레드·틱톡·AI 뉴스를 모아 보는 정적 사이트)가 있고, 결과물은 **`gh-pages` 브랜치의 `daily-trend-viewer/` 폴더**로 배포되어 <https://newsyntaxerror.github.io/test/daily-trend-viewer/>로 서빙됩니다.
- 매시 자동 수집 워크플로가 없어서 **데이터가 2026-11-25 스냅샷에 멈춰 있습니다**(수동 배포).
- 준비된 워크플로: **`daily-trend-viewer.yml`**
  - 대상: `newsyntaxerror/test` · **`main`(기본 브랜치)** · `.github/workflows/pages.yml`
  - 내용: 매시 23분 `python3 collect.py` 실행 → 결과를 **`gh-pages` 브랜치의 `daily-trend-viewer/` 폴더에 커밋·푸시**(사이트의 다른 폴더·우리끼리 앱은 그대로 유지).
  - Pages 소스를 `GitHub Actions`로 바꾸지 **않습니다** — 바꾸면 `/test/` 아래 다른 프로젝트들이 전부 사라지기 때문입니다.
  - 설정 필요: **Settings → Actions → General → Workflow permissions = Read and write**(gh-pages 푸시용). 시크릿 불필요.
  - 로컬에서 같은 명령을 실행해 **75초에 수집 완료**(유튜브 84조합·릴스 21·스레드 4·틱톡 7·AI 40건)와 gh-pages 커밋·푸시 동작을 확인했습니다(2026-11-30).
- 예약 실행은 **기본 브랜치(`main`)에 있는 워크플로만** 돌기 때문에, `daily-trend-viewer` 브랜치에 올리면 아무 일도 일어나지 않습니다.

### 4-5. iOS Safari 웹앱(PWA)의 한계 — 남은 숙제

- 앱을 **완전히 종료**하면 **백그라운드 GPS 추적 불가** → 상대 위치가 마지막 값으로 멈춤.
- **잠금화면 푸시 알림 불가** (웹 푸시는 iOS 16.4+ 홈 화면 앱에서만, 그것도 앱이 살아 있을 때 신뢰도가 떨어짐).
- **안드로이드는 `v24-android-1.0` 앱으로 해결**되었습니다. iOS는 TestFlight 배포를 포함한 네이티브 래핑이 다음 단계입니다.

### 4-6. 그 밖의 알아둘 점

- 위치 권한은 **HTTPS에서만** 동작합니다(GitHub Pages는 HTTPS).
- Nominatim/Overpass는 무료 공용 API라 **호출 예절**이 필요합니다(과호출 금지, 결과 캐시 유지).
- `friend_messages`·`friend_history`는 계속 쌓이므로, 장기 운영 시 오래된 기록 정리 정책이 필요할 수 있습니다.
- 실사용 데이터가 들어 있는 **운영 프로젝트**입니다. 스키마를 바꾸는 SQL은 반드시 백업 후, 되돌릴 수 있는 형태로.
- 디버그 APK는 **서명 키가 없어** 다른 폰에 설치할 때 "출처를 알 수 없는 앱" 허용이 필요하고, 업데이트 설치가 번거롭습니다. 배포용은 릴리스 서명이 필요합니다.

---

## 5. 다음 할 일 (이어받는 담당자 체크리스트)

- [x] **`v26a` 검수 → 라이브 반영** (2026-12-03 완료): `our-map/main`에 v24~v26a 웹 코드를 올렸습니다. 버전 3종(`APP_VERSION`, `?v=`, `sw.js` 캐시명)과 신규 파일(`styles/` 4개, `subway-lines.geojson`, `vendor/maplibre/`, `vendor/maplibre-gl-leaflet/`, `download/version.json`) 포함.
- [ ] **Supabase 절전 방지**: `supabase-keepalive.yml`을 웹 UI로 `our-map`에 추가(4-2).
- [ ] **데일리 트렌드 자동 수집**: `daily-trend-viewer.yml`을 웹 UI로 `test/main`에 추가하고 Workflow permissions를 Read and write로(4-4).
- [ ] **APK 배포 방식 정하기**: 지금은 디버그 APK 수동 설치 → 릴리스 서명 + 다운로드 페이지(`test`의 `download/`) 정리.
- [ ] **iOS 네이티브 래핑**: Capacitor 등으로 iOS 앱 포장 → **백그라운드 위치**와 **푸시 알림** 브릿지 연결(4-5).
- [ ] **README 예시 문구 정리**: 공개 README의 장소·업종 예시에 실제 거주지로 보일 수 있는 표현이 있어, 일반적인 예시로 바꾸는 것을 권장.
- [ ] (선택) 오래된 위치·동선·메시지 자동 정리(보존 기간 정책).
- [ ] (선택) 그룹 초대 코드 만료/재발급, 친구 차단, 알림 세부 설정 등 확장.

> 참고: 이 저장소와 별개로 `test` 사이트에는 **office(비서실) `/test/office/`**, **edito(사진 편집) `/test/edito/`**, **remix(리믹스 스튜디오, 소스는 `studio` 저장소) `/test/remix/`** 등 다른 프로젝트도 함께 배포되어 있습니다. `our-map` 작업과는 무관합니다.

---

## 6. 운영 규칙 (수정·배포할 때 반드시)

1. **버전 3종을 함께 올린다** — 하나라도 빠지면 기기에 옛 캐시가 남습니다.
   - `app.js` → `const APP_VERSION = 'vNN'`
   - `index.html` → `styles.css?v=NN`, `config.js?v=NN`, `app.js?v=NN`
   - `sw.js` → `const CACHE = 'urikkiri-vNN'` (그리고 `SHELL` 목록의 `?v=` 값)
   - `v23a`처럼 **글자 꼬리(a)** 를 붙일 때는 `app.js`·`sw.js`·`index.html`의 `app.js?v=` 세 곳을 모두 같은 값으로 맞춥니다.
2. **앱 코드는 최소 수정**: 요청받은 파일만 커밋합니다. 라이브 `v26a` 코드(`index.html`, `app.js`, `styles.css`, `sw.js`, `config.js`, `styles/`)는 요청 없이 건드리지 않습니다.
3. **테스트 계정·데이터는 검증 후 삭제**: 실사용자 데이터를 보존해야 합니다. 테스트용으로 만든 프로필·친구 관계·메시지·동선은 확인이 끝나면 지웁니다. (테스트판과 라이브가 **같은 Supabase 프로젝트**를 쓰므로 더 주의)
4. **배포**: `main`에 push → GitHub Pages 빌드(약 1분) → 기기에서 새로고침(홈 화면 앱은 두 번 열면 갱신).
5. **DB 변경**: SQL은 기존 파일을 고치지 말고 **새 파일**(예: `supabase_vNN.sql`)로 추가하고, README의 마이그레이션 목록에도 한 줄 더합니다. 여러 번 실행해도 안전하게(`if not exists`, `create or replace`).
6. **커밋 메시지**: 무엇을 왜 바꿨는지 + 버전(`(vNN)`)을 한국어로 한 줄.
7. **워크플로 파일은 웹 UI로만**: `.github/workflows/*.yml`은 토큰 권한 문제로 push되지 않습니다(4-3). 초안은 `downloads/`에서 관리하고, 실제 추가는 사용자가 웹 UI로 합니다.

---

## 7. 보안·개인정보 (이 저장소는 **공개**입니다)

- **절대 커밋/문서화하지 말 것**
  - 개인정보: 실명·닉네임·전화번호·생년월일·거주지(구/동)·가족 정보
  - 계정 정보: 실제 사용 중인 **아이디/비밀번호**, 테스트 계정 비밀번호
  - 비밀키: Supabase **DB 비밀번호**, `service_role` 키, Management/Personal Access Token, GitHub 토큰, API 키
  - 실제 사용자 데이터(위치 좌표, 메시지 내용, 프로필 사진)
- **공개돼도 되는 것**: 이 저장소의 `config.js`에 들어 있는 Supabase URL과 **publishable(anon) 키** — RLS/RPC로 보호되는 공개용 키입니다. 그래도 문서·이슈에 복사해 두지는 않습니다(keepalive 워크플로는 `config.js`에서 읽게 만들어 두었습니다).
- `test` 저장소도 **공개**입니다. 같은 규칙이 적용되고, `gh-pages`에는 APK·미리보기 같은 산출물도 올라가므로 넣기 전에 내용을 확인합니다.
- **스크린샷·미리보기**를 올릴 때는 지도에 실제 집 위치·친구 이름이 찍히지 않았는지 확인합니다.
- 의심스러운 키가 커밋되면 즉시 **키 회전**(Supabase에서 재발급) 후 `config.js` 갱신(keepalive는 자동으로 새 키를 따라갑니다).

---

## 8. 막혔을 때 확인할 것 (디버깅 팁)

- **화면 버전 확인**: 내 정보 맨 아래 / 시작 화면 아래에 `우리끼리 vNN` 표시. 기대한 버전이 아니면 캐시 문제 → §6-1. (`/our-map/`=v26a, `/test/`=v26a)
- **콘솔 없이 에러 보기**: `index.html`이 `window.__ERRORS__`에 에러를 모읍니다. 콘솔에서 `window.__ERRORS__` 입력.
- **지도가 회색/옛 타일**: 벡터 지도는 WebGL이 필요합니다. 메뉴 아래 "벡터 지도를 못 불러와 OSM으로 대신 보여줘요" 안내가 뜨면 WebGL이 꺼진 환경 → 브라우저 설정 확인.
- **위치가 안 움직임**: HTTPS인지, 위치 권한이 허용인지, 앱이 백그라운드/종료 상태인지 확인(iOS PWA 한계, 4-5).
- **안드로이드 앱이 위치를 안 보냄**: 위치 권한이 **항상 허용**인지, 알림 권한이 있는지, 자동 갱신이 ON인지, 상단 고정 알림이 떠 있는지 확인. 배터리 최적화 예외(절전)도 함께 확인.
- **APK 빌드 실패**: Actions `Build Android APK` 로그 확인. JDK 17 / Gradle 8.7 고정, `android/`에서 `assembleDebug`.
- **실시간이 안 옴**: Realtime 신호가 끊겨도 10초 폴링이 있으므로 최대 10초 지연은 정상. 계속 안 되면 Supabase Realtime 활성화 여부 확인.
- **장소명이 안 나옴**: Nominatim/Overpass 응답 지연·차단 가능. 30일 캐시(`urikkiri.places.v1`)를 지우고 재시도.
- **로그인이 자꾸 풀림**: 자동 로그인 꺼짐 여부, 사파리 저장소 삭제, 쿠키(`urikkiri_sess`) 차단 여부 확인.
- **DB 함수 오류**: SQL Editor에서 4개 마이그레이션을 순서대로 다시 실행(안전, 중복 가능). 그래도 안 되면 함수 하나를 `create or replace`로 재적용.
- **Supabase가 잠김(프로젝트 일시정지)**: 대시보드에서 복구 후, 4-2의 keepalive 워크플로를 꼭 추가.

---

### 한 줄 요약

> **라이브는 `v26a`(`our-map`), 테스트판도 `v26a` — OpenFreeMap 벡터 지도(키 불필요)·지하철 호선 선로·아파트 단지명 우선·주거지 음영 제거·실시간 이동(v24)·안드로이드 백그라운드 위치 앱까지 반영 완료. 남은 숙제는 ① Supabase 절전 방지·데일리 트렌드 워크플로를 웹 UI로 추가 ② iOS 네이티브 래핑 ③ 릴리스 서명 APK. 코드는 `app.js` 한 파일에 거의 다 있고, 서버는 RPC로만 잠겨 있음.**
