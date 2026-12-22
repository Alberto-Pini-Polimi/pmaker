/*
 * PMaker native steps. Injected last into every slide (editor preview and
 * exported HTML). Elements with data-step="1", "2"… start hidden and are
 * revealed one step at a time by the player (click, arrow keys, swipe);
 * after the last step the player moves to the next slide. Slides that bring
 * their own step runtime (window.__slideuiState, e.g. slideui.js) are left
 * untouched. Protocol: { slideui: 'setBuild' | 'queryState' } in,
 * { slideui: 'build-state', build, totalBuilds } out (build 1 = nothing shown).
 */
(function () {
  if (window.__slideuiState || window.__pmakerSteps) return;
  window.__pmakerSteps = true;
  var items = [];
  var values = [];
  var build = 1;

  function apply() {
    var limit = build >= 2 ? values[build - 2] : -Infinity;
    items.forEach(function (item) {
      var visible = item.n <= limit;
      item.el.classList.toggle('pm-step-hidden', !visible);
      item.el.classList.toggle('pm-step-visible', visible);
      item.el.classList.toggle('pm-step-current', visible && item.n === limit);
    });
  }
  function notify() {
    if (window.parent === window) return;
    window.parent.postMessage({ slideui: 'build-state', build: build, totalBuilds: values.length + 1 }, '*');
  }
  function init() {
    if (window.__slideuiState) return;
    items = [].slice.call(document.querySelectorAll('[data-step]')).map(function (el) {
      return { el: el, n: parseFloat(el.getAttribute('data-step')) || 0 };
    });
    items.forEach(function (item) { if (values.indexOf(item.n) < 0) values.push(item.n); });
    values.sort(function (a, b) { return a - b; });
    if (values.length) {
      var style = document.createElement('style');
      style.setAttribute('data-pmaker-steps', '');
      style.textContent =
        '@keyframes pm-k-step-reveal{from{opacity:0;transform:translateY(22px) scale(.985);filter:blur(4px)}to{opacity:1;transform:none;filter:none}}' +
        '[data-step].pm-step-hidden{opacity:0!important;visibility:hidden;pointer-events:none}' +
        '[data-step].pm-step-visible{animation:pm-k-step-reveal .72s cubic-bezier(.2,.8,.2,1) both}' +
        '@media (prefers-reduced-motion:reduce){[data-step].pm-step-visible{animation:none}}';
      document.head.appendChild(style);
    }
    apply();
    notify();
    window.addEventListener('message', function (event) {
      var data = event.data;
      if (!data || !data.slideui) return;
      if (data.slideui === 'setBuild') {
        var target = Math.round(Number(data.build));
        if (!isFinite(target)) return;
        build = Math.max(1, Math.min(target, values.length + 1));
        apply();
        notify();
      } else if (data.slideui === 'queryState') {
        notify();
      }
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
