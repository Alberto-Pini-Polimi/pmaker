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

  /*
   * Videos. The full screen of the browser cannot be nested here: a slide is
   * a sandboxed frame inside a page that is already in full screen, and the
   * browser then ignores the request. PMaker enlarges the video itself: over
   * the whole slide, while the player gives the slide the whole window.
   */
  var style = document.createElement('style');
  style.textContent = 'video{pointer-events:auto!important}' +
    'video::-webkit-media-controls-fullscreen-button{display:none!important}' +
    'video[data-pmaker-zoomed]{position:fixed!important;inset:0!important;z-index:2147483646!important;box-sizing:border-box!important;' +
    'width:100%!important;height:100%!important;min-width:0!important;min-height:0!important;max-width:none!important;max-height:none!important;' +
    'aspect-ratio:auto!important;margin:0!important;padding:0!important;border:0!important;border-radius:0!important;background:#000!important;' +
    'object-fit:contain!important;translate:none!important;rotate:none!important;scale:none!important;transform:none!important;' +
    'animation:none!important;transition:none!important;clip-path:none!important;mask:none!important;filter:none!important;opacity:1!important}' +
    '[data-pmaker-video-zoom]{position:fixed!important;inset:auto;z-index:2147483647!important;width:48px;height:48px;margin:0;padding:12px;' +
    'border:0;border-radius:12px;background:rgba(15,23,42,.82);color:#fff;cursor:pointer;box-shadow:0 4px 16px rgba(0,0,0,.35)}' +
    '[data-pmaker-video-zoom]:hover{background:#2563EB}' +
    '[data-pmaker-video-zoom] svg{display:block;width:24px;height:24px;fill:none;stroke:currentColor;stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round}';
  document.head.appendChild(style);
  var LANGUAGE = /^(fr|it)/.exec(navigator.language || '');
  var ZOOM_LABELS = { fr: ['Agrandir la vidéo', 'Réduire la vidéo'], it: ['Ingrandisci il video', 'Riduci il video'] }[LANGUAGE && LANGUAGE[1]] ||
    ['Enlarge the video', 'Reduce the video'];
  var zoomed = null;
  var hoveredVideo = null;
  var hideTimer = 0;
  var zoomButton = document.createElement('button');
  zoomButton.type = 'button';
  zoomButton.setAttribute('data-pmaker-video-zoom', '');

  /** Above everything, whatever the video or the button is placed in. */
  function toTopLayer(element, on) {
    if (!element.showPopover) { if (element === zoomButton) element.hidden = !on; return; }
    if (on) {
      element.setAttribute('popover', 'manual');
      if (element.matches(':popover-open')) element.hidePopover();
      element.showPopover();
    } else if (element.hasAttribute('popover')) {
      if (element.matches(':popover-open')) element.hidePopover();
      element.removeAttribute('popover');
      if (element === zoomButton) element.hidden = true;
    }
  }
  function showZoomButton(video) {
    if (!zoomButton.isConnected) document.body.appendChild(zoomButton);
    zoomButton.hidden = false;
    zoomButton.title = ZOOM_LABELS[zoomed ? 1 : 0];
    zoomButton.setAttribute('aria-label', zoomButton.title);
    zoomButton.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' +
      (zoomed ? 'M9 4v5H4M20 9h-5V4M15 20v-5h5M4 15h5v5' : 'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5') + '"/></svg>';
    var rect = video.getBoundingClientRect();
    zoomButton.style.left = Math.max(4, Math.min(window.innerWidth, rect.right) - 48 - (zoomed ? 24 : 10)) + 'px';
    zoomButton.style.top = Math.max(4, rect.top + (zoomed ? 24 : 10)) + 'px';
    toTopLayer(zoomButton, true);
    window.clearTimeout(hideTimer);
    hideTimer = window.setTimeout(hideZoomButton, 2500);
  }
  function hideZoomButton() {
    window.clearTimeout(hideTimer);
    toTopLayer(zoomButton, false);
  }
  function setZoom(video) {
    var before = zoomed;
    if (before === video) return;
    zoomed = null;
    if (before) {
      toTopLayer(before, false);
      before.removeAttribute('data-pmaker-zoomed');
    }
    if (video) {
      zoomed = video;
      video.setAttribute('data-pmaker-zoomed', '');
      toTopLayer(video, true);
    }
    hideZoomButton();
    send({ pmakerPlayer: 'video-zoom', on: Boolean(video) });
  }
  function toggleZoom(video) { setZoom(zoomed ? null : video); }
  /** Keys of an enlarged video; true when the key was for it. */
  function zoomKey(key) {
    if (!zoomed) return false;
    if (key === 'Escape' || key.toLowerCase() === 'f') setZoom(null);
    else if (key === ' ') { if (zoomed.paused) zoomed.play(); else zoomed.pause(); }
    else return false;
    return true;
  }
  zoomButton.addEventListener('click', function () {
    var video = zoomed || hoveredVideo;
    zoomButton.blur();
    if (video) toggleZoom(video);
  });
  window.addEventListener('dblclick', function (event) {
    if (!event.target || event.target.localName !== 'video') return;
    event.preventDefault();
    event.stopImmediatePropagation();
    toggleZoom(event.target);
  }, true);
  window.addEventListener('message', function (event) {
    if (event.source === window.parent && event.data && event.data.pmakerPlayer === 'video-key') zoomKey(event.data.key);
  });
  // The button of the browser is the one that does not work here.
  function hideNativeButtons() {
    document.querySelectorAll('video').forEach(function (video) { video.setAttribute('controlslist', 'nofullscreen'); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', hideNativeButtons);
  else hideNativeButtons();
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
  window.addEventListener('keydown', function (event) {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (KEYS.indexOf(event.key) < 0) return;
    var target = event.target;
    if (target && target.closest && target.closest('input,textarea,select,[contenteditable]')) return;
    if (zoomKey(event.key)) {
      event.preventDefault();
      event.stopImmediatePropagation();
      return;
    }
    if ((event.key === ' ' || event.key === 'Enter') && closestInteractive(target)) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    // F on a video enlarges the video, not the presentation.
    var video = target && target.localName === 'video' ? target : hoveredVideo;
    if (video && document.contains(video) && event.key.toLowerCase() === 'f') { toggleZoom(video); return; }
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
    if (event.target instanceof Node && zoomButton.contains(event.target)) { window.clearTimeout(hideTimer); return; }
    hoveredVideo = videoAt(event.clientX, event.clientY);
    // The player's bar would cover the controls of the video.
    if (hoveredVideo) {
      if (!document.hasFocus()) window.focus();
      showZoomButton(hoveredVideo);
      return;
    }
    if (!zoomButton.hidden) hideZoomButton();
    var now = Date.now();
    if (now - lastActivity < 250) return;
    lastActivity = now;
    send({ pmakerPlayer: 'activity' });
  }, true);
})();
