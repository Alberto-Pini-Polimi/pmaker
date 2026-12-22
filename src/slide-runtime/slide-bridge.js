/*
 * PMaker player bridge, injected first into every exported slide.
 * It forwards navigation keys, clicks, swipes and pointer activity to the
 * player page, so the player alone decides between "next step" and
 * "next slide". Slide scripts keep working for their own controls.
 */
(function () {
  if (window.parent === window) return;
  var KEYS = ['ArrowRight', 'ArrowDown', 'PageDown', ' ', 'Enter', 'ArrowLeft', 'ArrowUp',
    'PageUp', 'Backspace', 'Home', 'End', 'f', 'F', 'Escape',
    'g', 'G', 'p', 'P', '0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];
  var INTERACTIVE = 'a[href],button,input,textarea,select,label,summary,video,audio,' +
    '[contenteditable],[role="button"],[data-pmaker-interactive]';
  var lastActivity = 0;
  var touch = null;

  function send(message) {
    message.pmakerPlayer = message.pmakerPlayer || 'key';
    window.parent.postMessage(message, '*');
  }
  function closestInteractive(target) {
    return target && target.closest ? target.closest(INTERACTIVE) : null;
  }

  window.addEventListener('keydown', function (event) {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (KEYS.indexOf(event.key) < 0) return;
    var target = event.target;
    if (target && target.closest && target.closest('input,textarea,select,[contenteditable]')) return;
    if ((event.key === ' ' || event.key === 'Enter') && closestInteractive(target)) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    send({ pmakerPlayer: 'key', key: event.key });
  }, true);

  window.addEventListener('click', function (event) {
    if (event.button !== 0 || closestInteractive(event.target)) return;
    var selection = window.getSelection ? String(window.getSelection()) : '';
    if (selection.length > 0) return;
    event.stopImmediatePropagation();
    send({ pmakerPlayer: 'key', key: event.clientX < window.innerWidth * 0.2 ? 'ArrowLeft' : 'ArrowRight' });
  }, true);

  window.addEventListener('touchstart', function (event) {
    if (event.touches.length !== 1) { touch = null; return; }
    touch = { x: event.touches[0].clientX, y: event.touches[0].clientY };
  }, { passive: true, capture: true });
  window.addEventListener('touchend', function (event) {
    if (!touch || event.changedTouches.length !== 1) return;
    var dx = event.changedTouches[0].clientX - touch.x;
    var dy = event.changedTouches[0].clientY - touch.y;
    touch = null;
    if (Math.abs(dx) < 50 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
    if (event.cancelable) event.preventDefault();
    send({ pmakerPlayer: 'key', key: dx < 0 ? 'ArrowRight' : 'ArrowLeft' });
  }, { passive: false, capture: true });

  window.addEventListener('pointermove', function () {
    var now = Date.now();
    if (now - lastActivity < 250) return;
    lastActivity = now;
    send({ pmakerPlayer: 'activity' });
  }, true);
})();
