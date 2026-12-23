// Общая боковая панель для коллекций. Данные не покидают браузер.
function collectionPanel(key, count, filename, lines) {
  const panel = document.querySelector('dialog');
  const save = document.querySelector('#save-list');
  const validate = (value) => Number.isInteger(value) && value >= 0 && value <= 99;
  let values = Array(count).fill(0);
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    if (Array.isArray(saved) && saved.length === count && saved.every(validate)) values = saved;
  } catch { panel.querySelector('#warning').hidden = false; }

  function store() {
    try { localStorage.setItem(key,JSON.stringify(values)); }
    catch { panel.querySelector('#warning').hidden = false; }
  }

  function open() {
    panel.showModal();
    panel.scrollTop = 0;
  }
  document.querySelector('#view-list').onclick = open;
  panel.querySelector('.panel-head button').onclick = () => panel.close();
  panel.querySelector('#continue').onclick = () => panel.close();
  panel.addEventListener('click', event => {
    if (event.target === panel && event.clientX < panel.getBoundingClientRect().left) panel.close();
  });
  save.onclick = () => {
    const file = new Blob(['\uFEFF',lines().join('\r\n')], {type:'text/plain;charset=utf-8'});
    const link = document.createElement('a');
    link.href = URL.createObjectURL(file);
    link.download = filename + '.txt';
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 5000);
  };

  function update(render) {
    const list = panel.querySelector('.items');
    const total = values.reduce((sum,n) => sum + n, 0);
    document.querySelector('#count').textContent = total;
    panel.querySelector('.panel-empty').hidden = total > 0;
    save.hidden = !total;
    list.replaceChildren();
    values.forEach((value,i) => {
      if (!value) return;
      const item = document.createElement('div');
      item.className = 'panel-item';
      const img = document.querySelectorAll('main img')[i].cloneNode();
      img.alt = '';
      img.hidden = false;
      img.removeAttribute('id');
      img.removeAttribute('style');
      const detail = document.createElement('div');
      detail.className = 'text';
      const name = document.createElement('h3');
      detail.append(name);
      const remove = document.createElement('button');
      remove.className = 'remove';
      remove.textContent = 'Убрать';
      render({ detail, name, remove, i, value });
      remove.setAttribute('aria-label','Убрать ' + name.textContent);
      item.append(img,detail,remove);
      list.append(item);
    });
  }
  return { values, store, update, open };
}
