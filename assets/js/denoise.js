/* ============================================================
   Tong Zhao — Portrait 10-Step Diffusion Denoise Easter Egg
   Standalone module · Zero dependencies · Pixel-exact flow mix
   with automatic fallback for local file:// preview
   ============================================================ */
(function () {
  'use strict';

  var TOTAL_STEPS = 10;
  var STEP_MS = 185;

  function initPhotoDenoise() {
    var stage = document.getElementById('photo-stage');
    var img = stage && stage.querySelector('.intro-photo');
    var canvas = document.getElementById('photo-denoise');
    var hud = document.getElementById('photo-hud');
    var btn = document.getElementById('denoise-btn');
    if (!stage || !img || !canvas || !btn) return;

    var ctx = canvas.getContext('2d');
    if (!ctx) return;

    var txtEl = btn.querySelector('.dp-txt');
    var timers = [];
    var activeRunId = 0;

    // Offscreen work buffers (created lazily)
    var lowCanvas = null, lowCtx = null;
    var tmpCanvas = null, tmpCtx = null;
    var coarseNoise = null; // 4x4 block-correlated latent-like Gaussian noise
    var fineNoise = null;   // per-pixel Gaussian noise

    function randn() {
      var u = 0, v = 0;
      while (u === 0) u = Math.random();
      while (v === 0) v = Math.random();
      return Math.sqrt(-2.0 * Math.log(u)) * Math.cos(2.0 * Math.PI * v);
    }

    function generateNoiseFields(w, h) {
      var n = w * h * 3;
      fineNoise = new Float32Array(n);
      coarseNoise = new Float32Array(n);

      // Fine pixel-level RGB Gaussian noise
      for (var i = 0; i < n; i++) {
        fineNoise[i] = randn();
      }

      // Coarse 4x4 latent-like Gaussian blocks (emulates early latent-diffusion structure)
      var bw = Math.ceil(w / 4);
      var bh = Math.ceil(h / 4);
      var blocks = new Float32Array(bw * bh * 3);
      for (var b = 0; b < blocks.length; b++) {
        blocks[b] = randn();
      }
      for (var y = 0; y < h; y++) {
        var by = (y >> 2) * bw;
        for (var x = 0; x < w; x++) {
          var bi = (by + (x >> 2)) * 3;
          var pi = (y * w + x) * 3;
          coarseNoise[pi]     = blocks[bi];
          coarseNoise[pi + 1] = blocks[bi + 1];
          coarseNoise[pi + 2] = blocks[bi + 2];
        }
      }
    }

    function ensureBuffers(w, h) {
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      if (!lowCanvas) {
        lowCanvas = document.createElement('canvas');
        lowCtx = lowCanvas.getContext('2d');
      }
      if (!tmpCanvas) {
        tmpCanvas = document.createElement('canvas');
        tmpCtx = tmpCanvas.getContext('2d');
      }
      if (tmpCanvas.width !== w || tmpCanvas.height !== h) {
        tmpCanvas.width = w;
        tmpCanvas.height = h;
      }
    }

    // Build a low-pass filtered version of the portrait at step k (0 -> coarsest, 10 -> crisp)
    function getPortraitPixels(w, h, stepIdx) {
      if (!img.complete || !img.naturalWidth) return null;
      // Progressive spatial frequency schedule: coarse silhouette early -> crisp details late
      var factors = [0.06, 0.08, 0.11, 0.16, 0.22, 0.32, 0.46, 0.64, 0.82, 0.94, 1.0];
      var f = factors[Math.min(stepIdx, factors.length - 1)];
      var lw = Math.max(8, Math.round(w * f));
      var lh = Math.max(8, Math.round(h * f));

      if (f < 0.99) {
        lowCanvas.width = lw;
        lowCanvas.height = lh;
        lowCtx.imageSmoothingEnabled = true;
        lowCtx.clearRect(0, 0, lw, lh);
        lowCtx.drawImage(img, 0, 0, lw, lh);

        tmpCtx.imageSmoothingEnabled = true;
        tmpCtx.clearRect(0, 0, w, h);
        tmpCtx.drawImage(lowCanvas, 0, 0, lw, lh, 0, 0, w, h);
      } else {
        tmpCtx.clearRect(0, 0, w, h);
        tmpCtx.drawImage(img, 0, 0, w, h);
      }

      try {
        return tmpCtx.getImageData(0, 0, w, h).data;
      } catch (err) {
        return null; // CORS taint fallback (e.g. file://)
      }
    }

    function renderStep(w, h, stepIdx) {
      var sigma = (TOTAL_STEPS - stepIdx) / TOTAL_STEPS; // 1.0 -> 0.0
      var cleanData = getPortraitPixels(w, h, stepIdx);

      // Noise mixing weight: pure Gaussian at step 0, smooth decay to 0 at step 10
      var alpha = Math.pow(sigma, 1.25);
      // Blend coarse latent noise early -> fine grain late
      var coarseW = sigma * sigma;
      var fineW = Math.sqrt(Math.max(0, 1 - coarseW * coarseW));

      if (cleanData) {
        img.style.filter = '';
        var out = ctx.createImageData(w, h);
        var dst = out.data;
        var sigW = 1 - alpha;
        var noiseGain = 68;

        for (var p = 0, q = 0, len = w * h; p < len; p++, q += 4) {
          var ni = p * 3;
          var nr = coarseNoise[ni]     * coarseW + fineNoise[ni]     * fineW;
          var ng = coarseNoise[ni + 1] * coarseW + fineNoise[ni + 1] * fineW;
          var nb = coarseNoise[ni + 2] * coarseW + fineNoise[ni + 2] * fineW;

          var cr = 128 + nr * noiseGain;
          var cg = 128 + ng * noiseGain;
          var cb = 128 + nb * noiseGain;

          var r = cleanData[q]     * sigW + cr * alpha;
          var g = cleanData[q + 1] * sigW + cg * alpha;
          var b = cleanData[q + 2] * sigW + cb * alpha;

          dst[q]     = r < 0 ? 0 : (r > 255 ? 255 : r | 0);
          dst[q + 1] = g < 0 ? 0 : (g > 255 ? 255 : g | 0);
          dst[q + 2] = b < 0 ? 0 : (b > 255 ? 255 : b | 0);
          dst[q + 3] = 255;
        }
        ctx.putImageData(out, 0, 0);
        canvas.style.opacity = stepIdx === TOTAL_STEPS ? '0' : '1';
      } else {
        // Fallback when file:// blocks getImageData: progressive blur on <img> + Gaussian noise canvas
        var blurPx = sigma * 14;
        img.style.filter = blurPx > 0.1 ? ('blur(' + blurPx.toFixed(1) + 'px)') : '';
        var fb = ctx.createImageData(w, h);
        var fdst = fb.data;
        for (var i = 0, j = 0, total = w * h; i < total; i++, j += 4) {
          var k = i * 3;
          var r2 = 128 + (coarseNoise[k] * coarseW + fineNoise[k] * fineW) * 66;
          var g2 = 128 + (coarseNoise[k + 1] * coarseW + fineNoise[k + 1] * fineW) * 66;
          var b2 = 128 + (coarseNoise[k + 2] * coarseW + fineNoise[k + 2] * fineW) * 66;
          fdst[j]     = r2 < 0 ? 0 : (r2 > 255 ? 255 : r2 | 0);
          fdst[j + 1] = g2 < 0 ? 0 : (g2 > 255 ? 255 : g2 | 0);
          fdst[j + 2] = b2 < 0 ? 0 : (b2 > 255 ? 255 : b2 | 0);
          fdst[j + 3] = 255;
        }
        ctx.putImageData(fb, 0, 0);
        canvas.style.opacity = alpha.toFixed(3);
      }
    }

    function clearTimers() {
      for (var i = 0; i < timers.length; i++) clearTimeout(timers[i]);
      timers = [];
    }

    function finish() {
      activeRunId = 0;
      clearTimers();
      img.style.filter = '';
      canvas.style.opacity = '0';
      stage.classList.remove('is-sampling', 'is-done');
      if (hud) hud.classList.remove('is-open', 'is-done');
      btn.classList.remove('is-running');
      if (txtEl) txtEl.textContent = 'Denoise me';
    }

    function runSampling() {
      clearTimers();
      var runId = ++activeRunId;

      var rect = img.getBoundingClientRect();
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      var w = Math.max(80, Math.round((rect.width || 165) * dpr));
      var h = Math.max(80, Math.round((rect.height || 158) * dpr));
      ensureBuffers(w, h);
      generateNoiseFields(w, h);

      stage.classList.add('is-sampling');
      stage.classList.remove('is-done');
      btn.classList.add('is-running');
      if (txtEl) txtEl.textContent = 'Sampling...';

      if (hud) {
        hud.innerHTML =
          '<span class="ph-txt">0/' + TOTAL_STEPS + ' · \u03c3=1.0</span>' +
          '<span class="ph-bar"><span class="ph-fill"></span></span>';
        hud.classList.remove('is-done');
        hud.classList.add('is-open');
      }

      // Gently pulse the standalone flow backdrop if present
      try {
        window.dispatchEvent(new CustomEvent('site:denoise-pulse'));
      } catch (e) { /* noop */ }

      for (var s = 0; s <= TOTAL_STEPS; s++) {
        (function (step) {
          var tId = setTimeout(function () {
            if (activeRunId !== runId) return;

            // Slightly refresh fine grain each step so discrete ODE steps feel alive
            if (step > 0 && step < TOTAL_STEPS) {
              for (var i = 0; i < fineNoise.length; i += 3) {
                fineNoise[i]     = fineNoise[i] * 0.55 + randn() * 0.83;
                fineNoise[i + 1] = fineNoise[i + 1] * 0.55 + randn() * 0.83;
                fineNoise[i + 2] = fineNoise[i + 2] * 0.55 + randn() * 0.83;
              }
            }

            renderStep(w, h, step);

            var sigma = ((TOTAL_STEPS - step) / TOTAL_STEPS).toFixed(1);
            if (hud) {
              var tEl = hud.querySelector('.ph-txt');
              var fEl = hud.querySelector('.ph-fill');
              if (tEl) {
                tEl.textContent = step === TOTAL_STEPS ? 'Clean \u2713' : (step + '/' + TOTAL_STEPS + ' \u00b7 \u03c3=' + sigma);
              }
              if (fEl) {
                fEl.style.width = ((step / TOTAL_STEPS) * 100) + '%';
              }
            }

            if (step === TOTAL_STEPS) {
              stage.classList.add('is-done');
              if (hud) hud.classList.add('is-done');
              if (txtEl) txtEl.textContent = 'Fresh!';
              var endId = setTimeout(function () {
                if (activeRunId !== runId) return;
                finish();
              }, 680);
              timers.push(endId);
            }
          }, step * STEP_MS);
          timers.push(tId);
        })(s);
      }
    }

    btn.addEventListener('click', runSampling);
    stage.addEventListener('click', runSampling);
    stage.setAttribute('title', 'Click to denoise me');
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initPhotoDenoise);
  } else {
    initPhotoDenoise();
  }
})();
