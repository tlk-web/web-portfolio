(() => {
  const section = document.querySelector('#work');
  const controls = section.querySelector('.work__controls');
  const counter = section.querySelector('.work__count');
  const picker = controls.querySelector('select');
  const status = section.querySelector('.work__announcement');
  const slider = section.querySelector('#project-slider');
  const projects = [...slider.querySelectorAll('.project')];
  const exposure = section.querySelector('.exposure');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  let current = 0;
  let drag = null;
  let dragged = false;

  if (!projects.length) return;
  const number = value => String(value).padStart(2, '0');
  projects.forEach((card, i) => {
    picker.add(new Option(number(i + 1) + '  ' + card.querySelector('h3').textContent, i));
  });
  picker.addEventListener('change', () => show(picker.selectedIndex));

  function show(index) {
    current = (index + projects.length) % projects.length;
    const displacedFocus = slider.contains(document.activeElement) &&
      !projects[current].contains(document.activeElement);
    if (displacedFocus) slider.focus({ preventScroll: true });

    projects.forEach((card, i) => {
      const offset = (i - current + projects.length) % projects.length;
      card.dataset.slot = offset === 0 ? 'active' : offset === 1 ? 'right' :
        offset === projects.length - 1 ? 'left' : 'back';
      // Adjacent photos are pointer shortcuts for the previous and next buttons.
      if (card.dataset.slot === 'left' || card.dataset.slot === 'right') {
        card.dataset.edge = card.dataset.slot;
      }
      card.setAttribute('aria-hidden', String(i !== current));
      for (const element of card.querySelectorAll('.project__body, .exposure')) {
        element.inert = i !== current;
      }
    });
    counter.textContent = number(current + 1) + ' / ' + number(projects.length);
    picker.selectedIndex = current;
    status.textContent = 'Проект ' + (current + 1) + ' из ' + projects.length +
      '. ' + projects[current].querySelector('h3').textContent;
  }

  slider.tabIndex = 0;
  slider.setAttribute('aria-keyshortcuts', 'ArrowLeft ArrowRight Home End');
  controls.hidden = projects.length < 2;
  section.classList.add('work--ready');
  const requested = new URLSearchParams(location.search).get('project');
  show(Math.max(0, projects.findIndex(card => card.dataset.project === requested)));

  controls.addEventListener('click', event => {
    const button = event.target.closest('[data-step]');
    if (button) show(current + Number(button.dataset.step));
  });
  section.addEventListener('keydown', event => {
    if (event.altKey || event.metaKey || event.ctrlKey) return;
    if (event.target.closest('.exposure, select')) return;
    const target = { ArrowLeft: current - 1, ArrowRight: current + 1, Home: 0, End: projects.length - 1 };
    if (!Object.hasOwn(target, event.key)) return;
    event.preventDefault();
    show(target[event.key]);
  });

  if (exposure) {
    const modes = [...exposure.querySelectorAll('button')];
    const pictures = exposure.parentElement.querySelectorAll('.project__image');
    function changeMode(index) {
      modes.forEach((button, i) => {
        button.setAttribute('aria-pressed', String(i === index));
        pictures[i].setAttribute('aria-hidden', String(i !== index));
      });
    }
    modes.forEach((button, i) => button.addEventListener('click', () => changeMode(i)));
    exposure.addEventListener('keydown', event => {
      if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
      event.preventDefault();
      const i = event.key === 'ArrowRight' ? 1 : 0;
      changeMode(i);
      modes[i].focus({ preventScroll: true });
    });
    exposure.hidden = false;
  }

  // Retain vertical scrolling on touch screens. Capture the pointer only
  // once the gesture is deliberately horizontal, so taps still reach links.
  slider.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return;
    dragged = false;
    if (event.target.closest('button, a')) return;
    const slot = event.target.closest('.project')?.dataset.slot;
    const step = slot === 'left' ? -1 : slot === 'right' ? 1 : 0;
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, width: slider.clientWidth, step };
  });
  slider.addEventListener('pointermove', event => {
    if (drag?.id !== event.pointerId) return;
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    if (!dragged) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 7) return;
      if (Math.abs(dy) > Math.abs(dx)) { drag = null; return; }
      dragged = true;
      slider.setPointerCapture(event.pointerId);
      section.classList.add('work--dragging');
    }
    if (!reduce.matches) {
      const fraction = Math.tanh(dx / drag.width * 4);
      slider.style.setProperty('--drag', (fraction * drag.width * .14) + 'px');
      slider.style.setProperty('--angle', (fraction * 5) + 'deg');
    }
  });
  function release(event) {
    if (drag?.id !== event.pointerId) return;
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    const { step } = drag;
    const threshold = Math.min(60, drag.width * .1);
    drag = null;
    section.classList.remove('work--dragging');
    slider.style.removeProperty('--drag');
    slider.style.removeProperty('--angle');
    if (event.type !== 'pointerup') return;
    if (dragged && Math.abs(dx) >= threshold) {
      show(current - Math.sign(dx));
    } else if (step && !dragged && Math.max(Math.abs(dx), Math.abs(dy)) < 7) {
      // Some touch browsers suppress the click immediately after a swipe.
      show(current + step);
    }
  }
  window.addEventListener('pointerup', release);
  window.addEventListener('pointercancel', release);
  // Touch starts with implicit capture on the cover. The transfer to the
  // slider also fires a bubbling lostpointercapture on that child.
  slider.addEventListener('lostpointercapture', event => {
    if (event.target === slider) release(event);
  });
})();
