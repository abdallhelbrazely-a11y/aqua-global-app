/* js/qr-cam.js - live camera QR scanning on the QR screen */
(function () {
  'use strict';
  var videoEl = null, stream = null, raf = 0, detector = null, busy = false, stopped = true;

  function $(id) { return document.getElementById(id); }

  function setMsg(text, kind) {
    var el = $('qr-cam-msg');
    if (!el) return;
    el.textContent = text || '';
    el.className = 'qr-cam-msg' + (kind ? ' ' + kind : '');
    el.style.display = text ? 'block' : 'none';
  }

  function stopCam() {
    stopped = true;
    if (raf) { cancelAnimationFrame(raf); raf = 0; }
    if (stream) {
      try { stream.getTracks().forEach(function (t) { t.stop(); }); } catch (e) {}
      stream = null;
    }
    if (videoEl) { try { videoEl.srcObject = null; } catch (e) {} }
    var wrap = $('qr-cam-wrap');
    if (wrap) wrap.classList.remove('on');
    var b = $('qr-cam-btn');
    if (b) { b.disabled = false; b.textContent = 'تشغيل الكاميرا'; }
  }

  function lookup(code) {
    var input = $('qr-code');
    var form = document.querySelector('form[data-form="qr-lookup"]');
    if (input) input.value = code;
    if (form) {
      if (typeof form.requestSubmit === 'function') form.requestSubmit();
      else form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    }
  }

  function onCode(text) {
    if (busy) return;
    var code = String(text || '').trim();
    if (!code) return;
    var m = code.match(/[?&](?:code|q)=([^&#]+)/);
    if (m) { try { code = decodeURIComponent(m[1]); } catch (e) {} }
    if (!code) return;
    busy = true;
    setMsg('تم قراءة الكود: ' + code, 'ok');
    stopCam();
    lookup(code);
    setTimeout(function () { busy = false; }, 800);
  }

  function loop() {
    if (stopped || !videoEl) return;
    raf = requestAnimationFrame(loop);
    if (videoEl.readyState < 2) return;
    if (detector) {
      detector.detect(videoEl).then(function (codes) {
        if (codes && codes.length) onCode(codes[0].rawValue);
      }).catch(function () {});
      return;
    }
    if (!window.jsQR) return;
    try {
      var c = $('qr-cam-canvas');
      if (!c) return;
      var w = videoEl.videoWidth || 0, h = videoEl.videoHeight || 0;
      if (!w || !h) return;
      if (c.width !== w) c.width = w;
      if (c.height !== h) c.height = h;
      var ctx = c.getContext('2d', { willReadFrequently: true });
      ctx.drawImage(videoEl, 0, 0, w, h);
      var img = ctx.getImageData(0, 0, w, h);
      var res = window.jsQR(img.data, w, h, { inversionAttempts: 'dontInvert' });
      if (res && res.data) onCode(res.data);
    } catch (e) {}
  }

  function startCam() {
    var btn = $('qr-cam-btn');
    if (!stopped) { stopCam(); setMsg('الكاميرا اتقفلت. تقدر تكتب الكود تحت.', ''); return; }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setMsg('المتصفح ده مش بيفتح الكاميرا من الصفحة. اكتب الكود تحت.', 'warn');
      return;
    }
    if (location.protocol !== 'https:' && location.hostname !== 'localhost' && location.hostname !== '127.0.0.1') {
      setMsg('الكاميرا بتشتغل على الرابط الآمن (https) بس.', 'warn');
      return;
    }
    setMsg('بندور على الكاميرا...', '');
    if (btn) btn.disabled = true;
    navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } }, audio: false })
      .then(function (s) {
        stream = s;
        stopped = false;
        videoEl = $('qr-video');
        var wrap = $('qr-cam-wrap');
        if (wrap) wrap.classList.add('on');
        if (videoEl) {
          videoEl.srcObject = s;
          var p = videoEl.play();
          if (p && p.catch) p.catch(function () {});
        }
        if (btn) { btn.disabled = false; btn.textContent = 'إيقاف الكاميرا'; }
        detector = null;
        if (window.BarcodeDetector) {
          try { detector = new window.BarcodeDetector({ formats: ['qr_code'] }); } catch (e) { detector = null; }
        }
        setMsg('وجّه الكاميرا ناحية الاستيكر...', '');
        loop();
      })
      .catch(function (err) {
        if (btn) btn.disabled = false;
        var n = (err && err.name) || '';
        if (n === 'NotAllowedError' || n === 'SecurityError') setMsg('انت رفضت إذن الكاميرا. افتح إعدادات المتصفح واسمح بالكاميرا للموقع، أو اكتب الكود تحت.', 'warn');
        else if (n === 'NotFoundError' || n === 'OverconstrainedError') setMsg('مفيش كاميرا متاحة على الجهاز ده. اكتب الكود تحت.', 'warn');
        else if (n === 'NotReadableError') setMsg('الكاميرا مشغولة بتطبيق تاني. اقفلها وجرب تاني، أو اكتب الكود تحت.', 'warn');
        else setMsg('معرفناش نفتح الكاميرا. اكتب الكود تحت.', 'warn');
      });
  }

  function panelHTML() {
    return '<div class="qr-cam">' +
      '<div id="qr-cam-wrap" class="qr-cam-wrap"><video id="qr-video" playsinline muted autoplay></video>' +
      '<canvas id="qr-cam-canvas" style="display:none"></canvas></div>' +
      '<button class="btn block qr-cam-btn" type="button" id="qr-cam-btn" data-act="qr-cam">تشغيل الكاميرا</button>' +
      '<div id="qr-cam-msg" class="qr-cam-msg" style="display:none"></div>' +
      '<div class="qr-cam-hint">أو اكتب الكود اللي على الاستيكر تحت</div></div>';
  }

  function mount() {
    var form = document.querySelector('form[data-form="qr-lookup"]');
    if (!form) { if (!stopped) stopCam(); return; }
    var host = form.parentNode;
    if (!host) return;
    if (!document.getElementById('qr-cam-wrap')) {
      var d = document.createElement('div');
      d.innerHTML = panelHTML();
      host.insertBefore(d.firstChild, form);
    }
    videoEl = $('qr-video');
    if (stream && videoEl && !videoEl.srcObject) {
      videoEl.srcObject = stream;
      var p2 = videoEl.play();
      if (p2 && p2.catch) p2.catch(function () {});
    }
  }

  document.addEventListener('click', function (e) {
    var t = e.target && e.target.closest ? e.target.closest('[data-act="qr-cam"]') : null;
    if (t) { e.preventDefault(); startCam(); }
  }, true);

  window.addEventListener('pagehide', stopCam);

  function hook() {
    if (typeof window.render !== 'function' || window.render.__qrCam) return;
    var prev = window.render;
    var wrapped = function () {
      var r = prev.apply(this, arguments);
      try { setTimeout(mount, 0); } catch (e) {}
      return r;
    };
    wrapped.__qrCam = true;
    window.render = wrapped;
  }
  hook();
  setTimeout(mount, 500);
  window.aquaQrCam = { start: startCam, stop: stopCam, mount: mount };
})();
