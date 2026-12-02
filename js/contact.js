(() => {
  const contactForm = document.querySelector('.contact__form');
  contactForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const fields = new FormData(contactForm);
    const lines = [
      'Имя: ' + fields.get('name'),
      'Телефон: ' + fields.get('phone')
    ];
    if (fields.get('email')) lines.push('Почта: ' + fields.get('email'));
    lines.push('', 'Сообщение:', fields.get('message'));
    const subject = encodeURIComponent('Заявка с портфолио');
    const body = encodeURIComponent(lines.join('\r\n'));
    window.location.href = contactForm.action + '?subject=' + subject + '&body=' + body;
  });
  contactForm.querySelector('button[type="submit"]').disabled = false;
})();
