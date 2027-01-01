/* =========================================================================
   squiggles.js — 상상 이어 그리기 시작 모양 100개 (v1.1.0)
   선 25 · 점 25 · 도형 25 · 복합 25
   각 항목은 1200×900 가상 도화지 좌표로 그린다. (app.js가 현재 프레임 비율에
   맞춰 가운데 정렬·스케일해서 non-erasable starter 레이어에 그린다.)
   ========================================================================= */
(function () {
  'use strict';

  const INK = '#3F4FD8';

  function reset(ctx, lw) {
    ctx.setLineDash([]);
    ctx.strokeStyle = INK; ctx.fillStyle = INK;
    ctx.lineWidth = lw || 16; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  }
  /* 꺾은선 */
  function P(ctx, pts, close, lw) {
    reset(ctx, lw);
    ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    if (close) ctx.closePath();
    ctx.stroke();
  }
  /* 부드러운 곡선 (점 사이를 2차 베지어로) */
  function SM(ctx, pts, close, lw) {
    reset(ctx, lw);
    const n = pts.length;
    ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
    if (close) {
      for (let i = 1; i <= n; i++) {
        const p1 = pts[i % n], p2 = pts[(i + 1) % n];
        ctx.quadraticCurveTo(p1[0], p1[1], (p1[0] + p2[0]) / 2, (p1[1] + p2[1]) / 2);
      }
      ctx.closePath();
    } else {
      for (let i = 1; i < n - 1; i++) {
        const p1 = pts[i], p2 = pts[i + 1];
        ctx.quadraticCurveTo(p1[0], p1[1], (p1[0] + p2[0]) / 2, (p1[1] + p2[1]) / 2);
      }
      ctx.lineTo(pts[n - 1][0], pts[n - 1][1]);
    }
    ctx.stroke();
  }
  function C(ctx, cx, cy, r, lw) { reset(ctx, lw); ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke(); }
  function E(ctx, cx, cy, rx, ry, rot, lw) { reset(ctx, lw); ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, rot || 0, 0, Math.PI * 2); ctx.stroke(); }
  function D(ctx, x, y, r) {
    ctx.setLineDash([]); ctx.fillStyle = INK;
    ctx.beginPath(); ctx.arc(x, y, r || 13, 0, Math.PI * 2); ctx.fill();
  }
  function DASH(ctx, dash, lw, color) {
    ctx.setLineDash(dash); ctx.lineWidth = lw || 6; ctx.strokeStyle = color || '#8C97E8';
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  }
  function starPts(cx, cy, R, r, n, rot) {
    const pts = []; const a0 = rot === undefined ? -Math.PI / 2 : rot;
    for (let i = 0; i < n * 2; i++) {
      const a = a0 + i * Math.PI / n; const rr = i % 2 === 0 ? R : r;
      pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]);
    }
    return pts;
  }
  function heartCmd(ctx, cx, cy, s) {
    ctx.beginPath();
    ctx.moveTo(cx, cy + s * 0.9);
    ctx.bezierCurveTo(cx - s * 1.35, cy - s * 0.05, cx - s * 0.62, cy - s * 1.05, cx, cy - s * 0.32);
    ctx.bezierCurveTo(cx + s * 0.62, cy - s * 1.05, cx + s * 1.35, cy - s * 0.05, cx, cy + s * 0.9);
    ctx.closePath();
  }
  function spiralPts(cx, cy, r0, r1, turns, steps, rot) {
    const pts = []; const st = steps || 180; const a0 = rot || 0;
    for (let i = 0; i <= st; i++) {
      const t = i / st; const a = a0 + t * turns * Math.PI * 2; const r = r0 + (r1 - r0) * t;
      pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
    }
    return pts;
  }
  function cloudPath(ctx, cx, cy, s) {
    ctx.beginPath();
    ctx.moveTo(cx - 200 * s, cy + 70 * s);
    ctx.bezierCurveTo(cx - 300 * s, cy + 70 * s, cx - 300 * s, cy - 50 * s, cx - 205 * s, cy - 55 * s);
    ctx.bezierCurveTo(cx - 210 * s, cy - 165 * s, cx - 80 * s, cy - 190 * s, cx - 45 * s, cy - 120 * s);
    ctx.bezierCurveTo(cx + 10 * s, cy - 230 * s, cx + 165 * s, cy - 190 * s, cx + 150 * s, cy - 95 * s);
    ctx.bezierCurveTo(cx + 270 * s, cy - 110 * s, cx + 300 * s, cy + 20 * s, cx + 210 * s, cy + 45 * s);
    ctx.bezierCurveTo(cx + 230 * s, cy + 90 * s, cx + 110 * s, cy + 80 * s, cx + 80 * s, cy + 70 * s);
    ctx.closePath();
  }
  /* 반짝 별 순서대로 점 찍기 */
  function dots(ctx, list) { for (const p of list) D(ctx, p[0], p[1], p[2] || 13); }
  function ringDots(cx, cy, rx, ry, n, r0, rot) {
    const out = []; const a0 = rot || 0;
    for (let i = 0; i < n; i++) { const a = a0 + i * Math.PI * 2 / n; out.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry, r0 || 13]); }
    return out;
  }

  const SQ = [];
  const add = (id, cat, hint, draw) => SQ.push({ id, cat, hint, draw });

  /* =====================================================================
     선 (Lines) — 25
     ===================================================================== */
  add('line-wave', '선', '이 물결을 이어서 뭘 만들까?', (ctx) => {
    SM(ctx, [[110, 600], [230, 450], [350, 590], [470, 430], [590, 580], [710, 420], [830, 580], [950, 440], [1090, 570]]);
  });
  add('line-waves3', '선', '물결 세 가닥! 무엇이 될까?', (ctx) => {
    for (let k = 0; k < 3; k++) {
      const y = 330 + k * 120; const pts = [];
      for (let i = 0; i <= 8; i++) pts.push([130 + i * 120, y + (i % 2 ? -45 : 45)]);
      SM(ctx, pts, false, 14);
    }
  });
  add('line-zigzag', '선', '지그재그! 이어서 뭘 그릴까?', (ctx) => {
    P(ctx, [[120, 610], [300, 280], [470, 570], [650, 270], [820, 560], [990, 310], [1090, 470]]);
  });
  add('line-teeth', '선', '톱니 모양! 무엇을 만들까?', (ctx) => {
    const pts = []; for (let i = 0; i <= 20; i++) pts.push([120 + i * 48, i % 2 ? 400 : 500]);
    P(ctx, pts, false, 14);
  });
  add('line-stairs-up', '선', '층층 계단! 어디로 올라갈까?', (ctx) => {
    const pts = [[150, 720]]; let x = 150, y = 720;
    for (let i = 0; i < 8; i++) { x += 95; pts.push([x, y]); y -= 72; pts.push([x, y]); }
    P(ctx, pts, false, 16);
  });
  add('line-stairs-down', '선', '내려가는 계단! 이어서 그려 볼까?', (ctx) => {
    const pts = [[140, 230]]; let x = 140, y = 230;
    for (let i = 0; i < 9; i++) { x += 88; pts.push([x, y]); y += 58; pts.push([x, y]); }
    P(ctx, pts, false, 16);
  });
  add('line-spiral', '선', '소용돌이! 무엇이 숨어 있을까?', (ctx) => {
    P(ctx, spiralPts(600, 450, 12, 235, 3.1, 260, -1.2), false, 16);
  });
  add('line-square-spiral', '선', '네모 소용돌이! 이어서 그려 볼까?', (ctx) => {
    reset(ctx, 16); ctx.beginPath();
    let x = 600, y = 450; const dirs = [[1, 0], [0, 1], [-1, 0], [0, -1]];
    ctx.moveTo(x, y); let len = 30;
    for (let i = 0; i < 16; i++) { const d = dirs[i % 4]; x += d[0] * len; y += d[1] * len; ctx.lineTo(x, y); if (i % 2 === 1) len += 30; }
    ctx.stroke();
  });
  add('line-coil', '선', '용수철 고리! 이어서 뭘 만들까?', (ctx) => {
    reset(ctx, 15); ctx.beginPath(); ctx.moveTo(110, 520);
    const n = 6, step = 165;
    for (let i = 0; i < n; i++) {
      const xs = 110 + i * step;
      ctx.bezierCurveTo(xs + 20, 360, xs + step - 10, 360, xs + step * 0.62, 510);
      ctx.bezierCurveTo(xs + step * 0.36, 590, xs + step * 0.94, 596, xs + step, 530);
    }
    ctx.stroke();
  });
  add('line-loops', '선', '동그란 고리 세 개! 이어서 그려 볼까?', (ctx) => {
    reset(ctx, 16); ctx.beginPath(); ctx.moveTo(120, 560);
    ctx.bezierCurveTo(220, 280, 420, 280, 400, 520);
    ctx.bezierCurveTo(390, 660, 230, 610, 360, 470);
    ctx.bezierCurveTo(480, 330, 620, 300, 610, 520);
    ctx.bezierCurveTo(600, 660, 440, 620, 590, 480);
    ctx.bezierCurveTo(700, 370, 850, 320, 850, 520);
    ctx.bezierCurveTo(850, 660, 690, 620, 840, 480);
    ctx.bezierCurveTo(920, 415, 1010, 440, 1080, 520);
    ctx.stroke();
  });
  add('line-lightning', '선', '번개가 번쩍! 이어서 뭘 그릴까?', (ctx) => {
    P(ctx, [[610, 120], [430, 440], [590, 450], [440, 790], [800, 360], [620, 355], [760, 120]], true, 16);
  });
  add('line-mountains', '선', '산봉우리! 누가 살고 있을까?', (ctx) => {
    P(ctx, [[100, 660], [300, 400], [430, 570], [610, 260], [790, 570], [910, 410], [1100, 660]], false, 16);
  });
  add('line-rainbow', '선', '무지개 다리! 누가 지나갈까?', (ctx) => {
    reset(ctx, 18); ctx.beginPath(); ctx.moveTo(180, 700); ctx.quadraticCurveTo(600, 60, 1020, 700); ctx.stroke();
  });
  add('line-double-rainbow', '선', '쌍무지개! 이어서 그려 볼까?', (ctx) => {
    reset(ctx, 16);
    for (const k of [0, 1]) {
      ctx.beginPath(); ctx.moveTo(160 + k * 90, 720 - k * 25);
      ctx.quadraticCurveTo(600, 40 + k * 90, 1040 - k * 90, 720 - k * 25); ctx.stroke();
    }
  });
  add('line-road', '선', '구불구불 길! 어디로 갈까?', (ctx) => {
    SM(ctx, [[140, 700], [300, 520], [450, 640], [600, 460], [750, 620], [900, 440], [1060, 560]], false, 15);
    SM(ctx, [[180, 760], [340, 580], [490, 700], [640, 520], [790, 680], [940, 500], [1080, 610]], false, 15);
  });
  add('line-scurve', '선', 'S 모양 길! 무엇이 될까?', (ctx) => {
    reset(ctx, 18); ctx.beginPath(); ctx.moveTo(350, 180);
    ctx.bezierCurveTo(820, 160, 820, 430, 600, 450);
    ctx.bezierCurveTo(380, 470, 380, 740, 850, 720);
    ctx.stroke();
  });
  add('line-figure8', '선', '여덟 글자 모양! 이어서 그릴까?', (ctx) => {
    reset(ctx, 16); ctx.beginPath();
    for (let i = 0; i <= 160; i++) {
      const t = i / 160 * Math.PI * 2; const s = Math.sin(t), c = Math.cos(t);
      const x = 600 + 420 * c / (1 + s * s); const y = 450 + 330 * s * c / (1 + s * s);
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.closePath(); ctx.stroke();
  });
  add('line-ribbon', '선', '달랑달랑 리본! 무엇이 될까?', (ctx) => {
    const top = [[120, 360], [300, 300], [470, 400], [640, 310], [810, 410], [980, 320], [1100, 380]];
    const bot = [[120, 520], [300, 460], [470, 560], [640, 470], [810, 570], [980, 480], [1100, 540]];
    SM(ctx, top, false, 15); SM(ctx, bot, false, 15);
    P(ctx, [[120, 360], [120, 520]], false, 15); P(ctx, [[1100, 380], [1100, 540]], false, 15);
  });
  add('line-coaster', '선', '롤러코스터 길! 이어서 그려 볼까?', (ctx) => {
    reset(ctx, 16); ctx.beginPath(); ctx.moveTo(110, 640);
    ctx.bezierCurveTo(290, 640, 300, 280, 430, 340);
    ctx.bezierCurveTo(540, 390, 520, 640, 640, 600);
    ctx.bezierCurveTo(760, 560, 700, 250, 820, 320);
    ctx.bezierCurveTo(900, 370, 930, 570, 1090, 600);
    ctx.stroke();
  });
  add('line-curls-both', '선', '양쪽 소용돌이! 이어서 그려 볼까?', (ctx) => {
    reset(ctx, 16); ctx.beginPath(); ctx.moveTo(600, 450);
    ctx.bezierCurveTo(430, 390, 330, 520, 250, 470);
    ctx.bezierCurveTo(150, 405, 210, 300, 290, 330);
    ctx.bezierCurveTo(350, 355, 320, 430, 260, 415);
    ctx.moveTo(600, 450);
    ctx.bezierCurveTo(770, 510, 870, 380, 950, 430);
    ctx.bezierCurveTo(1050, 495, 990, 600, 910, 570);
    ctx.bezierCurveTo(850, 545, 880, 470, 940, 485);
    ctx.stroke();
  });
  add('line-sea-crests', '선', '파도 세 개! 바다가 될까?', (ctx) => {
    reset(ctx, 16); ctx.beginPath(); ctx.moveTo(100, 640);
    const w = 1000 / 3;
    for (let i = 0; i < 3; i++) {
      const x0 = 100 + i * w;
      ctx.bezierCurveTo(x0 + w * 0.15, 380, x0 + w * 0.55, 350, x0 + w * 0.62, 560);
      ctx.bezierCurveTo(x0 + w * 0.66, 650, x0 + w * 0.92, 650, x0 + w, 600);
    }
    ctx.stroke();
  });
  add('line-bumps', '선', '구름 언덕! 무엇이 될까?', (ctx) => {
    reset(ctx, 16); ctx.beginPath(); ctx.moveTo(110, 580);
    let x = 110; const n = 6, w = 163.3;
    for (let i = 0; i < n; i++) {
      const x1 = x + w; const h = 150 + (i % 2 ? 40 : 0);
      ctx.bezierCurveTo(x + 10, 580 - h, x1 - 10, 580 - h, x1, 580);
      x = x1;
    }
    ctx.stroke();
  });
  add('line-battlement', '선', '성벽처럼 생겼어! 무엇이 될까?', (ctx) => {
    const pts = [[110, 560]]; let x = 110;
    while (x < 1060) { pts.push([x, 470 - 40]); pts.push([x + 60, 470 - 40]); pts.push([x + 60, 560]); pts.push([x + 120, 560]); x += 120; }
    P(ctx, pts, false, 16);
  });
  add('line-squiggle', '선', '찰랑찰랑 물결! 이어서 그려 볼까?', (ctx) => {
    const pts = []; for (let i = 0; i <= 24; i++) pts.push([110 + i * 41, 450 + (i % 2 ? -100 : 100)]);
    SM(ctx, pts, false, 15);
  });
  add('line-rope', '선', '꼬인 밧줄! 어디에 쓸까?', (ctx) => {
    const a = [], b = [];
    for (let i = 0; i <= 12; i++) { const x = 110 + i * 82; const y = 450 + (i % 2 ? -55 : 55); a.push([x, y]); }
    for (let i = 0; i <= 12; i++) { const x = 110 + i * 82; const y = 450 + (i % 2 ? 55 : -55); b.push([x, y]); }
    SM(ctx, a, false, 15); SM(ctx, b, false, 15);
  });

  /* =====================================================================
     점 (Dots) — 25
     ===================================================================== */
  add('dot-constellation', '점', '별자리 점들! 이어서 뭘 만들까?', (ctx) => {
    dots(ctx, [[250, 260, 15], [430, 380, 12], [330, 540, 13], [520, 560, 11], [620, 360, 14], [780, 250, 12], [860, 470, 13], [720, 620, 12], [960, 640, 14], [560, 740, 11]]);
  });
  add('dot-dipper', '점', '국자 별자리! 점을 이어 볼까?', (ctx) => {
    dots(ctx, [[170, 330, 14], [290, 280, 12], [410, 320, 13], [520, 390, 12], [640, 360, 13], [700, 470, 14], [600, 560, 13], [490, 490, 12]]);
  });
  add('dot-ring', '점', '점 동그라미! 이 점들을 이어서 뭘 만들까?', (ctx) => {
    dots(ctx, ringDots(600, 450, 280, 280, 12));
  });
  add('dot-triangle', '점', '점 삼각형! 이어서 뭘 만들까?', (ctx) => {
    const list = []; let rows = 5;
    for (let r = 0; r < rows; r++) {
      const y = 220 + r * 105; const n = r + 1;
      for (let k = 0; k < n; k++) list.push([600 + (k - (n - 1) / 2) * 130, y, 13]);
    }
    dots(ctx, list);
  });
  add('dot-heart', '점', '하트 점들! 이어서 뭘 만들까?', (ctx) => {
    const cx = 600, cy = 430, k = 250;
    const segs = [
      [[cx, cy + k * 0.9], [cx - k * 1.35, cy - k * 0.05], [cx - k * 0.62, cy - k * 1.05], [cx, cy - k * 0.32]],
      [[cx, cy - k * 0.32], [cx + k * 0.62, cy - k * 1.05], [cx + k * 1.35, cy - k * 0.05], [cx, cy + k * 0.9]]
    ];
    const pts = [];
    for (const [p0, p1, p2, p3] of segs) {
      for (let i = 0; i < 9; i++) {
        const t = i / 9, u = 1 - t;
        pts.push([u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0],
                  u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1], 13]);
      }
    }
    pts.push([cx, cy + k * 0.9, 13]);
    dots(ctx, pts);
  });
  add('dot-diamond', '점', '마름모 점들! 이어서 뭘 만들까?', (ctx) => {
    const pts = [[600, 170], [800, 310], [1000, 450], [800, 310], [600, 450], [400, 310], [600, 170]];
    dots(ctx, [[600, 170], [400, 310], [600, 450], [800, 310], [200, 450], [400, 590], [600, 730], [800, 590], [1000, 450], [800, 590]].map((p) => [p[0], p[1], 13]));
  });
  add('dot-square', '점', '네모 점들! 이어서 뭘 만들까?', (ctx) => {
    const list = [];
    for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) list.push([330 + c * 180, 220 + r * 155, 13]);
    dots(ctx, list);
  });
  add('dot-star', '점', '별 점들! 이어서 뭘 만들까?', (ctx) => {
    dots(ctx, starPts(600, 450, 290, 125, 5).map((p) => [p[0], p[1], 13]));
  });
  add('dot-spiral', '점', '소용돌이 점들! 이어서 뭘 만들까?', (ctx) => {
    const list = spiralPts(600, 450, 25, 265, 2.4, 26, -1.1).map((p) => [p[0], p[1], 12]);
    dots(ctx, list);
  });
  add('dot-wave', '점', '물결 점들! 이어서 뭘 만들까?', (ctx) => {
    const list = []; for (let i = 0; i < 14; i++) list.push([120 + i * 74, 450 + Math.sin(i * 0.95) * 140, 13]);
    dots(ctx, list);
  });
  add('dot-stairs', '점', '계단 점들! 이어서 뭘 만들까?', (ctx) => {
    const list = []; let x = 180, y = 700;
    for (let i = 0; i < 5; i++) { list.push([x, y, 13]); x += 110; list.push([x, y, 13]); y -= 100; list.push([x, y, 13]); }
    list.push([x, y, 13]);
    dots(ctx, list);
  });
  add('dot-scatter', '점', '흩어진 점들! 무엇을 상상할까?', (ctx) => {
    dots(ctx, [[200, 230, 14], [350, 400, 10], [420, 250, 12], [540, 560, 16], [650, 330, 10], [780, 220, 13], [860, 420, 15], [960, 300, 11], [1010, 560, 14], [760, 600, 11], [610, 720, 14], [300, 620, 15], [420, 770, 10], [890, 740, 12]]);
  });
  add('dot-smiley', '점', '웃는 점 얼굴! 이어서 그릴까?', (ctx) => {
    D(ctx, 470, 380, 24); D(ctx, 730, 380, 24);
    const smile = []; for (let i = 0; i <= 8; i++) { const a = Math.PI * (0.12 + 0.76 * i / 8); smile.push([600 + Math.cos(a) * 190, 470 + Math.sin(a) * 170, 13]); }
    dots(ctx, smile);
  });
  add('dot-stepping', '점', '징검다리 점! 어디로 건너갈까?', (ctx) => {
    dots(ctx, [[170, 700, 26], [340, 610, 18], [490, 650, 24], [640, 550, 16], [790, 590, 22], [930, 470, 15], [1040, 400, 20]]);
  });
  add('dot-cloud', '점', '구름 점들! 비가 올까?', (ctx) => {
    const cx = 600, cy = 470, k = 0.95;
    const segs = [
      [[cx - 200 * k, cy + 70 * k], [cx - 300 * k, cy + 70 * k], [cx - 300 * k, cy - 50 * k], [cx - 205 * k, cy - 55 * k]],
      [[cx - 205 * k, cy - 55 * k], [cx - 210 * k, cy - 165 * k], [cx - 80 * k, cy - 190 * k], [cx - 45 * k, cy - 120 * k]],
      [[cx - 45 * k, cy - 120 * k], [cx + 10 * k, cy - 230 * k], [cx + 165 * k, cy - 190 * k], [cx + 150 * k, cy - 95 * k]],
      [[cx + 150 * k, cy - 95 * k], [cx + 270 * k, cy - 110 * k], [cx + 300 * k, cy + 20 * k], [cx + 210 * k, cy + 45 * k]],
      [[cx + 210 * k, cy + 45 * k], [cx + 230 * k, cy + 90 * k], [cx + 110 * k, cy + 80 * k], [cx + 80 * k, cy + 70 * k]],
      [[cx + 80 * k, cy + 70 * k], [cx - 20 * k, cy + 95 * k], [cx - 150 * k, cy + 95 * k], [cx - 200 * k, cy + 70 * k]]
    ];
    const pts = [];
    for (const [p0, p1, p2, p3] of segs) {
      for (let i = 0; i < 3; i++) {
        const t = i / 3, u = 1 - t;
        pts.push([u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0],
                  u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1], 13]);
      }
    }
    dots(ctx, pts);
  });
  add('dot-rain', '점', '점 빗방울! 우산을 그릴까?', (ctx) => {
    const list = [];
    for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) list.push([250 + c * 140 + (r % 2) * 60, 240 + r * 135, 12]);
    dots(ctx, list);
  });
  add('dot-snowman', '점', '눈사람 점! 이어서 그려 볼까?', (ctx) => {
    dots(ctx, ringDots(600, 255, 95, 95, 8, 12));
    dots(ctx, ringDots(600, 560, 150, 150, 13, 13));
    dots(ctx, [[560, 235, 12], [640, 235, 12], [600, 295, 12]]);
  });
  add('dot-sun', '점', '해님 점들! 이어서 그릴까?', (ctx) => {
    dots(ctx, ringDots(600, 450, 150, 150, 10));
    const rays = [];
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; rays.push([600 + Math.cos(a) * 245, 450 + Math.sin(a) * 245, 15]); }
    dots(ctx, rays);
  });
  add('dot-flower', '점', '꽃 점들! 이어서 그려 볼까?', (ctx) => {
    D(ctx, 600, 450, 18);
    dots(ctx, ringDots(600, 450, 110, 110, 6, 12));
    dots(ctx, ringDots(600, 450, 215, 215, 12, 13));
  });
  add('dot-rings', '점', '점 고리 두 개! 무엇이 될까?', (ctx) => {
    dots(ctx, ringDots(600, 450, 110, 110, 8, 11));
    dots(ctx, ringDots(600, 450, 260, 260, 18, 13));
  });
  add('dot-diagonal', '점', '점 대각선! 어디로 갈까?', (ctx) => {
    const list = []; for (let i = 0; i < 10; i++) list.push([160 + i * 96, 720 - i * 62, 13 + (i % 3) * 2]);
    dots(ctx, list);
  });
  add('dot-arch', '점', '무지개 점! 이어서 그릴까?', (ctx) => {
    const list = []; for (let i = 0; i <= 10; i++) { const a = Math.PI * (1 + i / 10); list.push([600 + Math.cos(a) * 380, 690 + Math.sin(a) * 380, 14]); }
    dots(ctx, list);
  });
  add('dot-sparkle', '점', '반짝반짝 점들! 무슨 마법일까?', (ctx) => {
    dots(ctx, [[300, 250, 22], [330, 300, 9], [270, 310, 10], [880, 240, 18], [920, 300, 8], [840, 320, 9], [520, 480, 26], [560, 560, 9], [480, 550, 10], [760, 600, 20], [800, 660, 9], [720, 670, 10]]);
  });
  add('dot-lattice', '점', '점 미로! 길을 이어 볼까?', (ctx) => {
    const list = []; for (let r = 0; r < 5; r++) for (let c = 0; c < 5; c++) list.push([240 + c * 180, 190 + r * 130, 12]);
    dots(ctx, list);
  });
  add('dot-butterfly', '점', '나비 점! 이어서 그려 볼까?', (ctx) => {
    dots(ctx, ringDots(370, 320, 175, 125, 12, 12));
    dots(ctx, ringDots(830, 320, 175, 125, 12, 12));
    dots(ctx, ringDots(420, 620, 115, 100, 8, 12));
    dots(ctx, ringDots(780, 620, 115, 100, 8, 12));
    dots(ctx, [[600, 330, 14], [600, 420, 14], [600, 510, 14], [600, 600, 14]]);
  });

  /* =====================================================================
     도형 (Shapes) — 25
     ===================================================================== */
  add('shape-semicircle', '도형', '반원! 무엇을 만들 수 있을까?', (ctx) => {
    reset(ctx, 16); ctx.beginPath(); ctx.arc(600, 600, 330, Math.PI, 0); ctx.closePath(); ctx.stroke();
  });
  add('shape-crescent', '도형', '초승달! 이어서 뭘 그릴까?', (ctx) => {
    reset(ctx, 16); ctx.beginPath();
    ctx.arc(620, 450, 305, -1.28, 1.28, true);
    ctx.bezierCurveTo(520, 580, 520, 320, 720, 150);
    ctx.closePath(); ctx.stroke();
  });
  add('shape-rhombus', '도형', '마름모! 이어서 그려 볼까?', (ctx) => {
    P(ctx, [[600, 150], [920, 450], [600, 750], [280, 450]], true, 16);
  });
  add('shape-pentagon', '도형', '오각형! 무엇이 될까?', (ctx) => {
    P(ctx, starPts(600, 470, 300, 300, 5), true, 16);
  });
  add('shape-hexagon', '도형', '육각형! 벌집 같아!', (ctx) => {
    P(ctx, starPts(600, 450, 300, 300, 6), true, 16);
  });
  add('shape-trapezoid', '도형', '사다리꼴! 이어서 그릴까?', (ctx) => {
    P(ctx, [[370, 240], [830, 240], [1010, 660], [190, 660]], true, 16);
  });
  add('shape-donut', '도형', '도넛 모양! 무엇이 될까?', (ctx) => {
    C(ctx, 600, 450, 290, 16); C(ctx, 600, 450, 115, 16);
  });
  add('shape-wedge', '도형', '부채꼴! 피자 조각 같아!', (ctx) => {
    reset(ctx, 16); ctx.beginPath(); ctx.moveTo(600, 490); ctx.arc(600, 490, 360, Math.PI * 1.08, Math.PI * 1.92, false); ctx.closePath(); ctx.stroke();
  });
  add('shape-star', '도형', '별! 이어서 반짝이게 그릴까?', (ctx) => {
    P(ctx, starPts(600, 460, 330, 145, 5), true, 16);
  });
  add('shape-teardrop', '도형', '물방울! 이어서 그릴까?', (ctx) => {
    reset(ctx, 16); ctx.beginPath(); ctx.moveTo(600, 140);
    ctx.bezierCurveTo(700, 320, 820, 400, 820, 530);
    ctx.arc(600, 530, 220, 0, Math.PI, false);
    ctx.bezierCurveTo(380, 400, 500, 320, 600, 140);
    ctx.stroke();
  });
  add('shape-ovals', '도형', '동그란 타원 두 개! 무엇이 될까?', (ctx) => {
    E(ctx, 430, 450, 190, 250, -0.15, 16); E(ctx, 770, 450, 190, 250, 0.15, 16);
  });
  add('shape-L', '도형', 'ㄱ자 모양! 이어서 뭘 만들까?', (ctx) => {
    P(ctx, [[300, 170], [510, 170], [510, 560], [900, 560], [900, 740], [300, 740]], true, 16);
  });
  add('shape-plus', '도형', '더하기 모양! 이어서 뭘 그릴까?', (ctx) => {
    P(ctx, [[510, 150], [690, 150], [690, 360], [900, 360], [900, 540], [690, 540], [690, 750], [510, 750], [510, 540], [300, 540], [300, 360], [510, 360]], true, 16);
  });
  add('shape-arrow', '도형', '화살표! 어디로 갈까?', (ctx) => {
    P(ctx, [[160, 380], [660, 380], [660, 250], [1040, 450], [660, 650], [660, 520], [160, 520]], true, 16);
  });
  add('shape-heart', '도형', '하트! 이어서 꾸며 볼까?', (ctx) => {
    reset(ctx, 18); heartCmd(ctx, 600, 430, 290); ctx.stroke();
  });
  add('shape-cloud', '도형', '구름! 무엇을 태우고 갈까?', (ctx) => {
    reset(ctx, 16); cloudPath(ctx, 600, 450, 1.05); ctx.stroke();
  });
  add('shape-rounded-square', '도형', '동그란 네모! 이어서 그릴까?', (ctx) => {
    reset(ctx, 16); ctx.beginPath(); const x = 330, y = 220, w = 540, h = 460, r = 90;
    ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); ctx.stroke();
  });
  add('shape-two-moons', '도형', '초승달 두 개! 이어서 그려 볼까?', (ctx) => {
    reset(ctx, 15);
    ctx.beginPath(); ctx.arc(400, 450, 220, Math.PI * 0.3, Math.PI * 1.7, false); ctx.arc(470, 450, 195, Math.PI * 1.55, Math.PI * 0.45, true); ctx.closePath(); ctx.stroke();
    ctx.beginPath(); ctx.arc(800, 450, 220, Math.PI * 1.7, Math.PI * 0.3, false); ctx.arc(730, 450, 195, Math.PI * 0.45, Math.PI * 1.55, true); ctx.closePath(); ctx.stroke();
  });
  add('shape-three-triangles', '도형', '세모 세 개! 무엇이 될까?', (ctx) => {
    P(ctx, [[220, 640], [420, 640], [320, 380]], true, 15);
    P(ctx, [[520, 640], [740, 640], [630, 340]], true, 15);
    P(ctx, [[820, 640], [1010, 640], [915, 420]], true, 15);
  });
  add('shape-three-circles', '도형', '동그라미 세 개! 무엇이 될까?', (ctx) => {
    C(ctx, 420, 450, 190, 15); C(ctx, 600, 450, 190, 15); C(ctx, 780, 450, 190, 15);
  });
  add('shape-octagon', '도형', '팔각형! 정거장 표시 같아!', (ctx) => {
    P(ctx, starPts(600, 450, 300, 300, 8), true, 16);
  });
  add('shape-egg', '도형', '달걀 모양! 병아리를 그릴까?', (ctx) => {
    reset(ctx, 16); ctx.beginPath(); ctx.moveTo(600, 160);
    ctx.bezierCurveTo(780, 160, 800, 420, 780, 540);
    ctx.bezierCurveTo(760, 690, 680, 750, 600, 750);
    ctx.bezierCurveTo(520, 750, 440, 690, 420, 540);
    ctx.bezierCurveTo(400, 420, 420, 160, 600, 160);
    ctx.stroke();
  });
  add('shape-leaf', '도형', '나뭇잎! 이어서 그릴까?', (ctx) => {
    reset(ctx, 16); ctx.beginPath(); ctx.moveTo(240, 660);
    ctx.quadraticCurveTo(260, 230, 960, 230);
    ctx.quadraticCurveTo(920, 660, 240, 660); ctx.closePath(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(300, 620); ctx.quadraticCurveTo(560, 470, 850, 290); ctx.stroke();
  });
  add('shape-bell', '도형', '종 모양! 이어서 그릴까?', (ctx) => {
    reset(ctx, 16); ctx.beginPath(); ctx.moveTo(470, 640);
    ctx.bezierCurveTo(500, 520, 360, 480, 360, 360);
    ctx.bezierCurveTo(360, 240, 470, 190, 600, 190);
    ctx.bezierCurveTo(730, 190, 840, 240, 840, 360);
    ctx.bezierCurveTo(840, 480, 700, 520, 730, 640);
    ctx.closePath(); ctx.stroke();
    C(ctx, 600, 140, 34, 14); C(ctx, 600, 700, 38, 14);
  });
  add('shape-fish-body', '도형', '물고기 몸통! 이어서 꾸밀까?', (ctx) => {
    C(ctx, 540, 450, 230, 16);
    P(ctx, [[760, 450], [980, 300], [980, 600]], true, 16);
  });

  /* =====================================================================
     복합 (Mixed) — 25
     ===================================================================== */
  function centerGuide(ctx) {
    DASH(ctx, [26, 30], 6);
    ctx.beginPath(); ctx.moveTo(600, 90); ctx.lineTo(600, 810); ctx.stroke();
    ctx.setLineDash([]);
  }
  add('mix-half-butterfly', '복합', '나비 반쪽! 오른쪽도 똑같이 그려 볼까?', (ctx) => {
    centerGuide(ctx);
    reset(ctx, 15);
    // 위 날개
    ctx.beginPath(); ctx.moveTo(600, 380);
    ctx.bezierCurveTo(480, 250, 290, 230, 250, 330);
    ctx.bezierCurveTo(230, 430, 430, 470, 600, 455); ctx.stroke();
    // 아래 날개
    ctx.beginPath(); ctx.moveTo(600, 475);
    ctx.bezierCurveTo(450, 480, 320, 540, 340, 640);
    ctx.bezierCurveTo(370, 720, 520, 680, 600, 590); ctx.stroke();
    // 몸통 반쪽 + 머리 반쪽
    ctx.beginPath(); ctx.moveTo(600, 330); ctx.bezierCurveTo(545, 360, 545, 580, 600, 610); ctx.stroke();
    ctx.beginPath(); ctx.arc(600, 300, 30, Math.PI / 2, Math.PI * 1.5, false); ctx.stroke();
    // 더듬이
    reset(ctx, 14); ctx.beginPath(); ctx.moveTo(595, 274); ctx.quadraticCurveTo(560, 215, 490, 205); ctx.stroke();
    C(ctx, 490, 205, 15, 12);
    // 날개 무늬
    C(ctx, 420, 350, 32, 13); C(ctx, 425, 570, 24, 13);
  });
  add('mix-half-house', '복합', '집 반쪽! 오른쪽도 그려 볼까?', (ctx) => {
    centerGuide(ctx);
    P(ctx, [[600, 180], [260, 420], [260, 730], [600, 730]], false, 16);
    P(ctx, [[600, 180], [260, 420]], false, 16);
    P(ctx, [[420, 730], [420, 560], [530, 560], [530, 730]], false, 15);
    reset(ctx, 15); ctx.beginPath(); ctx.moveTo(360, 470); ctx.lineTo(450, 470); ctx.lineTo(450, 520); ctx.lineTo(360, 520); ctx.closePath(); ctx.stroke();
  });
  add('mix-half-fish', '복합', '물고기 반쪽! 나머지도 그려 볼까?', (ctx) => {
    centerGuide(ctx);
    reset(ctx, 16); ctx.beginPath(); ctx.moveTo(600, 270);
    ctx.bezierCurveTo(480, 270, 330, 360, 300, 450);
    ctx.bezierCurveTo(330, 540, 480, 630, 600, 630); ctx.stroke();
    P(ctx, [[300, 450], [160, 340], [180, 450], [160, 560]], true, 15);
    P(ctx, [[520, 270], [520, 380]], false, 14);
    D(ctx, 420, 420, 16);
  });
  add('mix-half-rocket', '복합', '로켓 반쪽! 오른쪽을 그려 볼까?', (ctx) => {
    centerGuide(ctx);
    reset(ctx, 16); ctx.beginPath(); ctx.moveTo(600, 110);
    ctx.bezierCurveTo(520, 210, 480, 400, 480, 600); ctx.lineTo(600, 600); ctx.stroke();
    P(ctx, [[480, 600], [480, 690], [600, 690]], false, 15);
    P(ctx, [[480, 520], [360, 650], [480, 640]], false, 15);
    C(ctx, 540, 370, 44, 14);
  });
  add('mix-half-face', '복합', '얼굴 반쪽! 웃는 얼굴로 그려 볼까?', (ctx) => {
    centerGuide(ctx);
    reset(ctx, 16); ctx.beginPath(); ctx.arc(600, 450, 280, Math.PI / 2, Math.PI * 1.5, false); ctx.stroke();
    reset(ctx, 14); ctx.beginPath(); ctx.moveTo(600, 560); ctx.quadraticCurveTo(500, 565, 440, 480); ctx.stroke();
    reset(ctx, 13); ctx.beginPath(); ctx.moveTo(430, 275); ctx.quadraticCurveTo(480, 235, 530, 255); ctx.stroke();
    C(ctx, 480, 395, 26, 12); D(ctx, 480, 395, 13);
  });
  add('mix-half-car', '복합', '자동차 반쪽! 나머지도 그려 볼까?', (ctx) => {
    centerGuide(ctx);
    P(ctx, [[600, 560], [240, 560], [240, 470], [360, 470], [450, 330], [600, 330]], false, 16);
    reset(ctx, 16); ctx.beginPath(); ctx.moveTo(600, 330); ctx.lineTo(600, 560); ctx.stroke();
    reset(ctx, 15); ctx.beginPath(); ctx.arc(380, 590, 62, 0, Math.PI * 2); ctx.stroke();
    P(ctx, [[500, 380], [560, 380], [600, 380]], false, 13);
  });
  add('mix-half-flower', '복합', '꽃 반쪽! 다른 반쪽도 그려 볼까?', (ctx) => {
    centerGuide(ctx);
    reset(ctx, 15);
    const cx = 600, cy = 330, degs = [150, 180, 210];
    for (const d of degs) {
      const a = d * Math.PI / 180;
      E(ctx, cx + Math.cos(a) * 172, cy + Math.sin(a) * 172, 95, 50, a, 15);
    }
    ctx.beginPath(); ctx.arc(cx, cy, 82, Math.PI / 2, Math.PI * 1.5, false); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx, cy + 82); ctx.quadraticCurveTo(cx - 14, 590, cx, 790); ctx.stroke();
    reset(ctx, 14); ctx.beginPath(); ctx.moveTo(598, 640);
    ctx.quadraticCurveTo(470, 590, 420, 660); ctx.quadraticCurveTo(520, 710, 598, 660); ctx.stroke();
  });
  add('mix-half-star', '복합', '별 반쪽! 반짝이는 별로 그려 볼까?', (ctx) => {
    centerGuide(ctx);
    const pts = starPts(600, 460, 320, 140, 5);
    const half = [pts[0], pts[1], pts[2], pts[3], [600, 460], pts[0]];
    P(ctx, half, false, 16);
  });
  add('mix-half-tree', '복합', '나무 반쪽! 나머지도 그려 볼까?', (ctx) => {
    centerGuide(ctx);
    reset(ctx, 16); ctx.beginPath(); ctx.moveTo(600, 170);
    ctx.bezierCurveTo(430, 170, 300, 250, 320, 370);
    ctx.bezierCurveTo(240, 420, 280, 560, 390, 570);
    ctx.bezierCurveTo(390, 640, 520, 650, 600, 640); ctx.stroke();
    P(ctx, [[600, 640], [600, 760], [540, 760], [540, 640]], false, 15);
  });
  add('mix-half-apple', '복합', '사과 반쪽! 나머지도 그려 볼까?', (ctx) => {
    centerGuide(ctx);
    reset(ctx, 16); ctx.beginPath(); ctx.moveTo(600, 250);
    ctx.bezierCurveTo(480, 170, 300, 250, 310, 430);
    ctx.bezierCurveTo(320, 600, 480, 700, 600, 720); ctx.stroke();
    reset(ctx, 15); ctx.beginPath(); ctx.moveTo(600, 250); ctx.quadraticCurveTo(600, 190, 588, 150); ctx.stroke();
    reset(ctx, 14); ctx.beginPath(); ctx.moveTo(588, 150);
    ctx.quadraticCurveTo(505, 105, 440, 170); ctx.quadraticCurveTo(520, 205, 588, 150); ctx.stroke();
  });
  add('mix-dotted-wave', '복합', '점선 물결! 따라 이어서 그려 볼까?', (ctx) => {
    DASH(ctx, [28, 34], 16, INK);
    ctx.beginPath(); ctx.moveTo(120, 600);
    ctx.bezierCurveTo(300, 320, 450, 700, 600, 450);
    ctx.bezierCurveTo(750, 200, 900, 600, 1080, 380);
    ctx.stroke(); ctx.setLineDash([]);
  });
  add('mix-circle-squiggle', '복합', '동그라미에서 나온 구불선! 무엇이 될까?', (ctx) => {
    C(ctx, 360, 450, 160, 16);
    SM(ctx, [[520, 450], [620, 340], [710, 500], [800, 350], [890, 510], [990, 380], [1060, 460]], false, 16);
  });
  add('mix-triangle-dots', '복합', '세모 위에 점 세 개! 무엇이 될까?', (ctx) => {
    P(ctx, [[340, 690], [860, 690], [600, 330]], true, 16);
    D(ctx, 470, 240, 18); D(ctx, 600, 210, 18); D(ctx, 730, 240, 18);
    P(ctx, [[470, 270], [470, 330]], false, 12); P(ctx, [[600, 240], [600, 300]], false, 12); P(ctx, [[730, 270], [730, 330]], false, 12);
  });
  add('mix-glasses', '복합', '동그라미 두 개와 선! 무엇이 될까?', (ctx) => {
    C(ctx, 420, 450, 170, 16); C(ctx, 780, 450, 170, 16);
    SM(ctx, [[590, 430], [600, 410], [610, 430]], false, 14);
    P(ctx, [[250, 420], [130, 360]], false, 14); P(ctx, [[950, 420], [1070, 360]], false, 14);
  });
  add('mix-cloud-rain', '복합', '구름과 빗방울! 우산을 그릴까?', (ctx) => {
    reset(ctx, 16); cloudPath(ctx, 600, 320, 0.85); ctx.stroke();
    D(ctx, 420, 560, 13); D(ctx, 530, 620, 13); D(ctx, 640, 560, 13); D(ctx, 750, 620, 13); D(ctx, 590, 700, 13); D(ctx, 700, 720, 13);
  });
  add('mix-pot-stem', '복합', '화분과 꽃줄기! 꽃을 피워 볼까?', (ctx) => {
    P(ctx, [[420, 590], [780, 590], [730, 760], [470, 760]], true, 16);
    P(ctx, [[430, 560], [770, 560]], false, 16);
    reset(ctx, 15); ctx.beginPath(); ctx.moveTo(600, 560); ctx.quadraticCurveTo(590, 400, 600, 240); ctx.stroke();
    reset(ctx, 14);
    ctx.beginPath(); ctx.moveTo(598, 480); ctx.quadraticCurveTo(480, 430, 440, 490); ctx.quadraticCurveTo(520, 540, 598, 510); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(600, 420); ctx.quadraticCurveTo(720, 370, 760, 430); ctx.quadraticCurveTo(680, 480, 600, 450); ctx.stroke();
    D(ctx, 600, 210, 26); const petals = ringDots(600, 210, 75, 75, 6, 24); dots(ctx, petals);
  });
  add('mix-box-dots', '복합', '상자와 점! 선물로 만들어 볼까?', (ctx) => {
    P(ctx, [[300, 390], [900, 390], [900, 730], [300, 730]], true, 16);
    P(ctx, [[560, 390], [560, 730]], false, 14); P(ctx, [[300, 560], [900, 560]], false, 14);
    D(ctx, 600, 280, 24); D(ctx, 490, 290, 18); D(ctx, 710, 290, 18);
    P(ctx, [[600, 305], [600, 390]], false, 14);
  });
  add('mix-planet-orbit', '복합', '행성과 별점! 우주를 그려 볼까?', (ctx) => {
    C(ctx, 600, 440, 185, 16);
    E(ctx, 600, 440, 340, 95, -0.28, 13);
    dots(ctx, [[250, 220, 14], [360, 700, 12], [880, 190, 15], [980, 560, 12], [720, 720, 13], [190, 470, 11]]);
  });
  add('mix-fish-bubbles', '복합', '물고기와 거품 점! 어디로 헤엄칠까?', (ctx) => {
    reset(ctx, 16); ctx.beginPath(); ctx.moveTo(400, 450);
    ctx.bezierCurveTo(470, 300, 660, 300, 740, 450);
    ctx.bezierCurveTo(660, 600, 470, 600, 400, 450); ctx.closePath(); ctx.stroke();
    P(ctx, [[740, 450], [910, 340], [910, 560]], true, 15);
    D(ctx, 500, 410, 15);
    dots(ctx, [[800, 250, 15], [870, 180, 11], [930, 140, 8], [740, 200, 9]]);
  });
  add('mix-concentric', '복합', '원 속 원! 이어서 그려 볼까?', (ctx) => {
    C(ctx, 600, 450, 300, 16); C(ctx, 600, 450, 160, 15);
    P(ctx, [[600, 750], [600, 810]], false, 14);
    P(ctx, [[880, 300], [1010, 220]], false, 14);
  });
  add('mix-snowman', '복합', '눈사람과 단추 점! 마무리해 볼까?', (ctx) => {
    C(ctx, 600, 590, 185, 16); C(ctx, 600, 300, 125, 16);
    D(ctx, 560, 280, 13); D(ctx, 640, 280, 13); D(ctx, 600, 590, 13); D(ctx, 600, 665, 13);
    P(ctx, [[470, 560], [300, 470]], false, 14); P(ctx, [[730, 560], [900, 470]], false, 14);
    P(ctx, [[520, 230], [520, 160], [680, 160], [680, 230]], false, 14);
    P(ctx, [[470, 230], [730, 230]], false, 14);
  });
  add('mix-house-smoke', '복합', '굴뚝 연기 소용돌이! 무슨 집일까?', (ctx) => {
    P(ctx, [[300, 700], [300, 430], [520, 280], [740, 430], [740, 700]], true, 16);
    P(ctx, [[580, 700], [580, 560], [670, 560], [670, 700]], false, 14);
    P(ctx, [[660, 380], [660, 280], [710, 280], [710, 400]], false, 14);
    P(ctx, spiralPts(800, 190, 10, 78, 2.2, 90, 1.2), false, 13);
  });
  add('mix-rocket-stars', '복합', '로켓과 별점! 어디로 날아갈까?', (ctx) => {
    reset(ctx, 16); ctx.beginPath(); ctx.moveTo(600, 140);
    ctx.bezierCurveTo(690, 250, 700, 480, 680, 640); ctx.lineTo(520, 640);
    ctx.bezierCurveTo(500, 480, 510, 250, 600, 140); ctx.stroke();
    P(ctx, [[520, 560], [400, 690], [520, 670]], false, 15); P(ctx, [[680, 560], [800, 690], [680, 670]], false, 15);
    C(ctx, 600, 380, 50, 14);
    dots(ctx, [[250, 220, 15], [330, 480, 11], [900, 230, 14], [980, 420, 12], [880, 650, 13], [240, 680, 12]]);
  });
  add('mix-petals-dot', '복합', '꽃잎 동그라미와 점! 꽃을 완성해 볼까?', (ctx) => {
    for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 - Math.PI / 2; C(ctx, 600 + Math.cos(a) * 190, 430 + Math.sin(a) * 190, 110, 15); }
    D(ctx, 600, 430, 28);
    P(ctx, [[600, 640], [600, 800]], false, 15);
  });
  add('mix-maze-dot', '복합', '네모 미로와 점! 길을 찾아갈까?', (ctx) => {
    reset(ctx, 16); ctx.beginPath(); ctx.moveTo(220, 700);
    const d = [[0, -1], [1, 0], [0, 1], [-1, 0]];
    let x = 220, y = 700, len = 170;
    ctx.lineTo(x, y); ctx.lineTo(x + 500, y); ctx.lineTo(x + 500, y - 420); ctx.lineTo(x + 170, y - 420); ctx.lineTo(x + 170, y - 170); ctx.lineTo(x + 340, y - 170); ctx.lineTo(x + 340, y - 320);
    ctx.stroke();
    D(ctx, 600, 460, 20);
    P(ctx, [[220, 700], [180, 740]], false, 14);
  });

  window.DD_SQUIGGLES = SQ;
})();
