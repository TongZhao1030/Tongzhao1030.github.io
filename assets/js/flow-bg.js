/* ============================================================
   Tong Zhao — Probability-Flow ODE Trajectory Backdrop (#flow-bg)
   Standalone module · Zero dependencies · Light & dark adaptive
   ============================================================ */
(function () {
  'use strict';

  var prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function isDark() {
    return document.documentElement.getAttribute('data-theme') === 'dark';
  }

  function initFlowField() {
    var canvas = document.getElementById('flow-bg');
    var band = canvas && canvas.closest('.hero-band');
    if (!canvas || !band) return;

    var ctx = canvas.getContext('2d');
    if (!ctx) return;

    var W = 0, H = 0, dpr = 1;
    var rafId = null;
    var visible = true;
    var time = 0;

    var pointer = { x: -9999, y: -9999, tx: -9999, ty: -9999, active: false, strength: 0 };
    var ripples = [];

    // Convergent manifold modes on the right (sigma = 0)
    var MODES = [0.24, 0.52, 0.78];
    var STEP_STOPS = [0.10, 0.25, 0.50, 0.90];

    var STREAM_COUNT = 22;
    var PARTICLE_COUNT = 52;
    var streams = [];
    var particles = [];

    function seedRand(seed) {
      var s = seed % 2147483647;
      if (s <= 0) s += 2147483646;
      return function () {
        s = (s * 16807) % 2147483647;
        return (s - 1) / 2147483646;
      };
    }

    function gaussian(rand) {
      var u = Math.max(1e-6, rand());
      var v = rand();
      return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
    }

    function buildEntities() {
      var rand = seedRand(261117);
      streams = [];
      for (var i = 0; i < STREAM_COUNT; i++) {
        var modeIdx = i % MODES.length;
        var y0 = 0.08 + 0.84 * ((i + 0.5) / STREAM_COUNT) + (rand() - 0.5) * 0.06;
        var y1 = MODES[modeIdx] + (rand() - 0.5) * 0.075;
        streams.push({
          y0: y0,
          y1: y1,
          waveAmp: (rand() - 0.5) * 0.13,
          waveFreq: 1.1 + rand() * 0.8,
          phase: rand() * Math.PI * 2,
          weight: 0.65 + rand() * 0.8,
          accent: (i % 5 === 0)
        });
      }

      particles = [];
      for (var p = 0; p < PARTICLE_COUNT; p++) {
        particles.push({
          stream: p % streams.length,
          u: rand(),
          speed: 0.05 + rand() * 0.07,
          spread: gaussian(rand) * 0.062,
          radius: 1.3 + rand() * 1.4,
          hero: p < 14
        });
      }
    }

    function evalPoint(st, u, spread, t) {
      var ease = u * u * (3 - 2 * u);
      var env = Math.sin(Math.PI * u);
      var drift = Math.sin(u * Math.PI * st.waveFreq + st.phase + t * 0.34) * st.waveAmp * env;
      var noiseScale = Math.pow(1 - u, 1.35);
      var ny = st.y0 * (1 - ease) + st.y1 * ease + drift + spread * noiseScale;

      var x = (-0.04 + 1.08 * u) * W;
      var y = ny * H;

      if (pointer.strength > 0.002) {
        var dx = x - pointer.x;
        var dy = y - pointer.y;
        var r2 = dx * dx + dy * dy;
        var rad = 165;
        if (r2 < rad * rad) {
          var dist = Math.sqrt(r2) + 0.001;
          var falloff = Math.pow(1 - dist / rad, 2) * pointer.strength;
          var push = 22 * falloff;
          x += (dx / dist) * push * 0.45 - (dy / dist) * push * 0.30;
          y += (dy / dist) * push * 0.92 + (dx / dist) * push * 0.18;
        }
      }

      for (var k = 0; k < ripples.length; k++) {
        var rp = ripples[k];
        var rdx = x - rp.x;
        var rdy = y - rp.y;
        var rd = Math.sqrt(rdx * rdx + rdy * rdy) + 0.001;
        var bandDiff = rd - rp.radius;
        if (Math.abs(bandDiff) < 90) {
          var rf = Math.cos((bandDiff / 90) * Math.PI * 0.5) * rp.alpha;
          y += (rdy / rd) * rf * 14;
          x += (rdx / rd) * rf * 8;
        }
      }

      return { x: x, y: y };
    }

    function resize() {
      var rect = band.getBoundingClientRect();
      W = Math.max(320, Math.round(rect.width));
      H = Math.max(220, Math.round(rect.height));
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      canvas.style.width = W + 'px';
      canvas.style.height = H + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (prefersReduced) drawFrame(0);
    }

    function drawFrame(dt) {
      time += dt;

      if (pointer.active) {
        pointer.x += (pointer.tx - pointer.x) * Math.min(1, dt * 10);
        pointer.y += (pointer.ty - pointer.y) * Math.min(1, dt * 10);
        pointer.strength += (1 - pointer.strength) * Math.min(1, dt * 6);
      } else {
        pointer.strength *= Math.max(0, 1 - dt * 4);
      }

      for (var r = ripples.length - 1; r >= 0; r--) {
        ripples[r].radius += dt * 420;
        ripples[r].alpha -= dt * 0.95;
        if (ripples[r].alpha <= 0) ripples.splice(r, 1);
      }

      ctx.clearRect(0, 0, W, H);

      var dark = isDark();
      var baseRGB = dark ? '111, 179, 238' : '21, 89, 143';
      var accentRGB = dark ? '125, 211, 200' : '31, 118, 128';
      var warmRGB = dark ? '240, 201, 102' : '180, 132, 34';

      var SEG = 26;
      for (var i = 0; i < streams.length; i++) {
        var st = streams[i];
        var grad = ctx.createLinearGradient(0, 0, W, 0);
        var col = st.accent ? accentRGB : baseRGB;
        var peakA = dark ? (st.accent ? 0.21 : 0.15) : (st.accent ? 0.13 : 0.095);
        grad.addColorStop(0.0, 'rgba(' + col + ', 0)');
        grad.addColorStop(0.18, 'rgba(' + col + ', ' + (peakA * 0.65).toFixed(3) + ')');
        grad.addColorStop(0.68, 'rgba(' + col + ', ' + peakA.toFixed(3) + ')');
        grad.addColorStop(0.95, 'rgba(' + col + ', ' + (peakA * 0.7).toFixed(3) + ')');
        grad.addColorStop(1.0, 'rgba(' + col + ', 0)');

        ctx.beginPath();
        for (var s = 0; s <= SEG; s++) {
          var pt = evalPoint(st, s / SEG, 0, time);
          if (s === 0) ctx.moveTo(pt.x, pt.y);
          else ctx.lineTo(pt.x, pt.y);
        }
        ctx.strokeStyle = grad;
        ctx.lineWidth = st.weight * (dark ? 1.0 : 0.92);
        ctx.stroke();

        if (st.accent) {
          for (var k = 0; k < STEP_STOPS.length; k++) {
            var kp = evalPoint(st, STEP_STOPS[k], 0, time);
            ctx.beginPath();
            ctx.arc(kp.x, kp.y, 1.85, 0, Math.PI * 2);
            ctx.fillStyle = 'rgba(' + col + ', ' + (dark ? 0.34 : 0.21) + ')';
            ctx.fill();
          }
        }
      }

      for (var p = 0; p < particles.length; p++) {
        var ptc = particles[p];
        if (!prefersReduced) {
          ptc.u += ptc.speed * dt;
          if (ptc.u > 1.02) ptc.u -= 1.04;
        }
        var uClamped = Math.max(0, Math.min(1, ptc.u));
        var stRef = streams[ptc.stream];
        var pos = evalPoint(stRef, uClamped, ptc.spread, time);

        var fade = Math.sin(Math.PI * uClamped);
        var alphaBase = ptc.hero ? (dark ? 0.56 : 0.36) : (dark ? 0.32 : 0.20);
        var a = alphaBase * Math.pow(fade, 0.55);
        var pCol = (ptc.hero && ptc.stream % 4 === 0) ? warmRGB : (stRef.accent ? accentRGB : baseRGB);

        if (ptc.hero && uClamped > 0.03) {
          var prev = evalPoint(stRef, Math.max(0, uClamped - 0.038), ptc.spread, time);
          var tGrad = ctx.createLinearGradient(prev.x, prev.y, pos.x, pos.y);
          tGrad.addColorStop(0, 'rgba(' + pCol + ', 0)');
          tGrad.addColorStop(1, 'rgba(' + pCol + ', ' + (a * 0.72).toFixed(3) + ')');
          ctx.beginPath();
          ctx.moveTo(prev.x, prev.y);
          ctx.lineTo(pos.x, pos.y);
          ctx.strokeStyle = tGrad;
          ctx.lineWidth = ptc.radius * 0.92;
          ctx.lineCap = 'round';
          ctx.stroke();
        }

        ctx.beginPath();
        ctx.arc(pos.x, pos.y, ptc.radius, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(' + pCol + ', ' + a.toFixed(3) + ')';
        ctx.fill();

        if (ptc.hero && dark) {
          ctx.beginPath();
          ctx.arc(pos.x, pos.y, ptc.radius * 2.5, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(' + pCol + ', ' + (a * 0.16).toFixed(3) + ')';
          ctx.fill();
        }
      }

      for (var j = 0; j < ripples.length; j++) {
        var rip = ripples[j];
        ctx.beginPath();
        ctx.arc(rip.x, rip.y, rip.radius, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(' + baseRGB + ', ' + (rip.alpha * (dark ? 0.24 : 0.14)).toFixed(3) + ')';
        ctx.lineWidth = 1.25;
        ctx.stroke();
      }
    }

    var lastTs = 0;
    function loop(ts) {
      if (!visible) {
        rafId = null;
        return;
      }
      var dt = lastTs ? Math.min(0.05, (ts - lastTs) / 1000) : 0.016;
      lastTs = ts;
      drawFrame(dt);
      rafId = window.requestAnimationFrame(loop);
    }

    function start() {
      if (prefersReduced) { drawFrame(0); return; }
      if (!rafId && visible) {
        lastTs = 0;
        rafId = window.requestAnimationFrame(loop);
      }
    }

    function stop() {
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
    }

    band.addEventListener('pointermove', function (e) {
      var rect = band.getBoundingClientRect();
      pointer.tx = e.clientX - rect.left;
      pointer.ty = e.clientY - rect.top;
      if (!pointer.active) {
        pointer.x = pointer.tx;
        pointer.y = pointer.ty;
      }
      pointer.active = true;
    }, { passive: true });

    band.addEventListener('pointerleave', function () {
      pointer.active = false;
    });

    band.addEventListener('click', function (e) {
      if (e.target && e.target.closest('a, button')) return;
      var rect = band.getBoundingClientRect();
      ripples.push({ x: e.clientX - rect.left, y: e.clientY - rect.top, radius: 12, alpha: 0.85 });
    });

    // Optional sync if the standalone 4-step denoise module fires
    window.addEventListener('site:denoise-pulse', function () {
      ripples.push({ x: W * 0.22, y: H * 0.5, radius: 18, alpha: 1.0 });
      for (var p = 0; p < particles.length; p++) {
        particles[p].u = (particles[p].u * 0.35) % 0.45;
      }
      if (prefersReduced) drawFrame(0);
    });

    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (entries) {
        visible = entries[0] ? entries[0].isIntersecting : true;
        if (visible) start();
        else stop();
      }, { threshold: 0.01 });
      io.observe(band);
    }
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) stop();
      else if (visible) start();
    });

    var themeBtn = document.getElementById('theme-toggle');
    if (themeBtn) {
      themeBtn.addEventListener('click', function () {
        if (prefersReduced) setTimeout(function () { drawFrame(0); }, 20);
      });
    }

    buildEntities();
    resize();
    window.addEventListener('resize', resize);
    start();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initFlowField);
  } else {
    initFlowField();
  }
})();
