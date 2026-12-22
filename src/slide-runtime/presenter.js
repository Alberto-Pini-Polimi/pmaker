/*
 * PMaker presenter view. The player writes this page into a second window
 * (key P). It shows the current and the next slide, the speaker notes, the
 * presenter, a clock and a timer, and drives the player: next / previous,
 * jump to a slide, overview grid and laser pointer.
 */
(function () {
  var data = JSON.parse(document.getElementById('pm-presenter-data').textContent);
  var deck = data.deck;
  var slides = deck.slides;
  var labels = deck.labels || {};
  var width = deck.slideSize.width;
  var height = deck.slideSize.height;
  var state = { index: data.index, build: data.build, totalBuilds: data.totalBuilds };
  var player = window.opener;
  var shownCurrent = -1;
  var shownNext = -1;
  var nextBuild = 1;
  var laserOn = false;
  var timerStart = 0;
  var timerElapsed = 0;
  var timerRunning = false;
  var notesSize = 22;
  var gotoBuffer = '';

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }
  function pad(value) { var text = String(value); return text.length < 2 ? '0' + text : text; }
  function send(message) {
    if (!player || player.closed) return;
    message.pmPresenter = message.pmPresenter || 'state';
    player.postMessage(message, '*');
  }

  /* Layout */
  var header = el('header', 'pv-header');
  var title = el('div', 'pv-title', deck.title || 'PMaker');
  var position = el('div', 'pv-position');
  var step = el('div', 'pv-step');
  var who = el('div', 'pv-presenter');
  var clock = el('div', 'pv-clock');
  var timerBox = el('div', 'pv-timer');
  var timerValue = el('span', 'pv-timer-value', '00:00');
  var timerToggle = el('button', 'pv-button', labels.start || 'Start');
  var timerReset = el('button', 'pv-button pv-button-quiet', labels.reset || 'Reset');
  timerToggle.type = timerReset.type = 'button';
  timerBox.append(el('span', 'pv-label', labels.timer || 'Timer'), timerValue, timerToggle, timerReset);
  header.append(title, position, step, who, el('span', 'pv-spacer'), clock, timerBox);

  document.documentElement.style.setProperty('--pv-ratio', String(width / height));
  var main = el('main', 'pv-main');
  var currentPane = el('section', 'pv-current');
  var currentLabel = el('div', 'pv-label', labels.current || 'Current slide');
  var currentScreen = el('div', 'pv-screen');
  var currentFrame = makeFrame();
  var currentOverlays = makeLayer();
  var laserDot = el('div', 'pv-laser');
  laserDot.hidden = true;
  currentScreen.append(currentFrame, currentOverlays, laserDot);
  var controls = el('div', 'pv-controls');
  var previousButton = el('button', 'pv-button', '←');
  var nextButton = el('button', 'pv-button pv-button-primary', '→');
  var laserButton = el('button', 'pv-button', labels.laser || 'Laser (L)');
  var gridButton = el('button', 'pv-button', labels.overview || 'Overview (G)');
  [previousButton, nextButton, laserButton, gridButton].forEach(function (button) { button.type = 'button'; });
  var hint = el('span', 'pv-hint', '');
  controls.append(previousButton, nextButton, laserButton, gridButton, hint);
  currentPane.append(currentLabel, currentScreen, controls);

  var side = el('section', 'pv-side');
  var nextLabel = el('div', 'pv-label', labels.nextSlide || 'Next');
  var nextScreen = el('div', 'pv-screen pv-screen-next');
  var nextFrame = makeFrame();
  var nextOverlays = makeLayer();
  var endCard = el('div', 'pv-end', labels.end || 'End of the presentation');
  nextScreen.append(nextFrame, nextOverlays, endCard);
  var notesHead = el('div', 'pv-notes-head');
  var smaller = el('button', 'pv-button pv-button-quiet', 'A−');
  var bigger = el('button', 'pv-button pv-button-quiet', 'A+');
  smaller.type = bigger.type = 'button';
  notesHead.append(el('div', 'pv-label', labels.notes || 'Notes'), el('span', 'pv-spacer'), smaller, bigger);
  var notes = el('div', 'pv-notes');
  side.append(nextLabel, nextScreen, notesHead, notes);
  main.append(currentPane, side);

  var grid = el('div', 'pv-grid');
  grid.hidden = true;
  var gotoChip = el('div', 'pv-goto');
  gotoChip.hidden = true;
  document.body.append(header, main, grid, gotoChip);

  function makeLayer() {
    var layer = el('div', 'pv-overlays');
    layer.style.width = width + 'px';
    layer.style.height = height + 'px';
    return layer;
  }

  function makeFrame() {
    var frame = document.createElement('iframe');
    frame.setAttribute('sandbox', 'allow-scripts');
    frame.setAttribute('tabindex', '-1');
    frame.style.width = width + 'px';
    frame.style.height = height + 'px';
    return frame;
  }

  function fitScreens() {
    [currentScreen, nextScreen].forEach(function (screen) {
      var scale = screen.clientWidth / width;
      screen.style.height = (height * scale) + 'px';
      Array.prototype.forEach.call(screen.children, function (child) {
        if (child.tagName === 'IFRAME' || child.classList.contains('pv-overlays')) {
          child.style.transform = 'scale(' + scale + ')';
        }
      });
    });
    grid.querySelectorAll('.pv-grid-screen').forEach(function (screen) {
      screen.firstChild.style.transform = 'scale(' + (screen.clientWidth / width) + ')';
    });
  }

  /* Overlays (counter, header, footer), as in the player */
  function escapeHtml(value) {
    return String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }
  function renderOverlays(layer, slideIndex) {
    layer.textContent = '';
    var slide = slides[slideIndex];
    if (!slide) return;
    var date = '';
    try { date = new Date().toLocaleDateString(deck.language || undefined); } catch (error) { date = new Date().toLocaleDateString(); }
    var tokens = { title: deck.title || '', chapter: slide.chapter || '', slide: pad(slideIndex + 1), total: pad(slides.length), date: date };
    (deck.overlays || []).forEach(function (overlay) {
      if (overlay.hiddenOn && overlay.hiddenOn.indexOf(slide.id) !== -1) return;
      var element = el('div', 'pm-overlay');
      Object.keys(overlay.css).forEach(function (property) { element.style.setProperty(property, overlay.css[property]); });
      if (overlay.type === 'header' || overlay.type === 'footer') {
        element.innerHTML = overlay.html.replace(/\{(title|chapter|slide|total|date)\}/g, function (_, name) { return escapeHtml(tokens[name]); });
      } else {
        element.textContent = pad(slideIndex + 1) + (overlay.format === 'current-total' ? ' / ' + pad(slides.length) : '');
      }
      layer.appendChild(element);
    });
  }

  function setBuild(frame, value) {
    if (frame.contentWindow) frame.contentWindow.postMessage({ slideui: 'setBuild', build: value }, '*');
  }

  currentFrame.addEventListener('load', function () { setBuild(currentFrame, state.build); });
  nextFrame.addEventListener('load', function () { setBuild(nextFrame, nextBuild); });

  function render() {
    var index = state.index;
    if (shownCurrent !== index) {
      shownCurrent = index;
      currentFrame.srcdoc = slides[index].html;
      renderOverlays(currentOverlays, index);
    } else {
      setBuild(currentFrame, state.build);
    }
    // Next = the next step of this slide, or the next slide.
    var nextIndex = state.build < state.totalBuilds ? index : index + 1;
    nextBuild = state.build < state.totalBuilds ? state.build + 1 : 1;
    endCard.hidden = nextIndex < slides.length;
    nextFrame.hidden = nextOverlays.hidden = nextIndex >= slides.length;
    if (nextIndex < slides.length) {
      if (shownNext !== nextIndex) {
        shownNext = nextIndex;
        nextFrame.srcdoc = slides[nextIndex].html;
        renderOverlays(nextOverlays, nextIndex);
      } else {
        setBuild(nextFrame, nextBuild);
      }
    }
    var slide = slides[index];
    position.textContent = pad(index + 1) + ' / ' + pad(slides.length) + (slide.title ? '  ·  ' + slide.title : '');
    step.textContent = state.totalBuilds > 1 ? (labels.step || 'Step') + ' ' + (state.build - 1) + ' / ' + (state.totalBuilds - 1) : '';
    who.textContent = '';
    if (slide.presenter) {
      var dot = el('span', 'pv-presenter-dot');
      dot.style.background = slide.presenter.color;
      who.append(dot, document.createTextNode(slide.presenter.name));
    }
    notes.textContent = slide.notes && slide.notes.trim() ? slide.notes : (labels.noNotes || 'No notes for this slide.');
    notes.classList.toggle('is-empty', !(slide.notes && slide.notes.trim()));
    notes.scrollTop = 0;
    previousButton.disabled = index === 0 && state.build <= 1;
    nextButton.disabled = index === slides.length - 1 && state.build >= state.totalBuilds;
    grid.querySelectorAll('.pv-grid-item').forEach(function (item) {
      item.classList.toggle('is-current', Number(item.dataset.index) === index);
    });
  }

  /* Clock and timer */
  function formatTime(ms) {
    var total = Math.floor(ms / 1000);
    var hours = Math.floor(total / 3600);
    var text = pad(Math.floor(total / 60) % 60) + ':' + pad(total % 60);
    return hours ? hours + ':' + text : text;
  }
  function tick() {
    var now = new Date();
    clock.textContent = pad(now.getHours()) + ':' + pad(now.getMinutes());
    timerValue.textContent = formatTime(timerElapsed + (timerRunning ? Date.now() - timerStart : 0));
  }
  function toggleTimer() {
    if (timerRunning) {
      timerElapsed += Date.now() - timerStart;
      timerRunning = false;
    } else {
      timerStart = Date.now();
      timerRunning = true;
    }
    timerToggle.textContent = timerRunning ? (labels.pause || 'Pause') : (labels.start || 'Start');
    timerBox.classList.toggle('is-running', timerRunning);
    tick();
  }
  timerToggle.addEventListener('click', toggleTimer);
  timerReset.addEventListener('click', function () {
    timerElapsed = 0;
    timerStart = Date.now();
    tick();
  });
  window.setInterval(tick, 500);

  /* Laser: while on, the pointer over the current slide is shown on the main screen. */
  function setLaser(on) {
    laserOn = on;
    laserButton.classList.toggle('is-active', on);
    currentScreen.classList.toggle('is-laser', on);
    hint.textContent = on ? (labels.laserHint || '') : '';
    if (!on) { laserDot.hidden = true; send({ pmPresenter: 'laser', on: false }); }
  }
  laserButton.addEventListener('click', function () { setLaser(!laserOn); });
  currentScreen.addEventListener('pointermove', function (event) {
    if (!laserOn) return;
    var rect = currentScreen.getBoundingClientRect();
    var x = (event.clientX - rect.left) / rect.width;
    var y = (event.clientY - rect.top) / rect.height;
    laserDot.hidden = false;
    laserDot.style.left = (x * 100) + '%';
    laserDot.style.top = (y * 100) + '%';
    send({ pmPresenter: 'laser', x: x, y: y, on: true });
  });
  currentScreen.addEventListener('pointerleave', function () {
    laserDot.hidden = true;
    if (laserOn) send({ pmPresenter: 'laser', on: false });
  });

  /* Overview grid */
  function buildGrid() {
    if (grid.childElementCount) return;
    var list = el('div', 'pv-grid-list');
    slides.forEach(function (slide, slideIndex) {
      var item = el('button', 'pv-grid-item');
      item.type = 'button';
      item.dataset.index = String(slideIndex);
      var screen = el('span', 'pv-grid-screen');
      screen.style.aspectRatio = width + ' / ' + height;
      var thumb = document.createElement('iframe');
      thumb.setAttribute('sandbox', '');
      thumb.setAttribute('tabindex', '-1');
      thumb.loading = 'lazy';
      thumb.style.width = width + 'px';
      thumb.style.height = height + 'px';
      thumb.srcdoc = slide.html;
      screen.appendChild(thumb);
      item.append(screen, el('span', 'pv-grid-caption', pad(slideIndex + 1) + '  ' + (slide.title || '')));
      item.addEventListener('click', function () {
        send({ pmPresenter: 'goto', index: slideIndex });
        toggleGrid(false);
      });
      list.appendChild(item);
    });
    grid.appendChild(list);
  }
  function toggleGrid(open) {
    if (open) buildGrid();
    grid.hidden = !open;
    if (open) { render(); fitScreens(); }
  }
  gridButton.addEventListener('click', function () { toggleGrid(grid.hidden); });

  /* Notes size */
  function setNotesSize(value) {
    notesSize = Math.max(14, Math.min(44, value));
    notes.style.fontSize = notesSize + 'px';
  }
  smaller.addEventListener('click', function () { setNotesSize(notesSize - 2); });
  bigger.addEventListener('click', function () { setNotesSize(notesSize + 2); });

  /* Navigation */
  previousButton.addEventListener('click', function () { send({ pmPresenter: 'previous' }); });
  nextButton.addEventListener('click', function () { send({ pmPresenter: 'next' }); });

  function showGoto() {
    gotoChip.hidden = !gotoBuffer;
    gotoChip.textContent = (labels.goTo || 'Go to slide') + ' ' + gotoBuffer;
  }
  function handleKey(key) {
    if (!grid.hidden && (key === 'Escape' || key === 'g' || key === 'G')) { toggleGrid(false); return true; }
    if (/^[0-9]$/.test(key)) { gotoBuffer = (gotoBuffer + key).slice(-4); showGoto(); return true; }
    if (key === 'Enter' && gotoBuffer) {
      var number = parseInt(gotoBuffer, 10);
      gotoBuffer = '';
      showGoto();
      if (number >= 1 && number <= slides.length) send({ pmPresenter: 'goto', index: number - 1 });
      return true;
    }
    if (key === 'Escape' && gotoBuffer) { gotoBuffer = ''; showGoto(); return true; }
    switch (key) {
      case 'ArrowRight': case 'ArrowDown': case 'PageDown': case ' ': case 'Enter':
        send({ pmPresenter: 'next' }); return true;
      case 'ArrowLeft': case 'ArrowUp': case 'PageUp': case 'Backspace':
        send({ pmPresenter: 'previous' }); return true;
      case 'Home': send({ pmPresenter: 'goto', index: 0 }); return true;
      case 'End': send({ pmPresenter: 'goto', index: slides.length - 1 }); return true;
      case 'l': case 'L': setLaser(!laserOn); return true;
      case 'g': case 'G': toggleGrid(grid.hidden); return true;
      case 't': case 'T': toggleTimer(); return true;
    }
    return false;
  }
  document.addEventListener('keydown', function (event) {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.target && event.target.closest && event.target.closest('button') && (event.key === ' ' || event.key === 'Enter')) return;
    if (handleKey(event.key)) event.preventDefault();
  });

  window.addEventListener('message', function (event) {
    var message = event.data;
    if (!message || typeof message !== 'object') return;
    if (event.source === player && message.pmPresenter === 'state') {
      state = { index: message.index, build: message.build, totalBuilds: message.totalBuilds };
      render();
      return;
    }
    // Keys and clicks inside the slide previews drive the presentation too.
    if ((event.source === currentFrame.contentWindow || event.source === nextFrame.contentWindow) && message.pmakerPlayer === 'key') {
      if (message.key === 'Escape') return;
      handleKey(message.key);
    }
  });
  window.addEventListener('resize', fitScreens);
  window.addEventListener('beforeunload', function () { send({ pmPresenter: 'laser', on: false }); });

  fitScreens();
  render();
  tick();
  toggleTimer();
  send({ pmPresenter: 'hello' });
  window.setTimeout(fitScreens, 50);
})();
