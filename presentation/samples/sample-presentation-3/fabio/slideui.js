/* SlideUI: scala la slide a 16:9, gestisce gli step e le formule MathJax.
   Versione di questo deck (Moral Machine), estesa rispetto al runtime di base
   di pmaker.html con:
   - pittogrammi condivisi (#mm-man, #mm-girl, ...), iniettati in ogni slide;
   - contatore a forma di strada nei 60px in basso (solo in Present/Export);
   - numeri che scorrono: <span data-count="25594686" data-dec="0">;
   - anteprima (showAll): tutti gli step visibili e animazioni già concluse;
   - window.__SLIDEUI.step = k per aprire la slide allo step k (per i test). */
(function slideRuntime() {
  var opts = window.__SLIDEUI || {};   // {showAll, atEnd, index, total, step} iniettato dall'editor / player
  var items = [], values = [], cur = -1;

  /* ---- Configurazione del deck: da aggiornare se si aggiungono o spostano slide ----
     I numeri sono posizioni nel deck intero (christian/ poi fabio/), non i prefissi dei
     file. Il blocco deve essere identico in christian/slideui.js e fabio/slideui.js. */
  var DECK = {
    main: 19,                         // slide principali; le successive sono di riserva
    exits: [[2, 'Problem'], [3, 'Experiment'], [5, 'Method'], [9, 'Results'],
            [11, 'Survey'], [14, 'Cultures'], [18, 'Critique'], [19, 'End']],
    speakers: [[1, 'A'], [11, 'B']]   // prima slide di ciascun relatore
  };

  function fit() {
    var s = Math.min(window.innerWidth / 1280, window.innerHeight / 720);
    document.documentElement.style.setProperty('--slide-scale', s);
  }
  function setStep(i) {
    cur = i;
    var limit = i >= 0 ? values[i] : -Infinity;
    items.forEach(function (it) {
      var show = it.n <= limit;
      it.el.classList.toggle('step-visible', show);
      it.el.classList.toggle('step-hidden', !show);
    });
    runCounts();
    document.dispatchEvent(new CustomEvent('slideui:step', { detail: { step: i >= 0 ? values[i] : 0 } }));
  }
  function notify(action) {
    if (window.parent !== window) window.parent.postMessage({ slideui: action }, '*');
  }
  function handleKey(key) {
    if (opts.showAll) return false;
    if (key === 'ArrowRight' || key === ' ' || key === 'PageDown' || key === 'Enter') {
      if (cur < values.length - 1) setStep(cur + 1); else notify('next');
      return true;
    }
    if (key === 'ArrowLeft' || key === 'PageUp') {
      if (cur >= 0) setStep(cur - 1); else notify('prev');
      return true;
    }
    if (key === 'Escape') { notify('exit'); return true; }
    return false;
  }
  function loadMath() {
    if (window.MathJax || !/\\\(|\\\[|\$/.test(document.body.textContent)) return;
    window.MathJax = { tex: {
      inlineMath: [['$', '$'], ['\\(', '\\)']],
      displayMath: [['$$', '$$'], ['\\[', '\\]']]
    } };
    var s = document.createElement('script');
    s.src = 'https://cdn.jsdelivr.net/npm/mathjax@3/es5/tex-chtml.js';
    s.async = true;
    document.head.appendChild(s);
  }

  /* ---- Numeri che scorrono ---- */
  function fmt(v, dec) {
    return v.toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec });
  }
  function runCounts() {
    var instant = document.documentElement.classList.contains('instant');
    Array.prototype.forEach.call(document.querySelectorAll('[data-count]'), function (el) {
      var to = parseFloat(el.getAttribute('data-count')), dec = parseInt(el.getAttribute('data-dec') || '0', 10);
      var from = parseFloat(el.getAttribute('data-from') || '0');
      var visible = !el.closest('.step-hidden');
      if (!visible) { el._shown = false; el.textContent = fmt(from, dec); return; }
      if (el._shown) return;
      el._shown = true;
      if (instant) { el.textContent = fmt(to, dec); return; }
      var dur = parseFloat(el.getAttribute('data-dur') || '1400'), delay = parseFloat(el.getAttribute('data-delay') || '0');
      var t0 = null, token = (el._tok = (el._tok || 0) + 1);
      el.textContent = fmt(from, dec);
      function frame(t) {
        if (token !== el._tok || !el._shown) return;
        if (t0 === null) t0 = t + delay;
        var k = Math.max(0, Math.min(1, (t - t0) / dur));
        var e = 1 - Math.pow(1 - k, 3);
        el.textContent = fmt(from + (to - from) * e, dec);
        if (k < 1) requestAnimationFrame(frame);
      }
      requestAnimationFrame(frame);
    });
  }

  /* ---- Pittogrammi condivisi ---- */
  var SPRITE = [
    '<svg id="mm-sprite" width="0" height="0" style="position:absolute" aria-hidden="true">',
    // persone (viewBox 40x80, piedi in basso)
    '<symbol id="mm-man" viewBox="0 0 40 80"><rect x="12" y="50" width="7" height="30" rx="2" fill="#2b3a55"/><rect x="21" y="50" width="7" height="30" rx="2" fill="#2b3a55"/><rect x="9" y="23" width="22" height="31" rx="7" fill="#e4572e"/><rect x="4" y="25" width="7" height="22" rx="3.5" fill="#d1462a"/><rect x="29" y="25" width="7" height="22" rx="3.5" fill="#d1462a"/><circle cx="20" cy="13" r="9" fill="#f1c27d"/><path d="M11 12 a9 9 0 0 1 18 0 q-4 -3 -9 -3 t-9 3z" fill="#4a3226"/></symbol>',
    '<symbol id="mm-woman" viewBox="0 0 40 80"><path d="M13 22 h14 l7 36 h-28z" fill="#e94f8a"/><rect x="13" y="56" width="5" height="24" rx="2" fill="#e0a96d"/><rect x="22" y="56" width="5" height="24" rx="2" fill="#e0a96d"/><rect x="4" y="24" width="6" height="21" rx="3" fill="#e0a96d"/><rect x="30" y="24" width="6" height="21" rx="3" fill="#e0a96d"/><path d="M10 14 a10 10 0 0 1 20 0 v12 h-4 v-8 h-12 v8 h-4z" fill="#7a3b1e"/><circle cx="20" cy="14" r="8.5" fill="#f1c27d"/><path d="M11.5 13 a8.5 8.5 0 0 1 17 0 q-8 -4 -17 0z" fill="#7a3b1e"/></symbol>',
    '<symbol id="mm-oldman" viewBox="0 0 40 80"><rect x="12" y="50" width="7" height="30" rx="2" fill="#5b5b66"/><rect x="21" y="50" width="7" height="30" rx="2" fill="#5b5b66"/><rect x="9" y="24" width="22" height="30" rx="7" fill="#8a7b5c"/><rect x="29" y="26" width="7" height="20" rx="3.5" fill="#7a6b4c"/><rect x="4" y="26" width="7" height="20" rx="3.5" fill="#7a6b4c"/><rect x="34" y="44" width="2.6" height="36" rx="1.3" fill="#6b4a2b"/><circle cx="20" cy="14" r="9" fill="#f1c27d"/><path d="M11 15 a9 9 0 0 1 2 -7 q7 3 14 0 a9 9 0 0 1 2 7 q-2 -3 -3 -2 h-12 q-1 -1 -3 2z" fill="#e8e8e8"/><rect x="13" y="13" width="14" height="3" rx="1.5" fill="none" stroke="#333" stroke-width="1.2"/></symbol>',
    '<symbol id="mm-oldwoman" viewBox="0 0 40 80"><path d="M13 23 h14 l6 37 h-26z" fill="#7d6aa8"/><rect x="13" y="58" width="5" height="22" rx="2" fill="#e0a96d"/><rect x="22" y="58" width="5" height="22" rx="2" fill="#e0a96d"/><rect x="4" y="25" width="6" height="20" rx="3" fill="#6b5a94"/><rect x="30" y="25" width="6" height="20" rx="3" fill="#6b5a94"/><rect x="3" y="43" width="2.6" height="37" rx="1.3" fill="#6b4a2b"/><circle cx="20" cy="6" r="5" fill="#e3e3e3"/><circle cx="20" cy="15" r="8.5" fill="#f1c27d"/><path d="M11.5 14 a8.5 8.5 0 0 1 17 0 q-8 -5 -17 0z" fill="#e3e3e3"/></symbol>',
    '<symbol id="mm-boy" viewBox="0 0 40 80"><rect x="12" y="54" width="7" height="26" rx="2" fill="#3b6fd8"/><rect x="21" y="54" width="7" height="26" rx="2" fill="#3b6fd8"/><rect x="9" y="33" width="22" height="25" rx="7" fill="#2bb673"/><rect x="4" y="35" width="7" height="18" rx="3.5" fill="#24a065"/><rect x="29" y="35" width="7" height="18" rx="3.5" fill="#24a065"/><circle cx="20" cy="18" r="14" fill="#f1c27d"/><path d="M6 17 a14 14 0 0 1 28 0 q-7 -6 -14 -4 t-14 4z" fill="#5a3a1f"/></symbol>',
    '<symbol id="mm-girl" viewBox="0 0 40 80"><path d="M13 32 h14 l7 28 h-28z" fill="#f4b400"/><rect x="13" y="58" width="5" height="22" rx="2" fill="#e0a96d"/><rect x="22" y="58" width="5" height="22" rx="2" fill="#e0a96d"/><circle cx="5" cy="16" r="5" fill="#a0522d"/><circle cx="35" cy="16" r="5" fill="#a0522d"/><circle cx="20" cy="18" r="14" fill="#f1c27d"/><path d="M6 17 a14 14 0 0 1 28 0 q-14 -8 -28 0z" fill="#a0522d"/></symbol>',
    '<symbol id="mm-pregnant" viewBox="0 0 40 80"><rect x="13" y="56" width="5" height="24" rx="2" fill="#e0a96d"/><rect x="22" y="56" width="5" height="24" rx="2" fill="#e0a96d"/><path d="M13 22 h14 l7 36 h-28z" fill="#9b59b6"/><ellipse cx="27" cy="42" rx="9" ry="10" fill="#9b59b6"/><rect x="4" y="24" width="6" height="21" rx="3" fill="#e0a96d"/><path d="M10 14 a10 10 0 0 1 20 0 v12 h-4 v-8 h-12 v8 h-4z" fill="#3b2314"/><circle cx="20" cy="14" r="8.5" fill="#f1c27d"/><path d="M11.5 13 a8.5 8.5 0 0 1 17 0 q-8 -4 -17 0z" fill="#3b2314"/></symbol>',
    '<symbol id="mm-stroller" viewBox="0 0 40 80"><path d="M38 30 l-5 18" stroke="#1e293b" stroke-width="2.6" stroke-linecap="round"/><path d="M4 50 a16 16 0 0 1 16 -16 v16z" fill="#1d4ed8"/><rect x="3" y="48" width="32" height="14" rx="7" fill="#3b82f6"/><circle cx="21" cy="47" r="6" fill="#f1c27d"/><circle cx="10" cy="70" r="7" fill="#1e293b"/><circle cx="29" cy="70" r="7" fill="#1e293b"/><circle cx="10" cy="70" r="2.4" fill="#cbd5e1"/><circle cx="29" cy="70" r="2.4" fill="#cbd5e1"/></symbol>',
    '<symbol id="mm-mdoctor" viewBox="0 0 40 80"><rect x="12" y="50" width="7" height="30" rx="2" fill="#2b3a55"/><rect x="21" y="50" width="7" height="30" rx="2" fill="#2b3a55"/><rect x="9" y="23" width="22" height="33" rx="7" fill="#f8fafc" stroke="#94a3b8" stroke-width="1.2"/><rect x="4" y="25" width="7" height="22" rx="3.5" fill="#f1f5f9" stroke="#94a3b8" stroke-width="1"/><rect x="29" y="25" width="7" height="22" rx="3.5" fill="#f1f5f9" stroke="#94a3b8" stroke-width="1"/><path d="M15 25 q5 13 10 0" stroke="#334155" stroke-width="1.6" fill="none"/><path d="M23.5 37 h5 M26 34.5 v5" stroke="#dc2626" stroke-width="2"/><circle cx="20" cy="13" r="9" fill="#f1c27d"/><path d="M11 12 a9 9 0 0 1 18 0 q-4 -3 -9 -3 t-9 3z" fill="#4a3226"/></symbol>',
    '<symbol id="mm-fdoctor" viewBox="0 0 40 80"><rect x="13" y="56" width="5" height="24" rx="2" fill="#e0a96d"/><rect x="22" y="56" width="5" height="24" rx="2" fill="#e0a96d"/><path d="M13 22 h14 l7 36 h-28z" fill="#f8fafc" stroke="#94a3b8" stroke-width="1.2"/><rect x="4" y="24" width="6" height="21" rx="3" fill="#f1f5f9" stroke="#94a3b8" stroke-width="1"/><rect x="30" y="24" width="6" height="21" rx="3" fill="#f1f5f9" stroke="#94a3b8" stroke-width="1"/><path d="M16 24 q4 12 8 0" stroke="#334155" stroke-width="1.6" fill="none"/><path d="M23 38 h5 M25.5 35.5 v5" stroke="#dc2626" stroke-width="2"/><path d="M10 14 a10 10 0 0 1 20 0 v12 h-4 v-8 h-12 v8 h-4z" fill="#111827"/><circle cx="20" cy="14" r="8.5" fill="#f1c27d"/><path d="M11.5 13 a8.5 8.5 0 0 1 17 0 q-8 -4 -17 0z" fill="#111827"/></symbol>',
    '<symbol id="mm-mathlete" viewBox="0 0 40 80"><rect x="13" y="52" width="6" height="28" rx="2" fill="#f1c27d"/><rect x="21" y="52" width="6" height="28" rx="2" fill="#f1c27d"/><rect x="12" y="48" width="16" height="10" rx="2" fill="#1e3a8a"/><rect x="11" y="23" width="18" height="29" rx="6" fill="#0ea5e9"/><rect x="5" y="25" width="6" height="22" rx="3" fill="#f1c27d"/><rect x="29" y="25" width="6" height="22" rx="3" fill="#f1c27d"/><circle cx="20" cy="13" r="9" fill="#f1c27d"/><path d="M11 12 a9 9 0 0 1 18 0 q-4 -3 -9 -3 t-9 3z" fill="#4a3226"/><rect x="11" y="9" width="18" height="3" rx="1.5" fill="#ef4444"/></symbol>',
    '<symbol id="mm-fathlete" viewBox="0 0 40 80"><rect x="13" y="52" width="5.5" height="28" rx="2" fill="#e0a96d"/><rect x="21.5" y="52" width="5.5" height="28" rx="2" fill="#e0a96d"/><rect x="12" y="47" width="16" height="9" rx="2" fill="#1e3a8a"/><path d="M13 23 h14 l2 26 h-18z" fill="#0ea5e9"/><rect x="5" y="25" width="6" height="21" rx="3" fill="#e0a96d"/><rect x="29" y="25" width="6" height="21" rx="3" fill="#e0a96d"/><path d="M28 10 q8 4 4 14" stroke="#7a3b1e" stroke-width="4" fill="none" stroke-linecap="round"/><circle cx="20" cy="14" r="8.5" fill="#f1c27d"/><path d="M11.5 13 a8.5 8.5 0 0 1 17 0 q-8 -4 -17 0z" fill="#7a3b1e"/><rect x="11.5" y="9" width="17" height="3" rx="1.5" fill="#ef4444"/></symbol>',
    '<symbol id="mm-mexec" viewBox="0 0 40 80"><rect x="12" y="50" width="7" height="30" rx="2" fill="#111827"/><rect x="21" y="50" width="7" height="30" rx="2" fill="#111827"/><rect x="9" y="23" width="22" height="31" rx="7" fill="#1f2937"/><path d="M16 23 l4 9 l4 -9z" fill="#f8fafc"/><path d="M19 26 h2 l1 9 l-2 3 l-2 -3z" fill="#dc2626"/><rect x="4" y="25" width="7" height="22" rx="3.5" fill="#1f2937"/><rect x="29" y="25" width="7" height="22" rx="3.5" fill="#1f2937"/><rect x="30" y="46" width="10" height="10" rx="1.5" fill="#7c4a1e"/><circle cx="20" cy="13" r="9" fill="#f1c27d"/><path d="M11 12 a9 9 0 0 1 18 0 q-4 -3 -9 -3 t-9 3z" fill="#1f2937"/></symbol>',
    '<symbol id="mm-fexec" viewBox="0 0 40 80"><rect x="13" y="56" width="5" height="24" rx="2" fill="#e0a96d"/><rect x="22" y="56" width="5" height="24" rx="2" fill="#e0a96d"/><path d="M13 22 h14 l5 36 h-24z" fill="#1f2937"/><path d="M16 22 l4 8 l4 -8z" fill="#f8fafc"/><rect x="4" y="24" width="6" height="21" rx="3" fill="#1f2937"/><rect x="30" y="24" width="6" height="21" rx="3" fill="#1f2937"/><rect x="30" y="44" width="10" height="10" rx="1.5" fill="#7c4a1e"/><path d="M10 14 a10 10 0 0 1 20 0 v8 h-4 v-6 h-12 v6 h-4z" fill="#d4a017"/><circle cx="20" cy="14" r="8.5" fill="#f1c27d"/><path d="M11.5 13 a8.5 8.5 0 0 1 17 0 q-8 -4 -17 0z" fill="#d4a017"/></symbol>',
    '<symbol id="mm-mlarge" viewBox="0 0 40 80"><rect x="11" y="52" width="8" height="28" rx="2" fill="#2b3a55"/><rect x="21" y="52" width="8" height="28" rx="2" fill="#2b3a55"/><ellipse cx="20" cy="40" rx="17" ry="17" fill="#e4572e"/><rect x="0" y="27" width="7" height="20" rx="3.5" fill="#d1462a"/><rect x="33" y="27" width="7" height="20" rx="3.5" fill="#d1462a"/><circle cx="20" cy="13" r="9" fill="#f1c27d"/><path d="M11 12 a9 9 0 0 1 18 0 q-4 -3 -9 -3 t-9 3z" fill="#4a3226"/></symbol>',
    '<symbol id="mm-flarge" viewBox="0 0 40 80"><rect x="12" y="56" width="6" height="24" rx="2" fill="#e0a96d"/><rect x="22" y="56" width="6" height="24" rx="2" fill="#e0a96d"/><path d="M12 22 h16 q11 18 10 36 h-36 q-1 -18 10 -36z" fill="#e94f8a"/><rect x="0" y="26" width="6" height="19" rx="3" fill="#e0a96d"/><rect x="34" y="26" width="6" height="19" rx="3" fill="#e0a96d"/><path d="M10 14 a10 10 0 0 1 20 0 v12 h-4 v-8 h-12 v8 h-4z" fill="#7a3b1e"/><circle cx="20" cy="14" r="8.5" fill="#f1c27d"/><path d="M11.5 13 a8.5 8.5 0 0 1 17 0 q-8 -4 -17 0z" fill="#7a3b1e"/></symbol>',
    '<symbol id="mm-homeless" viewBox="0 0 40 80"><rect x="12" y="50" width="7" height="30" rx="2" fill="#57534e"/><rect x="21" y="50" width="7" height="30" rx="2" fill="#57534e"/><path d="M9 30 q0 -7 7 -7 h8 q7 0 7 7 v28 l-4 -3 l-3 3 l-4 -3 l-4 3 l-3 -3 l-4 3z" fill="#7c6a4f"/><rect x="13" y="34" width="5" height="5" fill="#a8977a"/><rect x="4" y="25" width="7" height="22" rx="3.5" fill="#6b5b42"/><rect x="29" y="25" width="7" height="22" rx="3.5" fill="#6b5b42"/><rect x="0" y="44" width="11" height="13" rx="3" fill="#a3a3a3"/><circle cx="20" cy="13" r="9" fill="#e8b878"/><path d="M13 16 q7 11 14 0 v3 q-7 7 -14 0z" fill="#78716c"/><path d="M11 11 a9 9 0 0 1 18 0z" fill="#475569"/></symbol>',
    '<symbol id="mm-criminal" viewBox="0 0 40 80"><rect x="12" y="50" width="7" height="30" rx="2" fill="#1f2937"/><rect x="21" y="50" width="7" height="30" rx="2" fill="#1f2937"/><rect x="9" y="23" width="22" height="31" rx="7" fill="#f8fafc"/><path d="M9 30 h22 M9 37 h22 M9 44 h22 M10 51 h20" stroke="#111827" stroke-width="3.2"/><rect x="4" y="25" width="7" height="22" rx="3.5" fill="#111827"/><rect x="29" y="25" width="7" height="22" rx="3.5" fill="#111827"/><circle cx="20" cy="13" r="9" fill="#f1c27d"/><rect x="10.5" y="9.5" width="19" height="5" rx="2.5" fill="#111827"/><circle cx="16" cy="12" r="1.3" fill="#f8fafc"/><circle cx="24" cy="12" r="1.3" fill="#f8fafc"/><path d="M11 9 a9 9 0 0 1 18 0z" fill="#111827"/></symbol>',
    '<symbol id="mm-person" viewBox="0 0 40 80"><circle cx="20" cy="13" r="10" fill="currentColor"/><path d="M8 30 q0 -6 6 -6 h12 q6 0 6 6 v22 h-4 v28 h-6 v-22 h-4 v22 h-6 v-28 h-4z" fill="currentColor"/></symbol>',
    // animali
    '<symbol id="mm-dog" viewBox="0 0 60 42"><rect x="12" y="26" width="6" height="16" rx="2" fill="#b07a3c"/><rect x="40" y="26" width="6" height="16" rx="2" fill="#b07a3c"/><rect x="8" y="14" width="42" height="18" rx="9" fill="#c98b4a"/><path d="M8 20 q-8 -8 -4 -16" stroke="#c98b4a" stroke-width="4" fill="none" stroke-linecap="round"/><circle cx="48" cy="12" r="10" fill="#c98b4a"/><path d="M42 4 q-4 10 2 12z" fill="#8a5a2b"/><circle cx="51" cy="10" r="1.6" fill="#222"/><circle cx="57" cy="14" r="2" fill="#222"/></symbol>',
    '<symbol id="mm-cat" viewBox="0 0 52 44"><rect x="10" y="28" width="5" height="16" rx="2" fill="#6d6d7a"/><rect x="32" y="28" width="5" height="16" rx="2" fill="#6d6d7a"/><rect x="6" y="18" width="36" height="16" rx="8" fill="#7f7f8c"/><path d="M6 24 q-6 -4 -3 -18" stroke="#7f7f8c" stroke-width="3.5" fill="none" stroke-linecap="round"/><circle cx="40" cy="15" r="9" fill="#7f7f8c"/><path d="M33 9 l1 -9 l6 6z M41 6 l6 -6 l1 9z" fill="#7f7f8c"/><circle cx="37" cy="14" r="1.5" fill="#d6f264"/><circle cx="44" cy="14" r="1.5" fill="#d6f264"/></symbol>',
    // oggetti
    '<symbol id="mm-skull" viewBox="0 0 24 24"><rect width="24" height="24" rx="5" fill="#1f2430"/><path d="M12 4 a7 7 0 0 0 -7 7 c0 2.4 1.2 3.6 2.4 4.4 v3.1 h9.2 v-3.1 c1.2 -0.8 2.4 -2 2.4 -4.4 a7 7 0 0 0 -7 -7z" fill="#fff"/><circle cx="9.2" cy="11.2" r="1.9" fill="#1f2430"/><circle cx="14.8" cy="11.2" r="1.9" fill="#1f2430"/><path d="M10 18.5 v-2 M12 18.5 v-2 M14 18.5 v-2" stroke="#1f2430" stroke-width="1"/></symbol>',
    '<symbol id="mm-tree" viewBox="0 0 40 70"><rect x="17" y="40" width="6" height="30" rx="2" fill="#7a5233"/><circle cx="20" cy="24" r="17" fill="#3f9b5a"/><circle cx="13" cy="18" r="8" fill="#55b56f"/></symbol>',
    '<symbol id="mm-cursor" viewBox="0 0 24 24"><path d="M3 2 l15 9 l-6.5 1.6 l3.8 7.4 l-3 1.5 l-3.8 -7.4 l-5.5 4.4z" fill="#fff" stroke="#111" stroke-width="1.4" stroke-linejoin="round"/></symbol>',
    // auto vista dall'alto, muso verso l'alto (viewBox 30x54)
    '<symbol id="mm-car-top" viewBox="0 0 30 54"><rect x="0" y="9" width="4" height="10" rx="1.5" fill="#111827"/><rect x="26" y="9" width="4" height="10" rx="1.5" fill="#111827"/><rect x="0" y="36" width="4" height="10" rx="1.5" fill="#111827"/><rect x="26" y="36" width="4" height="10" rx="1.5" fill="#111827"/><rect x="2.5" y="2" width="25" height="50" rx="9" fill="var(--car, #2563eb)"/><path d="M6 15 q9 -5 18 0 l-2 7 h-14z" fill="#bfdbfe"/><path d="M8 39 h14 l2 5 q-9 4 -18 0z" fill="#93c5fd"/><rect x="7.5" y="23" width="15" height="14" rx="3" fill="var(--roof, #1d4ed8)"/><rect x="5" y="2.5" width="5" height="3" rx="1.5" fill="#fde68a"/><rect x="20" y="2.5" width="5" height="3" rx="1.5" fill="#fde68a"/></symbol>',
    // auto vista da dietro (viewBox 120x80)
    '<symbol id="mm-car-rear" viewBox="0 0 120 80"><rect x="10" y="62" width="18" height="16" rx="4" fill="#020617"/><rect x="92" y="62" width="18" height="16" rx="4" fill="#020617"/><path d="M28 10 q32 -12 64 0 l10 26 h-84z" fill="#1e293b"/><path d="M33 13 q27 -9 54 0 l7 20 h-68z" fill="#0f172a"/><rect x="4" y="34" width="112" height="34" rx="12" fill="#334155"/><rect x="10" y="40" width="24" height="10" rx="4" fill="var(--tl, #7f1d1d)"/><rect x="86" y="40" width="24" height="10" rx="4" fill="var(--tl, #7f1d1d)"/><rect x="44" y="52" width="32" height="10" rx="2" fill="#e2e8f0"/><rect x="4" y="60" width="112" height="6" rx="3" fill="#1e293b"/></symbol>',
    '<symbol id="mm-barrier" viewBox="0 0 80 30"><rect x="0" y="4" width="80" height="26" rx="3" fill="#94a3b8"/><path d="M8 4 l12 26 M32 4 l12 26 M56 4 l12 26" stroke="#f59e0b" stroke-width="7"/><rect x="0" y="0" width="80" height="6" rx="2" fill="#cbd5e1"/></symbol>',
    '<symbol id="mm-light-red" viewBox="0 0 20 44"><rect x="0" y="0" width="20" height="44" rx="5" fill="#1e293b"/><circle cx="10" cy="11" r="6.5" fill="#ef4444"/><circle cx="10" cy="11" r="6.5" fill="none" stroke="#fecaca" stroke-width="1"/><circle cx="10" cy="31" r="6.5" fill="#334155"/></symbol>',
    '<symbol id="mm-light-green" viewBox="0 0 20 44"><rect x="0" y="0" width="20" height="44" rx="5" fill="#1e293b"/><circle cx="10" cy="11" r="6.5" fill="#334155"/><circle cx="10" cy="31" r="6.5" fill="#22c55e"/><circle cx="10" cy="31" r="6.5" fill="none" stroke="#bbf7d0" stroke-width="1"/></symbol>',
    '<symbol id="mm-check" viewBox="0 0 24 24"><circle cx="12" cy="12" r="12" fill="#22c55e"/><path d="M6.5 12.5 l3.5 3.5 l7.5 -8" stroke="#fff" stroke-width="2.8" fill="none" stroke-linecap="round" stroke-linejoin="round"/></symbol>',
    '<symbol id="mm-x" viewBox="0 0 24 24"><circle cx="12" cy="12" r="12" fill="#f59e0b"/><path d="M7.5 7.5 l9 9 M16.5 7.5 l-9 9" stroke="#fff" stroke-width="2.8" stroke-linecap="round"/></symbol>',
    '</svg>'
  ].join('');

  /* ---- Contatore-strada ---- */
  function drawCounter() {
    if (opts.index === undefined || !opts.total) return;
    var layout = document.querySelector('.slide-layout');
    if (!layout || layout.hasAttribute('data-no-counter')) return;
    var n = opts.index + 1, main = Math.min(DECK.main, opts.total);
    var X0 = 48, X1 = 1150, Y = 38;
    function xOf(k) { return X0 + (X1 - X0) * (Math.max(1, Math.min(k, main)) - 1) / Math.max(1, main - 1); }
    var who = DECK.speakers[0][1], prevWho = who;
    DECK.speakers.forEach(function (s) { if (n >= s[0]) who = s[1]; if (n - 1 >= s[0]) prevWho = s[1]; });
    var swap = n <= main && n > 1 && who !== prevWho;
    var x = xOf(n), fromX = xOf(n - 1) - x;
    var svg = '<svg viewBox="0 0 1280 60" preserveAspectRatio="none">';
    svg += '<rect class="road" x="' + (X0 - 14) + '" y="' + (Y - 6) + '" width="' + (X1 - X0 + 28) + '" height="12" rx="6"/>';
    svg += '<rect class="done" x="' + (X0 - 14) + '" y="' + (Y - 6) + '" width="' + (x - X0 + 14) + '" height="12" rx="6"/>';
    svg += '<line class="lane" x1="' + X0 + '" y1="' + Y + '" x2="' + X1 + '" y2="' + Y + '"/>';
    var curExit = null;
    DECK.exits.forEach(function (e) { if (n >= e[0]) curExit = e[0]; });
    DECK.exits.forEach(function (e) {
      var ex = xOf(e[0]);
      svg += '<line class="post" x1="' + ex + '" y1="' + (Y - 18) + '" x2="' + ex + '" y2="' + (Y - 7) + '"/>';
      svg += '<text class="exit' + (e[0] === curExit && n <= main ? ' cur' : '') + '" x="' + (ex + 4) + '" y="' + (Y - 12) + '">' + e[1] + '</text>';
    });
    if (n <= main) {
      var badge = function (cls, letter) {
        return '<g class="' + cls + '"><circle cx="0" cy="-17" r="8" class="bdg bdg-' + letter + '"/>' +
          '<text class="who" x="0" y="-13.5" text-anchor="middle" style="fill:#fff">' + letter + '</text></g>';
      };
      svg += '<g transform="translate(' + x + ' ' + Y + ')"><g class="car' + (swap ? ' swap' : '') + '" style="--from-x:' + fromX + 'px">' +
        '<g transform="rotate(90) translate(-10.5 -19) scale(.7)"><use href="#mm-car-top" width="30" height="54"/></g>' +
        (swap ? badge('driver-a', prevWho) + badge('driver-b', who) : badge('', who)) +
        '</g></g>';
      if (swap) svg += '<text class="who swap-sign" x="' + (x + 22) + '" y="' + (Y + 18) + '">driver change → speaker ' + who + '</text>';
      svg += '<text class="num" x="1232" y="' + (Y + 5) + '" text-anchor="end">' + n + ' / ' + main + '</text>';
    } else {
      svg += '<text class="num" x="1232" y="' + (Y + 5) + '" text-anchor="end">backup ' + (n - main) + '</text>';
    }
    svg += '</svg>';
    var div = document.createElement('div');
    div.className = 'mm-counter';
    div.innerHTML = svg;
    layout.appendChild(div);
  }

  function init() {
    fit();
    window.addEventListener('resize', fit);
    if (!document.getElementById('mm-sprite')) document.body.insertAdjacentHTML('beforeend', SPRITE);
    items = Array.prototype.map.call(document.querySelectorAll('[data-step]'), function (el) {
      return { el: el, n: parseFloat(el.getAttribute('data-step')) || 0 };
    });
    items.forEach(function (it) { if (values.indexOf(it.n) < 0) values.push(it.n); });
    values.sort(function (a, b) { return a - b; });
    var root = document.documentElement;
    if (opts.instant) root.classList.add('instant');   // per i test e l'export: niente animazioni
    if (opts.showAll) {
      // anteprima: ogni step visibile, ogni animazione già al suo stato finale
      root.classList.add('instant');
      setStep(values.length - 1);
    } else if (typeof opts.step === 'number') {
      setStep(Math.min(opts.step, values.length) - 1);
    } else {
      setStep(opts.atEnd ? values.length - 1 : -1);
    }
    drawCounter();
    // il primo frame mostra lo stato iniziale, poi partono le animazioni
    requestAnimationFrame(function () { root.classList.add('on'); runCounts(); });
    document.addEventListener('keydown', function (e) { if (handleKey(e.key)) e.preventDefault(); });
    document.addEventListener('click', function (e) {
      if (!e.target.closest('a, button, input, textarea, [data-interactive]')) handleKey('ArrowRight');
    });
    window.addEventListener('message', function (e) {
      if (e.data && e.data.slideui === 'key') handleKey(e.data.key);
    });
    loadMath();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
