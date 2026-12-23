(() => {
  const launcher = document.querySelector('.chat-launcher');
  const panel = document.querySelector('#portfolio-chat');
  const frame = panel.querySelector('iframe');
  const label = launcher.querySelector('span');
  const widget = launcher.dataset.chatWidget;
  if (!widget || !/^[a-z0-9]+\/[a-z0-9]+$/i.test(widget)) return;

  function setOpen(open) {
    if (open && !frame.hasAttribute('src')) frame.src = 'https://tawk.to/chat/' + widget;
    panel.hidden = !open;
    launcher.setAttribute('aria-expanded', String(open));
    launcher.title = open ? 'Закрыть чат' : 'Открыть чат';
    label.textContent = open ? 'Закрыть чат' : 'Чат со мной';
  }

  launcher.hidden = false;
  launcher.addEventListener('click', () => setOpen(panel.hidden));
  document.addEventListener('click', event => {
    if (!panel.hidden && !panel.contains(event.target) && !launcher.contains(event.target)) setOpen(false);
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !panel.hidden) {
      setOpen(false);
      launcher.focus();
    }
  });
})();
