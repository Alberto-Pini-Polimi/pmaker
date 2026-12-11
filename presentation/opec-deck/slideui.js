(function () {
  var opts = window.__SLIDEUI || {}, items = [], values = [], cur = -1;
  var state = { index: -1, count: 0 };

  function fit() {
    document.documentElement.style.setProperty('--slide-scale', Math.min(innerWidth / 1280, innerHeight / 720));
  }
  function setStep(i) {
    cur = i;
    var limit = i >= 0 ? values[i] : -Infinity;
    items.forEach(function (it) {
      var show = it.n <= limit;
      it.el.classList.toggle('step-visible', show);
      it.el.classList.toggle('step-hidden', !show);
    });
    state.index = i;
    state.count = values.length;
    notifyBuild();
  }
  function notify(a) { if (parent !== window) parent.postMessage({ slideui: a }, '*'); }
  /* Il player pmaker usa build = passo + 2 (1 = slide appena aperta, nessun reveal). */
  function notifyBuild() {
    if (parent === window) return;
    parent.postMessage({
      slideui: 'build-state',
      build: state.index + 2,
      totalBuilds: state.count + 1
    }, '*');
  }
  function key(k) {
    if (opts.showAll) return false;
    if (['ArrowRight', ' ', 'PageDown', 'Enter'].includes(k)) {
      if (cur < values.length - 1) setStep(cur + 1); else notify('next');
      return true;
    }
    if (['ArrowLeft', 'PageUp'].includes(k)) {
      if (cur >= 0) setStep(cur - 1); else notify('prev');
      return true;
    }
    if (k === 'Escape') { notify('exit'); return true; }
    return false;
  }
  function drawCounter() {
    if (opts.showAll || typeof opts.index !== 'number' || typeof opts.total !== 'number') return;
    var host = document.querySelector('.slide-layout') || document.body;
    var c = document.createElement('div');
    c.className = 'slideui-counter';
    var a = document.createElement('span');
    a.className = 'current-slide';
    a.textContent = opts.index + 1;
    var b = document.createElement('span');
    b.className = 'total-slides';
    b.textContent = '/ ' + opts.total;
    c.appendChild(a);
    c.appendChild(b);
    host.appendChild(c);
  }
  function loadMath() {
    if (window.MathJax) return;
    var body = document.body ? document.body.textContent : '';
    if (!/\\\(|\\\[/.test(body)) return;
    document.documentElement.classList.add('math-pending');
    window.MathJax = {
      tex: { inlineMath: [['\\(', '\\)']], displayMath: [['\\[', '\\]']] },
      svg: { fontCache: 'global' }
    };
    var ready = function () {
      document.documentElement.classList.remove('math-pending');
      document.documentElement.classList.add('math-ready');
    };
    var sc = document.createElement('script');
    sc.src = 'https://cdn.jsdelivr.net/npm/mathjax@3/es5/tex-svg.js';
    sc.async = true;
    sc.onload = function () {
      if (window.MathJax && window.MathJax.startup && window.MathJax.startup.promise) {
        window.MathJax.startup.promise.then(ready, ready);
      } else ready();
    };
    sc.onerror = ready;   // qualunque problema: resta visibile il TeX grezzo
    document.head.appendChild(sc);
  }
  function init() {
    fit();
    addEventListener('resize', fit);
    items = [].slice.call(document.querySelectorAll('[data-step]')).map(function (el) {
      return { el: el, n: parseFloat(el.dataset.step) || 0 };
    });
    items.forEach(function (it) { if (values.indexOf(it.n) < 0) values.push(it.n); });
    values.sort(function (a, b) { return a - b; });
    if (!opts.showAll) {
      var start = -1;
      if (values.length) {
        if (opts.atEnd) start = values.length - 1;
        else if (typeof opts.step === 'number') start = Math.max(-1, Math.min(opts.step, values.length - 1));
      }
      setStep(start);
      if (!values.length) notifyBuild();
    }
    document.addEventListener('keydown', function (e) { if (key(e.key)) e.preventDefault(); });
    document.addEventListener('click', function (e) {
      if (!e.target.closest('a,button,input,textarea')) key('ArrowRight');
    });
    addEventListener('message', function (e) {
      var d = e.data;
      if (!d || !d.slideui) return;
      if (d.slideui === 'key') key(d.key);
      else if (d.slideui === 'setBuild' && !opts.showAll) {
        var target = parseFloat(d.build);
        if (isFinite(target) && values.length) {
          setStep(Math.max(-1, Math.min(target - 2, values.length - 1)));
        }
      } else if (d.slideui === 'queryState') {
        notifyBuild();
      }
    });
    drawCounter();
    loadMath();
  }
  /* Il player legge qui lo step corrente prima di ricaricare la slide aggiornata. */
  window.__slideuiState = function () { return { index: state.index, count: state.count }; };
  window.__slideuiStep = function (i) {
    if (opts.showAll) return;
    setStep(typeof i === 'number' ? Math.max(-1, Math.min(i, values.length - 1)) : -1);
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
