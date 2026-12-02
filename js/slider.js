(() => {
  const slider = document.querySelector('#project-slider');
  const controls = document.querySelector('.work__controls');


  const originals = Array.from(slider.children);
  function duplicateSlides() {
    return originals.map((slide) => {
      const clone = slide.cloneNode(true);
      clone.setAttribute('aria-hidden', 'true');
      clone.querySelector('a').tabIndex = -1;
      return clone;
    });
  }
  originals.forEach((slide, index) => {
    if (index % 2 === 1) slide.classList.add('project--tilt-left');
  });
  slider.prepend(...duplicateSlides());
  slider.append(...duplicateSlides());
  const slides = Array.from(slider.children);
  const first = originals[0];
  const repeatedFirst = slides[originals.length * 2];
  let mouseDrag = null;

  let start, cycle, step;
  function measureSlider() {
    start = first.offsetLeft - slides[0].offsetLeft;
    cycle = repeatedFirst.offsetLeft - first.offsetLeft;
    step = cycle / originals.length;
  }

  function keepInLoop() {
    const halfStep = step / 2;
    if (!cycle) return;
    let shift = 0;
    if (slider.scrollLeft < start - halfStep) shift = cycle;
    if (slider.scrollLeft >= start + cycle - halfStep) shift = -cycle;
    if (!shift) return;
    slider.scrollLeft += shift;
    if (mouseDrag) mouseDrag.startScroll += shift;
  }

  let currentProject = -1;
  function updateControls() {
    if (step <= 0) return;
    const index = Math.max(0, Math.min(slides.length - 1, Math.round(slider.scrollLeft / step)));
    const project = index % originals.length;
    if (project === currentProject) return;
    for (let copy = 0; copy < slides.length; copy += originals.length) {
      if (currentProject >= 0) slides[copy + currentProject].classList.remove('project--current');
      slides[copy + project].classList.add('project--current');
    }
    currentProject = project;
  }

  controls.hidden = false;
  controls.addEventListener('click', (event) => {
    const button = event.target.closest('[data-step]');
    if (!button) return;
    if (step <= 0) return;
    const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
    slider.scrollBy({ left: Number(button.dataset.step) * step, behavior: reduceMotion ? 'instant' : 'smooth' });
  });

  let suppressClick = false;

  slider.addEventListener('pointerdown', (event) => {
    if (event.pointerType !== 'mouse' || event.button !== 0) return;
    suppressClick = false;
    mouseDrag = { id: event.pointerId, startX: event.clientX, startScroll: slider.scrollLeft };
  });

  slider.addEventListener('pointermove', (event) => {
    if (mouseDrag?.id !== event.pointerId || !(event.buttons & 1)) return;
    const delta = event.clientX - mouseDrag.startX;
    if (!suppressClick && Math.abs(delta) < 6) return;
    if (!suppressClick) {
      suppressClick = true;
      slider.setPointerCapture(event.pointerId);
      slider.classList.add('work__slider--dragging');
    }
    slider.scrollLeft = mouseDrag.startScroll - delta;
  });

  function endMouseDrag(event) {
    if (mouseDrag?.id !== event.pointerId) return;
    mouseDrag = null;
    slider.classList.remove('work__slider--dragging');
    scheduleLoopReset();
  }

  window.addEventListener('pointerup', endMouseDrag);
  window.addEventListener('pointercancel', endMouseDrag);
  slider.addEventListener('lostpointercapture', endMouseDrag);
  slider.addEventListener('dragstart', (event) => event.preventDefault());
  slider.addEventListener('click', (event) => {
    if (!suppressClick || event.detail === 0) return;
    suppressClick = false;
    event.preventDefault();
    event.stopPropagation();
  }, true);

  let scrollSettledTimer;
  let animationFrame = 0;
  const supportsScrollEnd = 'onscrollend' in slider;

  function settleSlider() {
    if (mouseDrag) return;
    keepInLoop();
    updateControls();
  }

  function scheduleLoopReset() {
    if (supportsScrollEnd) {
      requestAnimationFrame(settleSlider);
      return;
    }
    clearTimeout(scrollSettledTimer);
    scrollSettledTimer = setTimeout(settleSlider, 120);
  }

  slider.addEventListener('scrollend', settleSlider);
  slider.addEventListener('scroll', () => {
    if (!animationFrame) {
      animationFrame = requestAnimationFrame(() => {
        animationFrame = 0;
        updateControls();
      });
    }
    if (!supportsScrollEnd) scheduleLoopReset();
  }, { passive: true });

  measureSlider();
  new ResizeObserver(() => {
    measureSlider();
    settleSlider();
  }).observe(slider);
  slider.scrollLeft = start;
  updateControls();
})();
