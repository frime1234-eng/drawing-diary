/* =========================================================================
   말하는 그림일기장 v1.1.0
   - 6살 꼬마 화가를 위한 태블릿 가로형 그림일기 PWA (오프라인 동작)
   - 그리기(자유 도화지 · 밑그림 색칠놀이 100장 · 상상 이어 그리기 100개 · 주제 룰렛)
   - 저장(IndexedDB) · 내 그림 전시관(TTS 읽어주기 · PNG 내려받기)
   - 도화지가 화면을 거의 꽉 채우도록 프레임 비율에 맞춰 논리 높이(H)가 바뀐다.
   ========================================================================= */
(function () {
  'use strict';

  /* ---------------------------------------------------------------- 유틸 */
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const rand = (a, b) => a + Math.random() * (b - a);
  const pad2 = (n) => String(n).padStart(2, '0');

  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function dateKo(ts) {
    const d = new Date(ts);
    return `${d.getFullYear()}년 ${d.getMonth() + 1}월 ${d.getDate()}일`;
  }
  function escapeHtml(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }
  function safeFileName(s) {
    return String(s || '그림').replace(/[\\/:*?"<>|]/g, '').replace(/\s+/g, '_').slice(0, 40) || '그림';
  }
  function loadImage(src) {
    return new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = () => rej(new Error('img-load')); im.src = src; });
  }

  /* ---------------------------------------------------------------- 데이터 */
  const FONT_STACK = '"Jua","BM Jua","Noto Sans KR","Noto Sans CJK KR","Malgun Gothic","Apple SD Gothic Neo",sans-serif';
  const EMOJI_FONT = '"Noto Color Emoji","Apple Color Emoji","Segoe UI Emoji","Noto Emoji",sans-serif';

  const COLORS = [
    '#F0443B', '#FF7A1A', '#FFC61A', '#7ED321', '#22A85A',
    '#12B5A5', '#1E9BF0', '#2E5BFF', '#7B4DFF', '#E255C8',
    '#FF8FB3', '#8B5A2B', '#6B7280', '#2B2B2B', '#FFFFFF'
  ];
  const SIZES = [6, 12, 20, 30];
  const SIZE_DOT = { 6: 6, 12: 12, 20: 20, 30: 28 };
  const BRUSHES = [
    { id: 'crayon', icon: '🖍️', name: '크레파스' },
    { id: 'pencil', icon: '✏️', name: '색연필' },
    { id: 'water', icon: '🖌️', name: '수채물감' },
    { id: 'rainbow', icon: '🌈', name: '무지개펜' },
    { id: 'eraser', icon: '🧽', name: '지우개' }
  ];
  const PAPERS = [
    { id: 'white', name: '하얀 도화지' },
    { id: 'cream', name: '크림 스케치북' },
    { id: 'lined', name: '줄 노트' },
    { id: 'night', name: '밤하늘' }
  ];
  const STICKERS = [
    { e: '⭐', n: '별' }, { e: '❤️', n: '하트' }, { e: '🌸', n: '꽃' }, { e: '🦋', n: '나비' },
    { e: '🐱', n: '고양이' }, { e: '🐶', n: '강아지' }, { e: '🦖', n: '공룡' }, { e: '👑', n: '왕관' },
    { e: '🌈', n: '무지개' }, { e: '☁️', n: '구름' }, { e: '☀️', n: '태양' }, { e: '🎂', n: '케이크' },
    { e: '🚀', n: '로켓' }, { e: '🦄', n: '유니콘' }, { e: '🐰', n: '토끼' }, { e: '🍓', n: '딸기' }
  ];
  const MODE_LABEL = { free: '자유 도화지', coloring: '색칠놀이', squiggle: '상상 이어 그리기', topic: '주제 그림' };

  /* 밑그림 12종 — 굵은 외곽선, 칠하기 넓은 원색 라인 아트 (viewBox 400×300) */
  const TEMPLATES = [
    { id: 'cat', name: '고양이', emoji: '🐱', body: `
      <path d="M 286 250 Q 352 246 340 188 Q 335 166 312 172"/>
      <ellipse cx="200" cy="228" rx="74" ry="50"/>
      <path d="M 156 96 L 138 38 L 192 70"/>
      <path d="M 244 96 L 262 38 L 208 70"/>
      <circle cx="200" cy="136" r="62"/>
      <circle cx="176" cy="128" r="9" fill="@INK@" stroke="none"/>
      <circle cx="224" cy="128" r="9" fill="@INK@" stroke="none"/>
      <path d="M 192 148 L 208 148 L 200 157 Z" fill="@INK@" stroke="none"/>
      <path d="M 200 157 Q 199 170 186 167"/>
      <path d="M 200 157 Q 201 170 214 167"/>
      <path d="M 152 146 L 110 138"/><path d="M 152 158 L 110 162"/>
      <path d="M 248 146 L 290 138"/><path d="M 248 158 L 290 162"/>
      <path d="M 164 274 Q 164 256 180 256 Q 196 256 196 274"/>
      <path d="M 204 274 Q 204 256 220 256 Q 236 256 236 274"/>` },
    { id: 'dog', name: '강아지', emoji: '🐶', body: `
      <path d="M 262 208 Q 302 192 300 162"/>
      <ellipse cx="200" cy="230" rx="68" ry="46"/>
      <circle cx="200" cy="132" r="58"/>
      <ellipse cx="128" cy="128" rx="21" ry="44" transform="rotate(-24 128 128)"/>
      <ellipse cx="272" cy="128" rx="21" ry="44" transform="rotate(24 272 128)"/>
      <ellipse cx="200" cy="162" rx="31" ry="23"/>
      <ellipse cx="200" cy="148" rx="10" ry="7" fill="@INK@" stroke="none"/>
      <path d="M 200 155 Q 200 170 186 167"/>
      <path d="M 200 155 Q 200 170 214 167"/>
      <path d="M 193 174 Q 197 192 205 192 Q 213 192 210 172"/>
      <circle cx="176" cy="122" r="8" fill="@INK@" stroke="none"/>
      <circle cx="224" cy="122" r="8" fill="@INK@" stroke="none"/>
      <path d="M 164 270 Q 164 254 178 254 Q 192 254 192 270"/>
      <path d="M 208 270 Q 208 254 222 254 Q 236 254 236 270"/>` },
    { id: 'rabbit', name: '토끼', emoji: '🐰', body: `
      <ellipse cx="172" cy="66" rx="22" ry="52" transform="rotate(-8 172 66)"/>
      <ellipse cx="228" cy="66" rx="22" ry="52" transform="rotate(8 228 66)"/>
      <ellipse cx="172" cy="66" rx="9" ry="30" transform="rotate(-8 172 66)" stroke-width="4"/>
      <ellipse cx="228" cy="66" rx="9" ry="30" transform="rotate(8 228 66)" stroke-width="4"/>
      <ellipse cx="200" cy="240" rx="60" ry="44"/>
      <circle cx="200" cy="152" r="58"/>
      <circle cx="178" cy="144" r="8" fill="@INK@" stroke="none"/>
      <circle cx="222" cy="144" r="8" fill="@INK@" stroke="none"/>
      <path d="M 194 162 L 206 162 L 200 169 Z" fill="@INK@" stroke="none"/>
      <path d="M 200 169 Q 193 178 185 172"/>
      <path d="M 200 169 Q 207 178 215 172"/>
      <rect x="195" y="171" width="10" height="12" rx="2" stroke-width="4"/>
      <path d="M 152 152 L 124 148"/><path d="M 152 162 L 124 166"/>
      <path d="M 248 152 L 276 148"/><path d="M 248 162 L 276 166"/>` },
    { id: 'dino', name: '공룡', emoji: '🦖', body: `
      <path d="M 118 182 Q 58 176 38 132 Q 82 150 132 208 Z"/>
      <ellipse cx="190" cy="204" rx="86" ry="50"/>
      <path d="M 230 170 Q 254 108 286 94 L 312 122 Q 284 152 268 208 Z"/>
      <ellipse cx="306" cy="84" rx="36" ry="26"/>
      <circle cx="318" cy="77" r="6" fill="@INK@" stroke="none"/>
      <path d="M 326 94 Q 312 102 300 95"/>
      <path d="M 150 240 L 150 272 L 172 272 L 172 246"/>
      <path d="M 206 246 L 206 272 L 228 272 L 228 238"/>
      <path d="M 142 166 L 154 138 L 168 162"/>
      <path d="M 178 152 L 192 126 L 206 152"/>
      <path d="M 214 154 L 228 132 L 238 160"/>` },
    { id: 'butterfly', name: '나비', emoji: '🦋', body: `
      <ellipse cx="200" cy="152" rx="12" ry="54"/>
      <circle cx="200" cy="86" r="15"/>
      <path d="M 193 76 Q 178 48 158 44"/>
      <path d="M 207 76 Q 222 48 242 44"/>
      <circle cx="158" cy="44" r="7" stroke-width="5"/><circle cx="242" cy="44" r="7" stroke-width="5"/>
      <path d="M 188 120 Q 110 42 62 80 Q 44 132 120 152 Q 160 156 188 140 Z"/>
      <path d="M 212 120 Q 290 42 338 80 Q 356 132 280 152 Q 240 156 212 140 Z"/>
      <path d="M 190 150 Q 120 158 96 210 Q 110 258 170 236 Q 196 220 192 170 Z"/>
      <path d="M 210 150 Q 280 158 304 210 Q 290 258 230 236 Q 204 220 208 170 Z"/>
      <circle cx="118" cy="104" r="15" stroke-width="5"/>
      <circle cx="282" cy="104" r="15" stroke-width="5"/>
      <circle cx="100" cy="200" r="12" stroke-width="5"/>
      <circle cx="300" cy="200" r="12" stroke-width="5"/>` },
    { id: 'flower', name: '꽃', emoji: '🌸', body: `
      <ellipse cx="200" cy="58" rx="24" ry="34"/>
      <ellipse cx="200" cy="58" rx="24" ry="34" transform="rotate(60 200 122)"/>
      <ellipse cx="200" cy="58" rx="24" ry="34" transform="rotate(120 200 122)"/>
      <ellipse cx="200" cy="58" rx="24" ry="34" transform="rotate(180 200 122)"/>
      <ellipse cx="200" cy="58" rx="24" ry="34" transform="rotate(240 200 122)"/>
      <ellipse cx="200" cy="58" rx="24" ry="34" transform="rotate(300 200 122)"/>
      <circle cx="200" cy="122" r="28"/>
      <path d="M 200 180 Q 208 235 196 282"/>
      <path d="M 204 228 Q 246 204 266 228 Q 242 252 204 238 Z"/>
      <path d="M 197 250 Q 155 230 134 252 Q 160 274 197 258 Z"/>` },
    { id: 'car', name: '자동차', emoji: '🚗', body: `
      <rect x="52" y="150" width="296" height="68" rx="26"/>
      <path d="M 122 150 L 150 100 L 250 100 L 290 150 Z"/>
      <path d="M 138 144 L 160 111 L 196 111 L 196 144 Z" stroke-width="5"/>
      <path d="M 210 144 L 210 111 L 242 111 L 272 144 Z" stroke-width="5"/>
      <path d="M 206 152 L 206 196" stroke-width="5"/>
      <circle cx="122" cy="224" r="30"/><circle cx="122" cy="224" r="12"/>
      <circle cx="280" cy="224" r="30"/><circle cx="280" cy="224" r="12"/>
      <circle cx="340" cy="176" r="9" fill="@INK@" stroke="none"/>` },
    { id: 'plane', name: '비행기', emoji: '✈️', body: `
      <ellipse cx="210" cy="158" rx="140" ry="36"/>
      <path d="M 288 138 Q 316 140 324 158 L 288 158 Z" stroke-width="5"/>
      <circle cx="250" cy="156" r="7" stroke-width="4"/>
      <circle cx="220" cy="156" r="7" stroke-width="4"/>
      <circle cx="190" cy="156" r="7" stroke-width="4"/>
      <path d="M 150 176 L 118 240 L 190 240 L 232 188 Z"/>
      <path d="M 78 140 L 54 84 L 112 88 L 126 140 Z"/>
      <path d="M 70 160 L 26 186 L 82 186 Z"/>` },
    { id: 'house', name: '집', emoji: '🏠', body: `
      <path d="M 250 100 L 250 58 L 280 58 L 280 122"/>
      <rect x="105" y="145" width="190" height="115" rx="4"/>
      <path d="M 75 145 L 200 55 L 325 145 Z"/>
      <rect x="175" y="195" width="52" height="65" rx="6"/>
      <circle cx="215" cy="228" r="5" fill="@INK@" stroke="none"/>
      <rect x="125" y="165" width="40" height="40" rx="4"/>
      <path d="M 145 165 L 145 205 M 125 185 L 165 185" stroke-width="4"/>
      <rect x="240" y="165" width="40" height="40" rx="4"/>
      <path d="M 260 165 L 260 205 M 240 185 L 280 185" stroke-width="4"/>` },
    { id: 'crown', name: '왕관', emoji: '👑', body: `
      <path d="M 90 222 L 70 110 L 135 165 L 200 82 L 265 165 L 330 110 L 310 222 Z"/>
      <rect x="90" y="222" width="220" height="34" rx="8"/>
      <circle cx="70" cy="104" r="12" stroke-width="5"/>
      <circle cx="200" cy="76" r="13" stroke-width="5"/>
      <circle cx="330" cy="104" r="12" stroke-width="5"/>
      <circle cx="130" cy="239" r="9" stroke-width="5"/>
      <circle cx="200" cy="239" r="10" stroke-width="5"/>
      <circle cx="270" cy="239" r="9" stroke-width="5"/>` },
    { id: 'castle', name: '성', emoji: '🏰', body: `
      <rect x="130" y="150" width="140" height="110"/>
      <rect x="130" y="130" width="24" height="20"/>
      <rect x="165" y="130" width="24" height="20"/>
      <rect x="200" y="130" width="24" height="20"/>
      <rect x="235" y="130" width="24" height="20"/>
      <rect x="70" y="115" width="62" height="145"/>
      <path d="M 60 115 L 101 52 L 142 115 Z"/>
      <path d="M 101 52 L 101 24 L 128 33 L 101 42 Z"/>
      <rect x="268" y="115" width="62" height="145"/>
      <path d="M 258 115 L 299 52 L 340 115 Z"/>
      <path d="M 299 52 L 299 24 L 326 33 L 299 42 Z"/>
      <path d="M 176 260 L 176 212 Q 200 184 224 212 L 224 260 Z"/>
      <circle cx="101" cy="165" r="12" stroke-width="5"/>
      <circle cx="299" cy="165" r="12" stroke-width="5"/>
      <circle cx="200" cy="175" r="13" stroke-width="5"/>` },
    { id: 'cake', name: '케이크', emoji: '🎂', body: `
      <ellipse cx="200" cy="258" rx="150" ry="16"/>
      <rect x="90" y="188" width="220" height="62" rx="12"/>
      <rect x="110" y="130" width="180" height="62" rx="12"/>
      <path d="M 110 154 Q 122 176 134 154 Q 146 176 158 154 Q 170 176 182 154 Q 194 176 206 154 Q 218 176 230 154 Q 242 176 254 154 Q 266 176 278 154 L 290 154" stroke-width="5"/>
      <rect x="192" y="82" width="16" height="48" rx="5"/>
      <path d="M 200 78 Q 182 60 200 40 Q 218 60 200 78 Z"/>
      <circle cx="134" cy="122" r="11"/>
      <circle cx="266" cy="122" r="11"/>
      <path d="M 120 212 L 132 224" stroke-width="4"/><path d="M 180 224 L 192 212" stroke-width="4"/>
      <path d="M 240 212 L 252 224" stroke-width="4"/><path d="M 272 224 L 284 212" stroke-width="4"/>
      <path d="M 150 240 L 162 228" stroke-width="4"/><path d="M 232 240 L 244 228" stroke-width="4"/>` }
  ];

  /* 원본 12종의 분류 (v1.1.0: 100장 카테고리 필터용) */
  const TEMPLATE_CAT = {
    cat: '동물', dog: '동물', rabbit: '동물', dino: '공룡·바다', butterfly: '자연·꽃', flower: '자연·꽃',
    car: '탈것·우주', plane: '탈것·우주', house: '판타지·집', crown: '판타지·집', castle: '판타지·집', cake: '음식·기타'
  };
  TEMPLATES.forEach((t) => { t.cat = TEMPLATE_CAT[t.id] || '동물'; t.kind = 'builtin'; });

  /* 룰렛 주제 20종 */
  const TOPICS = [
    { id: 1, emoji: '🐱', text: '무지개 우산 쓴 고양이' },
    { id: 2, emoji: '🦖', text: '우주선 탄 공룡' },
    { id: 3, emoji: '🍦', text: '딸기 아이스크림 집' },
    { id: 4, emoji: '🐰', text: '구름 위에서 춤추는 토끼' },
    { id: 5, emoji: '🐻', text: '반짝반짝 별을 따는 아기 곰' },
    { id: 6, emoji: '🐳', text: '바다 속에서 노래하는 고래' },
    { id: 7, emoji: '🐘', text: '날개 달린 아기 코끼리' },
    { id: 8, emoji: '🧚', text: '케이크 위에 사는 작은 요정' },
    { id: 9, emoji: '🤖', text: '로봇과 함께 노는 강아지' },
    { id: 10, emoji: '🌙', text: '달나라에 간 토끼' },
    { id: 11, emoji: '🚲', text: '꽃이 피는 자전거' },
    { id: 12, emoji: '🚗', text: '사탕으로 만든 자동차' },
    { id: 13, emoji: '🦄', text: '무지개를 그리는 유니콘' },
    { id: 14, emoji: '⛄', text: '눈사람과 노는 펭귄' },
    { id: 15, emoji: '🎈', text: '풍선을 타고 하늘을 나는 다람쥐' },
    { id: 16, emoji: '🍫', text: '공룡이 사는 초콜릿 섬' },
    { id: 17, emoji: '🌟', text: '별님과 이야기하는 고양이' },
    { id: 18, emoji: '☔', text: '비 오는 날 우산 쓴 오리' },
    { id: 19, emoji: '🐷', text: '우주를 여행하는 돼지' },
    { id: 20, emoji: '🌻', text: '해님과 악수하는 해바라기' }
  ];

  const MILESTONES = [
    { n: 1, id: 'first', name: '첫 화가', emoji: '🎨', title: '첫 번째 그림을 완성했어요!', msg: '첫 화가 배지를 받았어요! 일기장에 쏙 저장했어요.' },
    { n: 3, id: 'color', name: '색칠 대장', emoji: '🖍️', title: '그림을 3장이나 그렸어요!', msg: '색칠 대장 배지를 받았어요!' },
    { n: 5, id: 'imagine', name: '상상 박사', emoji: '🚀', title: '그림이 5장! 상상력이 최고예요!', msg: '상상 박사 배지를 받았어요!' },
    { n: 10, id: 'artist', name: '꼬마 화가', emoji: '🏆', title: '그림을 10장이나 그렸어요!', msg: '꼬마 화가 배지를 받았어요!' },
    { n: 20, id: 'master', name: '그림 달인', emoji: '👑', title: '그림 20장! 그림 달인이 되었어요!', msg: '그림 달인 배지를 받았어요!' }
  ];
  const QUICK_TITLES = ['내가 그린 그림', '멋진 고양이', '우주 대모험', '무지개 세상', '사랑하는 가족', '행복한 하루', '용감한 공룡', '반짝반짝 별나라'];
  const PRAISES = [
    { e: '🌟', t: '와! 정말 멋진 그림이야!', m: '일기장에 쏙 저장했어요!' },
    { e: '👏', t: '최고야! 멋지게 그렸어!', m: '다음 그림도 기대할게!' },
    { e: '💖', t: '우와, 너무 예뻐!', m: '일기장이 더 풍성해졌어요!' }
  ];

  /* ---------------------------------------------------------------- 서비스워커/음성 */
  const Voice = (function () {
    let soundOn = true;
    try { soundOn = localStorage.getItem('dd_sound') !== '0'; } catch (e) {}
    const player = new Audio();
    player.preload = 'auto';
    let voices = [];
    let failSpeakText = null;
    let failSpeakTimer = null;

    function loadVoices() {
      try { voices = (window.speechSynthesis && window.speechSynthesis.getVoices()) || []; } catch (e) { voices = []; }
    }
    function pickKo() {
      return voices.find((v) => /^ko([-_]|$)/i.test(v.lang || '')) || null;
    }
    if (window.speechSynthesis) {
      loadVoices();
      try { window.speechSynthesis.addEventListener('voiceschanged', loadVoices); } catch (e) {}
    }
    function applyButtons() {
      $$('.sound-btn').forEach((b) => {
        b.setAttribute('aria-pressed', soundOn ? 'true' : 'false');
        const ic = b.querySelector('.sound-icon');
        if (ic) ic.textContent = soundOn ? '🔊' : '🔇';
      });
    }
    function stopAudio() { try { player.pause(); } catch (e) {} }
    function stopTTS() { try { if (window.speechSynthesis) window.speechSynthesis.cancel(); } catch (e) {} }
    function stopAll() { stopAudio(); stopTTS(); }

    function speak(text) {
      if (!soundOn) return false;
      try {
        if (!('speechSynthesis' in window)) return false;
        if (!voices.length) loadVoices();
        stopAudio();
        const u = new SpeechSynthesisUtterance(String(text));
        u.lang = 'ko-KR'; u.rate = 0.95; u.pitch = 1.08;
        const v = pickKo(); if (v) u.voice = v;
        stopTTS();
        window.speechSynthesis.speak(u);
        return true;
      } catch (e) { return false; }
    }

    function playFile(src, fallbackText) {
      if (!soundOn) return;
      stopAll();
      failSpeakText = fallbackText || null;
      if (failSpeakTimer) { clearTimeout(failSpeakTimer); failSpeakTimer = null; }
      player.src = src;
      const p = player.play();
      if (p && p.catch) {
        p.catch((err) => {
          // 파일이 없거나 재생할 수 없을 때만 말하기로 대신한다. (중간에 끊긴 경우는 제외)
          if (err && (err.name === 'NotSupportedError' || (player.error && player.error.code === 4))) {
            const t = failSpeakText; failSpeakText = null;
            if (t) speak(t);
          }
        });
      }
    }
    player.addEventListener('error', () => {
      if (player.error && player.error.code === 4 && failSpeakText) {
        const t = failSpeakText; failSpeakText = null;
        speak(t);
      }
    });

    return {
      isOn: () => soundOn,
      applyButtons,
      loadVoices,
      stopAll,
      stopAudio,
      speak,
      guide: (id, fallbackText) => playFile(`audio/guide_${id}.mp3`, fallbackText),
      topic: (topic) => playFile(`audio/topic_${pad2(topic.id)}.mp3`, topic.text),
      toggle: () => {
        soundOn = !soundOn;
        try { localStorage.setItem('dd_sound', soundOn ? '1' : '0'); } catch (e) {}
        if (!soundOn) stopAll();
        applyButtons();
        return soundOn;
      }
    };
  })();

  const Sfx = (function () {
    let ac = null;
    function ctx() {
      if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { ac = null; } }
      if (ac && ac.state === 'suspended') { try { ac.resume(); } catch (e) {} }
      return ac;
    }
    function tone(freq, dur, type, vol, delay) {
      if (!Voice.isOn()) return;
      const c = ctx(); if (!c) return;
      try {
        const t0 = c.currentTime + (delay || 0);
        const o = c.createOscillator(); const g = c.createGain();
        o.type = type || 'sine';
        o.frequency.setValueAtTime(freq, t0);
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.exponentialRampToValueAtTime(vol || 0.06, t0 + 0.012);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + (dur || 0.07));
        o.connect(g); g.connect(c.destination);
        o.start(t0); o.stop(t0 + (dur || 0.07) + 0.04);
      } catch (e) {}
    }
    return {
      tap: () => tone(560, 0.06, 'sine', 0.055),
      click: () => tone(660, 0.045, 'square', 0.028),
      tick: () => tone(420, 0.05, 'triangle', 0.05),
      pop: () => { tone(440, 0.06, 'triangle', 0.07); tone(720, 0.09, 'triangle', 0.06, 0.05); },
      stamp: () => { tone(180, 0.12, 'sine', 0.1); tone(120, 0.16, 'sine', 0.07, 0.02); },
      sparkle: () => { tone(880, 0.1, 'sine', 0.05); tone(1175, 0.12, 'sine', 0.05, 0.08); tone(1568, 0.16, 'sine', 0.05, 0.16); },
      oops: () => tone(220, 0.16, 'sawtooth', 0.03)
    };
  })();

  /* ---------------------------------------------------------------- IndexedDB */
  const DB = (function () {
    const NAME = 'drawing-diary-db', VER = 1, STORE = 'entries';
    let dbp = null;
    function open() {
      if (dbp) return dbp;
      dbp = new Promise((res, rej) => {
        if (!('indexedDB' in window)) { rej(new Error('indexedDB unavailable')); return; }
        let r;
        try { r = indexedDB.open(NAME, VER); } catch (e) { rej(e); return; }
        r.onupgradeneeded = () => {
          const db = r.result;
          if (!db.objectStoreNames.contains(STORE)) {
            const st = db.createObjectStore(STORE, { keyPath: 'id' });
            st.createIndex('date', 'date');
          }
        };
        r.onsuccess = () => res(r.result);
        r.onerror = () => rej(r.error || new Error('idb-open'));
      });
      return dbp;
    }
    async function add(entry) {
      const db = await open();
      return new Promise((res, rej) => {
        const t = db.transaction(STORE, 'readwrite');
        t.objectStore(STORE).put(entry);
        t.oncomplete = () => res(entry);
        t.onerror = () => rej(t.error);
        t.onabort = () => rej(t.error || new Error('idb-abort'));
      });
    }
    async function all() {
      const db = await open();
      return new Promise((res, rej) => {
        const t = db.transaction(STORE, 'readonly');
        const rq = t.objectStore(STORE).getAll();
        rq.onsuccess = () => { const list = rq.result || []; list.sort((a, b) => (b.date || 0) - (a.date || 0)); res(list); };
        rq.onerror = () => rej(rq.error);
      });
    }
    async function remove(id) {
      const db = await open();
      return new Promise((res, rej) => {
        const t = db.transaction(STORE, 'readwrite');
        t.objectStore(STORE).delete(id);
        t.oncomplete = () => res();
        t.onerror = () => rej(t.error);
      });
    }
    return { add, all, remove };
  })();

  /* ---------------------------------------------------------------- 상태 */
  const S = {
    screen: 'home',
    mode: 'free',
    tool: 'crayon',
    lastBrush: 'crayon',
    color: '#F0443B',
    size: 16,
    paper: 'white',
    sticker: null,
    template: null,
    topic: null,
    ops: [],
    redo: [],
    drawing: null,
    lastStarter: null,
    logicalH: 900,
    rs: 1.5,
    tplCat: '전체',
    tplList: [],
    catalogState: 'idle',
    catalogWaiters: [],
    sqCat: '전체',
    sqIdx: 0,
    wheelTopics: [],
    wheelRot: 0,
    spinning: false,
    currentResult: null,
    entries: [],
    viewerEntry: null,
    badges: [],
    pendingFull: null,
    pendingThumb: null,
    saving: false,
    stickerGuidePlayed: false
  };
  try {
    const b = JSON.parse(localStorage.getItem('dd_badges') || '[]');
    if (Array.isArray(b)) S.badges = b;
  } catch (e) {}

  /* ---------------------------------------------------------------- 토스트 / 확인 모달 */
  let toastTimer = null;
  function toast(msg, ms) {
    const el = $('#toast');
    el.textContent = msg;
    el.classList.add('show');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), ms || 1900);
  }

  let confirmCb = null;
  function openConfirm(opt) {
    $('#confirm-emoji').textContent = opt.emoji || '❓';
    $('#confirm-title').textContent = opt.title || '정말 할까?';
    $('#confirm-msg').textContent = opt.msg || '';
    $('#confirm-ok').textContent = opt.okText || '응!';
    $('#confirm-cancel').textContent = opt.cancelText || '아니야';
    confirmCb = opt.onOk || null;
    $('#modal-confirm').classList.remove('hidden');
  }
  function closeConfirm() { $('#modal-confirm').classList.add('hidden'); confirmCb = null; }
  $('#confirm-cancel').addEventListener('click', () => { Sfx.click(); closeConfirm(); });
  $('#confirm-ok').addEventListener('click', () => {
    const cb = confirmCb; closeConfirm();
    Sfx.pop();
    if (typeof cb === 'function') cb();
  });

  /* ---------------------------------------------------------------- 화면 전환 */
  function showScreen(name) {
    S.screen = name;
    $$('.screen').forEach((sc) => sc.classList.toggle('active', sc.id === 'screen-' + name));
    if (name === 'home') refreshHomeCount();
    if (name === 'draw') requestAnimationFrame(fitCanvasFrame);
    if (name === 'gallery') renderGallery();
    if (name === 'roulette') { ensureWheel(); }
  }

  async function refreshHomeCount() {
    let n = S.entries.length;
    try { n = (await DB.all()).length; S.entries = await DB.all(); } catch (e) {}
    const el = $('#home-count');
    if (el) el.textContent = `🖼 그림 ${n}장`;
  }

  /* ---------------------------------------------------------------- 홈/모드 진입 */
  function openFree() {
    startFreshSession();
    S.mode = 'free';
    S.paper = 'white'; applyPaperUI();
    updateDrawHeader();
    showScreen('draw');
    Voice.guide('02', '자유 도화지! 크레파스로 마음껏 그려 봐!');
  }
  function openSquiggle() {
    startFreshSession();
    S.mode = 'squiggle';
    S.paper = 'white'; applyPaperUI();
    $('#reroll-btn').classList.remove('hidden');
    $('#squiggle-bar').classList.remove('hidden');
    $('#stage-wrap').classList.add('has-hint');
    updateDrawHeader();
    drawStarterShape(pickStarterInCat(S.sqCat, S.sqIdx));
    showScreen('draw');
    requestAnimationFrame(fitCanvasFrame);
    Voice.guide('04', '이 모양은 뭘까? 상상해서 이어서 그려 봐!');
  }
  function templateMarkup(tpl) {
    if (tpl.kind === 'builtin') {
      const b = tplById(tpl);
      if (b) return tplSvg(b, 'currentColor');
    }
    return `<img class="tpl-img" src="${escapeHtml(tpl.file)}" alt="" draggable="false">`;
  }
  function openColoring(tpl) {
    startFreshSession();
    S.mode = 'coloring';
    S.template = tpl;
    S.paper = 'white'; applyPaperUI();
    $('#template-layer').innerHTML = templateMarkup(tpl);
    $('#template-back-btn').classList.remove('hidden');
    updateDrawHeader();
    showScreen('draw');
    Voice.guide('03', '밑그림 색칠놀이! 그리고 싶은 그림을 골라서 예쁘게 색칠해 봐!');
  }
  function openTopic(topic) {
    startFreshSession();
    S.mode = 'topic';
    S.topic = topic;
    S.paper = 'white'; applyPaperUI();
    const badge = $('#draw-topic-badge');
    badge.textContent = `🎯 ${topic.emoji} ${topic.text}`;
    badge.classList.remove('hidden');
    updateDrawHeader();
    showScreen('draw');
    Voice.topic(topic);
  }
  function openTemplates() { showScreen('templates'); renderTemplateGrid(); }
  function openRoulette() {
    showScreen('roulette');
    Voice.guide('05', '두구 두구! 오늘의 그림 주제를 뽑아 볼까?');
  }
  function openGallery() { showScreen('gallery'); Voice.guide('08', '내 그림 전시관! 우리가 그린 그림을 구경해 볼까?'); }

  $('#draw-back').addEventListener('click', () => {
    if (S.ops.length > 0) {
      openConfirm({
        emoji: '🎨', title: '그만 그릴까?', msg: '저장하지 않고 나가면 지금 그림이 사라져요.',
        okText: '응, 나갈래', cancelText: '계속 그릴래',
        onOk: () => { resetSessionCanvas(); showScreen('home'); }
      });
    } else { Sfx.tap(); showScreen('home'); }
  });
  $('#templates-back').addEventListener('click', () => { Sfx.tap(); showScreen('home'); });
  $('#roulette-back').addEventListener('click', () => { Sfx.tap(); showScreen('home'); });
  $('#gallery-back').addEventListener('click', () => { Sfx.tap(); showScreen('home'); });
  $('#empty-draw-btn').addEventListener('click', () => { Sfx.pop(); openFree(); });

  $$('.mode-card').forEach((card) => {
    card.addEventListener('click', () => {
      Sfx.pop();
      const act = card.dataset.action;
      if (act === 'open-free') openFree();
      else if (act === 'open-coloring') openTemplates();
      else if (act === 'open-squiggle') openSquiggle();
      else if (act === 'open-roulette') openRoulette();
      else if (act === 'open-gallery') openGallery();
    });
  });

  /* 소리 토글 */
  $$('.sound-btn').forEach((b) => b.addEventListener('click', () => {
    const on = Voice.toggle();
    if (on) Sfx.tap();
    toast(on ? '소리를 켰어요 🔊' : '소리를 껐어요 🔇', 1200);
  }));
  Voice.applyButtons();

  /* 첫 손짓 인사 (자동재생 제한 때문에 사용자가 처음 화면을 만졌을 때) */
  let greeted = false;
  document.addEventListener('pointerdown', (e) => {
    if (greeted) return; greeted = true;
    if (S.screen === 'home' && !e.target.closest('.mode-card') && !e.target.closest('button')) {
      Voice.guide('01', '안녕! 나는 그림일기 요정이야. 오늘은 뭘 그려 볼까?');
    }
  }, { passive: true });

  /* ---------------------------------------------------------------- 그리기: 캔버스/해상도 */
  /* 도화지는 화면(스테이지)을 거의 꽉 채운다. 가로 논리 폭 W=1200 은 고정하고,
     논리 높이 H 를 현재 프레임 비율에 맞춰 바꿔 왜곡·여백을 없앤다. */
  const W = 1200;
  let H = 900, RS = 1.5, PW = Math.round(W * RS), PH = Math.round(H * RS);
  const drawCanvas = $('#draw-canvas');
  const starterCanvas = $('#starter-canvas');
  const dctx = drawCanvas.getContext('2d');
  const sctx = starterCanvas.getContext('2d');
  drawCanvas.width = PW; drawCanvas.height = PH;
  starterCanvas.width = PW; starterCanvas.height = PH;
  dctx.setTransform(RS, 0, 0, RS, 0, 0);

  function targetRS() { return Math.min(2.5, Math.max(1.5, window.devicePixelRatio || 1)); }
  function applyCanvasMetrics() {
    RS = targetRS();
    PW = Math.round(W * RS); PH = Math.round(H * RS);
    drawCanvas.width = PW; drawCanvas.height = PH;
    starterCanvas.width = PW; starterCanvas.height = PH;
    dctx.setTransform(RS, 0, 0, RS, 0, 0);
    sctx.setTransform(RS, 0, 0, RS, 0, 0);
    renderAll();
    if (S.mode === 'squiggle') drawStarterShape();
  }
  function fitCanvasFrame() {
    const wrap = $('#stage-wrap'); const frame = $('#canvas-frame');
    if (!wrap || !frame) return;
    const w = wrap.clientWidth; const h = wrap.clientHeight;
    if (!w || !h) return;
    const hint = wrap.classList.contains('has-hint') ? 42 : 0;
    const fw = Math.max(200, Math.floor(w));
    const fh = Math.max(150, Math.floor(h - hint));
    frame.style.width = fw + 'px';
    frame.style.height = fh + 'px';
    const newH = Math.round(W * fh / fw);
    const nRS = targetRS();
    const changedH = Math.abs(newH - H) > 0.5;
    if (changedH) {
      const f = newH / H;
      for (const op of S.ops) {
        if (op.t === 'sticker') op.y *= f;
        else if (op.points) for (const pt of op.points) pt.y *= f;
      }
      if (S.drawing && S.drawing.op && S.drawing.op.points) for (const pt of S.drawing.op.points) pt.y *= f;
      H = newH;
      S.logicalH = H;
    }
    const needW = Math.round(W * nRS), needH = Math.round(H * nRS);
    if (changedH || Math.abs(nRS - RS) > 0.01 || drawCanvas.width !== needW || drawCanvas.height !== needH) {
      applyCanvasMetrics();
    }
  }
  if (window.ResizeObserver) {
    const ro = new ResizeObserver(() => fitCanvasFrame());
    ro.observe($('#stage-wrap'));
  }
  window.addEventListener('resize', fitCanvasFrame);
  window.addEventListener('orientationchange', () => setTimeout(fitCanvasFrame, 120));

  /* ---------------------------------------------------------------- 그리기: 도구 UI */
  function buildBrushes() {
    const grid = $('#brush-grid'); grid.innerHTML = '';
    BRUSHES.forEach((b) => {
      const btn = document.createElement('button');
      btn.type = 'button'; btn.className = 'tool-btn'; btn.dataset.tool = b.id;
      btn.innerHTML = `<span aria-hidden="true">${b.icon}</span><span>${b.name}</span>`;
      btn.addEventListener('click', () => { selectBrush(b.id); Sfx.tap(); });
      grid.appendChild(btn);
    });
  }
  function buildSizes() {
    const row = $('#size-row'); row.innerHTML = '';
    SIZES.forEach((sz) => {
      const btn = document.createElement('button');
      btn.type = 'button'; btn.className = 'size-btn'; btn.dataset.size = String(sz);
      btn.setAttribute('aria-label', `굵기 ${sz}`);
      const d = SIZE_DOT[sz];
      btn.innerHTML = `<span class="dot" style="width:${d}px;height:${d}px"></span>`;
      btn.addEventListener('click', () => { S.size = sz; updateSizeUI(); Sfx.tap(); });
      row.appendChild(btn);
    });
  }
  function buildColors() {
    const grid = $('#color-grid'); grid.innerHTML = '';
    COLORS.forEach((c) => {
      const btn = document.createElement('button');
      btn.type = 'button'; btn.className = 'color-btn'; btn.dataset.color = c;
      btn.style.background = c;
      btn.setAttribute('aria-label', `색깔 ${c}`);
      if (c === '#FFFFFF') btn.style.borderColor = '#B8A67E';
      btn.addEventListener('click', () => {
        S.color = c;
        if (S.tool === 'eraser' || S.tool === 'sticker') selectBrush(S.lastBrush || 'crayon');
        updateColorUI(); Sfx.tap();
      });
      grid.appendChild(btn);
    });
  }
  function buildPapers() {
    const row = $('#paper-row'); row.innerHTML = '';
    PAPERS.forEach((p) => {
      const btn = document.createElement('button');
      btn.type = 'button'; btn.className = 'paper-btn'; btn.dataset.paper = p.id;
      btn.textContent = p.name;
      btn.addEventListener('click', () => { setPaper(p.id); Sfx.tap(); });
      row.appendChild(btn);
    });
  }
  function buildStickers() {
    const grid = $('#sticker-grid'); grid.innerHTML = '';
    STICKERS.forEach((st) => {
      const btn = document.createElement('button');
      btn.type = 'button'; btn.className = 'sticker-btn'; btn.dataset.sticker = st.e;
      btn.setAttribute('aria-label', `스티커 ${st.n}`);
      btn.textContent = st.e;
      btn.addEventListener('click', () => {
        S.sticker = st.e; S.tool = 'sticker';
        $$('#sticker-grid .sticker-btn').forEach((x) => x.classList.toggle('active', x.dataset.sticker === st.e));
        $$('#brush-grid .tool-btn').forEach((x) => x.classList.remove('active'));
        Sfx.pop();
      });
      grid.appendChild(btn);
    });
  }

  function selectBrush(id) {
    S.tool = id;
    if (id !== 'eraser') S.lastBrush = id;
    setRailTab('draw', true);
    $$('#brush-grid .tool-btn').forEach((x) => x.classList.toggle('active', x.dataset.tool === id));
    $$('#sticker-grid .sticker-btn').forEach((x) => x.classList.remove('active'));
  }
  function setTool(id) {
    if (id === 'sticker') { S.tool = 'sticker'; } else { S.tool = id; if (id !== 'eraser') S.lastBrush = id; }
    $$('#brush-grid .tool-btn').forEach((x) => x.classList.toggle('active', x.dataset.tool === S.tool));
  }
  function updateSizeUI() { $$('#size-row .size-btn').forEach((x) => x.classList.toggle('active', Number(x.dataset.size) === S.size)); }
  function updateColorUI() { $$('#color-grid .color-btn').forEach((x) => x.classList.toggle('active', x.dataset.color === S.color)); }
  function updatePaperUI() { $$('#paper-row .paper-btn').forEach((x) => x.classList.toggle('active', x.dataset.paper === S.paper)); }

  function setRailTab(tab, silent) {
    $$('.rail-tab').forEach((t) => { const on = t.dataset.tab === tab; t.classList.toggle('active', on); t.setAttribute('aria-selected', on ? 'true' : 'false'); });
    $('#panel-draw').classList.toggle('hidden', tab !== 'draw');
    $('#panel-sticker').classList.toggle('hidden', tab !== 'sticker');
    if (tab === 'sticker' && !S.sticker) {
      // 첫 스티커 자동 선택
      const first = STICKERS[0].e; S.sticker = first;
      $$('#sticker-grid .sticker-btn').forEach((x) => x.classList.toggle('active', x.dataset.sticker === first));
    }
    if (tab === 'sticker' && !silent && !S.stickerGuidePlayed) {
      S.stickerGuidePlayed = true;
      Voice.guide('10', '스티커 도장! 어디에 찍어 볼까?');
    }
  }
  $$('.rail-tab').forEach((t) => t.addEventListener('click', () => {
    Sfx.tap();
    setRailTab(t.dataset.tab);
    if (t.dataset.tab === 'sticker') { S.tool = 'sticker'; $$('#brush-grid .tool-btn').forEach((x) => x.classList.remove('active')); }
    else { selectBrush(S.lastBrush || 'crayon'); }
  }));
  $('#sticker-back-tab').addEventListener('click', () => { Sfx.tap(); selectBrush(S.lastBrush || 'crayon'); });

  function setPaper(id) {
    S.paper = id;
    const p = $('#paper');
    p.className = 'paper paper-' + id;
    $('#canvas-frame').dataset.paper = id;
    updatePaperUI();
  }
  function applyPaperUI() { setPaper(S.paper); }

  function updateDrawHeader() {
    const titles = { free: '자유 도화지', coloring: '밑그림 색칠놀이', squiggle: '상상 이어 그리기', topic: '오늘의 주제 도화지' };
    $('#draw-title').textContent = titles[S.mode] || '그리기';
  }

  function clearStarter() {
    sctx.save(); sctx.setTransform(1, 0, 0, 1, 0, 0); sctx.clearRect(0, 0, PW, PH); sctx.restore();
  }
  function clearDrawCanvas() {
    dctx.save(); dctx.setTransform(1, 0, 0, 1, 0, 0); dctx.clearRect(0, 0, PW, PH); dctx.restore();
    dctx.setTransform(RS, 0, 0, RS, 0, 0);
  }
  function resetSessionCanvas() {
    S.ops = []; S.redo = []; S.drawing = null;
    clearDrawCanvas(); clearStarter();
    updateHistoryButtons();
  }
  function startFreshSession() {
    resetSessionCanvas();
    $('#template-layer').innerHTML = '';
    S.template = null; S.topic = null;
    const badge = $('#draw-topic-badge'); badge.textContent = ''; badge.classList.add('hidden');
    $('#template-back-btn').classList.add('hidden');
    $('#reroll-btn').classList.add('hidden');
    $('#squiggle-bar').classList.add('hidden');
    $('#stage-wrap').classList.remove('has-hint');
    selectBrush(S.lastBrush || 'crayon');
    $$('#sticker-grid .sticker-btn').forEach((x) => x.classList.remove('active'));
    updateSizeUI(); updateColorUI(); updatePaperUI();
    updateHistoryButtons();
  }

  /* ---------------------------------------------------------------- 그리기: 스트로크 엔진 */
  function applyToolStyle(ctx, op) {
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.shadowBlur = 0; ctx.shadowColor = 'rgba(0,0,0,0)'; ctx.globalAlpha = 1;
    if (op.tool === 'eraser') {
      ctx.globalCompositeOperation = 'destination-out';
      ctx.strokeStyle = 'rgba(0,0,0,1)'; ctx.fillStyle = 'rgba(0,0,0,1)';
      ctx.lineWidth = op.size * 2.3;
    } else if (op.tool === 'water') {
      ctx.globalCompositeOperation = 'source-over';
      ctx.strokeStyle = op.color; ctx.fillStyle = op.color;
      ctx.lineWidth = op.size * 2.2;
      ctx.globalAlpha = 0.9;
    } else if (op.tool === 'rainbow') {
      ctx.globalCompositeOperation = 'source-over';
      ctx.lineWidth = op.size * 1.05;
      ctx.strokeStyle = '#F0443B'; ctx.fillStyle = '#F0443B';
    } else if (op.tool === 'crayon') {
      ctx.globalCompositeOperation = 'source-over';
      ctx.strokeStyle = op.color; ctx.fillStyle = op.color;
      ctx.lineWidth = op.size * 0.92;
    } else { // pencil
      ctx.globalCompositeOperation = 'source-over';
      ctx.strokeStyle = op.color; ctx.fillStyle = op.color;
      ctx.lineWidth = Math.max(1.5, op.size * 0.42);
    }
  }
  function pathSeg(ctx, pts, i) {
    const p1 = pts[i];
    ctx.beginPath();
    if (i === 1) {
      const p0 = pts[0];
      ctx.moveTo(p0.x, p0.y); ctx.lineTo(p1.x, p1.y);
    } else {
      const a = pts[i - 2], b = pts[i - 1];
      ctx.moveTo((a.x + b.x) / 2, (a.y + b.y) / 2);
      ctx.quadraticCurveTo(b.x, b.y, (b.x + p1.x) / 2, (b.y + p1.y) / 2);
    }
  }
  function grainAlong(ctx, op, st, p0, p1) {
    const dx = p1.x - p0.x, dy = p1.y - p0.y;
    const len = Math.hypot(dx, dy);
    if (len < 0.001) return;
    const isCrayon = op.tool === 'crayon';
    const size = op.size;
    const stepLen = isCrayon ? Math.max(1.3, size * 0.13) : Math.max(1.0, size * 0.19);
    const n = Math.max(1, Math.ceil(len / stepLen));
    const nx = -dy / len, ny = dx / len;
    const spread = size * (isCrayon ? 0.44 : 0.24);
    const rMin = size * (isCrayon ? 0.07 : 0.045), rMax = size * (isCrayon ? 0.18 : 0.1);
    ctx.save();
    ctx.shadowBlur = 0; ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = op.color;
    for (let k = 0; k < n; k++) {
      const t = (k + st.rng()) / n;
      const cx = p0.x + dx * t, cy = p0.y + dy * t;
      const off = (st.rng() * 2 - 1) * spread;
      const rr = rMin + st.rng() * (rMax - rMin);
      ctx.globalAlpha = (isCrayon ? 0.14 : 0.16) + st.rng() * (isCrayon ? 0.42 : 0.34);
      ctx.beginPath();
      ctx.arc(cx + nx * off, cy + ny * off, rr, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
  function grainDot(ctx, op, st, p) {
    const isCrayon = op.tool === 'crayon';
    const size = op.size;
    const spread = size * (isCrayon ? 0.42 : 0.24);
    const rMin = size * (isCrayon ? 0.07 : 0.045), rMax = size * (isCrayon ? 0.18 : 0.1);
    const n = isCrayon ? 9 : 5;
    ctx.save();
    ctx.shadowBlur = 0; ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = op.color;
    for (let k = 0; k < n; k++) {
      const ang = st.rng() * Math.PI * 2, rr0 = st.rng() * spread;
      const rr = rMin + st.rng() * (rMax - rMin);
      ctx.globalAlpha = (isCrayon ? 0.16 : 0.18) + st.rng() * (isCrayon ? 0.4 : 0.32);
      ctx.beginPath();
      ctx.arc(p.x + Math.cos(ang) * rr0, p.y + Math.sin(ang) * rr0, rr, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
  function drawDot(ctx, op, p, st) {
    const r = ctx.lineWidth / 2;
    if (op.tool === 'rainbow') {
      ctx.fillStyle = `hsl(${Math.floor(st.hue)}, 92%, 56%)`;
      ctx.beginPath(); ctx.arc(p.x, p.y, Math.max(r, 1.2), 0, Math.PI * 2); ctx.fill();
      return;
    }
    if (op.tool === 'water') {
      ctx.globalAlpha = 0.3;
      ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 0.9;
      return;
    }
    if (op.tool === 'crayon' || op.tool === 'pencil') {
      ctx.globalAlpha = op.tool === 'crayon' ? 0.4 : 0.5;
      ctx.beginPath(); ctx.arc(p.x, p.y, Math.max(r, 1), 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1;
      grainDot(ctx, op, st, p);
      return;
    }
    ctx.beginPath(); ctx.arc(p.x, p.y, Math.max(r, 1), 0, Math.PI * 2); ctx.fill();
  }
  function drawSegment(ctx, op, st, i) {
    const pts = op.points;
    if (op.tool === 'eraser') {
      pathSeg(ctx, pts, i); ctx.stroke();
    } else if (op.tool === 'water') {
      const baseW = op.size * 2.2;
      ctx.globalAlpha = 0.28; ctx.lineWidth = baseW; ctx.shadowBlur = 0;
      pathSeg(ctx, pts, i); ctx.stroke();
      ctx.globalAlpha = 0.15; ctx.lineWidth = op.size * 2.9;
      ctx.shadowColor = op.color; ctx.shadowBlur = op.size * 0.55;
      pathSeg(ctx, pts, i); ctx.stroke();
      ctx.globalAlpha = 0.9; ctx.lineWidth = baseW; ctx.shadowBlur = 0; ctx.shadowColor = 'rgba(0,0,0,0)';
    } else if (op.tool === 'rainbow') {
      const p0 = pts[i - 1], p1 = pts[i];
      const d = Math.hypot(p1.x - p0.x, p1.y - p0.y);
      st.hue = (st.hue0 + st.dist * 0.55) % 360;
      ctx.strokeStyle = `hsl(${st.hue.toFixed(0)}, 92%, 56%)`;
      ctx.beginPath(); ctx.moveTo(p0.x, p0.y); ctx.lineTo(p1.x, p1.y); ctx.stroke();
      st.dist += d;
    } else if (op.tool === 'crayon' || op.tool === 'pencil') {
      ctx.globalAlpha = op.tool === 'crayon' ? 0.36 : 0.5;
      pathSeg(ctx, pts, i); ctx.stroke();
      ctx.globalAlpha = 1;
      grainAlong(ctx, op, st, pts[i - 1], pts[i]);
    }
  }
  function newStrokeState(op) {
    return { op, rng: mulberry32(op.seed), hue0: op.seed % 360, hue: op.seed % 360, dist: 0, i: 0 };
  }
  function strokeBegin(ctx, st) {
    const op = st.op;
    applyToolStyle(ctx, op);
    drawDot(ctx, op, op.points[0], st);
    st.i = 0;
  }
  function strokeExtend(ctx, st, newLen) {
    const op = st.op;
    for (let i = st.i + 1; i < newLen; i++) drawSegment(ctx, op, st, i);
    st.i = newLen - 1;
  }
  function replayStroke(ctx, op) {
    ctx.save();
    const st = newStrokeState(op);
    strokeBegin(ctx, st);
    strokeExtend(ctx, st, op.points.length);
    ctx.restore();
  }
  function drawStickerOp(ctx, op) {
    ctx.save();
    ctx.translate(op.x, op.y);
    ctx.rotate(op.rot || 0);
    ctx.font = `${op.size}px ${EMOJI_FONT}`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#000000';
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillText(op.emoji, 0, 0);
    ctx.restore();
  }
  function renderAll() {
    clearDrawCanvas();
    for (const op of S.ops) {
      if (op.t === 'sticker') drawStickerOp(dctx, op);
      else replayStroke(dctx, op);
    }
  }

  /* 히스토리 */
  function commitOp(op) {
    S.ops.push(op);
    if (S.ops.length > 80) S.ops.shift();
    S.redo = [];
    updateHistoryButtons();
  }
  function updateHistoryButtons() {
    const u = $('#undo-btn'), r = $('#redo-btn');
    if (u) u.disabled = S.ops.length === 0;
    if (r) r.disabled = S.redo.length === 0;
  }
  function undo() {
    if (!S.ops.length) return;
    S.redo.push(S.ops.pop());
    renderAll(); updateHistoryButtons(); Sfx.tap();
  }
  function redo() {
    if (!S.redo.length) return;
    S.ops.push(S.redo.pop());
    renderAll(); updateHistoryButtons(); Sfx.pop();
  }
  $('#undo-btn').addEventListener('click', undo);
  $('#redo-btn').addEventListener('click', redo);

  /* 포인터 드로잉 */
  function toLogical(e) {
    const r = drawCanvas.getBoundingClientRect();
    return {
      x: clamp((e.clientX - r.left) * W / (r.width || 1), 0, W),
      y: clamp((e.clientY - r.top) * H / (r.height || 1), 0, H)
    };
  }
  function placeSticker(x, y) {
    if (!S.sticker) return;
    const op = { t: 'sticker', emoji: S.sticker, x, y, size: 80 + S.size * 1.5, rot: rand(-0.22, 0.22) };
    drawStickerOp(dctx, op);
    commitOp(op);
    Sfx.stamp();
  }
  drawCanvas.addEventListener('pointerdown', (e) => {
    if (S.screen !== 'draw') return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (S.tool === 'sticker') {
      e.preventDefault();
      const p = toLogical(e);
      placeSticker(p.x, p.y);
      return;
    }
    if (S.drawing) return;
    e.preventDefault();
    const p = toLogical(e);
    const op = { t: 'stroke', tool: S.tool, color: S.color, size: S.size, seed: (Math.random() * 1e9) | 0, points: [p] };
    const st = newStrokeState(op);
    S.drawing = { op, st, pointerId: e.pointerId };
    try { drawCanvas.setPointerCapture(e.pointerId); } catch (err) {}
    dctx.save();
    strokeBegin(dctx, st);
  });
  drawCanvas.addEventListener('pointermove', (e) => {
    if (!S.drawing || e.pointerId !== S.drawing.pointerId) return;
    e.preventDefault();
    let evs = [e];
    try { if (e.getCoalescedEvents) { const c = e.getCoalescedEvents(); if (c && c.length) evs = c; } } catch (err) {}
    const pts = S.drawing.op.points;
    let last = pts[pts.length - 1];
    let added = false;
    for (const ev of evs) {
      const p = toLogical(ev);
      if (Math.hypot(p.x - last.x, p.y - last.y) < 1.1) continue;
      pts.push(p); last = p; added = true;
    }
    if (added) strokeExtend(dctx, S.drawing.st, pts.length);
  });
  function finishStroke(e) {
    if (!S.drawing) return;
    if (e && e.pointerId !== undefined && e.pointerId !== S.drawing.pointerId) return;
    const d = S.drawing; S.drawing = null;
    try { drawCanvas.releasePointerCapture(d.pointerId); } catch (err) {}
    try { dctx.restore(); } catch (err) {}
    commitOp(d.op);
  }
  drawCanvas.addEventListener('pointerup', finishStroke);
  drawCanvas.addEventListener('pointercancel', finishStroke);
  drawCanvas.addEventListener('lostpointercapture', finishStroke);
  drawCanvas.addEventListener('contextmenu', (e) => e.preventDefault());

  /* 지우기 (2단계 확인) */
  $('#clear-btn').addEventListener('click', () => {
    if (!S.ops.length) { toast('지울 그림이 없어요!'); return; }
    Voice.guide('09', '정말 다 지울까? 한 번 더 눌러 줘!');
    openConfirm({
      emoji: '🧽', title: '정말 다 지울까?', msg: '그린 그림이 모두 사라져요.',
      okText: '응, 지울래!', cancelText: '아니야',
      onOk: () => {
        S.ops = []; S.redo = []; clearDrawCanvas(); updateHistoryButtons();
        toast('도화지를 반짝 깨끗하게 했어요!');
      }
    });
  });

  /* ---------------------------------------------------------------- 상상 이어 그리기: 시작 모양 100개 */
  const SQ = Array.isArray(window.DD_SQUIGGLES) ? window.DD_SQUIGGLES : [];
  const SQ_CATS = ['전체', '선', '점', '도형', '복합'];
  function sqPool(cat) {
    const idx = [];
    SQ.forEach((it, i) => { if (!cat || cat === '전체' || it.cat === cat) idx.push(i); });
    return idx;
  }
  function pickStarterInCat(cat, avoidIdx) {
    const pool = sqPool(cat);
    if (!pool.length) return 0;
    let pick = pool[Math.floor(Math.random() * pool.length)];
    let guard = 0;
    while (pool.length > 1 && pick === avoidIdx && guard++ < 40) pick = pool[Math.floor(Math.random() * pool.length)];
    return pick;
  }
  function buildSquiggleChips() {
    const row = $('#sq-chips'); if (!row) return;
    row.innerHTML = '';
    SQ_CATS.forEach((cat) => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'chip'; b.dataset.sqCat = cat; b.textContent = cat;
      b.addEventListener('click', () => {
        Sfx.tap();
        S.sqCat = cat;
        S.ops = []; S.redo = []; clearDrawCanvas(); updateHistoryButtons();
        drawStarterShape(pickStarterInCat(cat, S.sqIdx));
        Sfx.pop();
      });
      row.appendChild(b);
    });
  }
  function updateSquiggleUI() {
    const item = SQ[S.sqIdx];
    const idxEl = $('#sq-index');
    if (idxEl) idxEl.textContent = `${S.sqIdx + 1} / ${SQ.length}`;
    const hintEl = $('#hint-bubble');
    if (hintEl && item) hintEl.textContent = item.hint;
    $$('#sq-chips .chip').forEach((b) => b.classList.toggle('active', b.dataset.sqCat === S.sqCat));
  }
  function drawStarterShape(idx) {
    clearStarter();
    if (!SQ.length) return;
    if (typeof idx === 'number' && idx >= 0 && idx < SQ.length) S.sqIdx = idx;
    const item = SQ[S.sqIdx] || SQ[0];
    const sc = Math.min(W / 1200, H / 900);
    sctx.save();
    sctx.setTransform(RS, 0, 0, RS, 0, 0);
    sctx.translate((W - 1200 * sc) / 2, (H - 900 * sc) / 2);
    sctx.scale(sc, sc);
    item.draw(sctx);
    sctx.restore();
    updateSquiggleUI();
  }
  $('#reroll-btn').addEventListener('click', () => {
    const doReroll = () => {
      S.ops = []; S.redo = []; clearDrawCanvas(); updateHistoryButtons();
      drawStarterShape(pickStarterInCat(S.sqCat, S.sqIdx)); Sfx.pop(); toast('새로운 모양이 나왔어요!');
    };
    if (S.ops.length > 0) {
      Voice.guide('12', '다른 모양으로 바꿀까? 지금 그린 그림은 지워져요.');
      openConfirm({ emoji: '🔄', title: '다른 모양으로 바꿀까?', msg: '지금 그린 그림은 지워져요.', okText: '응, 바꿀래!', cancelText: '아니야', onOk: doReroll });
    } else doReroll();
  });

  /* ---------------------------------------------------------------- 밑그림 색칠놀이 (100장) */
  const TPL_CATS = ['전체', '동물', '공룡·바다', '자연·꽃', '탈것·우주', '판타지·집', '음식·기타'];
  const CAT_EMOJI = { '동물': '🐾', '공룡·바다': '🌊', '자연·꽃': '🌸', '탈것·우주': '🚀', '판타지·집': '🏰', '음식·기타': '🍎' };
  const BUILTIN_TPL = new Map(TEMPLATES.map((t) => [t.id, t]));
  function fallbackCatalog() {
    const list = [];
    TPL_CATS.slice(1).forEach((c) => TEMPLATES.filter((t) => t.cat === c).forEach((t) => list.push({ id: t.id, kind: 'builtin', title: t.name, emoji: t.emoji, category: c })));
    return list;
  }
  function ensureCatalog() {
    if (S.catalogState === 'ready') return Promise.resolve(S.tplList);
    if (S.catalogState === 'loading') return new Promise((res) => S.catalogWaiters.push(res));
    S.catalogState = 'loading';
    return new Promise((res) => {
      let done = false;
      const finish = (list) => {
        if (done) return; done = true;
        clearTimeout(timer);
        S.tplList = list; S.catalogState = 'ready';
        S.catalogWaiters.forEach((fn) => fn(list)); S.catalogWaiters = [];
        res(list);
      };
      const timer = setTimeout(() => finish(fallbackCatalog()), 2600);
      fetch('templates/catalog.json')
        .then((r) => (r.ok ? r.json() : Promise.reject(new Error('catalog'))))
        .then((j) => {
          const list = (j && Array.isArray(j.templates) ? j.templates : []).filter((t) => (t.kind === 'builtin' ? BUILTIN_TPL.has(t.id) : !!(t.file && t.thumb)));
          finish(list.length ? list : fallbackCatalog());
        })
        .catch(() => finish(fallbackCatalog()));
    });
  }
  function tplById(t) { return (t && t.kind === 'builtin') ? BUILTIN_TPL.get(t.id) : null; }
  function tplTitle(t) { const b = tplById(t); return t.title || (b ? b.name : '밑그림'); }
  function tplEmoji(t) { return t.emoji || CAT_EMOJI[t.category] || '🖍️'; }

  function tplSvg(t, stroke) {
    const ink = stroke || 'currentColor';
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300" preserveAspectRatio="xMidYMid meet" fill="none" stroke="${ink}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" role="img" aria-label="${t.name} 밑그림">${t.body.split('@INK@').join(ink)}</svg>`;
  }
  function buildTemplateChips() {
    const row = $('#tpl-chips'); if (!row) return;
    row.innerHTML = '';
    TPL_CATS.forEach((c) => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'chip'; b.dataset.tplCat = c; b.setAttribute('role', 'tab');
      b.textContent = c === '전체' ? '전체' : `${CAT_EMOJI[c] || ''} ${c}`.trim();
      b.addEventListener('click', () => { Sfx.tap(); S.tplCat = c; renderTemplateGrid(); });
      row.appendChild(b);
    });
  }
  async function renderTemplateGrid() {
    const grid = $('#template-grid'); if (!grid) return;
    const list = await ensureCatalog();
    const shown = list.filter((t) => S.tplCat === '전체' || t.category === S.tplCat);
    $$('#tpl-chips .chip').forEach((b) => { const on = b.dataset.tplCat === S.tplCat; b.classList.toggle('active', on); b.setAttribute('aria-selected', on ? 'true' : 'false'); });
    const cnt = $('#tpl-count');
    if (cnt) cnt.textContent = S.tplCat === '전체' ? `모두 ${list.length}장` : `${S.tplCat} ${shown.length}장 · 모두 ${list.length}장`;
    grid.innerHTML = '';
    shown.forEach((t) => {
      const btn = document.createElement('button');
      btn.type = 'button'; btn.className = 'template-card'; btn.dataset.template = t.id; btn.dataset.category = t.category;
      let thumb;
      if (t.kind === 'builtin') {
        const b = tplById(t);
        thumb = `<span class="template-thumb">${b ? tplSvg(b, 'currentColor') : ''}</span>`;
      } else {
        thumb = `<span class="template-thumb"><img src="${escapeHtml(t.thumb)}" alt="" loading="lazy" decoding="async" draggable="false"></span>`;
      }
      btn.innerHTML = thumb + `<span class="template-name">${escapeHtml(tplEmoji(t))} ${escapeHtml(tplTitle(t))}</span>`;
      btn.addEventListener('click', () => {
        Sfx.pop();
        const go = () => openColoring(t);
        if (S.mode === 'coloring' && S.template && S.template.id !== t.id && S.ops.length > 0) {
          openConfirm({
            emoji: '🖼', title: '다른 그림으로 바꿀까?', msg: '지금 색칠한 것이 사라져요.',
            okText: '응, 바꿀래!', cancelText: '아니야',
            onOk: go
          });
        } else go();
      });
      grid.appendChild(btn);
    });
  }
  $('#template-back-btn').addEventListener('click', () => {
    Sfx.tap();
    if (S.ops.length > 0) {
      openConfirm({
        emoji: '🖼', title: '다른 그림을 고를까?', msg: '지금 색칠한 것이 사라져요.',
        okText: '응, 고를래!', cancelText: '아니야',
        onOk: () => { resetSessionCanvas(); showScreen('templates'); renderTemplateGrid(); }
      });
    } else { resetSessionCanvas(); showScreen('templates'); renderTemplateGrid(); }
  });

  /* ---------------------------------------------------------------- 이미지 합성/내보내기 */
  function svgToImage(svg) {
    return new Promise((res, rej) => {
      const img = new Image();
      img.onload = () => res(img);
      img.onerror = () => rej(new Error('svg-load'));
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    });
  }
  function paintPaper(ctx, w, h, id) {
    ctx.save();
    if (id === 'cream') {
      ctx.fillStyle = '#FFF3D2'; ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = 'rgba(210,180,120,.38)';
      for (let yy = 14; yy < h; yy += 26) for (let xx = 14; xx < w; xx += 26) { ctx.beginPath(); ctx.arc(xx, yy, 1.7, 0, Math.PI * 2); ctx.fill(); }
    } else if (id === 'lined') {
      ctx.fillStyle = '#FDFEFF'; ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#BFD8F2'; ctx.lineWidth = 3;
      for (let y = 54; y < h; y += 60) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
      ctx.strokeStyle = '#F6B6B6'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(118, 0); ctx.lineTo(118, h); ctx.stroke();
    } else if (id === 'night') {
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#141D44'); g.addColorStop(0.6, '#24336B'); g.addColorStop(1, '#34488A');
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
      const rnd = mulberry32(7);
      ctx.fillStyle = '#FFF6C9';
      for (let i = 0; i < 70; i++) {
        const sx = rnd() * w, sy = rnd() * h * 0.92, sr = 1.2 + rnd() * 2.4;
        ctx.globalAlpha = 0.5 + rnd() * 0.5;
        ctx.beginPath(); ctx.arc(sx, sy, sr, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;
    } else {
      ctx.fillStyle = '#FFFEFB'; ctx.fillRect(0, 0, w, h);
    }
    ctx.restore();
  }
  const TPL_PAD = 0.022; /* CSS .template-layer padding: 2.2% 와 같은 값 */
  function templateFitBox(w, h) {
    const pad = TPL_PAD * w;
    return { x: pad, y: pad, w: w - pad * 2, h: h - pad * 2 };
  }
  function drawContainedOn(x, img, box, iw, ih, opts) {
    if (!iw || !ih) return;
    const sc = Math.min(box.w / iw, box.h / ih);
    const dw = iw * sc, dh = ih * sc;
    const dx = box.x + (box.w - dw) / 2, dy = box.y + (box.h - dh) / 2;
    x.save();
    if (opts && opts.blend) x.globalCompositeOperation = opts.blend;
    if (opts && opts.filter) x.filter = opts.filter;
    x.drawImage(img, dx, dy, dw, dh);
    x.restore();
  }
  async function composeImage() {
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const x = c.getContext('2d');
    paintPaper(x, W, H, S.paper);
    x.drawImage(starterCanvas, 0, 0, W, H);
    x.drawImage(drawCanvas, 0, 0, W, H);
    if (S.mode === 'coloring' && S.template) {
      const box = templateFitBox(W, H);
      try {
        const b = tplById(S.template);
        if (b) {
          const svg = tplSvg(b, S.paper === 'night' ? '#FFF3C4' : '#2B2A28');
          const img = await svgToImage(svg);
          drawContainedOn(x, img, box, 400, 300, null);
        } else if (S.template.file) {
          const img = await loadImage(S.template.file);
          const iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height;
          const night = S.paper === 'night';
          drawContainedOn(x, img, box, iw, ih, { blend: night ? null : 'multiply', filter: night ? 'invert(1)' : null });
        }
      } catch (e) {}
    }
    return c;
  }
  function rr(ctx, x, y, w, h, r) {
    const rad = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.arcTo(x + w, y, x + w, y + h, rad);
    ctx.arcTo(x + w, y + h, x, y + h, rad);
    ctx.arcTo(x, y + h, x, y, rad);
    ctx.arcTo(x, y, x + w, y, rad);
    ctx.closePath();
  }
  async function exportEntry(entry) {
    const img = await loadImage(entry.image);
    const CW = 1200, CH = 1080;
    const c = document.createElement('canvas'); c.width = CW; c.height = CH;
    const x = c.getContext('2d');
    x.fillStyle = '#FFF6DE'; x.fillRect(0, 0, CW, CH);
    x.strokeStyle = '#F2B544'; x.lineWidth = 10; rr(x, 24, 24, CW - 48, CH - 48, 36); x.stroke();
    x.strokeStyle = '#E8D3A0'; x.lineWidth = 4; rr(x, 44, 44, CW - 88, 916, 26); x.stroke();
    x.fillStyle = '#3A2A12'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.font = '900 54px ' + FONT_STACK;
    x.fillText(entry.title || '제 멋진 그림', CW / 2, 102, CW - 220);
    const ix = 80, iy = 162, iw = 1040, ih = 780;
    x.save();
    x.shadowColor = 'rgba(120,80,20,.28)'; x.shadowBlur = 26; x.shadowOffsetY = 10;
    x.fillStyle = '#FFFFFF'; rr(x, ix - 12, iy - 12, iw + 24, ih + 24, 20); x.fill();
    x.restore();
    x.save(); rr(x, ix, iy, iw, ih, 10); x.clip();
    x.fillStyle = '#FFFFFF'; x.fillRect(ix, iy, iw, ih);
    {
      const iw0 = img.naturalWidth || img.width || iw, ih0 = img.naturalHeight || img.height || ih;
      const sc = Math.min(iw / iw0, ih / ih0);
      const dw = iw0 * sc, dh = ih0 * sc;
      x.drawImage(img, ix + (iw - dw) / 2, iy + (ih - dh) / 2, dw, dh);
    }
    x.restore();
    x.save(); x.translate(CW / 2, iy - 10); x.rotate(-0.03); x.fillStyle = 'rgba(255,217,138,.95)'; x.fillRect(-72, -15, 144, 30); x.restore();
    x.font = '46px ' + EMOJI_FONT;
    x.textAlign = 'left'; x.fillText('⭐', 66, 120);
    x.textAlign = 'right'; x.fillText('🌈', CW - 66, 120);
    x.textAlign = 'center';
    x.fillStyle = '#6E5B3C'; x.font = '800 30px ' + FONT_STACK;
    const footer = `${entry.dateLabel || dateKo(entry.date)} · ${entry.modeLabel || '그림'}${entry.topic ? ' · ' + entry.topic : ''}`;
    x.fillText(footer, CW / 2, 996, CW - 150);
    x.fillStyle = '#9A855F'; x.font = '700 22px ' + FONT_STACK;
    x.fillText('말하는 그림일기장', CW / 2, 1036);
    const blob = await new Promise((res) => c.toBlob(res, 'image/png'));
    if (!blob) throw new Error('toBlob failed');
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${safeFileName(entry.title)}_${String(entry.dateLabel || '').replace(/\s+/g, '')}.png`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => { try { URL.revokeObjectURL(url); } catch (e) {} }, 5000);
    return blob;
  }

  /* ---------------------------------------------------------------- 저장 모달 */
  async function openSaveModal() {
    if (S.screen !== 'draw') return;
    Sfx.click();
    try {
      const comp = await composeImage();
      S.pendingFull = comp.toDataURL('image/png');
      const tc = document.createElement('canvas'); tc.width = 480; tc.height = Math.round(480 * comp.height / comp.width);
      tc.getContext('2d').drawImage(comp, 0, 0, tc.width, tc.height);
      S.pendingThumb = tc.toDataURL('image/jpeg', 0.86);
    } catch (e) {
      toast('미리 그림을 만들지 못했어요. 다시 해 볼까요?');
      return;
    }
    $('#save-preview-img').src = S.pendingThumb;
    $('#title-input').value = '';
    setMicStatus('', false);
    $('#modal-save').classList.remove('hidden');
    Voice.guide('06', '다 그렸구나! 정말 멋진 그림이야. 제목을 지어서 일기장에 저장해 볼까?');
  }
  function closeSaveModal() {
    stopMic();
    $('#modal-save').classList.add('hidden');
  }
  $('#save-btn').addEventListener('click', openSaveModal);
  $('#save-close').addEventListener('click', () => { Sfx.click(); closeSaveModal(); });
  $('#save-cancel').addEventListener('click', () => { Sfx.click(); closeSaveModal(); });

  function buildQuickTitles() {
    const wrap = $('#quick-titles'); wrap.innerHTML = '';
    QUICK_TITLES.forEach((t) => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'quick-chip'; b.textContent = t;
      b.addEventListener('click', () => { $('#title-input').value = t; setMicStatus(`✏️ "${t}" 제목을 골랐어요!`, false); Sfx.pop(); });
      wrap.appendChild(b);
    });
  }

  /* 말로 제목 쓰기 (Web Speech API · ko-KR) */
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition || null;
  let recognition = null;
  let listening = false;
  let micGuardTimer = null;
  function clearMicGuard() { if (micGuardTimer) { clearTimeout(micGuardTimer); micGuardTimer = null; } }
  function setMicStatus(text, isErr) {
    const el = $('#mic-status');
    el.textContent = text || '';
    el.classList.toggle('err', !!isErr);
  }
  function setMicUI(on) {
    listening = on;
    const b = $('#mic-btn');
    b.classList.toggle('listening', on);
    const lab = $('#mic-label');
    if (lab) lab.textContent = on ? '듣는 중…' : '말로 쓰기';
    const ic = b.querySelector('.mic-icon');
    if (ic) ic.textContent = on ? '🎙️' : '🎤';
  }
  function stopMic() {
    clearMicGuard();
    try { if (recognition) recognition.stop(); } catch (e) {}
    setMicUI(false);
  }
  function toggleMic() {
    if (listening) { stopMic(); return; }
    if (!SR) {
      setMicStatus('이 기기에서는 말로 쓰기를 쓸 수 없어요. 글씨로 적어도 돼요!', true);
      toast('마이크를 쓸 수 없어요. 글씨로 적어 볼까요?');
      return;
    }
    try {
      recognition = new SR();
      recognition.lang = 'ko-KR';
      recognition.interimResults = true;
      recognition.maxAlternatives = 1;
      recognition.continuous = false;
      let finalText = '';
      recognition.onstart = () => {
        setMicUI(true);
        setMicStatus('🎤 듣고 있어요! 그림 제목을 말해 보세요.', false);
        Voice.stopAudio();
        clearMicGuard();
        micGuardTimer = setTimeout(() => { if (listening) { stopMic(); if (!($('#title-input').value || '').trim()) setMicStatus('잘 안 들렸어요. 한 번 더 말해 볼까요?', false); } }, 9000);
      };
      recognition.onresult = (ev) => {
        let interim = '';
        for (let i = ev.resultIndex; i < ev.results.length; i++) {
          const r = ev.results[i];
          if (r.isFinal) finalText += r[0].transcript;
          else interim += r[0].transcript;
        }
        const shown = (finalText + interim).trim();
        if (shown) $('#title-input').value = shown.slice(0, 30);
        if (interim.trim()) setMicStatus('👂 ' + interim.trim(), false);
      };
      recognition.onerror = (ev) => {
        clearMicGuard();
        const map = {
          'not-allowed': '마이크를 쓰려면 허락이 필요해요. 글씨로 적어도 돼요!',
          'service-not-allowed': '마이크를 쓸 수 없어요. 글씨로 적어도 돼요!',
          'no-speech': '잘 안 들렸어요. 한 번 더 말해 볼까요?',
          'audio-capture': '마이크를 찾을 수 없어요. 글씨로 적어도 돼요!',
          'network': '인터넷이 없어 말로 쓰기가 안 돼요. 글씨로 적어도 돼요!'
        };
        setMicStatus(map[ev.error] || '말로 듣기가 어려워요. 글씨로 적어도 돼요!', true);
        setMicUI(false);
      };
      recognition.onend = () => {
        clearMicGuard();
        setMicUI(false);
        const v = ($('#title-input').value || '').trim();
        const st = $('#mic-status');
        if (v) setMicStatus(`👍 "${v}" 듣기 완료!`, false);
        else if (!st.classList.contains('err')) setMicStatus('다시 한 번 눌러 말해 볼까요?', false);
      };
      recognition.start();
      // 기기·브라우저에 따라 시작 알림이 늦게 올 수 있어 바로 듣기 상태를 보여 준다.
      setMicUI(true);
      setMicStatus('🎤 듣고 있어요! 그림 제목을 말해 보세요.', false);
      clearMicGuard();
      micGuardTimer = setTimeout(() => { if (listening) { stopMic(); if (!($('#title-input').value || '').trim()) setMicStatus('잘 안 들렸어요. 한 번 더 말해 볼까요?', false); } }, 9000);
    } catch (e) {
      clearMicGuard();
      setMicStatus('말로 듣기를 시작할 수 없어요. 글씨로 적어도 돼요!', true);
      setMicUI(false);
    }
  }
  $('#mic-btn').addEventListener('click', () => { Sfx.click(); toggleMic(); });

  function checkMilestone(count) {
    let earned = null;
    for (const m of MILESTONES) {
      if (count >= m.n && !S.badges.includes(m.id)) { S.badges.push(m.id); earned = m; }
    }
    if (earned) { try { localStorage.setItem('dd_badges', JSON.stringify(S.badges)); } catch (e) {} }
    return earned;
  }
  function showReward(entry, milestone) {
    const conf = $('#confetti'); conf.innerHTML = '';
    const colors = ['#FF6B6B', '#FFD93D', '#6BCB77', '#4D96FF', '#C77DFF', '#FF9F45'];
    for (let i = 0; i < 26; i++) {
      const s = document.createElement('span');
      s.style.left = (Math.random() * 100) + '%';
      s.style.background = colors[i % colors.length];
      s.style.animationDelay = (Math.random() * 0.6) + 's';
      s.style.transform = `rotate(${Math.random() * 360}deg)`;
      conf.appendChild(s);
    }
    const badge = $('#reward-badge');
    if (milestone) {
      $('#reward-emoji').textContent = milestone.emoji;
      badge.textContent = `🏅 ${milestone.name}`; badge.classList.remove('hidden');
      $('#reward-title').textContent = milestone.title;
      $('#reward-msg').textContent = milestone.msg;
      Voice.guide(milestone.id === 'first' ? '11' : '07', milestone.title);
    } else {
      const p = PRAISES[Math.floor(Math.random() * PRAISES.length)];
      $('#reward-emoji').textContent = p.e;
      badge.classList.add('hidden');
      $('#reward-title').textContent = p.t;
      $('#reward-msg').textContent = p.m;
      Voice.guide('07', '와! 일기장에 저장했어! 너는 정말 멋진 꼬마 화가야!');
    }
    $('#modal-reward').classList.remove('hidden');
  }
  $('#save-confirm').addEventListener('click', async () => {
    if (S.saving) return;
    S.saving = true;
    try {
      const title = (($('#title-input').value || '').trim().slice(0, 30)) || '제 멋진 그림';
      const now = Date.now();
      const entry = {
        id: 'dd_' + now + '_' + Math.floor(Math.random() * 1e6),
        title,
        text: title,
        topic: S.topic ? S.topic.text : '',
        topicEmoji: S.topic ? S.topic.emoji : '',
        mode: S.mode,
        modeLabel: MODE_LABEL[S.mode] || '그림',
        date: now,
        dateLabel: dateKo(now),
        image: S.pendingFull,
        thumb: S.pendingThumb,
        paper: S.paper
      };
      await DB.add(entry);
      closeSaveModal();
      let entries = [];
      try { entries = await DB.all(); } catch (e) {}
      S.entries = entries;
      const milestone = checkMilestone(entries.length);
      Sfx.sparkle();
      showReward(entry, milestone);
      // 다음 그림을 위해 도화지를 새로 준비해 둔다.
      startFreshSession();
      S.paper = 'white'; applyPaperUI(); updateDrawHeader();
      refreshHomeCount();
    } catch (e) {
      toast('저장에 문제가 생겼어요. 다시 한 번 해 볼까요?');
    }
    S.saving = false;
  });
  $('#reward-again').addEventListener('click', () => { $('#modal-reward').classList.add('hidden'); Sfx.pop(); openFree(); });
  $('#reward-gallery').addEventListener('click', () => { $('#modal-reward').classList.add('hidden'); Sfx.pop(); showScreen('gallery'); });
  $('#reward-home').addEventListener('click', () => { $('#modal-reward').classList.add('hidden'); Sfx.pop(); showScreen('home'); });

  /* ---------------------------------------------------------------- 주제 룰렛 */
  const WHEEL_COLORS = ['#FF8A80', '#FFD54F', '#80D8FF', '#B9F6CA', '#FFB74D', '#CE93D8', '#F48FB1', '#9FA8DA'];
  function pickWheelTopics(exclude) {
    const pool = TOPICS.filter((t) => !exclude || t.id !== exclude.id);
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = pool[i]; pool[i] = pool[j]; pool[j] = tmp;
    }
    return pool.slice(0, 8);
  }
  function buildWheel(topics8) {
    S.wheelTopics = topics8;
    const cx = 210, cy = 210, r = 196;
    let parts = '';
    for (let i = 0; i < 8; i++) {
      const a0 = (-90 + i * 45) * Math.PI / 180;
      const a1 = (-90 + (i + 1) * 45) * Math.PI / 180;
      const x0 = cx + r * Math.cos(a0), y0 = cy + r * Math.sin(a0);
      const x1 = cx + r * Math.cos(a1), y1 = cy + r * Math.sin(a1);
      parts += `<path d="M ${cx} ${cy} L ${x0.toFixed(1)} ${y0.toFixed(1)} A ${r} ${r} 0 0 1 ${x1.toFixed(1)} ${y1.toFixed(1)} Z" fill="${WHEEL_COLORS[i]}" stroke="#FFFDF6" stroke-width="5"/>`;
    }
    for (let i = 0; i < 8; i++) {
      const midDeg = i * 45 + 22.5;
      const am = (-90 + midDeg) * Math.PI / 180;
      const lx = cx + 132 * Math.cos(am), ly = cy + 132 * Math.sin(am);
      parts += `<text x="${lx.toFixed(1)}" y="${ly.toFixed(1)}" text-anchor="middle" dominant-baseline="central" font-size="46">${topics8[i].emoji}</text>`;
    }
    parts += `<circle cx="${cx}" cy="${cy}" r="40" fill="#FFFDF6" stroke="#3A2A12" stroke-width="6"/>`;
    parts += `<text x="${cx}" y="${cy + 1}" text-anchor="middle" dominant-baseline="central" font-size="30">🎨</text>`;
    $('#wheel-wrap').innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 420" role="img" aria-label="오늘의 주제 룰렛 판">${parts}</svg>`;
    $('#wheel-wrap').style.transform = `rotate(${S.wheelRot}deg)`;
  }
  function ensureWheel() {
    if (!S.wheelTopics.length) buildWheel(pickWheelTopics());
    if (!S.currentResult && !S.spinning) {
      $('#result-emoji').textContent = '🎁';
      $('#result-label').textContent = '아직 주제를 안 뽑았어요';
      $('#result-topic').textContent = '룰렛을 돌려 보세요!';
      $('#draw-topic-btn').disabled = true;
      $('#spin-again-btn').disabled = true;
      $('#spin-btn').disabled = false;
    }
  }
  function spinRoulette() {
    if (S.spinning) return;
    S.spinning = true;
    if (!S.wheelTopics.length) buildWheel(pickWheelTopics());
    const wheel = $('#wheel-wrap');
    $('#spin-btn').disabled = true;
    $('#draw-topic-btn').disabled = true;
    $('#spin-again-btn').disabled = true;
    $('#result-card').classList.remove('pop');
    $('#result-emoji').textContent = '🎲';
    $('#result-label').textContent = '두구두구...';
    $('#result-topic').textContent = '누가 나올까요?';
    const idx = Math.floor(Math.random() * 8);
    const curMod = ((S.wheelRot % 360) + 360) % 360;
    const finalMod = (360 - (idx * 45 + 22.5)) % 360;
    const delta = ((finalMod - curMod) + 360) % 360;
    S.wheelRot = S.wheelRot + 360 * 5 + delta;
    wheel.style.transform = `rotate(${S.wheelRot}deg)`;
    Sfx.pop();
    let ticks = 0;
    const tickTimer = setInterval(() => { ticks++; if (ticks > 26) { clearInterval(tickTimer); return; } Sfx.tick(); }, 125);
    setTimeout(() => { clearInterval(tickTimer); finishSpin(idx); }, 3500);
  }
  function finishSpin(idx) {
    S.spinning = false;
    const topic = S.wheelTopics[idx];
    S.currentResult = topic;
    const card = $('#result-card');
    card.classList.remove('pop'); void card.offsetWidth; card.classList.add('pop');
    $('#result-emoji').textContent = topic.emoji;
    $('#result-label').textContent = '오늘의 주제는?!';
    $('#result-topic').textContent = topic.text;
    $('#draw-topic-btn').disabled = false;
    $('#spin-again-btn').disabled = false;
    $('#spin-btn').disabled = false;
    Sfx.sparkle();
    Voice.topic(topic);
  }
  $('#spin-btn').addEventListener('click', spinRoulette);
  $('#spin-again-btn').addEventListener('click', () => {
    if (S.spinning) return;
    Sfx.pop();
    const prev = S.currentResult;
    S.currentResult = null;
    buildWheel(pickWheelTopics(prev));
    $('#result-emoji').textContent = '🎲';
    $('#result-label').textContent = '한 번 더 돌려 볼까?';
    $('#result-topic').textContent = '룰렛을 돌려 보세요!';
    $('#draw-topic-btn').disabled = true;
    $('#spin-again-btn').disabled = true;
    $('#spin-btn').disabled = false;
  });
  $('#draw-topic-btn').addEventListener('click', () => {
    if (!S.currentResult) return;
    Sfx.pop();
    openTopic(S.currentResult);
  });

  /* ---------------------------------------------------------------- 전시관 */
  function renderBadges() {
    const shelf = $('#badge-shelf'); shelf.innerHTML = '';
    MILESTONES.filter((m) => S.badges.includes(m.id)).forEach((m) => {
      const c = document.createElement('span');
      c.className = 'badge-chip';
      c.textContent = `${m.emoji} ${m.name}`;
      shelf.appendChild(c);
    });
  }
  async function renderGallery() {
    let entries = [];
    try { entries = await DB.all(); } catch (e) { entries = []; }
    S.entries = entries;
    const grid = $('#gallery-grid');
    const empty = $('#gallery-empty');
    grid.innerHTML = '';
    $('#gallery-sub').textContent = entries.length ? `그림 ${entries.length}장을 전시하고 있어요` : '그린 그림들을 구경해 볼까?';
    renderBadges();
    if (!entries.length) { empty.classList.remove('hidden'); return; }
    empty.classList.add('hidden');
    entries.forEach((en) => {
      const card = document.createElement('button');
      card.type = 'button'; card.className = 'gallery-card'; card.dataset.id = en.id;
      const topicChip = en.topic ? `<span class="gallery-chip">🎯 ${escapeHtml(en.topic)}</span>` : '';
      card.innerHTML = `<span class="gallery-tape" aria-hidden="true"></span>
        <img src="${en.thumb || en.image}" alt="${escapeHtml(en.title)} 그림">
        <span class="gallery-title">${escapeHtml(en.title)}</span>
        <span class="gallery-date">${escapeHtml(en.dateLabel || dateKo(en.date))}</span>
        <span class="gallery-meta"><span class="gallery-chip">${escapeHtml(en.modeLabel || '그림')}</span>${topicChip}</span>`;
      card.addEventListener('click', () => { Sfx.pop(); openViewer(en.id); });
      grid.appendChild(card);
    });
  }
  function findEntry(id) {
    return S.entries.find((e) => e.id === id) || null;
  }
  function openViewer(id) {
    const en = findEntry(id);
    if (!en) return;
    S.viewerEntry = en;
    $('#viewer-img').src = en.image;
    $('#viewer-title').textContent = en.title;
    $('#viewer-meta').textContent = `${en.dateLabel || dateKo(en.date)} · ${en.modeLabel || '그림'}`;
    $('#viewer-topic').textContent = en.topic ? `🎯 오늘의 주제: ${en.topic}` : '';
    $('#modal-viewer').classList.remove('hidden');
  }
  function closeViewer() {
    $('#modal-viewer').classList.add('hidden');
    S.viewerEntry = null;
  }
  $('#viewer-close').addEventListener('click', () => { Sfx.click(); closeViewer(); });
  $('#modal-viewer').addEventListener('click', (e) => { if (e.target === $('#modal-viewer')) closeViewer(); });
  $('#viewer-read').addEventListener('click', () => {
    const en = S.viewerEntry; if (!en) return;
    Sfx.pop();
    const text = `${en.title}. ${en.dateLabel || dateKo(en.date)}에 그린 그림이에요. 정말 멋져요!`;
    const ok = Voice.speak(text);
    if (!ok) toast(`🔊 ${en.title} — ${en.dateLabel || dateKo(en.date)}에 그린 그림이에요!`, 2600);
  });
  $('#viewer-export').addEventListener('click', async () => {
    const en = S.viewerEntry; if (!en) return;
    const btn = $('#viewer-export');
    if (btn.disabled) return;
    btn.disabled = true;
    try {
      await exportEntry(en);
      Sfx.sparkle();
      toast('🖼 PNG 그림카드를 내려받았어요!', 2200);
    } catch (e) {
      toast('PNG를 만들지 못했어요. 다시 해 볼까요?');
    }
    btn.disabled = false;
  });
  $('#viewer-delete').addEventListener('click', () => {
    const en = S.viewerEntry; if (!en) return;
    Sfx.click();
    openConfirm({
      emoji: '🗑', title: '이 그림을 지울까?', msg: `"${en.title}" 그림이 전시관에서 사라져요.`,
      okText: '응, 지울래!', cancelText: '아니야',
      onOk: async () => {
        try {
          await DB.remove(en.id);
          closeViewer();
          await renderGallery();
          refreshHomeCount();
          toast('그림을 지웠어요.');
        } catch (e) { toast('지우지 못했어요. 다시 해 볼까요?'); }
      }
    });
  });

  /* ---------------------------------------------------------------- 시작 */
  buildBrushes(); buildSizes(); buildColors(); buildPapers(); buildStickers();
  buildSquiggleChips(); buildTemplateChips(); buildQuickTitles();
  selectBrush('crayon'); updateSizeUI(); updateColorUI(); setPaper('white');
  updateHistoryButtons();
  showScreen('home');
  refreshHomeCount();
  requestAnimationFrame(fitCanvasFrame);

  /* 테스트·검증용 최소 핸들 (콘솔에서 상태 확인) */
  window.DD = {
    S, DB, Voice, openFree, openSquiggle, openColoring, openTopic, ensureWheel, renderGallery, openTemplates,
    SQUIGGLES: SQ, drawStarterAt: (i) => { drawStarterShape(i); return S.sqIdx; }, getH: () => H,
    ensureCatalog, renderTemplateGrid, composeImage
  };
})();
