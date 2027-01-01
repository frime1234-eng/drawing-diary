# 말하는 그림일기장 v1.1.0

둘째 딸(2027년 6살)을 위한 **태블릿 가로형 그림일기 PWA**입니다.
그림을 그리고, 말로 제목을 붙여 일기장(IndexedDB)에 저장하고, 전시관에서 다시 보고 읽어 주고 PNG 그림카드로 내려받습니다.
정적 파일만으로 동작하며 인터넷이 없어도(서비스 워커 캐시) 모든 놀이와 음성 안내가 열립니다.

## v1.1.0에서 새로워진 것

- **밑그림 색칠놀이 100장** — 기존 손그림 원본 SVG 12종 + **Openclipart CC0 1.0 (Public Domain) 라인아트 88종**.
  - 6개 분류 필터: `동물` · `공룡·바다` · `자연·꽃` · `탈것·우주` · `판타지·집` · `음식·기타`
  - 도안 고르기 화면은 안쪽 격자만 스크롤(바깥 페이지 스크롤 0), 카드마다 친근한 한글 이름
  - 외부 도안은 모두 `templates/img/*.png`(투명 배경 + 검은 잉크) · `templates/thumb/*.png`로 저장해 끊긴 링크 없음
  - 출처·라이선스 기록: `templates/SOURCES.json` (88장 각각 `source_url`, `license: CC0 1.0`, 라이선스 확인 URL, 작가)
  - 도안 위에 색칠하면 밑그림 레이어(`pointer-events: none; mix-blend-mode: multiply`)가 위에서 겹쳐 보이고,
    지우개는 아이가 칠한 레이어만 지우므로 **외곽선은 절대 지워지지 않습니다.** 저장·PNG 내보내기에도 외곽선이 그대로 합성됩니다.
- **상상 이어 그리기 100개** — `선` 25 · `점` 25 · `도형` 25 · `복합` 25 (`squiggles.js`).
  - 분류 칩(`전체` `선` `점` `도형` `복합`) · 현재 번호 배지(`14 / 100`) · 짧은 한글 안내 문구
  - 반쪽 대칭 시작 모양(나비·집·물고기·로켓·얼굴·자동차·꽃·별·나무·사과)으로 상상해 이어 그리기
- **꽉 찬 도화지** — 상단 바 46px, 슬림 도구함(약 150~176px), 여백 최소화.
  도화지 프레임이 스테이지(화면)를 거의 꽉 채우며, 프레임 비율에 맞춰 논리 높이 `H`가 바뀌어 왜곡·레터박스가 없습니다.
  (가로 논리 폭 `W=1200` 고정, `H = 1200 × 프레임높이/프레임폭`, 예: 1280×800 → 1200×809)
- **서비스 워커** — `CACHE_VERSION = v1.1.0`. 앱 셸 43개(`index.html`, `styles.css`, `squiggles.js`, `app.js`, 아이콘, `audio/*.mp3` 32개, `templates/catalog.json`)만 미리 캐시하고,
  도안 이미지는 **런타임 캐시 `drawing-diary-templates-v1.1.0`** 에 열어 본 것만 담아 오프라인에서도 다시 열립니다.

## 놀이 5가지

1. **자유 도화지** — 크레파스 · 색연필 · 수채물감 · 무지개펜 · 지우개, 굵기 4단계, 색깔 15가지, 종이 4종(하얀 도화지 · 크림 스케치북 · 줄 노트 · 밤하늘), 스티커 도장 16종, 되돌리기/다시하기, 2단계 확인 후 다 지우기.
2. **밑그림 색칠놀이** — 도안 100장(원본 12 + CC0 88). 외곽선은 캔버스 위 레이어라 지우개로 문질러도 절대 지워지지 않습니다.
3. **상상 이어 그리기** — 시작 모양 100개(선·점·도형·복합). 마음에 드는 분류를 고르거나 `다른 모양`으로 다시 뽑기(그린 것이 있으면 확인).
4. **오늘 뭐 그릴까? 룰렛** — 상상 주제 20가지 중 8개를 뽑아 룰렛 판에 올리고, 돌린 뒤 선택된 주제를 음성으로 읽어 줍니다. `이거 그릴래요!`를 누르면 주제 배지와 함께 도화지가 열립니다.
5. **내 그림 전시관** — 저장한 그림을 액자 카드로 모아 보여 주고, 크게 보기에서 `읽어 주기`(TTS) · `PNG 내려받기`(제목·날짜·주제가 들어간 1200×1080 그림카드) · `지우기`(2단계 확인)를 제공합니다.

## 저장과 개인정보

- 그림은 **이 기기의 IndexedDB (`drawing-diary-db` > `entries`)** 에만 저장됩니다. 외부 서버로 보내는 요청이 전혀 없습니다.
- 저장 항목: `id, title, text, topic, topicEmoji, mode, modeLabel, date, dateLabel, image(1200×H PNG dataURL), thumb(480×H/4 JPEG dataURL), paper`
- 음성 안내: `audio/guide_01~12.mp3`(모드 안내·칭찬·확인) + `audio/topic_01~20.mp3`(룰렛 주제 읽기). 모두 미리 생성한 한국어 mp3라 오프라인에서도 재생됩니다.
- 말로 제목 쓰기: Web Speech API `ko-KR` STT(`SpeechRecognition`). 마이크가 없거나 허락이 없으면 친절한 안내와 함께 글씨 입력·빠른 제목 칩으로 언제든 저장할 수 있습니다.
- 목소리 토글: 상단 헤더의 `🔊/🔇` 버튼(모든 화면 공통, 설정은 `localStorage` `dd_sound`).

