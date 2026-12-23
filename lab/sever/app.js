(() => {
  const $ = sel => document.querySelector(sel);
  const title = $('h1');
  const tabs = [...document.querySelectorAll('nav button')];
  const photos = document.querySelectorAll('main img');
  const toggle = $('#toggle');
  const stops = [
    ['Скоугафосс', 'Skógafoss', 'Вода срывается с зелёного уступа. Внизу над чёрной галькой поднимается облако брызг.'],
    ['Рейнисфьяра', 'Reynisfjara Beach', 'На чёрном песке остаётся белая полоса пены. Из воды у берега выступают тёмные скалы.'],
    ['Лагуна', 'Jökulsárlón', 'В лагуне Йёкюльсаурлоун дрейфуют льдины. В тени они синие, а тонкие края светятся бирюзой.']
  ];
  const map = i => 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(stops[i][1] + ', Iceland');
  const panel = collectionPanel('ivan.sever.v1',stops.length,'Север — Исландия',() => [
    'Север · Исландия', 'Южное побережье с запада на восток',
    ...stops.flatMap(([label,original,text],i) =>
      selected[i] ? ['', label + ' · ' + original, text, map(i)] : [])
  ]);
  const selected = panel.values;
  let active = 0;
  function fit() {
    const mobile = matchMedia('(max-width:800px), (max-aspect-ratio:4/5)').matches;
    const target = mobile ? .895 : active === 0 ? .548 : active === 1 ? .575 : .45;
    const scale = document.documentElement.clientWidth * target / title.offsetWidth;
    title.style.transform = 'scaleX(' + Math.min(scale,1.15) + ')';
  }
  function update() {
    const on = Boolean(selected[active]);
    toggle.setAttribute('aria-pressed',String(on));
    toggle.querySelector('span').textContent = on ? 'В маршруте' : 'В маршрут';
    panel.update(({detail,name,remove,i}) => {
      name.textContent = stops[i][0];
      const link = document.createElement('a');
      link.textContent = 'На карте';
      link.href = map(i);
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      detail.append(link);
      remove.onclick = () => { select(i); $('#continue').focus(); };
    });
  }
  function select(i) {
    selected[i] = selected[i] ? 0 : 1;
    panel.store();
    update();
  }
  function show(i) {
    active = i;
    document.body.dataset.place = i;
    tabs.forEach((tab,k) => {
      tab.setAttribute('aria-pressed',String(k === i));
      photos[k].hidden = k !== i;
    });
    title.textContent = stops[i][0];
    $('#description').textContent = stops[i][2];
    fit();
    update();
  }
  tabs.forEach((button,i) => {
    button.onclick = () => {
      show(i);
      if (window.scrollY > 0) window.scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'});
    };
  });
  toggle.onclick = () => select(active);
  show(0);
  document.fonts.ready.then(fit);
  window.addEventListener('resize', fit);
})();
