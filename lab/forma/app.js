(() => {
  const $ = sel => document.querySelector(sel);
  const items = [
    ['Вазы «Лён»', 6900, 'Три вазы разной высоты. Белая глазурь, тонкая кромка и мягкий силуэт.', 'Высота', '12, 16 и 20 см'],
    ['Стаканы «Тальк»', 2600, 'Два стакана без ручек. Сквозь молочную глазурь проступают тёмные крупинки глины.', 'Объём', 'По 240 мл'],
    ['Пиалы «Иней»', 3200, 'Пара глубоких пиал для утренней каши или ягод. Снаружи матовые, внутри гладкие.', 'Диаметр', '14 см'],
    ['Салатник «Соль»', 3900, 'Широкая чаша для общего стола. На стенках остались тонкие следы гончарного круга.', 'Диаметр', '24 см']
  ];
  const photos = document.querySelectorAll('main img');
  const tabs = Array.from($('nav').children);
  const price = sum => String(sum).replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0') + '\u00a0₽';
  const panel = collectionPanel('ivan.forma.v1', items.length, 'Форма', () => [
    'Форма · Список изделий', '',
    ...items.flatMap(([name,cost],i) => cart[i] ? [name + ' × ' + cart[i] + ' — ' + price(cost * cart[i])] : []),
    '', 'Итого ' + price(total()), 'Демонстрационный магазин. Заказ не оформлен.'
  ]);
  const cart = panel.values;
  const total = () => items.reduce((sum,item,i) => sum + item[1] * cart[i], 0);
  let index = 0;
  let quantity = 1;

  function choose(i) {
    index = i;
    const [name, cost, description, unit, size] = items[i];
    tabs.forEach((tab,k) => {
      tab.setAttribute('aria-pressed',String(i === k));
      photos[k].hidden = i !== k;
    });
    $('h1').textContent = name;
    $('h1').classList.toggle('long',name.length > 10);
    $('#price').textContent = price(cost);
    $('#description').textContent = description;
    $('#unit').textContent = unit;
    $('#size').textContent = size;
    adjust(1);
  }

  function adjust(value) {
    quantity = Math.min(Math.max(1,value),Math.max(1,99 - cart[index]));
    $('#less').disabled = quantity <= 1;
    $('#more').disabled = cart[index] + quantity >= 99;
    $('#add').disabled = cart[index] >= 99;
    $('#add').textContent = $('#add').disabled ? 'Уже 99 в корзине' : 'В корзину';
    $('#quantity').textContent = quantity;
    $('#price').textContent = price(items[index][1] * quantity);
  }

  function change(i, value, focus) {
    cart[i] = Math.max(0,Math.min(99,value));
    panel.store();
    renderCart();
    adjust(1);
    if (focus) ($('dialog [data-control="' + i + focus + '"]:enabled') || $('#continue')).focus();
  }

  function renderCart() {
    $('#total').hidden = !total();
    $('#sum').textContent = price(total());
    panel.update(({detail,name,remove,i,value}) => {
      name.textContent = items[i][0];
      const amount = $('.buy .amount').cloneNode(true);
      const [less,more] = amount.querySelectorAll('button');
      for (const el of amount.children) el.removeAttribute('id');
      amount.querySelector('output').textContent = value;
      less.disabled = value <= 1;
      more.disabled = value >= 99;
      less.dataset.control = i + 'less';
      more.dataset.control = i + 'more';
      less.onclick = () => change(i,value-1,'less');
      more.onclick = () => change(i,value+1,'more');
      remove.onclick = () => change(i,0,'remove');
      detail.append(amount,price(items[i][1] * value));
    });
  }

  tabs.forEach((tab,i) => { tab.onclick = () => choose(i); });
  $('#less').onclick = () => adjust(quantity-1);
  $('#more').onclick = () => adjust(quantity+1);
  $('#add').onclick = () => { change(index,cart[index]+quantity); panel.open(); };
  choose(0);
  renderCart();
})();
