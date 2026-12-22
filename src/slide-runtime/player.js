/*
 * PMaker standalone player. It reads the deck embedded in #pm-deck and shows
 * one slide at a time in a sandboxed iframe, with steps (data-step builds),
 * keyboard / click / touch navigation, full screen and native overlays.
 * No network access and no external file are needed.
 */
(function () {
  var deck = JSON.parse(document.getElementById('pm-deck').textContent);
  var slides = deck.slides;
  var width = deck.slideSize.width;
  var height = deck.slideSize.height;
  var stage = document.getElementById('pm-stage');
  var frame = document.getElementById('pm-frame');
  var layer = document.getElementById('pm-overlays');
  var position = document.getElementById('pm-position');
  var previousButton = document.getElementById('pm-previous');
  var nextButton = document.getElementById('pm-next');
  var fullscreenButton = document.getElementById('pm-fullscreen');
  var index = 0;
  var build = 1;
  var totalBuilds = 1;
  var revealEnd = false;
  var idleTimer = 0;

  function fit() {
    var scale = Math.min(window.innerWidth / width, window.innerHeight / height);
    stage.style.width = width + 'px';
    stage.style.height = height + 'px';
    stage.style.transform = 'translate(-50%, -50%) scale(' + scale + ')';
  }

  function post(message) {
    if (frame.contentWindow) frame.contentWindow.postMessage(message, '*');
  }

  function pad(value) {
    var text = String(value);
    return text.length < 2 ? '0' + text : text;
  }

  function bandTokens() {
    var slide = slides[index] || {};
    var date = '';
    try { date = new Date().toLocaleDateString(deck.language || undefined); } catch (error) { date = new Date().toLocaleDateString(); }
    return { title: deck.title || '', chapter: slide.chapter || '', slide: pad(index + 1), total: pad(slides.length), date: date };
  }

  function escapeHtml(value) {
    return String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function renderOverlays() {
    layer.textContent = '';
    var slideId = slides[index] && slides[index].id;
    var tokens = bandTokens();
    deck.overlays.forEach(function (overlay) {
      if (overlay.hiddenOn && overlay.hiddenOn.indexOf(slideId) !== -1) return;
      var element = document.createElement('div');
      Object.keys(overlay.css).forEach(function (property) {
        element.style.setProperty(property, overlay.css[property]);
      });
      if (overlay.type === 'header' || overlay.type === 'footer') {
        element.className = 'pm-overlay pm-band pm-' + overlay.type;
        element.innerHTML = overlay.html.replace(/\{(title|chapter|slide|total|date)\}/g, function (_, name) {
          return escapeHtml(tokens[name]);
        });
        layer.appendChild(element);
        return;
      }
      element.className = 'pm-overlay pm-counter';
      var current = document.createElement('span');
      current.className = 'pm-counter-current';
      current.textContent = pad(index + 1);
      element.appendChild(current);
      if (overlay.format === 'current-total') {
        var separator = document.createElement('span');
        separator.className = 'pm-counter-separator';
        separator.textContent = '/';
        var total = document.createElement('span');
        total.className = 'pm-counter-total';
        total.textContent = pad(slides.length);
        element.appendChild(separator);
        element.appendChild(total);
      }
      layer.appendChild(element);
    });
  }

  function updateControls() {
    var text = (index + 1) + ' / ' + slides.length;
    if (totalBuilds > 1) text += '  ·  ' + (build - 1) + '/' + (totalBuilds - 1);
    position.textContent = text;
    previousButton.disabled = index === 0 && build <= 1;
    nextButton.disabled = index === slides.length - 1 && build >= totalBuilds;
  }

  function show(target, atEnd) {
    if (target < 0 || target >= slides.length) return;
    index = target;
    build = 1;
    totalBuilds = 1;
    revealEnd = Boolean(atEnd);
    frame.classList.add('is-loading');
    frame.srcdoc = slides[index].html;
    document.title = slides[index].title ? deck.title + ' · ' + slides[index].title : deck.title;
    renderOverlays();
    updateControls();
    try { history.replaceState(null, '', '#' + (index + 1)); } catch (error) { /* file URLs may refuse */ }
  }

  function next() {
    if (build < totalBuilds) {
      build += 1;
      post({ slideui: 'setBuild', build: build });
      updateControls();
    } else {
      show(index + 1, false);
    }
  }

  function previous() {
    if (build > 1) {
      build -= 1;
      post({ slideui: 'setBuild', build: build });
      updateControls();
    } else {
      show(index - 1, true);
    }
  }

  function isFullscreen() {
    return Boolean(document.fullscreenElement || document.webkitFullscreenElement);
  }

  function toggleFullscreen() {
    var root = document.documentElement;
    if (isFullscreen()) {
      (document.exitFullscreen || document.webkitExitFullscreen).call(document);
    } else if (root.requestFullscreen) {
      root.requestFullscreen({ navigationUI: 'hide' }).catch(function () {});
    } else if (root.webkitRequestFullscreen) {
      root.webkitRequestFullscreen();
    }
  }

  function handleKey(key) {
    switch (key) {
      case 'ArrowRight': case 'ArrowDown': case 'PageDown': case ' ': case 'Enter':
        next(); return true;
      case 'ArrowLeft': case 'ArrowUp': case 'PageUp': case 'Backspace':
        previous(); return true;
      case 'Home': show(0, false); return true;
      case 'End': show(slides.length - 1, true); return true;
      case 'f': case 'F': toggleFullscreen(); return true;
      case 'Escape':
        if (deck.embedded && window.parent !== window) {
          window.parent.postMessage({ pmakerPlayer: 'exit' }, '*');
        } else if (isFullscreen()) {
          toggleFullscreen();
        }
        return true;
    }
    return false;
  }

  function wake() {
    document.body.classList.remove('is-idle');
    window.clearTimeout(idleTimer);
    idleTimer = window.setTimeout(function () {
      document.body.classList.add('is-idle');
    }, 1200);
  }

  frame.addEventListener('load', function () {
    frame.classList.remove('is-loading');
    post({ slideui: 'queryState' });
    post({ type: 'pmaker:presentation-layout-constraints', constraints: deck.constraints });
  });

  window.addEventListener('message', function (event) {
    if (event.source !== frame.contentWindow) return;
    var message = event.data;
    if (!message || typeof message !== 'object') return;
    if (message.pmakerPlayer === 'key') {
      // Keyboard and clicks move the slides without bringing the controls back.
      handleKey(message.key);
    } else if (message.pmakerPlayer === 'activity') {
      wake();
    } else if (message.slideui === 'build-state') {
      var nextBuild = Number(message.build);
      var nextTotal = Number(message.totalBuilds);
      if (!isFinite(nextBuild) || !isFinite(nextTotal) || nextTotal < 1) return;
      totalBuilds = Math.round(nextTotal);
      build = Math.max(1, Math.min(Math.round(nextBuild), totalBuilds));
      if (revealEnd) {
        revealEnd = false;
        if (build < totalBuilds) {
          build = totalBuilds;
          post({ slideui: 'setBuild', build: build });
        }
      }
      updateControls();
    } else if (message.slideui === 'next') {
      show(index + 1, false);
    } else if (message.slideui === 'prev') {
      show(index - 1, true);
    }
  });

  document.addEventListener('keydown', function (event) {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.target && event.target.closest && event.target.closest('button') &&
      (event.key === ' ' || event.key === 'Enter')) return;
    if (handleKey(event.key)) event.preventDefault();
  });

  previousButton.addEventListener('click', function () { previous(); });
  nextButton.addEventListener('click', function () { next(); });
  fullscreenButton.addEventListener('click', toggleFullscreen);
  document.addEventListener('pointermove', wake);
  window.addEventListener('resize', fit);

  fit();
  wake();
  var start = parseInt(String(location.hash).slice(1), 10);
  show(isFinite(start) && start >= 1 && start <= slides.length ? start - 1 : 0, false);
})();