## 배지(마일스톤)

| 그림 수 | 배지 | 이모지 |
|---|---|---|
| 1장 | 첫 화가 | 🎨 |
| 3장 | 색칠 대장 | 🖍️ |
| 5장 | 상상 박사 | 🚀 |
| 10장 | 꼬마 화가 | 🏆 |
| 20장 | 그림 달인 | 👑 |

## 실행

```bash
# 이 폴더에서 정적 서버 하나만 띄우면 됩니다 (서비스 워커는 localhost 또는 https 에서 동작)
python3 -m http.server 8080
# 브라우저에서 http://localhost:8080
```

## 배포 (GitHub Pages)

1. GitHub에 빈 Public 저장소 `drawing-diary`를 만듭니다.
2. `apps/drawing-diary-dist/` 내용을 `main` 브랜치에 push 합니다 (`shots/`·개발 도구는 제외).
3. 저장소 **Settings → Pages** 에서 Source `Deploy from a branch` · Branch `main` · `/ (root)` 를 고릅니다.
4. 주소: `https://frime1234-eng.github.io/drawing-diary/`

`sw.js`의 모든 경로는 상대 경로(`./`)라 하위 경로에 올라가도 그대로 동작합니다.

## 파일 구성

```
index.html          화면 5개 + 모달 5개 (홈 · 그리기 · 밑그림 · 룰렛 · 전시관)
styles.css          밝은 종이 테마 전용, 꽉 찬 도화지·슬림 도구함·100장 격자
squiggles.js        상상 이어 그리기 시작 모양 100개 (선·점·도형·복합 각 25)
app.js              놀이 로직 · 스트로크 엔진 · IndexedDB · STT/TTS · PNG 내보내기
manifest.json       name/short_name, display standalone, orientation landscape, 아이콘
sw.js               CACHE_VERSION v1.1.0, APP_SHELL 43개 + 도안 런타임 캐시
templates/
  catalog.json      도안 100장 목록 (id·kind·title·emoji·category·file·thumb·license·source_url)
  SOURCES.json      CC0 외부 도안 88장의 출처·라이선스·작가 기록 + 원본 12종 목록
  img/ocl-*.png     색칠용 도안 88장 (투명 배경 + 검은 잉크, 최대 1024px)
  thumb/ocl-*.png   고르기 화면용 썸네일 88장 (흰 바탕, 최대 320×240)
icon.svg / icon-192.png / icon-512.png / apple-touch-icon.png
audio/              guide_01~12.mp3 · topic_01~20.mp3 (한국어 여성 음성)
shots/              검증 스크린샷 (소스 폴더에만 있음 · 배포본에는 제외)
```

## 캔버스 구조

- 논리 좌표: 가로 `W=1200` 고정, 세로 `H`는 현재 프레임 비율에 맞춰 매번 정해짐(예: 1280×800 → 1200×809).
  캔버스 버퍼는 `W×RS` · `H×RS` (RS = 기기 픽셀 밀도, 1.5~2.5). 창 크기를 바꾸면 획의 y좌표를 새 H에 맞춰 비례 이동하고 다시 그립니다.
- 레이어: `종이 배경(CSS) → 시작 모양 캔버스 → 그리기 캔버스 → 밑그림 레이어(pointer-events: none, multiply)`.
- 템플릿은 `templates/catalog.json`을 앱 시작 뒤 한 번 불러옵니다. (불러오지 못하면 원본 12종으로 자동 대체)
- 히스토리: 획/스티커를 명령(op)으로 기록하고 되돌리기 때 전체를 다시 그립니다. (최대 80단계, 되돌리기·다시하기)
- 입력: Pointer Events(손가락 · 펜 · 마우스 공용) + `touch-action: none`, `getCoalescedEvents`로 촘촘한 점 수집, 점 사이는 2차 베지어로 부드럽게 잇습니다.

## 도안 라이선스 (색칠공부 88장)

- 원본 12종(`cat·dog·rabbit·dino·butterfly·flower·car·plane·house·crown·castle·cake`): 이 프로젝트에서 직접 그린 SVG.
- 외부 88종: **Openclipart** (`https://openclipart.org`)에서 내려받았으며, 작품마다 상세 페이지의 라이선스 필드가
  `https://creativecommons.org/publicdomain/zero/1.0/` (CC0 1.0 Public Domain Dedication)임을 확인했습니다. (88/88 확인)
  저작권 캐릭터·워터마크·중복 없이 6살 아이에게 맞는 흑백 라인아트만 골랐습니다.
- 원본 SVG는 헤드리스 브라우저로 렌더한 뒤 투명 배경 + 검은 잉크 PNG로 변환해 저장했습니다. (스크립트·외부 참조·래스터 이미지 제거)

## 알려진 한계 (실기기 확인 필요)

- 말로 제목 쓰기(STT)의 한국어 인식 품질·마이크 권한 흐름은 실제 태블릿(Chrome/Android)에서 확인이 필요합니다.
- 손가락으로 그리는 실제 필기감(획 굵기·지연), 스타일러스 압력, 스피커 음량·mp3 음질은 실기기에서 확인이 필요합니다.
- `읽어 주기`(Web Speech TTS)는 기기에 한국어 TTS 음성이 있을 때 동작하며, 없으면 제목을 토스트로 보여 줍니다.
- 밤하늘 종이에서 외부 도안은 `invert(1)` 필터로 크림색 반전 표시됩니다.
