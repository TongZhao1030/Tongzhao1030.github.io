/* =====================================================================
   Interactive widgets for "DMD 里藏着一个弹簧振子" / "There's a Damped
   Oscillator Hiding Inside DMD"
   Vanilla JS, no dependencies, bilingual (zh / en via <html lang>).
   Every simulation is the exact Gaussian-mean toy (fake updates first).
   ===================================================================== */
(function () {
  'use strict';

  var root = document.documentElement;
  var IS_EN = (root.lang || '').toLowerCase().indexOf('en') === 0;

  var L = IS_EN ? {
    step: function (n) { return 'step ' + n; },
    steps: function (n) { return n + ' steps'; },
    pause: '❚❚ Pause', replay: '↺ Replay', play: '▶ Play',
    targetEqTeacher: 'Target G (= teacher)', targetG: 'Target G',
    teacher: 'teacher', teacherPc: 'teacher p_c',
    offRight: 'off-screen → ', offLeft: '← ',
    engine: 'engine', brake: 'brake', total: 'net',
    posTitle: 'Position', forceTitle: 'Force',
    vFrozenZero: '<b>Frozen fake with zero initial push:</b> T − F stays identically 0 and the student never moves. The force really only appears once the fake starts “turning bad.”',
    vFrozenRun: '<b>Frozen fake (κ = 0):</b> no spring at all. The push never backs off as the student moves, so it runs straight off-screen — classic open-loop runaway.',
    vUnstable: '<b>Negative damping / diverges:</b> fres γ exceeds the discrete stability limit k/[η(1−k)], so every swing grows larger than the last.',
    vEdge: '<b>Right at the discrete edge:</b> continuous ζ ≤ 0, yet with fake-first discrete steps it barely stays inside the Jury bound (see §08); oscillations decay very slowly.',
    vUnder: '<b>Underdamped:</b> fake lags behind the student, so the brake arrives a beat late. The student overshoots the target and swings back and forth.',
    vCrit: '<b>Near critical damping:</b> fastest arrival with almost no overshoot. Compare with the dashed ideal fake — a <i>lagging</i> fake actually converges faster, because lag acts as momentum.',
    vOver: '<b>Overdamped:</b> fake stays almost glued to the student, reducing the loop to a sluggish first-order slide close to the ideal fake.',
    triNames: { C: 'fake at teacher', G: 'fake at target (anchored)', S: 'fake at student' },
    settle5: 'Settle (5%)', settle1: 'Settle (1%)',
    pcLab: 'p_c (teacher cond)', puLab: 'p_u (uncond)', gLab: 'target G (guided)',
    startDrag: 'student start (drag)',
    distTitle: 'Relative distance to target (log)', adamLine: '5% (Adam settle)',
    stableBlue: 'Stable (blue)', unstableRed: 'Unstable (red)',
    rotBound: 'boundary κh = ηω²', rotX: 'feedback rotation ω', rotY: 'fake tracking rate κ',
    rotTraj: 'Student offset trajectory x(τ)', rotStart: 'start', rotBlown: 'spiraling out of frame',
    vRotZero: '<b>Almost no rotation:</b> at ω ≈ 0 this reduces to the 1-D spring oscillator — asymptotically stable for any κ &gt; 0 (just oscillatory when slow).',
    vRotStable: '<b>Stable:</b> κh &gt; ηω². Fake tracks fast enough to correct the rotating feedback, so the trajectory spirals cleanly back to equilibrium.',
    vRotBad: '<b>Unstable:</b> κh ≤ ηω². At every instant part of the feedback still pulls inward, yet a slow fake lets the rotational component build up and spiral out. <i>With an infinitely fast fake, every ω would be stable.</i>'
  } : {
    step: function (n) { return '第 ' + n + ' 步'; },
    steps: function (n) { return n + ' 步'; },
    pause: '❚❚ 暂停', replay: '↺ 重放', play: '▶ 播放',
    targetEqTeacher: '目标 G（= teacher）', targetG: '目标 G',
    teacher: 'teacher', teacherPc: 'teacher p_c',
    offRight: '跑出画面 → ', offLeft: '← ',
    engine: '引擎', brake: '刹车', total: '合力',
    posTitle: '位置', forceTitle: '力',
    vFrozenZero: '<b>fake 冻结且起点推力为 0：</b>T − F 恒为 0，学生一步都不动。力确实是靠 fake “学坏”才构造出来的。',
    vFrozenRun: '<b>fake 冻结（κ = 0）：</b>没有弹簧了。推力不会随学生移动而回调，学生一路冲出画面。这就是开环失控。',
    vUnstable: '<b>负阻尼 / 发散：</b>fres 的 γ 超过了离散稳定上限 k/[η(1−k)]，每晃一次都比上次更远。',
    vEdge: '<b>紧贴离散稳定边界：</b>连续近似的阻尼比 ζ ≤ 0，但在“fake 先更新”的离散步长下勉强还在线内（参见 §08 Jury 条件），振荡衰减极慢。',
    vUnder: '<b>欠阻尼：</b>fake 跟得不够快，刹车总是“晚一拍”，学生冲过目标再被拉回来，来回晃。',
    vCrit: '<b>接近临界阻尼：</b>最快到达且几乎不过冲。对比一下灰色虚线的“理想 fake”——<i>滞后</i>的 fake 反而比完美跟随的 fake 更快，滞后就是动量。',
    vOver: '<b>过阻尼：</b>fake 几乎贴着学生跑，系统退化成一阶的“慢慢滑过去”，和理想 fake 很接近。',
    triNames: { C: 'fake 起于 teacher', G: 'fake 起于目标（锚定）', S: 'fake 起于学生' },
    settle5: '稳定进 5%', settle1: '稳定进 1%',
    pcLab: 'p_c（teacher 条件）', puLab: 'p_u（无条件）', gLab: '目标 G（CFG 后）',
    startDrag: '学生起点（可拖动）',
    distTitle: '到目标的距离（相对初始，对数轴）', adamLine: '5%（Adam 稳定线）',
    stableBlue: '稳定（蓝）', unstableRed: '失稳（红）',
    rotBound: '边界 κh = ηω²', rotX: '反馈旋转强度 ω', rotY: 'fake 跟随速度 κ',
    rotTraj: '学生偏离平衡点的轨迹 x(τ)', rotStart: '起点', rotBlown: '越转越大，冲出画面',
    vRotZero: '<b>几乎没有旋转：</b>ω ≈ 0 时退化回一维弹簧振子，只要 κ &gt; 0 就渐近稳定（只是慢的时候会在轴上来回晃）。',
    vRotStable: '<b>稳定：</b>κh &gt; ηω²。fake 跟得够快，旋转的反馈来得及被修正，轨迹螺旋着回到平衡点。',
    vRotBad: '<b>失稳：</b>κh ≤ ηω²。每一瞬间反馈都“有一部分在往回拉”，可 fake 太慢，旋转部分不断累积，越转越大。<i>把 fake 无限加快的话，任何 ω 都是稳定的。</i>'
  };

  function cssVar(n) { return getComputedStyle(root).getPropertyValue(n).trim(); }
  function palette() {
    return {
      s: cssVar('--c-student'), f: cssVar('--c-fake'), t: cssVar('--c-target'),
      e: cssVar('--c-engine'), b: cssVar('--c-brake'), ideal: cssVar('--c-ideal'),
      pink: cssVar('--c-pink'), text: cssVar('--text'), muted: cssVar('--muted'),
      faint: cssVar('--faint'), border: cssVar('--border'), bg: cssVar('--bg'),
      card: cssVar('--card'), accent: cssVar('--accent')
    };
  }
  var FONT = '"Inter","PingFang SC","Noto Sans SC","Microsoft YaHei",sans-serif';

  function fit(cv, aspect, minH, maxH) {
    var dpr = window.devicePixelRatio || 1;
    var w = cv.clientWidth || cv.parentNode.clientWidth || 300;
    var h = Math.round(w * aspect);
    if (minH) h = Math.max(minH, h);
    if (maxH) h = Math.min(maxH, h);
    cv.style.height = h + 'px';
    cv.width = Math.round(w * dpr);
    cv.height = Math.round(h * dpr);
    var ctx = cv.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx: ctx, w: w, h: h };
  }

  function arrow(ctx, x0, y0, x1, y1, color, width, head) {
    var dx = x1 - x0, dy = y1 - y0, len = Math.hypot(dx, dy);
    if (len < 1.5) return;
    head = Math.min(head || 8, len * 0.6);
    var ux = dx / len, uy = dy / len;
    ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = width || 2;
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1 - ux * head * 0.8, y1 - uy * head * 0.8); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x1 - ux * head - uy * head * 0.5, y1 - uy * head + ux * head * 0.5);
    ctx.lineTo(x1 - ux * head + uy * head * 0.5, y1 - uy * head - ux * head * 0.5);
    ctx.closePath(); ctx.fill();
  }

  function fmt(x, d) {
    if (!isFinite(x)) return '∞';
    return (Math.abs(x) >= 1000 ? x.toExponential(1) : x.toFixed(d == null ? 2 : d));
  }

  function observeFirstView(el, onEnter) {
    if (!('IntersectionObserver' in window)) { onEnter(); return; }
    var done = false;
    var io = new IntersectionObserver(function (entries) {
      if (done) return;
      for (var i = 0; i < entries.length; i++) {
        if (entries[i].isIntersecting) { done = true; io.disconnect(); onEnter(); break; }
      }
    }, { threshold: 0.25 });
    io.observe(el);
  }

  function lineChart(cv, opt) {
    var P = palette();
    var g = fit(cv, opt.aspect || 0.42, opt.minH || 150, opt.maxH || 230);
    var ctx = g.ctx, W = g.w, H = g.h;
    var padL = 40, padR = 10, padT = 14, padB = 24;
    var x0 = padL, x1 = W - padR, y0 = padT, y1 = H - padB;
    var N = opt.n;
    var ymin = opt.ymin, ymax = opt.ymax, log = !!opt.log;
    function X(i) { return x0 + (x1 - x0) * i / N; }
    function Y(v) {
      if (log) { v = Math.max(v, ymin); v = Math.log10(v); var a = Math.log10(ymin), b = Math.log10(ymax); return y1 - (y1 - y0) * (v - a) / (b - a); }
      return y1 - (y1 - y0) * (v - ymin) / (ymax - ymin);
    }
    ctx.clearRect(0, 0, W, H);
    ctx.font = '11px ' + FONT;
    ctx.strokeStyle = P.border; ctx.lineWidth = 1; ctx.fillStyle = P.faint;
    var ticks = [];
    if (log) { for (var e = Math.ceil(Math.log10(ymin)); e <= Math.floor(Math.log10(ymax)); e++) ticks.push(Math.pow(10, e)); }
    else { var span = ymax - ymin, st = niceStep(span / 4); for (var t = Math.ceil(ymin / st) * st; t <= ymax + 1e-9; t += st) ticks.push(t); }
    ticks.forEach(function (t) {
      var y = Y(t); ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1, y); ctx.stroke();
      ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
      ctx.fillText(log ? (t >= 1 ? String(t) : t.toString().replace('0.', '.')) : (+t.toFixed(2)).toString(), x0 - 5, y);
    });
    var xs = niceStep(N / 4);
    ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    for (var k = 0; k <= N; k += xs) { ctx.fillText(String(k), X(k), y1 + 5); }
    (opt.hlines || []).forEach(function (h) {
      ctx.save(); ctx.strokeStyle = h.color; ctx.setLineDash(h.dash || [5, 4]); ctx.lineWidth = 1.3;
      var y = Y(h.y); ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1, y); ctx.stroke(); ctx.restore();
      if (h.label) { ctx.fillStyle = h.color; ctx.textAlign = 'left'; ctx.textBaseline = 'bottom'; ctx.fillText(h.label, x0 + 4, y - 2); }
    });
    ctx.save(); ctx.beginPath(); ctx.rect(x0, y0 - 2, x1 - x0, y1 - y0 + 4); ctx.clip();
    opt.series.forEach(function (s) {
      if (!s.data) return;
      ctx.strokeStyle = s.color; ctx.lineWidth = s.width || 2; ctx.setLineDash(s.dash || []);
      ctx.globalAlpha = s.alpha == null ? 1 : s.alpha;
      ctx.beginPath();
      var upto = s.upto == null ? s.data.length - 1 : Math.min(s.upto, s.data.length - 1);
      for (var i = 0; i <= upto; i++) {
        var v = s.data[i]; if (!isFinite(v)) v = v > 0 ? 1e9 : -1e9;
        var yy = Y(v); yy = Math.max(-1e4, Math.min(1e4, yy));
        if (i === 0) ctx.moveTo(X(i), yy); else ctx.lineTo(X(i), yy);
      }
      ctx.stroke();
    });
    ctx.restore(); ctx.setLineDash([]); ctx.globalAlpha = 1;
    if (opt.cursor != null) {
      ctx.strokeStyle = P.muted; ctx.globalAlpha = 0.5; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(X(opt.cursor), y0); ctx.lineTo(X(opt.cursor), y1); ctx.stroke(); ctx.globalAlpha = 1;
    }
    ctx.strokeStyle = P.border; ctx.strokeRect(x0, y0, x1 - x0, y1 - y0);
    if (opt.title) { ctx.fillStyle = P.muted; ctx.font = '600 11.5px ' + FONT; ctx.textAlign = 'left'; ctx.textBaseline = 'top'; ctx.fillText(opt.title, x0 + 6, y0 + 4); }
  }
  function niceStep(raw) {
    var p = Math.pow(10, Math.floor(Math.log10(raw))), m = raw / p;
    return (m < 1.5 ? 1 : m < 3.5 ? 2 : m < 7.5 ? 5 : 10) * p;
  }

  function pressGroup(container, attr, value) {
    container.querySelectorAll('[' + attr + ']').forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.getAttribute(attr) === String(value)));
    });
  }

  var registry = [];
  function register(w) { registry.push(w); }
  function redrawAll() { registry.forEach(function (w) { w.redraw(); }); }

  /* =====================================================================
     Widget 1 — 1-D oscillator lab
     ===================================================================== */
  function Osc1D(el) {
    var q = function (s) { return el.querySelector(s); };
    var N = 600, ETA = 0.05;
    var SCEN = {
      cfg1: { Tc: 0, G: 0, m0: 2, view: [-1.1, 2.6] },
      ca:   { Tc: 0, G: 3, m0: 0, view: [-0.8, 7.2] }
    };
    var PRESET = {
      construct: { scen: 'cfg1', r: 1, gamma: 0, start: 'teacher', frozen: false },
      critical:  { scen: 'cfg1', r: 4, gamma: 0, start: 'teacher', frozen: false },
      engine:    { scen: 'ca',   r: 1, gamma: 0, start: 'teacher', frozen: false },
      slow:      { scen: 'ca',   r: 0.25, gamma: 0, start: 'teacher', frozen: false },
      frozen:    { scen: 'ca',   r: 1, gamma: 0, start: 'teacher', frozen: true },
      fres:      { scen: 'cfg1', r: 1, gamma: 1.2, start: 'teacher', frozen: false }
    };
    var st = { preset: 'construct', scen: 'cfg1', r: 1, gamma: 0, start: 'teacher', frozen: false, ideal: true, step: N, playing: false };
    var sim = null, raf = null;

    var cvTrack = q('.cv-track'), cvPos = q('.cv-pos'), cvForce = q('.cv-force');
    var rR = q('.in-r'), rG = q('.in-gamma'), vR = q('.val-r'), vG = q('.val-gamma');
    var scrub = q('.in-step'), stepnum = q('.stepnum'), btnPlay = q('.btn-play');
    var chkFrozen = q('.in-frozen'), chkIdeal = q('.in-ideal');

    function rFromSlider() { return Math.pow(10, +rR.value); }
    function sliderFromR(r) { return Math.log10(r); }

    function simulate() {
      var S = SCEN[st.scen], Tc = S.Tc, G = S.G, m = S.m0;
      var f = st.start === 'teacher' ? Tc : st.start === 'target' ? G : S.m0;
      var k = st.frozen ? 0 : Math.min(st.r * ETA, 0.95);
      var M = [], F = [], E = [], B = [], R = [], T = [], I = [];
      var mi = S.m0;
      M.push(m); F.push(f); I.push(mi);
      E.push(G - Tc); B.push(Tc - f); R.push(st.gamma * (m - f)); T.push(G - f + st.gamma * (m - f));
      for (var i = 1; i <= N; i++) {
        f = f + k * (m - f);
        var e = G - Tc, b = Tc - f, r = st.gamma * (m - f), tot = e + b + r;
        m = m + ETA * tot;
        if (!isFinite(m) || Math.abs(m) > 1e6) m = Math.sign(m || 1) * 1e6;
        mi = mi + ETA * (G - mi);
        M.push(m); F.push(f); E.push(e); B.push(b); R.push(r); T.push(tot); I.push(mi);
      }
      var scale = Math.abs(S.m0 - G) || Math.abs(G - Tc) || 1;
      function settle(arr) {
        var tol = 0.01 * scale, last = -1;
        for (var j = 0; j <= N; j++) if (Math.abs(arr[j] - G) > tol) last = j;
        return last >= N ? null : last + 1;
      }
      var dir = Math.sign(G - S.m0) || 1, over = 0;
      for (var j = 0; j <= N; j++) over = Math.max(over, (M[j] - G) * dir);
      var zeta = st.frozen ? NaN : (k - ETA * st.gamma) / (2 * Math.sqrt(ETA * k));
      var jury2 = k - ETA * st.gamma * (1 - k);
      var jury3 = 4 - 2 * k + ETA * ((2 - k) * st.gamma - k * (1 + st.gamma));
      var discreteUnstable = !st.frozen && (jury2 <= 0 || jury3 <= 0);
      sim = {
        S: S, M: M, F: F, E: E, B: B, R: R, T: T, I: I,
        settle: settle(M), settleIdeal: settle(I), over: over / scale, zeta: zeta,
        discreteUnstable: discreteUnstable,
        diverged: discreteUnstable || Math.abs(M[N] - G) > 3 * scale
      };
    }

    function verdict() {
      var v = q('.verdict'), z = sim.zeta, cls = '', txt = '';
      if (st.frozen) {
        if (Math.abs(sim.T[0]) < 1e-9 && st.gamma === 0) { cls = ''; txt = L.vFrozenZero; }
        else { cls = 'bad'; txt = L.vFrozenRun; }
      } else if (sim.discreteUnstable) { cls = 'bad'; txt = L.vUnstable; }
      else if (z <= 0) { cls = ''; txt = L.vEdge; }
      else if (z < 0.93) { cls = ''; txt = L.vUnder; }
      else if (z <= 1.08) { cls = 'good'; txt = L.vCrit; }
      else { cls = 'good'; txt = L.vOver; }
      v.className = 'verdict ' + cls; v.innerHTML = txt;
    }

    function readout() {
      var z = sim.zeta;
      q('.ro-zeta').textContent = st.frozen ? '—' : fmt(z, 2);
      q('.ro-settle').textContent = sim.settle == null ? '> ' + N : L.steps(sim.settle);
      q('.ro-ideal').textContent = sim.settleIdeal == null ? '> ' + N : L.steps(sim.settleIdeal);
      var runaway = sim.diverged || (st.frozen && (Math.abs(sim.T[0]) > 1e-9 || st.gamma > 0));
      q('.ro-over').textContent = runaway ? '∞' : (100 * sim.over).toFixed(0) + '%';
    }

    function drawTrack() {
      var P = palette(), g = fit(cvTrack, 0.22, 136, 158), ctx = g.ctx, W = g.w, H = g.h;
      var S = sim.S, v0 = S.view[0], v1 = S.view[1], padX = 28;
      function X(v) { return padX + (W - 2 * padX) * (v - v0) / (v1 - v0); }
      var yL = H * 0.65, i = st.step;
      ctx.clearRect(0, 0, W, H);
      ctx.font = '11px ' + FONT;
      var xG = X(S.G);
      ctx.save();
      ctx.strokeStyle = P.t; ctx.globalAlpha = 0.55; ctx.setLineDash([4, 4]); ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(xG, 18); ctx.lineTo(xG, yL); ctx.stroke();
      ctx.restore();
      var same = Math.abs(S.G - S.Tc) < 1e-9;
      ctx.fillStyle = P.t; ctx.font = '600 11px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
      ctx.fillText(same ? L.targetEqTeacher : L.targetG, Math.max(58, Math.min(W - 58, xG)), 5);
      ctx.font = '11px ' + FONT;
      ctx.strokeStyle = P.muted; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(padX - 10, yL); ctx.lineTo(W - padX + 10, yL); ctx.stroke();
      ctx.fillStyle = P.faint; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
      for (var t = Math.ceil(v0); t <= v1; t++) {
        ctx.beginPath(); ctx.moveTo(X(t), yL - 3); ctx.lineTo(X(t), yL + 3); ctx.stroke();
        ctx.fillText(String(t), X(t), yL + 6);
      }
      ctx.fillStyle = P.muted; ctx.beginPath();
      ctx.moveTo(X(S.Tc), yL + 19); ctx.lineTo(X(S.Tc) - 5, yL + 26); ctx.lineTo(X(S.Tc) + 5, yL + 26); ctx.closePath(); ctx.fill();
      ctx.fillText(same ? L.teacher : L.teacherPc, X(S.Tc), yL + 28);
      function clampX(v) { return Math.max(X(v0) - 6, Math.min(X(v1) + 6, X(v))); }
      var m = sim.M[i], f = sim.F[i];
      var xm = clampX(m), xf = clampX(f);
      if (Math.abs(xm - xf) > 10) {
        ctx.save(); ctx.strokeStyle = P.f; ctx.globalAlpha = 0.55; ctx.setLineDash([3, 3]); ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(xf, yL); ctx.lineTo(xm, yL); ctx.stroke(); ctx.restore();
      }
      ctx.strokeStyle = P.f; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(xf, yL, 9.5, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = P.s; ctx.beginPath(); ctx.arc(xm, yL, 7, 0, Math.PI * 2); ctx.fill();
      if (m > v1 || m < v0) {
        ctx.fillStyle = P.e; ctx.textAlign = m > v1 ? 'right' : 'left'; ctx.textBaseline = 'bottom';
        ctx.fillText((m > v1 ? L.offRight : L.offLeft) + fmt(m, 1), m > v1 ? W - 6 : 6, yL - 12);
      }
      var unit = (W - 2 * padX) / (v1 - v0) * 0.45;
      var rows = [];
      if (Math.abs(sim.E[i]) > 1e-9) rows.push({ v: sim.E[i], c: P.e, l: L.engine });
      rows.push({ v: sim.B[i], c: P.b, l: same ? 'T − F' : L.brake });
      if (st.gamma > 0) rows.push({ v: sim.R[i], c: P.pink, l: 'fres' });
      if (rows.length > 1) rows.push({ v: sim.T[i], c: P.text, l: L.total });
      var yA = Math.max(24, yL - 18 - 13 * (rows.length - 1));
      ctx.textBaseline = 'middle';
      rows.forEach(function (r, j) {
        var y = yA + 13 * j, len = Math.max(-W, Math.min(W, r.v * unit));
        arrow(ctx, xm, y, xm + len, y, r.c, 2.2, 7);
        ctx.fillStyle = r.c; ctx.textAlign = len >= 0 ? 'right' : 'left';
        ctx.fillText(r.l, xm + (len >= 0 ? -6 : 6), y);
      });
    }

    function drawCharts() {
      var P = palette(), S = sim.S, i = st.step;
      var ser = [];
      if (st.ideal) ser.push({ data: sim.I, color: P.ideal, dash: [5, 4], width: 1.6 });
      ser.push({ data: sim.F, color: P.f, width: 1.8, dash: [2, 3] });
      ser.push({ data: sim.M, color: P.s, width: 2.2 });
      lineChart(cvPos, {
        n: N, ymin: S.view[0], ymax: S.view[1], series: ser, cursor: i, title: L.posTitle,
        hlines: [{ y: S.G, color: P.t, dash: [6, 4] }], aspect: 0.5
      });
      var fs = [], lo = -1, hi = 1;
      var push = function (arr, c, w, d) { fs.push({ data: arr, color: c, width: w, dash: d }); for (var j = 0; j <= N; j++) { if (isFinite(arr[j])) { lo = Math.min(lo, arr[j]); hi = Math.max(hi, arr[j]); } } };
      if (S.G !== S.Tc) push(sim.E, P.e, 2);
      push(sim.B, P.b, 2);
      if (st.gamma > 0) push(sim.R, P.pink, 1.8);
      push(sim.T, P.text, 1.6, [4, 3]);
      lo = Math.max(lo, -6); hi = Math.min(hi, 6);
      var pad = 0.08 * (hi - lo);
      lineChart(cvForce, { n: N, ymin: lo - pad, ymax: hi + pad, series: fs, cursor: i, title: L.forceTitle, hlines: [{ y: 0, color: P.border, dash: [] }], aspect: 0.5 });
    }

    function draw() {
      drawTrack(); drawCharts();
      scrub.value = st.step; stepnum.textContent = L.step(st.step);
      btnPlay.textContent = st.playing ? L.pause : (st.step >= N ? L.replay : L.play);
    }

    function tick() {
      if (!st.playing) { raf = null; return; }
      st.step = Math.min(N, st.step + 3);
      draw();
      if (st.step >= N) { st.playing = false; draw(); raf = null; return; }
      raf = requestAnimationFrame(tick);
    }
    function play() { st.playing = true; if (!raf) raf = requestAnimationFrame(tick); }

    function syncUI() {
      rR.value = sliderFromR(st.r); vR.textContent = st.r.toFixed(2);
      rG.value = st.gamma; vG.textContent = st.gamma.toFixed(2);
      chkFrozen.checked = st.frozen; chkIdeal.checked = st.ideal;
      pressGroup(el, 'data-preset', st.preset || '');
      pressGroup(el, 'data-scen', st.scen);
      pressGroup(el, 'data-start', st.start);
      q('.leg-engine').style.display = st.scen === 'ca' ? '' : 'none';
      q('.leg-fres').style.display = st.gamma > 0 ? '' : 'none';
      q('.leg-ideal').style.display = st.ideal ? '' : 'none';
    }
    function rerun(autoplay) {
      simulate(); syncUI(); verdict(); readout();
      if (autoplay !== false) { st.step = 0; play(); }
      draw();
    }
    function custom() { st.preset = null; }

    el.querySelectorAll('[data-preset]').forEach(function (b) {
      b.addEventListener('click', function () {
        var p = PRESET[b.getAttribute('data-preset')];
        st.preset = b.getAttribute('data-preset');
        st.scen = p.scen; st.r = p.r; st.gamma = p.gamma; st.start = p.start; st.frozen = p.frozen;
        rerun(true);
      });
    });
    el.querySelectorAll('[data-scen]').forEach(function (b) { b.addEventListener('click', function () { custom(); st.scen = b.getAttribute('data-scen'); rerun(true); }); });
    el.querySelectorAll('[data-start]').forEach(function (b) { b.addEventListener('click', function () { custom(); st.start = b.getAttribute('data-start'); rerun(true); }); });
    rR.addEventListener('input', function () { custom(); st.r = rFromSlider(); rerun(true); });
    rG.addEventListener('input', function () { custom(); st.gamma = +rG.value; rerun(true); });
    chkFrozen.addEventListener('change', function () { custom(); st.frozen = chkFrozen.checked; rerun(true); });
    chkIdeal.addEventListener('change', function () { st.ideal = chkIdeal.checked; syncUI(); draw(); });
    scrub.max = N;
    scrub.addEventListener('input', function () { st.playing = false; st.step = +scrub.value; draw(); });
    btnPlay.addEventListener('click', function () {
      if (st.playing) { st.playing = false; draw(); return; }
      if (st.step >= N) st.step = 0;
      play();
    });

    rerun(false);
    observeFirstView(el, function () { st.step = 0; play(); });
    return { redraw: draw };
  }

  /* =====================================================================
     Widget 2 — the triangle (2-D means)
     ===================================================================== */
  function Triangle(el) {
    var q = function (s) { return el.querySelector(s); };
    var N = 400, ETA = 0.05, LR = 0.035, B2 = 0.95;
    var C = [0, 0], U = [0, -1];
    var st = { w: 4, r: 1, opt: 'gd', M0: [2, -0.5], show: { C: true, G: true, S: true }, step: N, playing: false };
    var runs = {}, raf = null, drag = false, view = null;
    var cvPlane = q('.cv-plane'), cvDist = q('.cv-dist');
    var rW = q('.in-w'), rR = q('.in-r'), vW = q('.val-w'), vR = q('.val-r');
    var scrub = q('.in-step'), stepnum = q('.stepnum'), btnPlay = q('.btn-play');
    var KEYS = ['C', 'G', 'S'];
    function G() { return [0, st.w - 1]; }
    function col(P, key) { return key === 'C' ? P.f : key === 'G' ? P.t : P.b; }

    function simulate(key) {
      var g = G(), m = st.M0.slice();
      var f = key === 'C' ? C.slice() : key === 'G' ? g.slice() : st.M0.slice();
      var k = Math.min(st.r * ETA, 0.95), v = 0;
      var mx = [m[0]], my = [m[1]], fx = [f[0]], fy = [f[1]];
      var v0 = [g[0] - f[0], g[1] - f[1]];
      for (var i = 1; i <= N; i++) {
        f[0] += k * (m[0] - f[0]); f[1] += k * (m[1] - f[1]);
        var gx = g[0] - f[0], gy = g[1] - f[1];
        if (st.opt === 'gd') { m[0] += ETA * gx; m[1] += ETA * gy; }
        else {
          v = B2 * v + (1 - B2) * (gx * gx + gy * gy) / 2;
          var vh = v / (1 - Math.pow(B2, i)), den = Math.sqrt(vh) + 1e-8;
          m[0] += LR * gx / den; m[1] += LR * gy / den;
        }
        mx.push(m[0]); my.push(m[1]); fx.push(f[0]); fy.push(f[1]);
      }
      var len = Math.hypot(g[0] - st.M0[0], g[1] - st.M0[1]) || 1;
      var ux = (g[0] - st.M0[0]) / len, uy = (g[1] - st.M0[1]) / len;
      var lat = 0, over = 0, dist = [], first1 = null, lastSettle = -1;
      var tol = st.opt === 'adam' ? 0.05 : 0.01;
      for (var j = 0; j <= N; j++) {
        var dx = mx[j] - st.M0[0], dy = my[j] - st.M0[1];
        lat = Math.max(lat, Math.abs(dx * uy - dy * ux) / len);
        over = Math.max(over, (dx * ux + dy * uy - len) / len);
        var d = Math.hypot(mx[j] - g[0], my[j] - g[1]) / len;
        dist.push(d);
        if (first1 === null && d <= 0.01) first1 = j;
        if (d > tol) lastSettle = j;
      }
      return { mx: mx, my: my, fx: fx, fy: fy, v0: v0, lat: lat, over: Math.max(0, over), dist: dist, first1: first1, settle: lastSettle >= N ? null : lastSettle + 1 };
    }

    function rerun(autoplay) {
      KEYS.forEach(function (k) { runs[k] = simulate(k); });
      vW.textContent = st.w.toFixed(1); vR.textContent = st.r.toFixed(2);
      pressGroup(el, 'data-opt', st.opt);
      table();
      if (autoplay !== false) { st.step = 0; play(); }
      draw();
    }

    function table() {
      var P = palette(), rows = '';
      var th = q('.tri-settle-th');
      if (th) th.textContent = st.opt === 'adam' ? L.settle5 : L.settle1;
      KEYS.forEach(function (k) {
        var r = runs[k];
        rows += '<tr' + (st.show[k] ? '' : ' style="opacity:.4"') + '><td><span style="display:inline-block;width:9px;height:9px;border-radius:50%;background:' + col(P, k) + ';margin-right:6px"></span>' + L.triNames[k] + '</td>' +
          '<td class="num">' + (100 * r.lat).toFixed(0) + '%</td>' +
          '<td class="num">' + (r.first1 == null ? '—' : r.first1) + '</td>' +
          '<td class="num">' + (r.settle == null ? '> ' + N : r.settle) + '</td></tr>';
      });
      q('.tri-table tbody').innerHTML = rows;
    }

    function drawPlane() {
      var P = palette(), g0 = G();
      var xr = [-1.6, 4.2], yr = [-1.7, 5.1];
      var gg = fit(cvPlane, (yr[1] - yr[0]) / (xr[1] - xr[0]), 260, 560), ctx = gg.ctx, W = gg.w, H = gg.h;
      var sc = Math.min(W / (xr[1] - xr[0]), H / (yr[1] - yr[0]));
      var ox = (W - sc * (xr[1] - xr[0])) / 2, oy = (H - sc * (yr[1] - yr[0])) / 2;
      function X(x) { return ox + (x - xr[0]) * sc; }
      function Y(y) { return H - oy - (y - yr[0]) * sc; }
      view = { X: X, Y: Y, sc: sc, inv: function (px, py) { return [(px - ox) / sc + xr[0], (H - oy - py) / sc + yr[0]]; } };
      ctx.clearRect(0, 0, W, H);
      ctx.font = '11.5px ' + FONT;
      ctx.strokeStyle = P.border; ctx.lineWidth = 1;
      for (var x = Math.ceil(xr[0]); x <= xr[1]; x++) { ctx.beginPath(); ctx.moveTo(X(x), Y(yr[0])); ctx.lineTo(X(x), Y(yr[1])); ctx.stroke(); }
      for (var y = Math.ceil(yr[0]); y <= yr[1]; y++) { ctx.beginPath(); ctx.moveTo(X(xr[0]), Y(y)); ctx.lineTo(X(xr[1]), Y(y)); ctx.stroke(); }
      ctx.save(); ctx.setLineDash([5, 5]); ctx.strokeStyle = P.faint; ctx.lineWidth = 1.3;
      ctx.beginPath(); ctx.moveTo(X(U[0]), Y(U[1])); ctx.lineTo(X(g0[0]), Y(g0[1])); ctx.stroke();
      ctx.strokeStyle = P.t; ctx.globalAlpha = 0.45;
      ctx.beginPath(); ctx.moveTo(X(st.M0[0]), Y(st.M0[1])); ctx.lineTo(X(g0[0]), Y(g0[1])); ctx.stroke();
      ctx.restore();
      var i = st.step;
      KEYS.forEach(function (k) {
        if (!st.show[k]) return;
        var r = runs[k], c = col(P, k);
        ctx.save(); ctx.setLineDash([2, 4]); ctx.strokeStyle = c; ctx.lineWidth = 1.4; ctx.globalAlpha = 0.85;
        ctx.beginPath();
        for (var j = 0; j <= i; j++) { var px = X(r.fx[j]), py = Y(r.fy[j]); if (j === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py); }
        ctx.stroke(); ctx.restore();
        ctx.strokeStyle = c; ctx.lineWidth = 2.4; ctx.beginPath();
        for (var j2 = 0; j2 <= i; j2++) { var qx = X(r.mx[j2]), qy = Y(r.my[j2]); if (j2 === 0) ctx.moveTo(qx, qy); else ctx.lineTo(qx, qy); }
        ctx.stroke();
        ctx.fillStyle = c;
        for (var j3 = 10; j3 <= Math.min(i, 150); j3 += 10) { ctx.beginPath(); ctx.arc(X(r.mx[j3]), Y(r.my[j3]), 2.2, 0, Math.PI * 2); ctx.fill(); }
        ctx.beginPath(); ctx.arc(X(r.mx[i]), Y(r.my[i]), 5.5, 0, Math.PI * 2); ctx.fill();
        ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(X(r.fx[i]), Y(r.fy[i]), 6, 0, Math.PI * 2); ctx.stroke();
        var vn = Math.hypot(r.v0[0], r.v0[1]);
        if (vn > 1e-6) {
          var Lp = 0.75;
          arrow(ctx, X(st.M0[0]), Y(st.M0[1]), X(st.M0[0] + Lp * r.v0[0] / vn), Y(st.M0[1] + Lp * r.v0[1] / vn), c, 2.6, 10);
        }
      });
      function pt(p, color, label, dx, dy, ring) {
        ctx.fillStyle = color; ctx.strokeStyle = color; ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.arc(X(p[0]), Y(p[1]), ring ? 7 : 5, 0, Math.PI * 2);
        if (ring) ctx.stroke(); else ctx.fill();
        ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillStyle = color;
        ctx.fillText(label, X(p[0]) + (dx || 10), Y(p[1]) + (dy || 0));
      }
      pt(C, P.text, L.pcLab, 10, 0);
      pt(U, P.faint, L.puLab, 10, 0);
      pt(g0, P.t, L.gLab, 11, 0, true);
      var hx = X(st.M0[0]), hy = Y(st.M0[1]);
      ctx.save(); ctx.fillStyle = P.e; ctx.globalAlpha = 0.16;
      ctx.beginPath(); ctx.arc(hx, hy, 14, 0, Math.PI * 2); ctx.fill(); ctx.restore();
      ctx.fillStyle = P.e; ctx.beginPath(); ctx.arc(hx, hy, 7, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = P.bg; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = P.e; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.fillText(L.startDrag, hx + 11, hy + 7);
    }

    function drawDist() {
      var P = palette(), ser = [];
      KEYS.forEach(function (k) { if (st.show[k]) ser.push({ data: runs[k].dist, color: col(P, k), width: 2 }); });
      var lines = [{ y: 0.01, color: P.faint, dash: [3, 3], label: '1%' }];
      if (st.opt === 'adam') lines.push({ y: 0.05, color: P.muted, dash: [5, 3], label: L.adamLine });
      lineChart(cvDist, { n: N, ymin: 1e-3, ymax: 2, log: true, series: ser, cursor: st.step, title: L.distTitle, hlines: lines, aspect: 0.5 });
    }

    function draw() {
      drawPlane(); drawDist();
      scrub.value = st.step; stepnum.textContent = L.step(st.step);
      btnPlay.textContent = st.playing ? L.pause : (st.step >= N ? L.replay : L.play);
    }
    function tick() {
      if (!st.playing) { raf = null; return; }
      st.step = Math.min(N, st.step + 2); draw();
      if (st.step >= N) { st.playing = false; draw(); raf = null; return; }
      raf = requestAnimationFrame(tick);
    }
    function play() { st.playing = true; if (!raf) raf = requestAnimationFrame(tick); }

    rW.addEventListener('input', function () { st.w = +rW.value; rerun(true); });
    rR.addEventListener('input', function () { st.r = Math.pow(10, +rR.value); rerun(true); });
    el.querySelectorAll('[data-opt]').forEach(function (b) { b.addEventListener('click', function () { st.opt = b.getAttribute('data-opt'); rerun(true); }); });
    el.querySelectorAll('[data-show]').forEach(function (c) { c.addEventListener('change', function () { st.show[c.getAttribute('data-show')] = c.checked; table(); draw(); }); });
    q('.btn-reset').addEventListener('click', function () { st.M0 = [2, -0.5]; rerun(true); });
    scrub.max = N;
    scrub.addEventListener('input', function () { st.playing = false; st.step = +scrub.value; draw(); });
    btnPlay.addEventListener('click', function () { if (st.playing) { st.playing = false; draw(); return; } if (st.step >= N) st.step = 0; play(); });

    function evPos(e) { var r = cvPlane.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }
    cvPlane.addEventListener('pointerdown', function (e) {
      var p = evPos(e), hx = view.X(st.M0[0]), hy = view.Y(st.M0[1]);
      if (Math.hypot(p[0] - hx, p[1] - hy) < 22) { drag = true; cvPlane.setPointerCapture(e.pointerId); e.preventDefault(); }
    });
    cvPlane.addEventListener('pointermove', function (e) {
      var p = evPos(e);
      if (!drag) { var hx = view.X(st.M0[0]), hy = view.Y(st.M0[1]); cvPlane.style.cursor = Math.hypot(p[0] - hx, p[1] - hy) < 22 ? 'grab' : 'default'; return; }
      var w = view.inv(p[0], p[1]);
      st.M0 = [Math.max(-1.4, Math.min(4, w[0])), Math.max(-1.5, Math.min(4.8, w[1]))];
      KEYS.forEach(function (k) { runs[k] = simulate(k); });
      st.step = N; st.playing = false; table(); draw();
    });
    function endDrag() { if (drag) { drag = false; rerun(true); } }
    cvPlane.addEventListener('pointerup', endDrag);
    cvPlane.addEventListener('pointercancel', endDrag);

    rerun(false);
    observeFirstView(el, function () { st.step = 0; play(); });
    return { redraw: draw };
  }

  /* =====================================================================
     Widget 3 — slow fake + rotated feedback (eta = h = 1, RK4)
     ===================================================================== */
  function Rotation(el) {
    var q = function (s) { return el.querySelector(s); };
    var cvMap = q('.cv-map'), cvTraj = q('.cv-traj');
    var OM = [0, 2.5], KA = [0.05, 4];
    var st = { om: 1, ka: 0.5 }, drag = false, mapView = null, heat = null, heatKey = '';

    function maxRe(ka, om) {
      var x = ka * ka - 4 * ka, y = -4 * ka * om, r = Math.hypot(x, y);
      var sx = Math.sqrt(Math.max(0, (r + x) / 2));
      return (-ka + sx) / 2;
    }
    function colorFor(v) {
      var t = Math.max(-1, Math.min(1, v / 0.35));
      var a, b, c;
      if (t < 0) { var u = -t; a = 247 + (49 - 247) * u; b = 247 + (90 - 247) * u; c = 247 + (180 - 247) * u; }
      else { a = 247 + (190 - 247) * t; b = 247 + (40 - 247) * t; c = 247 + (45 - 247) * t; }
      return [a | 0, b | 0, c | 0];
    }

    function drawMap() {
      var P = palette(), g = fit(cvMap, 0.92, 240, 420), ctx = g.ctx, W = g.w, H = g.h;
      var padL = 40, padB = 30, padT = 10, padR = 10;
      var x0 = padL, x1 = W - padR, y0 = padT, y1 = H - padB;
      function X(om) { return x0 + (x1 - x0) * (om - OM[0]) / (OM[1] - OM[0]); }
      function Y(ka) { return y1 - (y1 - y0) * (ka - KA[0]) / (KA[1] - KA[0]); }
      mapView = { x0: x0, x1: x1, y0: y0, y1: y1, X: X, Y: Y };
      var key = Math.round(x1 - x0) + 'x' + Math.round(y1 - y0);
      if (heatKey !== key) {
        var cw = Math.max(2, Math.round(x1 - x0)), ch = Math.max(2, Math.round(y1 - y0));
        var off = document.createElement('canvas'); off.width = cw; off.height = ch;
        var oc = off.getContext('2d'), img = oc.createImageData(cw, ch);
        for (var j = 0; j < ch; j++) {
          var ka = KA[1] - (KA[1] - KA[0]) * (j + 0.5) / ch;
          for (var i = 0; i < cw; i++) {
            var om = OM[0] + (OM[1] - OM[0]) * (i + 0.5) / cw;
            var c = colorFor(maxRe(ka, om)), p = 4 * (j * cw + i);
            img.data[p] = c[0]; img.data[p + 1] = c[1]; img.data[p + 2] = c[2]; img.data[p + 3] = 255;
          }
        }
        oc.putImageData(img, 0, 0); heat = off; heatKey = key;
      }
      ctx.clearRect(0, 0, W, H);
      ctx.drawImage(heat, x0, y0, x1 - x0, y1 - y0);
      ctx.save(); ctx.setLineDash([6, 4]); ctx.strokeStyle = '#111'; ctx.lineWidth = 1.6; ctx.beginPath();
      var started = false;
      for (var om2 = OM[0]; om2 <= OM[1] + 1e-9; om2 += 0.01) {
        var kb = om2 * om2; if (kb > KA[1]) break; if (kb < KA[0]) continue;
        if (!started) { ctx.moveTo(X(om2), Y(kb)); started = true; } else ctx.lineTo(X(om2), Y(kb));
      }
      ctx.stroke(); ctx.restore();
      ctx.font = '11px ' + FONT; ctx.fillStyle = '#1b2a3a'; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.fillText(L.stableBlue, x0 + 8, y0 + 8);
      ctx.fillStyle = '#5a1515'; ctx.textAlign = 'right'; ctx.textBaseline = 'bottom';
      ctx.fillText(L.unstableRed, x1 - 8, y1 - 8);
      ctx.fillStyle = '#111'; ctx.textAlign = 'left'; ctx.textBaseline = 'bottom';
      var lb = 1.75; ctx.fillText(L.rotBound, X(lb) - (IS_EN ? 110 : 92), Y(lb * lb) - 4);
      ctx.strokeStyle = P.border; ctx.strokeRect(x0, y0, x1 - x0, y1 - y0);
      ctx.fillStyle = P.faint; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
      for (var t = 0; t <= 2.5; t += 0.5) ctx.fillText(t.toFixed(1), X(t), y1 + 4);
      ctx.fillText(L.rotX, (x0 + x1) / 2, y1 + 16);
      ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
      for (var k = 0; k <= 4; k += 1) if (k >= KA[0]) ctx.fillText(String(k), x0 - 5, Y(k));
      ctx.save(); ctx.translate(11, (y0 + y1) / 2); ctx.rotate(-Math.PI / 2); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(L.rotY, 0, 0); ctx.restore();
      var mx = X(st.om), my = Y(st.ka);
      ctx.fillStyle = '#fff'; ctx.strokeStyle = '#111'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(mx, my, 7, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }

    function drawTraj() {
      var P = palette(), g = fit(cvTraj, 0.92, 240, 420), ctx = g.ctx, W = g.w, H = g.h;
      var dt = 0.02, T = 60, n = Math.round(T / dt), om = st.om, ka = st.ka;
      var x0 = 1, x1 = 0, f0 = 0, f1 = 0, pts = [[1, 0]], R = 1.2, blown = false;
      function deriv(a0, a1, b0, b1) {
        var kx0 = a0 - om * a1, kx1 = om * a0 + a1;
        return [-b0, -b1, ka * (kx0 - b0), ka * (kx1 - b1)];
      }
      for (var i = 0; i < n; i++) {
        var k1 = deriv(x0, x1, f0, f1);
        var k2 = deriv(x0 + 0.5 * dt * k1[0], x1 + 0.5 * dt * k1[1], f0 + 0.5 * dt * k1[2], f1 + 0.5 * dt * k1[3]);
        var k3 = deriv(x0 + 0.5 * dt * k2[0], x1 + 0.5 * dt * k2[1], f0 + 0.5 * dt * k2[2], f1 + 0.5 * dt * k2[3]);
        var k4 = deriv(x0 + dt * k3[0], x1 + dt * k3[1], f0 + dt * k3[2], f1 + dt * k3[3]);
        x0 += dt / 6 * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]);
        x1 += dt / 6 * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]);
        f0 += dt / 6 * (k1[2] + 2 * k2[2] + 2 * k3[2] + k4[2]);
        f1 += dt / 6 * (k1[3] + 2 * k2[3] + 2 * k3[3] + k4[3]);
        if (i % 3 === 0) pts.push([x0, x1]);
        var rr = Math.hypot(x0, x1);
        if (rr > 6) { blown = true; break; }
        R = Math.max(R, rr * 1.08);
      }
      R = Math.min(R, 6);
      var cx = W / 2, cy = H / 2, sc = Math.min(W, H) / 2 / R * 0.92;
      ctx.clearRect(0, 0, W, H);
      ctx.strokeStyle = P.border; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(0, cy); ctx.lineTo(W, cy); ctx.moveTo(cx, 0); ctx.lineTo(cx, H); ctx.stroke();
      ctx.beginPath(); ctx.arc(cx, cy, sc, 0, Math.PI * 2); ctx.setLineDash([3, 4]); ctx.stroke(); ctx.setLineDash([]);
      var stable = ka > om * om;
      var c = stable ? P.s : P.e;
      for (var j = 1; j < pts.length; j++) {
        ctx.strokeStyle = c; ctx.globalAlpha = 0.22 + 0.78 * j / pts.length; ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.moveTo(cx + sc * pts[j - 1][0], cy - sc * pts[j - 1][1]); ctx.lineTo(cx + sc * pts[j][0], cy - sc * pts[j][1]); ctx.stroke();
      }
      ctx.globalAlpha = 1;
      if (pts.length > 8) {
        var tail = pts[pts.length - 1], prev = pts[pts.length - 4];
        arrow(ctx, cx + sc * prev[0], cy - sc * prev[1], cx + sc * tail[0], cy - sc * tail[1], c, 2, 8);
      }
      ctx.fillStyle = P.text; ctx.beginPath(); ctx.arc(cx + sc, cy, 4, 0, Math.PI * 2); ctx.fill();
      ctx.font = '11px ' + FONT; ctx.fillStyle = P.muted; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.fillText(L.rotTraj, 8, 8);
      ctx.fillText(L.rotStart, cx + sc + 6, cy + 4);
      if (blown) { ctx.fillStyle = P.e; ctx.textAlign = 'right'; ctx.textBaseline = 'bottom'; ctx.fillText(L.rotBlown, W - 8, H - 8); }
      var v = q('.verdict'), lhs = ka, rhs = om * om;
      q('.ro-k').textContent = ka.toFixed(2);
      q('.ro-o').textContent = om.toFixed(2);
      q('.ro-l').textContent = lhs.toFixed(2) + (stable ? ' > ' : ' ≤ ') + rhs.toFixed(2);
      q('.ro-re').textContent = maxRe(ka, om).toFixed(3);
      v.className = 'verdict ' + (stable ? 'good' : 'bad');
      v.innerHTML = om < 0.05 ? L.vRotZero : (stable ? L.vRotStable : L.vRotBad);
    }

    function draw() { drawMap(); drawTraj(); pressGroup(el, 'data-rp', ''); }
    function setFromEvent(e) {
      var r = cvMap.getBoundingClientRect(), px = e.clientX - r.left, py = e.clientY - r.top, v = mapView;
      var om = OM[0] + (OM[1] - OM[0]) * (px - v.x0) / (v.x1 - v.x0);
      var ka = KA[0] + (KA[1] - KA[0]) * (v.y1 - py) / (v.y1 - v.y0);
      st.om = Math.max(OM[0], Math.min(OM[1], om)); st.ka = Math.max(KA[0], Math.min(KA[1], ka));
      draw();
    }
    cvMap.style.cursor = 'crosshair';
    cvMap.addEventListener('pointerdown', function (e) { drag = true; cvMap.setPointerCapture(e.pointerId); setFromEvent(e); e.preventDefault(); });
    cvMap.addEventListener('pointermove', function (e) { if (drag) setFromEvent(e); });
    cvMap.addEventListener('pointerup', function () { drag = false; });
    cvMap.addEventListener('pointercancel', function () { drag = false; });
    el.querySelectorAll('[data-rp]').forEach(function (b) {
      b.addEventListener('click', function () {
        var p = b.getAttribute('data-rp').split(','); st.om = +p[0]; st.ka = +p[1]; draw();
        pressGroup(el, 'data-rp', b.getAttribute('data-rp'));
      });
    });
    draw();
    return { redraw: function () { heatKey = ''; draw(); } };
  }

  /* ---------------- boot ---------------- */
  function boot() {
    document.querySelectorAll('[data-widget="osc1d"]').forEach(function (el) { register(Osc1D(el)); });
    document.querySelectorAll('[data-widget="triangle"]').forEach(function (el) { register(Triangle(el)); });
    document.querySelectorAll('[data-widget="rotation"]').forEach(function (el) { register(Rotation(el)); });

    // smart language toggle: preserve current reading section (#s1..#s10)
    document.querySelectorAll('[data-lang-switch]').forEach(function (a) {
      a.addEventListener('click', function (e) {
        var heads = document.querySelectorAll('.article h2[id]');
        var cur = '';
        for (var i = 0; i < heads.length; i++) {
          if (heads[i].getBoundingClientRect().top <= 130) cur = '#' + heads[i].id;
        }
        if (cur) {
          e.preventDefault();
          window.location.href = a.getAttribute('href').split('#')[0] + cur;
        }
      });
    });

    var t = null;
    window.addEventListener('resize', function () { clearTimeout(t); t = setTimeout(redrawAll, 120); });
    new MutationObserver(function () { setTimeout(redrawAll, 30); }).observe(root, { attributes: true, attributeFilter: ['data-theme'] });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
