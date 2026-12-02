(() => {
  const launcher = document.querySelector('.chat-launcher');
  const widget = launcher?.dataset.chatWidget;
  if (!widget || !/^[a-z0-9]+\/[a-z0-9]+$/i.test(widget)) return;

  const api = window.Tawk_API = window.Tawk_API || {};
  api.onBeforeLoad = () => api.hideWidget();
  api.onLoad = () => {
    api.hideWidget();
    launcher.hidden = false;
  };
  api.onChatMinimized = () => {
    api.hideWidget();
    launcher.hidden = false;
  };

  launcher.addEventListener('click', () => {
    api.showWidget();
    api.maximize();
    launcher.hidden = true;
  });

  const script = document.createElement('script');
  script.async = true;
  script.src = 'https://embed.tawk.to/' + widget;
  document.head.append(script);
})();
