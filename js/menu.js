(() => {
  const menuToggle = document.querySelector('.header__toggle');
  const siteNav = document.querySelector('#site-nav');
  const compactHeader = matchMedia('(max-width: 1023px)');
  const hero = document.querySelector('.hero');
  const socialIcons = hero.querySelector('.socials');
  const menuHandle = siteNav.querySelector('.header__handle');
  const menuBackdrop = document.querySelector('.header__backdrop');
  const mainContent = document.querySelector('main');
  let swipeStart = null;
  let handleDragged = false;

  function setMenuOpen(open) {
    siteNav.inert = compactHeader.matches && !open;
    mainContent.inert = open;
    document.documentElement.classList.toggle('page--menu-open', open);
    menuToggle.setAttribute('aria-expanded', String(open));
    menuToggle.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
  }

  menuToggle.addEventListener('click', () => {
    setMenuOpen(menuToggle.getAttribute('aria-expanded') === 'false');
  });
  siteNav.addEventListener('click', (event) => {
    if (compactHeader.matches && event.target.closest('a')) {
      setMenuOpen(false);
      menuToggle.focus({ preventScroll: true });
    }
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && menuToggle.getAttribute('aria-expanded') === 'true') {
      setMenuOpen(false);
      menuToggle.focus();
    }
  });
  function closeDrawer() {
    setMenuOpen(false);
    menuToggle.focus({ preventScroll: true });
  }

  function syncHeader() {
    if (compactHeader.matches) {
      siteNav.append(socialIcons);
    } else {
      hero.append(socialIcons);
    }
    setMenuOpen(false);
  }

  menuBackdrop.addEventListener('click', closeDrawer);
  menuHandle.addEventListener('click', (event) => {
    if (!handleDragged || event.detail === 0) closeDrawer();
  });
  menuHandle.addEventListener('pointerdown', (event) => {
    if (!event.isPrimary || event.button !== 0) return;
    handleDragged = false;
    swipeStart = event.clientX;
    menuHandle.setPointerCapture(event.pointerId);
    siteNav.classList.add('header__nav--swiping');
  });
  menuHandle.addEventListener('pointermove', (event) => {
    if (swipeStart === null || !menuHandle.hasPointerCapture(event.pointerId)) return;
    if (Math.abs(event.clientX - swipeStart) > 8) handleDragged = true;
    siteNav.style.setProperty('--swipe-x', Math.max(0, event.clientX - swipeStart) + 'px');
  });
  function endSwipe(event) {
    if (swipeStart === null) return;
    const shouldClose = event.type === 'pointerup' && event.clientX - swipeStart > 55;
    swipeStart = null;
    siteNav.classList.remove('header__nav--swiping');
    siteNav.style.removeProperty('--swipe-x');
    if (shouldClose) closeDrawer();
  }
  menuHandle.addEventListener('pointerup', endSwipe);
  menuHandle.addEventListener('pointercancel', endSwipe);
  menuHandle.addEventListener('lostpointercapture', endSwipe);

  compactHeader.addEventListener('change', syncHeader);
  syncHeader();

  // Follow the section at the centre of the available screen, including
  // manual scrolling, swipes and direct links from the address bar.
  const links = [...siteNav.querySelectorAll('a[href^="#"]')];
  const sections = links.map(link => document.querySelector(link.hash));
  const header = menuToggle.closest('header');
  let active;
  function updateCurrent() {
    const middle = (innerHeight + header.getBoundingClientRect().bottom) / 2;
    let index = sections.findIndex(section => section.getBoundingClientRect().bottom > middle);
    if (scrollY <= 1) index = 0;
    else if (scrollY + innerHeight >= document.documentElement.scrollHeight - 1) index = sections.length - 1;
    if (index < 0 || active === index) return;
    active = index;
    links.forEach((link, i) => {
      if (i === active) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
  }
  window.addEventListener('scroll', updateCurrent, { passive: true });
  window.addEventListener('resize', updateCurrent);
  window.addEventListener('pageshow', updateCurrent);
  updateCurrent();
  menuToggle.closest('header').classList.add('header--interactive');
})();
