/* ============================================================
   Tong Zhao — "4-Step Denoise" Diffusion Sampling Easter Egg
   Standalone module · Zero dependencies · Light & dark adaptive
   ============================================================ */
(function () {
  'use strict';

  var prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function isDark() {
    return document.documentElement.getAttribute('data-theme') === 'dark';
  }

  function initFourStepDenoise() {
    var btn = document.getElementById('denoise-btn');
    if (!btn) return;

    function getFilterTargets() {
      var list = [];
      document.querySelectorAll('.wrap').forEach(function (el) { list.push(el); });
      return list;
    }

    var overlay = null, noiseCanvas = null, nctx = null, hud = null;
    var activeRunId = 0;
    var noiseRaf = null;
    var timers = [];

    // 4-step noise schedule (matching eDMD: 1.00 -> 0.90 -> 0.75 -> 0.50 -> 0.00)
    var STEPS = [
      { idx: 0, sigma: '1.00', opacity: 0.86, blur: 15.0, sat: 0.65, scale: 4, hold: 420 },
      { idx: 1, sigma: '0.90', opacity: 0.56, blur: 8.5,  sat: 0.78, scale: 3, hold: 410 },
      { idx: 2, sigma: '0.75', opacity: 0.30, blur: 4.0,  sat: 0.88, scale: 2, hold: 410 },
      { idx: 3, sigma: '0.50', opacity: 0.13, blur: 1.4,  sat: 0.95, scale: 2, hold: 390 },
      { idx: 4, sigma: '0.00', opacity: 0.00, blur: 0.0,  sat: 1.00, scale: 1, hold: 780 }
    ];

    function ensureElements() {
      if (overlay) return;
      overlay = document.createElement('div');
      overlay.id = 'denoise-overlay';
      overlay.setAttribute('aria-hidden', 'true');

      noiseCanvas = document.createElement('canvas');
      noiseCanvas.className = 'denoise-noise';
      overlay.appendChild(noiseCanvas);
      nctx = noiseCanvas.getContext('2d');

      hud = document.createElement('div');
      hud.id = 'denoise-hud';
      hud.setAttribute('role', 'status');
      hud.setAttribute('aria-live', 'polite');
      hud.innerHTML =
        '<span class="dh-dot-wrap">' +
          '<span class="dh-step" data-i="1"></span>' +
          '<span class="dh-step" data-i="2"></span>' +
          '<span class="dh-step" data-i="3"></span>' +
          '<span class="dh-step" data-i="4"></span>' +
        '</span>' +
        '<span class="dh-label"></span>' +
        '<span class="dh-sigma"></span>' +
        '<span class="dh-bar"><span class="dh-fill"></span></span>';

      document.body.appendChild(overlay);
      document.body.appendChild(hud);

      overlay.addEventListener('click', cancelDenoise);
      document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && activeRunId) cancelDenoise();
      });
    }

    var rngState = 0x9e3779b9;
    function renderNoiseFrame(scale) {
      if (!nctx || !noiseCanvas) return;
      var vw = window.innerWidth || 1024;
      var vh = window.innerHeight || 768;
      var cw = Math.max(80, Math.min(460, Math.ceil(vw / (scale * 2))));
      var ch = Math.max(60, Math.min(340, Math.ceil(vh / (scale * 2))));
      if (noiseCanvas.width !== cw || noiseCanvas.height !== ch) {
        noiseCanvas.width = cw;
        noiseCanvas.height = ch;
      }

      var img = nctx.createImageData(cw, ch);
      var buf32 = new Uint32Array(img.data.buffer);
      var dark = isDark();
      var base = dark ? 28 : 226;
      var spread = dark ? 52 : 58;
      var s = rngState;

      for (var i = 0, len = buf32.length; i < len; i++) {
        s ^= s << 13; s ^= s >>> 17; s ^= s << 5;
        var a = (s & 255) / 255;
        s ^= s << 13; s ^= s >>> 17; s ^= s << 5;
        var b = (s & 255) / 255;
        var g = (a + b - 1) * spread;
        var v = Math.max(0, Math.min(255, (base + g) | 0));
        var r = Math.max(0, Math.min(255, v - (dark ? 4 : 5)));
        var bl = Math.max(0, Math.min(255, v + (dark ? 8 : 5)));
        buf32[i] = (255 << 24) | (bl << 16) | (v << 8) | r;
      }
      rngState = s || 0x12345678;
      nctx.putImageData(img, 0, 0);
    }

    function setPageFilter(blurPx, sat) {
      var val = blurPx > 0.05 ? ('blur(' + blurPx.toFixed(1) + 'px) saturate(' + sat.toFixed(2) + ')') : '';
      getFilterTargets().forEach(function (el) { el.style.filter = val; });
    }

    function clearTimers() {
      for (var i = 0; i < timers.length; i++) clearTimeout(timers[i]);
      timers = [];
      if (noiseRaf) {
        window.cancelAnimationFrame(noiseRaf);
        noiseRaf = null;
      }
    }

    function cancelDenoise() {
      activeRunId = 0;
      clearTimers();
      setPageFilter(0, 1);
      getFilterTargets().forEach(function (el) { el.classList.remove('is-denoising'); });
      if (overlay) {
        overlay.classList.remove('is-open');
        overlay.style.opacity = '0';
      }
      if (hud) hud.classList.remove('is-open', 'is-done');
      btn.classList.remove('is-running');
    }

    function runDenoise() {
      ensureElements();
      clearTimers();
      var runId = ++activeRunId;

      getFilterTargets().forEach(function (el) { el.classList.add('is-denoising'); });
      btn.classList.add('is-running');

      overlay.classList.add('is-open');
      hud.classList.remove('is-done');
      hud.classList.add('is-open');

      try {
        window.dispatchEvent(new CustomEvent('site:denoise-pulse'));
      } catch (e) { /* IE fallback not needed */ }

      var currentScale = STEPS[0].scale;
      var lastNoiseTime = 0;
      function tickNoise(ts) {
        if (activeRunId !== runId) return;
        if (!lastNoiseTime || ts - lastNoiseTime > 42) {
          renderNoiseFrame(currentScale);
          lastNoiseTime = ts;
        }
        noiseRaf = window.requestAnimationFrame(tickNoise);
      }

      if (prefersReduced) {
        renderNoiseFrame(2);
      } else {
        noiseRaf = window.requestAnimationFrame(tickNoise);
      }

      var elapsed = 0;
      STEPS.forEach(function (st) {
        var tId = setTimeout(function () {
          if (activeRunId !== runId) return;
          currentScale = st.scale;
          if (st.opacity > 0) renderNoiseFrame(st.scale);

          overlay.style.opacity = String(st.opacity);
          setPageFilter(st.blur, st.sat);

          var labelEl = hud.querySelector('.dh-label');
          var sigmaEl = hud.querySelector('.dh-sigma');
          var fillEl = hud.querySelector('.dh-fill');
          if (labelEl) {
            labelEl.textContent = st.idx === 4 ? 'Delivered' : ('Step ' + st.idx + '/4');
          }
          if (sigmaEl) {
            sigmaEl.textContent = '\u03c3 = ' + st.sigma;
          }
          if (fillEl) {
            fillEl.style.width = (st.idx * 25) + '%';
          }
          hud.querySelectorAll('.dh-step').forEach(function (dot) {
            var n = Number(dot.getAttribute('data-i'));
            dot.classList.toggle('is-lit', n <= st.idx);
          });

          if (st.idx === 4) {
            hud.classList.add('is-done');
            if (noiseRaf) {
              window.cancelAnimationFrame(noiseRaf);
              noiseRaf = null;
            }
            overlay.classList.remove('is-open');
            var endId = setTimeout(function () {
              if (activeRunId !== runId) return;
              cancelDenoise();
            }, st.hold);
            timers.push(endId);
          }
        }, elapsed);
        timers.push(tId);
        elapsed += st.hold;
      });
    }

    btn.addEventListener('click', runDenoise);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initFourStepDenoise);
  } else {
    initFourStepDenoise();
  }
})();
