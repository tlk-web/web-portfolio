(() => {
  const launcher = document.querySelector('.chat-launcher');
  const panel = document.querySelector('#portfolio-chat');
  const frame = panel.querySelector('iframe');
  const widget = launcher.dataset.chatWidget;
  if (!widget || !/^[a-z0-9]+\/[a-z0-9]+$/i.test(widget)) return;

  function setOpen(open) {
    if (open && !frame.hasAttribute('src')) frame.src = 'https://tawk.to/chat/' + widget;
    panel.hidden = !open;
    launcher.setAttribute('aria-expanded', String(open));
    launcher.setAttribute('aria-label', open ? 'Закрыть чат' : 'Открыть чат');
    launcher.title = launcher.getAttribute('aria-label');
  }

  launcher.hidden = false;
  launcher.addEventListener('click', () => setOpen(panel.hidden));
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !panel.hidden) {
      setOpen(false);
      launcher.focus();
    }
  });
})();
