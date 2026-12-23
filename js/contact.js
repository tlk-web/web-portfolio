(() => {
  const form = document.querySelector('.contact__form');
  const result = form.querySelector('.contact__result');
  const copy = form.querySelector('.contact__copy');
  const manual = result.querySelector('textarea');
  const recipient = result.querySelector('a').getAttribute('href');
  const address = form.querySelector('.contact__address');
  const notice = form.querySelector('.contact__notice');
  const limit = form.querySelector('.contact__limit');
  const { name, reply, message } = form.elements;
  const fields = [name, reply, message];
  const email = /^[^\s@]+@[^\s@]+\.[^\s@]+$/u;
  const telegram = /^(?:@|(?:https?:\/\/)?t\.me\/)?[a-z][a-z0-9_]{3,31}\/?$/i;

  function validate(field) {
    const value = field.value.trim();
    let error = '';
    if (field === name && !value) error = 'Напишите, как к вам обращаться.';
    if (field === reply && !email.test(value) && !telegram.test(value)) {
      error = 'Укажите почту или Telegram в формате @username.';
    }
    if (field === message && !value) error = 'Напишите пару слов о задаче.';
    field.setCustomValidity(error);
    field.setAttribute('aria-invalid', String(Boolean(error)));
    const hint = field.closest('.contact__field').querySelector('.contact__error');
    if (hint.textContent !== error) hint.textContent = error;
  }

  function count() {
    limit.textContent = message.value.length + ' / ' + message.maxLength;
  }
  message.addEventListener('input', count);
  window.addEventListener('pageshow', count);
  count();
  for (const field of fields) {
    field.addEventListener('input', () => {
      if (field.getAttribute('aria-invalid') === 'true') validate(field);
      result.hidden = true;
    });
  }

  form.addEventListener('submit', event => {
    event.preventDefault();
    fields.forEach(validate);
    const invalid = fields.find(field => !field.validity.valid);
    if (invalid) {
      invalid.focus();
      return;
    }
    const body = ['Имя: ' + name.value.trim(), 'Для связи: ' + reply.value.trim(), '', message.value.trim()].join('\r\n');
    manual.value = body;
    copy.textContent = 'Скопировать текст';
    manual.hidden = true;
    result.hidden = false;
    result.scrollIntoView({ block: 'nearest' });
    const subject = encodeURIComponent('Заявка с портфолио');
    // The visitor reviews and sends the draft in their own mail app.
    window.location.href = recipient + '?subject=' + subject + '&body=' + encodeURIComponent(body);
  });

  let reset;
  address.addEventListener('click', async () => {
    clearTimeout(reset);
    address.textContent = 'Скопировать почту';
    const emailAddress = recipient.slice('mailto:'.length);
    try {
      await navigator.clipboard.writeText(emailAddress);
      notice.hidden = true;
      address.textContent = 'Почта скопирована';
      reset = setTimeout(() => { address.textContent = 'Скопировать почту'; }, 2400);
    } catch {
      notice.textContent = emailAddress;
      notice.hidden = false;
      const selection = window.getSelection();
      selection.selectAllChildren(notice);
      notice.scrollIntoView({ block: 'nearest' });
    }
  });
  copy.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(manual.value);
      copy.textContent = 'Текст скопирован';
    } catch {
      manual.hidden = false;
      manual.focus();
      manual.select();
      copy.textContent = 'Скопируйте выделенный текст';
    }
  });
  form.hidden = false;
})();
