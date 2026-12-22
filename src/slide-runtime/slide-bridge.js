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

  /* Videos. They answer the pointer even in a scene that ignores it, and fill
     the screen wherever they were moved, whatever their size on the slide. */
  var style = document.createElement('style');
  style.textContent = 'video{pointer-events:auto!important}' +
    'video:fullscreen{translate:none!important;rotate:none!important;scale:none!important;transform:none!important;' +
    'animation:none!important;aspect-ratio:auto!important;width:100%!important;height:100%!important;max-width:none!important;' +
    'max-height:none!important;object-fit:contain!important;border-radius:0!important;clip-path:none!important;' +
    'mask:none!important;filter:none!important;opacity:1!important}';
  document.head.appendChild(style);
  /** The video under the pointer, once the layers laid over it let the pointer through. */
  function videoAt(x, y) {
    var stack = document.elementsFromPoint(x, y);
    var video = stack.filter(function (element) { return element.localName === 'video'; })[0];
    if (!video) return null;
    for (var i = 0; stack[i] !== video; i += 1) {
      if (closestInteractive(stack[i])) return null;
      stack[i].style.setProperty('pointer-events', 'none', 'important');
    }
    return video;
  }
  function toggleVideoFullscreen(video) {
    if (document.fullscreenElement) document.exitFullscreen();
    else if (video.requestFullscreen) video.requestFullscreen().catch(function () {});
  }
  var hoveredVideo = null;

  window.addEventListener('keydown', function (event) {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (KEYS.indexOf(event.key) < 0) return;
    var target = event.target;
    if (target && target.closest && target.closest('input,textarea,select,[contenteditable]')) return;
    if ((event.key === ' ' || event.key === 'Enter') && closestInteractive(target)) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    // F on a video enlarges the video, not the presentation.
    var video = target && target.localName === 'video' ? target : hoveredVideo;
    if (video && document.contains(video) && event.key.toLowerCase() === 'f') { toggleVideoFullscreen(video); return; }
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

  window.addEventListener('pointermove', function (event) {
    hoveredVideo = videoAt(event.clientX, event.clientY);
    // The player's bar would cover the controls of the video.
    if (hoveredVideo) {
      if (!document.hasFocus()) window.focus();
      return;
    }
    var now = Date.now();
    if (now - lastActivity < 250) return;
    lastActivity = now;
    send({ pmakerPlayer: 'activity' });
  }, true);
})();
