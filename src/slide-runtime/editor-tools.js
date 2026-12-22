/*
 * PMaker editor tools, injected only into the editor preview (never into
 * exports). Three modes, chosen by the editor with
 * { type: 'pmaker:set-tool', tool: 'edit' | 'arrange' | 'annotate' }:
 *  - edit: hovering an image, or a placeholder declared with data-pm-image,
 *    shows "Replace image";
 *  - arrange: drag a block (data-pm-block) to move it, drag its corner to
 *    resize it, align it with the toolbar; guides snap to the slide and to
 *    the other blocks. Each change is sent to the editor, which writes it
 *    into the slide source (translate / width / height);
 *  - annotate: the editor draws on top; this script only answers hit tests
 *    (which blocks are under a mark).
 */
(function () {
  var LABELS = window.__pmakerEditorLabels || {};
  var slideId = window.__pmakerSlideId;
  var revision = window.__pmakerRevision;
  var tool = 'edit';
  var SNAP = 6;

  function post(message) {
    message.slideId = slideId;
    message.revision = revision;
    window.parent.postMessage(message, '*');
  }
  function el(tag, attrs) {
    var node = document.createElement(tag);
    node.setAttribute('data-pmaker-editor-ui', '');
    if (attrs) Object.keys(attrs).forEach(function (key) { node.setAttribute(key, attrs[key]); });
    return node;
  }
  function slideSize() {
    return { width: document.documentElement.clientWidth, height: document.documentElement.clientHeight };
  }
  function parseTranslate(element) {
    var value = element.style.translate || '';
    var parts = value.trim().split(/\s+/);
    var x = parseFloat(parts[0]) || 0;
    var y = parseFloat(parts[1]) || 0;
    return { x: x, y: y };
  }
  function topBlocks() {
    return Array.prototype.slice.call(document.querySelectorAll('[data-pm-block]'));
  }

  /* ---------- Replace image (edit mode) ---------- */
  var imageChip = el('button', { type: 'button', class: 'pm-ed-image-chip' });
  imageChip.textContent = LABELS.replaceImage || 'Replace image';
  var hoveredImage = null;
  var imageHideTimer = 0;
  function placeImageChip(image) {
    var rect = image.getBoundingClientRect();
    imageChip.style.left = Math.max(4, rect.left + 8) + 'px';
    imageChip.style.top = Math.max(4, rect.top + 8) + 'px';
  }
  imageChip.addEventListener('pointerdown', function (event) { event.stopPropagation(); event.preventDefault(); }, true);
  imageChip.addEventListener('click', function (event) {
    event.stopPropagation();
    event.preventDefault();
    if (!hoveredImage) return;
    // Layout size, without the transforms of an animation in progress.
    var computed = window.getComputedStyle(hoveredImage);
    var rect = hoveredImage.getBoundingClientRect();
    post({
      type: 'pmaker:image-replace',
      imageIndex: Number(hoveredImage.getAttribute('data-pmaker-img-index')),
      width: parseFloat(computed.width) || rect.width,
      height: parseFloat(computed.height) || rect.height
    });
  });

  /* ---------- Arrange mode ---------- */
  var selected = null;
  var frameBox = el('div', { class: 'pm-ed-frame' });
  var handle = el('div', { class: 'pm-ed-handle' });
  frameBox.appendChild(handle);
  var toolbar = el('div', { class: 'pm-ed-toolbar' });
  var guideX = el('div', { class: 'pm-ed-guide pm-ed-guide-x' });
  var guideY = el('div', { class: 'pm-ed-guide pm-ed-guide-y' });
  var ALIGN = [
    ['left', '\u21E4', LABELS.alignLeft || 'Align left'],
    ['center', '\u2194', LABELS.alignCenter || 'Center horizontally'],
    ['right', '\u21E5', LABELS.alignRight || 'Align right'],
    ['top', '\u2912', LABELS.alignTop || 'Align top'],
    ['middle', '\u2195', LABELS.alignMiddle || 'Center vertically'],
    ['bottom', '\u2913', LABELS.alignBottom || 'Align bottom'],
    ['reset', '\u21BA', LABELS.resetPosition || 'Reset position and size']
  ];
  ALIGN.forEach(function (entry) {
    var button = el('button', { type: 'button', 'data-align': entry[0], title: entry[2], 'aria-label': entry[2] });
    button.textContent = entry[1];
    toolbar.appendChild(button);
  });
  var nameTag = el('span', { class: 'pm-ed-name' });
  toolbar.insertBefore(nameTag, toolbar.firstChild);

  function showSelection() {
    var visible = tool === 'arrange' && selected && document.contains(selected);
    frameBox.style.display = toolbar.style.display = visible ? 'block' : 'none';
    if (!visible) return;
    toolbar.style.display = 'flex';
    var rect = selected.getBoundingClientRect();
    frameBox.style.left = rect.left + 'px';
    frameBox.style.top = rect.top + 'px';
    frameBox.style.width = rect.width + 'px';
    frameBox.style.height = rect.height + 'px';
    nameTag.textContent = selected.getAttribute('data-pm-block');
    var top = rect.top - 40;
    if (top < 4) top = rect.bottom + 8;
    toolbar.style.top = top + 'px';
    toolbar.style.left = Math.max(4, Math.min(slideSize().width - toolbar.offsetWidth - 4, rect.left)) + 'px';
  }

  function contentBox() {
    var slide = document.querySelector('.pm-slide') || document.body;
    var style = getComputedStyle(slide);
    var rect = slide.getBoundingClientRect();
    return {
      left: rect.left + (parseFloat(style.paddingLeft) || 0),
      right: rect.right - (parseFloat(style.paddingRight) || 0),
      top: rect.top + (parseFloat(style.paddingTop) || 0),
      bottom: rect.bottom - (parseFloat(style.paddingBottom) || 0)
    };
  }

  function commit(element, extra) {
    var translate = parseTranslate(element);
    var message = {
      type: 'pmaker:block-arrange',
      blockId: element.getAttribute('data-pm-block'),
      translateX: Math.round(translate.x),
      translateY: Math.round(translate.y)
    };
    if (element.style.width) message.width = Math.round(parseFloat(element.style.width));
    if (element.style.height) message.height = Math.round(parseFloat(element.style.height));
    if (extra && extra.reset) message.reset = true;
    post(message);
  }

  toolbar.addEventListener('pointerdown', function (event) { event.stopPropagation(); }, true);
  toolbar.addEventListener('click', function (event) {
    var button = event.target.closest ? event.target.closest('[data-align]') : null;
    if (!button || !selected) return;
    event.preventDefault();
    event.stopPropagation();
    var kind = button.getAttribute('data-align');
    if (kind === 'reset') {
      selected.style.translate = '';
      selected.style.width = '';
      selected.style.height = '';
      commit(selected, { reset: true });
      showSelection();
      return;
    }
    var rect = selected.getBoundingClientRect();
    var box = contentBox();
    var translate = parseTranslate(selected);
    var dx = 0;
    var dy = 0;
    if (kind === 'left') dx = box.left - rect.left;
    if (kind === 'right') dx = box.right - rect.right;
    if (kind === 'center') dx = (box.left + box.right) / 2 - (rect.left + rect.right) / 2;
    if (kind === 'top') dy = box.top - rect.top;
    if (kind === 'bottom') dy = box.bottom - rect.bottom;
    if (kind === 'middle') dy = (box.top + box.bottom) / 2 - (rect.top + rect.bottom) / 2;
    selected.style.translate = Math.round(translate.x + dx) + 'px ' + Math.round(translate.y + dy) + 'px';
    commit(selected);
    showSelection();
  });

  var drag = null;
  function snapLines(exclude) {
    var size = slideSize();
    var box = contentBox();
    var xs = [0, size.width / 2, size.width, box.left, box.right];
    var ys = [0, size.height / 2, size.height, box.top, box.bottom];
    topBlocks().forEach(function (block) {
      if (block === exclude || exclude.contains(block) || block.contains(exclude)) return;
      var rect = block.getBoundingClientRect();
      if (!rect.width && !rect.height) return;
      xs.push(rect.left, (rect.left + rect.right) / 2, rect.right);
      ys.push(rect.top, (rect.top + rect.bottom) / 2, rect.bottom);
    });
    return { xs: xs, ys: ys };
  }
  function nearest(values, lines) {
    var best = null;
    values.forEach(function (value, which) {
      lines.forEach(function (line) {
        var distance = line - value;
        if (Math.abs(distance) <= SNAP && (!best || Math.abs(distance) < Math.abs(best.delta))) best = { delta: distance, line: line, which: which };
      });
    });
    return best;
  }

  document.addEventListener('pointerdown', function (event) {
    if (tool !== 'arrange' || event.button !== 0) return;
    var target = event.target instanceof Element ? event.target : null;
    if (!target || target.closest('[data-pmaker-editor-ui]') && !target.closest('.pm-ed-handle')) return;
    var resizing = Boolean(target.closest('.pm-ed-handle'));
    var block = resizing ? selected : target.closest('[data-pm-block]');
    event.preventDefault();
    event.stopPropagation();
    if (!block) { selected = null; showSelection(); return; }
    selected = block;
    var rect = block.getBoundingClientRect();
    drag = {
      block: block,
      resizing: resizing,
      startX: event.clientX,
      startY: event.clientY,
      translate: parseTranslate(block),
      rect: { left: rect.left, top: rect.top, right: rect.right, bottom: rect.bottom, width: rect.width, height: rect.height },
      lines: snapLines(block),
      moved: false
    };
    showSelection();
  }, true);

  document.addEventListener('pointermove', function (event) {
    if (!drag) return;
    var dx = event.clientX - drag.startX;
    var dy = event.clientY - drag.startY;
    if (Math.abs(dx) + Math.abs(dy) > 1) drag.moved = true;
    guideX.style.display = guideY.style.display = 'none';
    if (drag.resizing) {
      var width = Math.max(24, drag.rect.width + dx);
      var height = Math.max(16, drag.rect.height + dy);
      var snapW = nearest([drag.rect.left + width], drag.lines.xs);
      if (snapW && !event.altKey) { width += snapW.delta; showGuide(guideX, snapW.line, true); }
      var snapH = nearest([drag.rect.top + height], drag.lines.ys);
      if (snapH && !event.altKey) { height += snapH.delta; showGuide(guideY, snapH.line, false); }
      drag.block.style.width = Math.round(width) + 'px';
      drag.block.style.height = Math.round(height) + 'px';
    } else {
      var left = drag.rect.left + dx;
      var top = drag.rect.top + dy;
      if (!event.altKey) {
        var snapX = nearest([left, left + drag.rect.width / 2, left + drag.rect.width], drag.lines.xs);
        if (snapX) { dx += snapX.delta; showGuide(guideX, snapX.line, true); }
        var snapY = nearest([top, top + drag.rect.height / 2, top + drag.rect.height], drag.lines.ys);
        if (snapY) { dy += snapY.delta; showGuide(guideY, snapY.line, false); }
      }
      drag.block.style.translate = Math.round(drag.translate.x + dx) + 'px ' + Math.round(drag.translate.y + dy) + 'px';
    }
    showSelection();
  }, true);

  function showGuide(guide, position, vertical) {
    guide.style.display = 'block';
    if (vertical) guide.style.left = position + 'px';
    else guide.style.top = position + 'px';
  }

  document.addEventListener('pointerup', function () {
    if (!drag) return;
    var finished = drag;
    drag = null;
    guideX.style.display = guideY.style.display = 'none';
    if (finished.moved) commit(finished.block);
  }, true);

  document.addEventListener('click', function (event) {
    if (tool === 'arrange' && !(event.target instanceof Element && event.target.closest('[data-pmaker-editor-ui]'))) {
      event.preventDefault();
      event.stopPropagation();
    }
  }, true);

  document.addEventListener('keydown', function (event) {
    if (tool !== 'arrange' || !selected) return;
    var step = event.shiftKey ? 10 : 1;
    var delta = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[event.key];
    if (event.key === 'Escape') { selected = null; showSelection(); event.stopImmediatePropagation(); return; }
    if (!delta) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    var translate = parseTranslate(selected);
    selected.style.translate = Math.round(translate.x + delta[0]) + 'px ' + Math.round(translate.y + delta[1]) + 'px';
    showSelection();
    window.clearTimeout(selected.__pmNudge);
    var element = selected;
    selected.__pmNudge = window.setTimeout(function () { commit(element); }, 350);
  }, true);

  /* ---------- Hit tests for annotations ---------- */
  function blocksIn(rect) {
    var found = [];
    topBlocks().forEach(function (block) {
      var box = block.getBoundingClientRect();
      if (!box.width || !box.height) return;
      var overlapX = Math.min(box.right, rect.x + rect.w) - Math.max(box.left, rect.x);
      var overlapY = Math.min(box.bottom, rect.y + rect.h) - Math.max(box.top, rect.y);
      if (overlapX <= 0 || overlapY <= 0) return;
      // Keep the innermost blocks only.
      found = found.filter(function (other) { return !block.contains(other.element) || block === other.element; });
      if (found.some(function (other) { return other.element.contains(block); })) {
        found = found.filter(function (other) { return !other.element.contains(block); });
      }
      found.push({ element: block });
    });
    if (!found.length) {
      var point = document.elementFromPoint(rect.x + rect.w / 2, rect.y + rect.h / 2);
      var block = point && point.closest ? point.closest('[data-pm-block]') : null;
      if (block) found.push({ element: block });
    }
    return found.map(function (entry) {
      var clone = entry.element.cloneNode(true);
      clone.querySelectorAll('[data-pmaker-text-index],[data-pmaker-img-index]').forEach(function (node) {
        node.removeAttribute('data-pmaker-text-index');
        node.removeAttribute('data-pmaker-img-index');
      });
      clone.removeAttribute('data-pmaker-text-index');
      clone.removeAttribute('data-pmaker-img-index');
      clone.removeAttribute('data-pmaker-block-hover');
      var html = clone.outerHTML;
      return { id: entry.element.getAttribute('data-pm-block'), html: html.length > 4000 ? html.slice(0, 4000) + '…' : html };
    });
  }

  window.addEventListener('message', function (event) {
    var message = event.data;
    if (!message || typeof message !== 'object') return;
    if (message.type === 'pmaker:set-tool') {
      tool = message.tool === 'arrange' || message.tool === 'annotate' ? message.tool : 'edit';
      document.body.toggleAttribute('data-pmaker-arranging', tool === 'arrange');
      document.body.toggleAttribute('data-pmaker-annotating', tool === 'annotate');
      if (tool !== 'arrange') selected = null;
      imageChip.style.display = 'none';
      showSelection();
    } else if (message.type === 'pmaker:hit-test' && Array.isArray(message.rects)) {
      post({ type: 'pmaker:hit-result', requestId: message.requestId, results: message.rects.map(blocksIn) });
    }
  });

  function start() {
    document.body.appendChild(imageChip);
    document.body.appendChild(frameBox);
    document.body.appendChild(toolbar);
    document.body.appendChild(guideX);
    document.body.appendChild(guideY);
    imageChip.style.display = 'none';
    showSelection();
    document.addEventListener('pointerover', function (event) {
      if (tool !== 'edit') return;
      var target = event.target instanceof Element ? event.target : null;
      if (!target) return;
      if (target === imageChip) { window.clearTimeout(imageHideTimer); return; }
      var image = target.closest('[data-pmaker-img-index]');
      if (image) {
        window.clearTimeout(imageHideTimer);
        hoveredImage = image;
        imageChip.style.display = 'block';
        placeImageChip(image);
      } else if (hoveredImage) {
        imageHideTimer = window.setTimeout(function () { imageChip.style.display = 'none'; hoveredImage = null; }, 250);
      }
    });
    window.addEventListener('resize', showSelection);
  }
  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
})();
