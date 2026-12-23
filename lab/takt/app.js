(() => {
  const $ = selector => document.querySelector(selector);
  const preset = {
    house: [112, '1000100010001000', '0000100000001000', '1010101010101010', '0000000010001000'],
    breaks: [132, '1000001000100010', '0000100001001000', '1011011010101101', '0000100000000000'],
    hiphop: [88, '1000000100100100', '0000100000001000', '1010101110101011', '0000100000001000']
  };
  const names = ['Бочка','Малый','Хэт','Клэп'];
  const play = $('#play');
  const bpm = $('#bpm');
  const pads = [];
  const numbers = [];
  let grid, tempo, ctx, source, volume, start, duration, frame;
  let column = -1;
  let selected = 'house';
  const canPlay = () => grid.some(row => row.some(Boolean));

  // На телефоне та же сетка разбивается на две группы по восемь долей.
  const small = matchMedia('(max-width:760px)');
  function build() {
    $('#matrix').replaceChildren();
    pads.length = numbers.length = 0;
    const steps = small.matches ? 8 : 16;
    for (let offset = 0; offset < 16; offset += steps) {
      const part = document.createElement('div');
      part.className = 'part';
      part.append(document.createElement('span'));
      for (let i = offset; i < offset+steps; i++) {
        const n = document.createElement('span');
        n.className = 'number';
        n.textContent = String(i+1).padStart(2,'0');
        numbers.push(n);
        part.append(n);
      }
      names.forEach((name,voice) => {
        const label = document.createElement('span');
        label.className = 'voice';
        label.textContent = name;
        part.append(label);
        for (let i = offset; i < offset + steps; i++) {
          const btn = document.createElement('button');
          btn.className = 'pad' + (i % 8 < 4 ? ' alt' : '');
          btn.setAttribute('aria-label', name + ', шаг ' + (i+1));
          btn.onclick = () => {
            grid[voice][i] = !grid[voice][i];
            selected = '';
            refresh();
          };
          pads.push({btn,voice,i});
          part.append(btn);
        }
      });
      $('#matrix').append(part);
    }
    mark(-1);
  }
  function mark(current) {
    if (column === current) return;
    column = current;
    numbers.forEach((n,i) => n.classList.toggle('playing', current === i));
    for (const {btn,i} of pads) btn.classList.toggle('playing', current === i);
  }
  function tick() {
    const phase = Math.max(0,ctx.currentTime - start) / duration % 1;
    mark(Math.floor(phase * 16));
    frame = requestAnimationFrame(tick);
  }
  function fadeOut(now) {
    if (!source) return;
    const old = source;
    const gain = volume;
    gain.gain.cancelScheduledValues(now);
    gain.gain.setTargetAtTime(0, now, .003);
    old.stop(now + .025);
    old.onended = () => { old.disconnect(); gain.disconnect(); };
    source = null;
  }
  function loop() {
    const audio = DrumKit.mix(grid, tempo);
    const buffer = ctx.createBuffer(1, audio.length, DrumKit.rate);
    buffer.copyToChannel(audio, 0);
    const now = ctx.currentTime;
    const phase = source ? Math.max(0, now - start) / duration % 1 : 0;
    fadeOut(now);
    duration = buffer.duration;
    start = now - phase * duration;
    source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    volume = ctx.createGain();
    volume.gain.setValueAtTime(0,now);
    volume.gain.linearRampToValueAtTime(.8, now + .004);
    source.connect(volume).connect(ctx.destination);
    source.start(now,phase * duration);
  }
  function stop() {
    if (ctx) fadeOut(ctx.currentTime);
    cancelAnimationFrame(frame);
    mark(-1);
    play.setAttribute('aria-pressed','false');
    play.querySelector('span').textContent = 'Играть';
  }
  function refresh() {
    for (const {btn,voice,i} of pads) btn.setAttribute('aria-pressed',String(grid[voice][i]));
    for (const btn of $('#presets').children) btn.setAttribute('aria-pressed',String(btn.dataset.pattern === selected));
    bpm.value = tempo;
    $('#status').textContent = '';
    if (!canPlay()) stop();
    if (source) loop();
  }
  function choose(name) {
    selected = name;
    tempo = preset[name][0];
    grid = preset[name].slice(1).map(s => Array.from(s, c => c === '1'));
    refresh();
  }
  function setTempo(value) {
    tempo = Math.max(60, Math.min(200, Math.round(value) || tempo));
    refresh();
  }
  play.onclick = async () => {
    if (source) { stop(); return; }
    if (!canPlay()) { $('#status').textContent = 'Выберите хотя бы один шаг.'; return; }
    try {
      ctx ??= new AudioContext();
      await ctx.resume();
      if (source || !canPlay()) return;
      loop();
      tick();
      play.setAttribute('aria-pressed','true');
      play.querySelector('span').textContent = 'Стоп';
    } catch { stop(); $('#status').textContent = 'Разрешите звук в браузере и попробуйте ещё раз.'; }
  };
  bpm.onchange = () => setTempo(bpm.valueAsNumber);
  bpm.onkeydown = event => { if (event.key === 'Enter') bpm.blur(); };
  $('#slower').onclick = () => setTempo(tempo - 1);
  $('#faster').onclick = () => setTempo(tempo + 1);
  $('#presets').onclick = event => { if (event.target.dataset.pattern) choose(event.target.dataset.pattern); };
  $('#clear').onclick = () => { grid.forEach(row => row.fill(false)); selected = ''; refresh(); };
  $('#random').onclick = () => {
    grid = grid.map((row,v) => row.map((_,s) => (v === 0 && !s) || (v === 1 && s % 8 === 4) ||
      Math.random() < [.25,.1,.59,.13][v]));
    selected = '';
    refresh();
  };
  $('#save').onclick = () => {
    if (!canPlay()) { $('#status').textContent = 'Для записи нужен хотя бы один шаг.'; return; }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(DrumKit.wav(DrumKit.mix(grid,tempo)));
    a.download = 'Такт-' + tempo + 'bpm.wav';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  };
  window.addEventListener('pagehide',stop);
  small.addEventListener('change',() => { build(); refresh(); });
  build();
  choose(selected);
})();
