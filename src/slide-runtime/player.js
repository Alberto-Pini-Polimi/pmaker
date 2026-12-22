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
  var labels = deck.labels || {};
  var gridElement = document.getElementById('pm-grid');
  var gotoElement = document.getElementById('pm-goto');
  var presenterButton = document.getElementById('pm-presenter');
  var gridButton = document.getElementById('pm-grid-toggle');
  var presenterWindow = null;
  var gotoBuffer = '';
  var gotoTimer = 0;
  var laser = document.createElement('div');
  laser.id = 'pm-laser';
  laser.hidden = true;
  stage.appendChild(laser);

  function fit() {
    var scale = cinema ? 1 : Math.min(window.innerWidth / width, window.innerHeight / height);
    stage.style.width = (cinema ? window.innerWidth : width) + 'px';
    stage.style.height = (cinema ? window.innerHeight : height) + 'px';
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

  function syncPresenter() {
    if (!presenterWindow || presenterWindow.closed) { presenterWindow = null; return; }
    try {
      presenterWindow.postMessage({ pmPresenter: 'state', index: index, build: build, totalBuilds: totalBuilds }, '*');
    } catch (error) { presenterWindow = null; }
  }

  function updateControls() {
    syncPresenter();
    var text = (index + 1) + ' / ' + slides.length;
    if (totalBuilds > 1) text += '  ·  ' + (build - 1) + '/' + (totalBuilds - 1);
    position.textContent = text;
    previousButton.disabled = index === 0 && build <= 1;
    nextButton.disabled = index === slides.length - 1 && build >= totalBuilds;
  }

  function show(target, atEnd) {
    if (target < 0 || target >= slides.length) return;
    setCinema(false);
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

  /* Overview grid: every slide as a thumbnail; click one to jump to it. */
  function buildGrid() {
    if (gridElement.childElementCount) return;
    var list = document.createElement('div');
    list.className = 'pm-grid-list';
    slides.forEach(function (slide, slideIndex) {
      var item = document.createElement('button');
      item.type = 'button';
      item.className = 'pm-grid-item';
      item.dataset.index = String(slideIndex);
      var screen = document.createElement('span');
      screen.className = 'pm-grid-screen';
      screen.style.aspectRatio = width + ' / ' + height;
      var thumb = document.createElement('iframe');
      thumb.setAttribute('sandbox', '');
      thumb.setAttribute('tabindex', '-1');
      thumb.setAttribute('aria-hidden', 'true');
      thumb.loading = 'lazy';
      thumb.style.width = width + 'px';
      thumb.style.height = height + 'px';
      thumb.srcdoc = slide.html;
      screen.appendChild(thumb);
      var caption = document.createElement('span');
      caption.className = 'pm-grid-caption';
      caption.textContent = pad(slideIndex + 1) + '  ' + (slide.title || '');
      item.appendChild(screen);
      item.appendChild(caption);
      item.addEventListener('click', function () {
        closeGrid();
        show(slideIndex, false);
      });
      list.appendChild(item);
    });
    gridElement.appendChild(list);
  }

  function scaleGrid() {
    gridElement.querySelectorAll('.pm-grid-screen').forEach(function (screen) {
      var thumb = screen.firstChild;
      thumb.style.transform = 'scale(' + (screen.clientWidth / width) + ')';
    });
  }

  function openGrid() {
    buildGrid();
    gridElement.hidden = false;
    document.body.classList.add('has-grid');
    gridElement.querySelectorAll('.pm-grid-item').forEach(function (item) {
      item.classList.toggle('is-current', Number(item.dataset.index) === index);
    });
    scaleGrid();
    var current = gridElement.querySelector('.pm-grid-item.is-current');
    if (current) { current.scrollIntoView({ block: 'center' }); current.focus(); }
  }

  function closeGrid() {
    gridElement.hidden = true;
    document.body.classList.remove('has-grid');
    frame.focus();
  }

  /* Type a slide number, then Enter, to jump to it. */
  function typeDigit(digit) {
    gotoBuffer = (gotoBuffer + digit).slice(-4);
    gotoElement.textContent = (labels.goTo || 'Go to slide') + ' ' + gotoBuffer;
    gotoElement.hidden = false;
    window.clearTimeout(gotoTimer);
    gotoTimer = window.setTimeout(clearGoto, 2500);
  }

  function clearGoto() {
    gotoBuffer = '';
    gotoElement.hidden = true;
  }

  function jumpToTyped() {
    var number = parseInt(gotoBuffer, 10);
    clearGoto();
    if (isFinite(number) && number >= 1 && number <= slides.length) show(number - 1, false);
  }

  /* Presenter view: a second window with current and next slide, notes and timer. */
  function openPresenter() {
    if (presenterWindow && !presenterWindow.closed) { presenterWindow.focus(); syncPresenter(); return; }
    var source = JSON.stringify({ deck: deck, index: index, build: build, totalBuilds: totalBuilds })
      .replace(/</g, '\\u003c');
    var html = '<!doctype html><html lang="' + (deck.language || 'en') + '"><head><meta charset="utf-8">' +
      '<title>' + escapeHtml((labels.presenterView || 'Presenter view').replace(/\s*\(.\)$/, '') + ' · ' + (deck.title || 'PMaker')) + '</title>' +
      '<style>' + deck.presenterCss + '</style></head><body>' +
      '<script type="application/json" id="pm-presenter-data">' + source + '</' + 'script>' +
      '<script>' + deck.presenterSource + '</' + 'script></body></html>';
    var features = 'popup,width=1280,height=800';
    var opened = null;
    // Opening a window makes the browser leave full screen: tell PMaker first so it keeps the presentation open.
    if (deck.embedded && window.parent !== window) window.parent.postMessage({ pmakerPlayer: 'presenter-open' }, '*');
    try {
      opened = window.open('', 'pmaker-presenter', features);
      if (opened) {
        opened.document.open();
        opened.document.write(html);
        opened.document.close();
      }
    } catch (error) {
      try {
        opened = window.open(URL.createObjectURL(new Blob([html], { type: 'text/html' })), 'pmaker-presenter', features);
      } catch (ignored) { opened = null; }
    }
    if (!opened) {
      typeMessage(labels.popupBlocked || 'Pop-ups are blocked.');
      return;
    }
    presenterWindow = opened;
  }

  function typeMessage(text) {
    gotoElement.textContent = text;
    gotoElement.hidden = false;
    window.clearTimeout(gotoTimer);
    gotoTimer = window.setTimeout(clearGoto, 4000);
  }

  function showLaser(x, y, on) {
    laser.hidden = !on;
    if (!on) return;
    laser.style.left = (x * width) + 'px';
    laser.style.top = (y * height) + 'px';
  }

  function handleKey(key) {
    if (!gridElement.hidden) {
      if (key === 'Escape' || key === 'g' || key === 'G') { closeGrid(); return true; }
      return false;
    }
    if (/^[0-9]$/.test(key)) { typeDigit(key); return true; }
    if (key === 'Enter' && gotoBuffer) { jumpToTyped(); return true; }
    if (key === 'Escape' && gotoBuffer) { clearGoto(); return true; }
    switch (key) {
      case 'g': case 'G': openGrid(); return true;
      case 'p': case 'P': openPresenter(); return true;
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

  /*
   * A video enlarged in the slide: the slide gets the whole window, without
   * the counter and the bar. Esc also makes the browser leave full screen: the
   * presentation goes back to it at once or, if refused, on the next click.
   */
  var cinema = false;
  var enteredFullscreen = false;
  var wantsFullscreen = false;
  var isEmbedded = deck.embedded && window.parent !== window;
  function setCinema(on) {
    if (cinema === on) return;
    cinema = on;
    document.body.classList.toggle('is-cinema', on);
    fit();
    if (isEmbedded) { window.parent.postMessage({ pmakerPlayer: 'video-zoom', on: on }, '*'); return; }
    if (on && !isFullscreen() && document.documentElement.requestFullscreen) {
      document.documentElement.requestFullscreen({ navigationUI: 'hide' }).then(function () { enteredFullscreen = true; }, function () {});
    } else if (!on && enteredFullscreen && isFullscreen()) {
      toggleFullscreen();
    }
    if (!on) enteredFullscreen = false;
  }
  function restoreFullscreen() {
    if (isEmbedded) { window.parent.postMessage({ pmakerPlayer: 'input' }, '*'); return; }
    if (!wantsFullscreen || isFullscreen()) return;
    wantsFullscreen = false;
    document.documentElement.requestFullscreen({ navigationUI: 'hide' }).catch(function () { wantsFullscreen = true; });
  }
  document.addEventListener('fullscreenchange', function () {
    if (isFullscreen() || !cinema || isEmbedded) return;
    wantsFullscreen = !enteredFullscreen;
    enteredFullscreen = false;
    post({ pmakerPlayer: 'video-key', key: 'Escape' });
    restoreFullscreen();
  });
  if (isEmbedded) window.addEventListener('message', function (event) {
    if (event.source === window.parent && event.data && event.data.pmakerPlayer === 'video-key') post(event.data);
  });

  frame.addEventListener('load', function () {
    frame.classList.remove('is-loading');
    post({ slideui: 'queryState' });
    post({ type: 'pmaker:presentation-layout-constraints', constraints: deck.constraints });
  });

  window.addEventListener('message', function (event) {
    if (presenterWindow && event.source === presenterWindow) {
      var command = event.data;
      if (!command || typeof command !== 'object') return;
      if (command.pmPresenter === 'hello') syncPresenter();
      else if (command.pmPresenter === 'next') next();
      else if (command.pmPresenter === 'previous') previous();
      else if (command.pmPresenter === 'goto' && isFinite(command.index)) show(Math.max(0, Math.min(slides.length - 1, Math.round(command.index))), false);
      else if (command.pmPresenter === 'laser') showLaser(Number(command.x), Number(command.y), Boolean(command.on));
      return;
    }
    if (event.source !== frame.contentWindow) return;
    var message = event.data;
    if (!message || typeof message !== 'object') return;
    if (message.pmakerPlayer === 'key') {
      // Keyboard and clicks move the slides without bringing the controls back.
      if (message.key !== 'Escape' && message.key.toLowerCase() !== 'f') restoreFullscreen();
      handleKey(message.key);
    } else if (message.pmakerPlayer === 'video-zoom') {
      setCinema(message.on === true);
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
    if (cinema && (event.key === 'Escape' || event.key === ' ' || event.key.toLowerCase() === 'f')) {
      event.preventDefault();
      post({ pmakerPlayer: 'video-key', key: event.key });
      return;
    }
    if (event.target && event.target.closest && event.target.closest('button') &&
      (event.key === ' ' || event.key === 'Enter')) return;
    if (handleKey(event.key)) event.preventDefault();
  });

  previousButton.addEventListener('click', function () { previous(); });
  nextButton.addEventListener('click', function () { next(); });
  fullscreenButton.addEventListener('click', toggleFullscreen);
  if (gridButton) gridButton.addEventListener('click', openGrid);
  if (presenterButton) presenterButton.addEventListener('click', openPresenter);
  gridElement.addEventListener('click', function (event) { if (event.target === gridElement) closeGrid(); });
  window.addEventListener('resize', function () { if (!gridElement.hidden) scaleGrid(); });
  window.addEventListener('beforeunload', function () {
    if (presenterWindow && !presenterWindow.closed) presenterWindow.close();
  });
  document.addEventListener('pointermove', wake);
  window.addEventListener('resize', fit);

  fit();
  wake();
  var start = parseInt(String(location.hash).slice(1), 10);
  show(isFinite(start) && start >= 1 && start <= slides.length ? start - 1 : 0, false);
})();
