/*
 * PMaker editor tools, injected only into the editor preview (never into
 * exports). Three modes, chosen by the editor with
 * { type: 'pmaker:set-tool', tool: 'edit' | 'arrange' | 'annotate' }:
 *  - edit: hovering an image, or a placeholder declared with data-pm-image,
 *    shows "Replace image";
 *  - arrange: drag a block (data-pm-block) to move it, drag its corner to
 *    resize it, align it with the toolbar; guides snap to the slide and to
 *    the other blocks. Each change is sent to the editor, which writes it
 *    into the slide source (translate / width / height). Clicking the
 *    selected block again selects a part of it (a whole card, a picture…),
 *    arranged the same way; double-clicking a part goes one level deeper;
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
  function isVideo(element) { return element.hasAttribute('data-pmaker-video-index'); }
  function placeImageChip(image) {
    var rect = image.getBoundingClientRect();
    imageChip.textContent = isVideo(image) ? LABELS.replaceVideo || 'Choose the video' : LABELS.replaceImage || 'Replace image';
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
      type: isVideo(hoveredImage) ? 'pmaker:video-replace' : 'pmaker:image-replace',
      imageIndex: Number(hoveredImage.getAttribute(isVideo(hoveredImage) ? 'data-pmaker-video-index' : 'data-pmaker-img-index')),
      width: parseFloat(computed.width) || rect.width,
      height: parseFloat(computed.height) || rect.height
    });
  });

  /* ---------- Arrange mode ---------- */
  var selected = null;
  /**
   * Containers entered, outermost first: the block, then the inner elements
   * opened one by one. A click selects a direct part of the last one (a whole
   * card, not the text under the pointer); a double-click opens that part.
   */
  var scopes = [];
  var drilledAt = -1000;
  var lastPress = { time: -1000, x: 0, y: 0 };
  function blockOf(element) { return element.closest('[data-pm-block]'); }
  function isInner(element) { return scopes.length > 0 && element !== scopes[0] && scopes[0].contains(element); }
  function isSvgPart(element) { return element.namespaceURI === 'http://www.w3.org/2000/svg' && element.localName !== 'svg'; }
  function opacityOf(element) {
    var value = 1;
    for (var node = element; node && node.nodeType === 1; node = node.parentElement) value *= Number(getComputedStyle(node).opacity || 1);
    return value;
  }
  /** Shows something itself: text, picture, drawing, background or border. */
  function paints(element) {
    if (isSvgPart(element) || /^(img|video|canvas)$/.test(element.localName)) return true;
    if (element.localName === 'svg') return false;
    for (var i = 0; i < element.childNodes.length; i += 1) {
      var node = element.childNodes[i];
      if (node.nodeType === 3 && node.textContent.trim()) return true;
    }
    var style = getComputedStyle(element);
    return !/^(transparent|rgba\(0, 0, 0, 0\))$/.test(style.backgroundColor) || style.backgroundImage !== 'none' || parseFloat(style.borderTopWidth) > 0;
  }
  /** What the person sees under the pointer: ignores empty layers and faint background motifs. */
  function visibleAt(x, y) {
    var all = document.elementsFromPoint(x, y).filter(function (element) {
      return !element.closest('[data-pmaker-editor-ui]') && blockOf(element);
    });
    for (var i = 0; i < all.length; i += 1) if (paints(all[i]) && opacityOf(all[i]) >= 0.2) return all[i];
    // An empty spot of a block selects the block, except in a scene laid over the slide.
    return all.filter(function (element) { return !/^anim-/.test(blockOf(element).getAttribute('data-pm-block')); })[0] || null;
  }
  /** The direct part of a container that holds `hit`, looking through full-size layers and single wrappers. */
  function partOf(container, hit) {
    while (container !== hit && container.contains(hit) && container.localName !== 'svg') {
      var part = hit;
      while (part.parentElement !== container) part = part.parentElement;
      var style = getComputedStyle(part);
      if (style.display === 'inline' && !/^(svg|img|video|canvas)$/.test(part.localName)) return null;
      var outer = container.getBoundingClientRect();
      var rect = part.getBoundingClientRect();
      var layer = style.display === 'contents' || !rect.width || !rect.height ||
        (rect.width >= outer.width * .85 && rect.height >= outer.height * .85) || container.children.length === 1;
      if (part === hit || part.localName === 'svg' || paints(part) || !layer) return part;
      container = part;
    }
    return null;
  }
  /** What a press at this point selects, and the containers it is reached through. */
  function pick(x, y) {
    var hit = visibleAt(x, y);
    if (!hit) return null;
    var block = blockOf(hit);
    var path = scopes.slice();
    while (path.length && (path[0] !== block || !path[path.length - 1].contains(hit))) path.pop();
    if (path.length) {
      var part = partOf(path[path.length - 1], hit);
      return part ? { element: part, scopes: path } : { element: path[path.length - 1], scopes: path.slice(0, -1) };
    }
    // An animated scene is a set of separate parts: take the part at once.
    if (/^anim-/.test(block.getAttribute('data-pm-block')) && selected !== block) {
      var piece = partOf(block, hit);
      if (piece && block.children.length > 1) return { element: piece, scopes: [block] };
    }
    return { element: block, scopes: [] };
  }
  /** Opens the selected element: selects its part under the pointer. */
  function drill(x, y) {
    var hit = visibleAt(x, y);
    if (!hit || !selected || !selected.contains(hit)) return;
    var part = partOf(selected, hit);
    if (!part) return;
    scopes = scopes.concat([selected]);
    selected = part;
    drilledAt = performance.now();
    showSelection();
  }
  function selectContainer() {
    selected = scopes.length ? scopes[scopes.length - 1] : null;
    scopes = scopes.slice(0, -1);
    showSelection();
  }
  function pathInBlock(element, block) {
    var path = [];
    for (var node = element; node !== block; node = node.parentElement) path.unshift(Array.prototype.indexOf.call(node.parentElement.children, node));
    return path;
  }

  /* An element moved out of its container must stay visible: the container may
     cut what leaves it (overflow, clip-path…) or lie under its neighbours. */
  var adjusted = [];
  function adjust(element, property, value) {
    if (!adjusted.some(function (entry) { return entry.element === element && entry.property === property; })) {
      adjusted.push({ element: element, property: property, before: element.style.getPropertyValue(property) });
    }
    element.style.setProperty(property, value);
  }
  function restoreAdjusted() {
    adjusted.forEach(function (entry) {
      if (entry.before) entry.element.style.setProperty(entry.property, entry.before);
      else entry.element.style.removeProperty(entry.property);
    });
    adjusted = [];
  }
  function ancestorsOf(element) {
    var list = [];
    for (var node = element.parentElement; node && node !== document.body && !node.classList.contains('pm-slide'); node = node.parentElement) list.push(node);
    return list;
  }
  /** Elements of the slide that hide `element`, sampled on a grid of 9 points: number of hidden points. */
  function hiddenPoints(element) {
    var rect = element.getBoundingClientRect();
    var size = slideSize();
    var count = 0;
    [.12, .5, .88].forEach(function (fx) {
      [.12, .5, .88].forEach(function (fy) {
        var x = rect.left + rect.width * fx;
        var y = rect.top + rect.height * fy;
        if (x < 0 || y < 0 || x >= size.width || y >= size.height) return;
        var stack = document.elementsFromPoint(x, y).filter(function (other) { return !other.closest('[data-pmaker-editor-ui]'); });
        var own = stack.findIndex(function (other) { return element.contains(other); });
        if (own < 0) return;
        if (stack.slice(0, own).some(function (other) { return !other.contains(element) && paints(other) && opacityOf(other) >= .2; })) count += 1;
      });
    });
    return count;
  }
  /** Whether z-index inside this element is compared only with its own content. */
  function isStackingContext(element) {
    var style = getComputedStyle(element);
    var parent = element.parentElement ? getComputedStyle(element.parentElement).display : '';
    var set = function (value) { return Boolean(value) && value !== 'none' && value !== 'auto' && value !== 'normal'; };
    return /^(fixed|sticky)$/.test(style.position) || (style.zIndex !== 'auto' && (style.position !== 'static' || /flex|grid/.test(parent))) ||
      Number(style.opacity) < 1 || style.isolation === 'isolate' ||
      [style.transform, style.translate, style.rotate, style.scale, style.filter, style.backdropFilter, style.perspective, style.clipPath, style.maskImage, style.mixBlendMode, style.willChange, style.animationName].some(set) ||
      /paint|layout|strict|content/.test(style.contain);
  }
  function raise(element, level) {
    if (getComputedStyle(element).position === 'static') adjust(element, 'position', 'relative');
    adjust(element, 'z-index', String(level));
  }
  function keepVisible(element, hiddenBefore) {
    var ancestors = ancestorsOf(element);
    var rect = element.getBoundingClientRect();
    ancestors.forEach(function (ancestor) {
      var box = ancestor.getBoundingClientRect();
      if (rect.left >= box.left - .5 && rect.top >= box.top - .5 && rect.right <= box.right + .5 && rect.bottom <= box.bottom + .5) return;
      var style = getComputedStyle(ancestor);
      if (style.overflowX !== 'visible' || style.overflowY !== 'visible') adjust(ancestor, 'overflow', 'visible');
      if (style.clipPath !== 'none') adjust(ancestor, 'clip-path', 'none');
      if (style.maskImage && style.maskImage !== 'none') adjust(ancestor, 'mask-image', 'none');
      if (/paint|strict|content/.test(style.contain)) adjust(ancestor, 'contain', 'none');
    });
    if (hiddenPoints(element) <= hiddenBefore) return;
    var level = 0;
    (document.querySelector('.pm-slide') || document.body).querySelectorAll('*').forEach(function (other) {
      var z = Number(getComputedStyle(other).zIndex);
      if (z > level && z < 100000) level = z;
    });
    if (!isSvgPart(element)) raise(element, level + 1);
    // Each container is raised only if raising what it holds was not enough.
    ancestors.filter(isStackingContext).forEach(function (ancestor) {
      if (!isSvgPart(ancestor) && hiddenPoints(element) > hiddenBefore) raise(ancestor, level + 1);
    });
  }
  function adjustedStyles() {
    return adjusted.map(function (entry) {
      return { path: pathInBlock(entry.element, document.body), tag: entry.element.localName, property: entry.property, value: entry.element.style.getPropertyValue(entry.property) };
    });
  }

  var frameBox = el('div', { class: 'pm-ed-frame' });
  var handle = el('div', { class: 'pm-ed-handle' });
  frameBox.appendChild(handle);
  var hoverBox = el('div', { class: 'pm-ed-hover' });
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
    ['reset', '\u21BA', LABELS.resetPosition || 'Reset position and size'],
    ['remove', '\u2715', LABELS.remove || 'Delete (Del)']
  ];
  ALIGN.forEach(function (entry) {
    var button = el('button', { type: 'button', 'data-align': entry[0], title: entry[2], 'aria-label': entry[2] });
    button.textContent = entry[1];
    toolbar.appendChild(button);
  });
  var parentButton = el('button', { type: 'button', 'data-align': 'parent', title: LABELS.selectParent || 'Select the containing element', 'aria-label': LABELS.selectParent || 'Select the containing element' });
  parentButton.textContent = '\u2196';
  toolbar.insertBefore(parentButton, toolbar.firstChild);
  var harmoniseButton = el('button', { type: 'button', class: 'pm-ed-wide', 'data-align': 'harmonise', title: LABELS.harmoniseHelp || 'Let the AI tidy up this block' });
  harmoniseButton.textContent = '\u2728 ' + (LABELS.harmonise || 'Harmonise');
  toolbar.insertBefore(harmoniseButton, toolbar.firstChild);
  var addButton = el('button', { type: 'button', class: 'pm-ed-wide', 'data-align': 'add', 'aria-haspopup': 'true' });
  addButton.textContent = '+ ' + (LABELS.add || 'Add');
  toolbar.insertBefore(addButton, toolbar.firstChild);
  var menu = el('div', { class: 'pm-ed-menu' });
  [['text', LABELS.addText || 'Text'], ['image', LABELS.addImage || 'Image'], ['video', LABELS.addVideo || 'Video']].forEach(function (entry) {
    var button = el('button', { type: 'button', 'data-add': entry[0] });
    button.textContent = entry[1];
    menu.appendChild(button);
  });
  menu.addEventListener('pointerdown', function (event) { event.stopPropagation(); }, true);
  menu.addEventListener('click', function (event) {
    var button = event.target.closest ? event.target.closest('[data-add]') : null;
    if (!button || !selected) return;
    event.preventDefault();
    event.stopPropagation();
    menu.style.display = 'none';
    var message = { type: 'pmaker:block-insert', kind: button.getAttribute('data-add'), blockId: blockOf(selected).getAttribute('data-pm-block') };
    if (!selected.hasAttribute('data-pm-block')) {
      message.path = pathInBlock(selected, blockOf(selected));
      message.tag = selected.localName;
    }
    post(message);
  });
  function openMenu() {
    if (menu.style.display === 'flex') { menu.style.display = 'none'; return; }
    menu.style.display = 'flex';
    var rect = addButton.getBoundingClientRect();
    var top = rect.bottom + 6;
    if (top + menu.offsetHeight > slideSize().height - 4) top = rect.top - menu.offsetHeight - 6;
    menu.style.left = rect.left + 'px';
    menu.style.top = Math.max(4, top) + 'px';
  }
  var nameTag = el('span', { class: 'pm-ed-name' });
  toolbar.insertBefore(nameTag, toolbar.firstChild);

  /** Outlines what a click would select. */
  function showHover(event) {
    var found = tool === 'arrange' && !(event.target instanceof Element && event.target.closest('[data-pmaker-editor-ui]')) ? pick(event.clientX, event.clientY) : null;
    hoverBox.style.display = found && found.element !== selected ? 'block' : 'none';
    if (!found) return;
    var rect = found.element.getBoundingClientRect();
    hoverBox.style.left = rect.left + 'px';
    hoverBox.style.top = rect.top + 'px';
    hoverBox.style.width = rect.width + 'px';
    hoverBox.style.height = rect.height + 'px';
  }

  function showSelection() {
    menu.style.display = 'none';
    hoverBox.style.display = 'none';
    var visible = tool === 'arrange' && selected && document.contains(selected);
    frameBox.style.display = toolbar.style.display = visible ? 'block' : 'none';
    if (!visible) return;
    toolbar.style.display = 'flex';
    var rect = selected.getBoundingClientRect();
    frameBox.style.left = rect.left + 'px';
    frameBox.style.top = rect.top + 'px';
    frameBox.style.width = rect.width + 'px';
    frameBox.style.height = rect.height + 'px';
    var inner = isInner(selected);
    parentButton.style.display = inner ? '' : 'none';
    nameTag.textContent = inner
      ? scopes[0].getAttribute('data-pm-block') + ' \u203A ' + (selected.classList[0] || selected.localName)
      : selected.getAttribute('data-pm-block');
    var top = rect.top - 40;
    if (top < 4) top = rect.bottom + 8;
    toolbar.style.top = top + 'px';
    toolbar.style.left = Math.max(4, Math.min(slideSize().width - toolbar.offsetWidth - 4, rect.left)) + 'px';
  }

  function contentBox() {
    // An inner element is aligned in its block, a block in the slide.
    var slide = selected && isInner(selected) ? scopes[scopes.length - 1] : document.querySelector('.pm-slide') || document.body;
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
      blockId: blockOf(element).getAttribute('data-pm-block'),
      translateX: Math.round(translate.x),
      translateY: Math.round(translate.y)
    };
    if (!element.hasAttribute('data-pm-block')) {
      message.path = pathInBlock(element, blockOf(element));
      message.tag = element.localName;
    }
    if (element.style.width) message.width = Math.round(parseFloat(element.style.width));
    if (element.style.height) message.height = Math.round(parseFloat(element.style.height));
    if (extra && extra.reset) message.reset = true;
    if (extra && extra.remove) message.remove = true;
    if (extra && extra.styles && extra.styles.length) message.styles = extra.styles;
    post(message);
  }

  function removeSelected() {
    var element = selected;
    if (!element) return;
    commit(element, { remove: true });
    element.remove();
    selectContainer();
  }

  toolbar.addEventListener('pointerdown', function (event) { event.stopPropagation(); }, true);
  toolbar.addEventListener('click', function (event) {
    var button = event.target.closest ? event.target.closest('[data-align]') : null;
    if (!button || !selected) return;
    event.preventDefault();
    event.stopPropagation();
    var kind = button.getAttribute('data-align');
    if (kind === 'parent') {
      selectContainer();
      return;
    }
    if (kind === 'add') { openMenu(); return; }
    if (kind === 'harmonise') { post({ type: 'pmaker:block-harmonise', blockId: blockOf(selected).getAttribute('data-pm-block') }); return; }
    if (kind === 'remove') { removeSelected(); return; }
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
    var hiddenBefore = hiddenPoints(selected);
    selected.style.translate = Math.round(translate.x + dx) + 'px ' + Math.round(translate.y + dy) + 'px';
    keepVisible(selected, hiddenBefore);
    commit(selected, { styles: adjustedStyles() });
    adjusted = [];
    showSelection();
  });

  var drag = null;
  function snapLines(exclude) {
    var size = slideSize();
    var box = contentBox();
    var xs = [0, size.width / 2, size.width, box.left, box.right];
    var ys = [0, size.height / 2, size.height, box.top, box.bottom];
    var others = isInner(exclude)
      ? [scopes[0]].concat(Array.prototype.slice.call(exclude.parentElement.children))
      : topBlocks();
    others.forEach(function (block) {
      if (block === scopes[0] && isInner(exclude)) {
        var frame = block.getBoundingClientRect();
        xs.push(frame.left, (frame.left + frame.right) / 2, frame.right);
        ys.push(frame.top, (frame.top + frame.bottom) / 2, frame.bottom);
        return;
      }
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
    event.preventDefault();
    event.stopPropagation();
    // preventDefault keeps the focus outside the slide: arrows and Esc need it here.
    window.focus();
    // (pointerdown carries no click count, so the delay is measured here.)
    var twice = event.timeStamp - lastPress.time < 450 && Math.abs(event.clientX - lastPress.x) + Math.abs(event.clientY - lastPress.y) < 8;
    lastPress = { time: event.timeStamp, x: event.clientX, y: event.clientY };
    var found = resizing ? { element: selected, scopes: scopes } : pick(event.clientX, event.clientY);
    if (!found) { selected = null; scopes = []; showSelection(); return; }
    var wasSelected = found.element === selected;
    selected = found.element;
    scopes = found.scopes;
    var block = selected;
    var rect = block.getBoundingClientRect();
    drag = {
      block: block,
      resizing: resizing,
      startX: event.clientX,
      startY: event.clientY,
      translate: parseTranslate(block),
      rect: { left: rect.left, top: rect.top, right: rect.right, bottom: rect.bottom, width: rect.width, height: rect.height },
      lines: snapLines(block),
      hidden: hiddenPoints(block),
      moved: false,
      wasSelected: wasSelected,
      twice: twice
    };
    showSelection();
  }, true);

  document.addEventListener('pointermove', function (event) {
    if (!drag) { showHover(event); return; }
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
    restoreAdjusted();
    keepVisible(drag.block, drag.hidden);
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
    if (finished.moved) {
      commit(finished.block, { styles: adjustedStyles() });
      adjusted = [];
    }
    else if (!finished.resizing) {
      var now = performance.now();
      // Second click on the selected block, or double-click on one of its
      // parts. A quick double-click goes down one level only.
      if (finished.wasSelected && now - drilledAt > 500 && (!scopes.length || finished.twice)) drill(finished.startX, finished.startY);
    }
  }, true);

  document.addEventListener('click', function (event) {
    if (tool === 'arrange' && !(event.target instanceof Element && event.target.closest('[data-pmaker-editor-ui]'))) {
      event.preventDefault();
      event.stopPropagation();
    }
  }, true);

  document.addEventListener('keydown', function (event) {
    // The editor's own shortcuts do not reach it while the slide has the focus.
    var key = event.key.toLowerCase();
    if (tool === 'arrange' && (event.ctrlKey || event.metaKey) && !event.altKey && (key === 'z' || key === 'y')) {
      event.preventDefault();
      post({ type: 'pmaker:history', direction: key === 'y' || event.shiftKey ? 'redo' : 'undo' });
      return;
    }
    if (tool !== 'arrange' || !selected) return;
    var step = event.shiftKey ? 10 : 1;
    var delta = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[event.key];
    if (event.key === 'Escape') { selectContainer(); event.stopImmediatePropagation(); return; }
    if (event.key === 'Delete' || event.key === 'Backspace') { event.preventDefault(); event.stopImmediatePropagation(); removeSelected(); return; }
    if (!delta) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    var translate = parseTranslate(selected);
    if (selected.__pmHidden === undefined) selected.__pmHidden = hiddenPoints(selected);
    selected.style.translate = Math.round(translate.x + delta[0]) + 'px ' + Math.round(translate.y + delta[1]) + 'px';
    showSelection();
    window.clearTimeout(selected.__pmNudge);
    var element = selected;
    selected.__pmNudge = window.setTimeout(function () {
      keepVisible(element, element.__pmHidden);
      commit(element, { styles: adjustedStyles() });
      adjusted = [];
      element.__pmHidden = undefined;
    }, 350);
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
      clone.querySelectorAll('[data-pmaker-text-index],[data-pmaker-img-index],[data-pmaker-video-index],[data-pmaker-media]').forEach(function (node) {
        node.removeAttribute('data-pmaker-video-index');
        node.removeAttribute('data-pmaker-media');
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
      if (tool !== 'arrange') { selected = null; scopes = []; }
      if (tool === 'arrange' && message.select) {
        var root = topBlocks().filter(function (block) { return block.getAttribute('data-pm-block') === message.select.blockId; })[0] || null;
        selected = root;
        (message.select.path || []).forEach(function (index) { selected = selected && selected.children[index]; });
        scopes = selected && selected !== root ? [root] : [];
        window.focus();
      }
      imageChip.style.display = 'none';
      showSelection();
    } else if (message.type === 'pmaker:media' && Array.isArray(message.files)) {
      message.files.forEach(function (file) {
        document.querySelectorAll('[data-pmaker-media]').forEach(function (element) {
          if (element.getAttribute('data-pmaker-media') !== file.path) return;
          element.src = URL.createObjectURL(file.blob);
          if (element.localName === 'source') element.parentElement.load();
        });
      });
    } else if (message.type === 'pmaker:hit-test' && Array.isArray(message.rects)) {
      post({ type: 'pmaker:hit-result', requestId: message.requestId, results: message.rects.map(blocksIn) });
    }
  });

  function start() {
    document.body.appendChild(imageChip);
    document.body.appendChild(hoverBox);
    document.body.appendChild(frameBox);
    document.body.appendChild(toolbar);
    document.body.appendChild(menu);
    document.body.appendChild(guideX);
    document.body.appendChild(guideY);
    imageChip.style.display = 'none';
    showSelection();
    document.addEventListener('pointerover', function (event) {
      if (tool !== 'edit') return;
      var target = event.target instanceof Element ? event.target : null;
      if (!target) return;
      if (target === imageChip) { window.clearTimeout(imageHideTimer); return; }
      var image = target.closest('[data-pmaker-video-index], [data-pmaker-img-index]');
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
