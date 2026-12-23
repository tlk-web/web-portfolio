(() => {
  const root = document.documentElement;
  const header = document.querySelector('.header');
  const sections = [...document.querySelectorAll('main > section')];
  const style = getComputedStyle(root);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  let frame = 0;
  let previousTime = -Infinity;
  let delta = 0;
  let consumed = false;

  // CSS controls the breakpoints. Keep touch, zoom, horizontal scrolling,
  // the mobile menu and scrollable editors under native browser control.
  function canPage(event) {
    return !event.defaultPrevented && event.cancelable &&
      !event.ctrlKey && !event.metaKey && !event.altKey &&
      !root.classList.contains('page--menu-open') &&
      !document.querySelector('.chat-panel:not([hidden]), .work--dragging') &&
      style.getPropertyValue('--stage-height') !== '';
  }

  function destination(direction) {
    const top = header.getBoundingClientRect().bottom;
    const space = innerHeight - top;
    const middle = top + space / 2;
    const blocks = sections.map(section => section.getBoundingClientRect());
    const index = blocks.findIndex(block => block.bottom > middle);
    const current = blocks[index];
    const next = blocks[index + direction];
    if (!current || !next) return null;
    // At large zoom or after expanding the form, scroll through the extra
    // content normally until the edge in the requested direction is visible.
    if (current.height > space + 2 &&
        (direction > 0 ? current.bottom > innerHeight + 1 : current.top < top - 1)) return null;
    const offset = direction < 0 && next.height > space ? next.bottom - innerHeight : next.top - top;
    return Math.max(0, Math.min(scrollY + offset, root.scrollHeight - innerHeight));
  }

  function cancel() {
    if (!frame) return;
    cancelAnimationFrame(frame);
    frame = 0;
    root.classList.remove('is-paging');
  }

  function move(target) {
    const start = scrollY;
    const distance = target - start;
    if (reduce.matches || Math.abs(distance) < 2) {
      window.scrollTo({ top: target, behavior: 'instant' });
      return;
    }
    const duration = Math.min(780, 530 + Math.abs(distance) * .22);
    const begin = performance.now();
    root.classList.add('is-paging');
    function step(now) {
      const t = Math.max(0, Math.min(1, (now - begin) / duration));
      // Quintic smoothstep settles without a sudden change in velocity.
      const ease = t * t * t * (10 + t * (-15 + t * 6));
      window.scrollTo({ top: start + distance * ease, behavior: 'instant' });
      if (t < 1) frame = requestAnimationFrame(step);
      else cancel();
    }
    frame = requestAnimationFrame(step);
  }

  function wheel(event) {
    if (event.shiftKey || !event.deltaY || Math.abs(event.deltaX) >= Math.abs(event.deltaY) ||
        !canPage(event)) return;
    const field = event.target.closest('textarea');
    if (field && field.scrollHeight > field.clientHeight) return;

    const now = performance.now();
    const dy = event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? innerHeight : 1);
    // A trackpad can keep firing after the animation has already finished.
    if (now - previousTime > 170 || dy * delta < 0) {
      delta = 0;
      consumed = false;
    }
    previousTime = now;
    delta += dy;
    if (frame || consumed) {
      event.preventDefault();
      consumed = true;
      return;
    }
    const target = destination(Math.sign(dy));
    if (target === null) return;
    event.preventDefault();
    if (Math.abs(delta) < 10) return;
    consumed = true;
    move(target);
  }

  function key(event) {
    if (event.key === 'Escape') { cancel(); return; }
    if (!canPage(event) || event.target.closest('input, textarea, select, [contenteditable]')) return;
    if (event.key === ' ' && event.target.closest('button, a')) return;
    const byKey = { ArrowDown: 1, ArrowUp: -1, PageDown: 1, PageUp: -1, ' ': event.shiftKey ? -1 : 1 };
    if (!Object.hasOwn(byKey, event.key)) return;
    if (frame) { event.preventDefault(); return; }
    const target = destination(byKey[event.key]);
    if (target === null) return;
    event.preventDefault();
    if (!event.repeat) move(target);
  }

  window.addEventListener('wheel', wheel, { passive: false });
  window.addEventListener('keydown', key);
  for (const name of ['pointerdown', 'resize', 'focusin', 'hashchange', 'pagehide']) {
    window.addEventListener(name, cancel);
  }
  reduce.addEventListener('change', cancel);
})();
