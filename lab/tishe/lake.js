(() => {
  const sources = [...document.querySelectorAll('.mixer input')];
  const play = document.querySelector('#play');
  const menu = document.querySelector('#times');
  const timer = document.querySelector('#timer');
  const clock = timer.querySelector('span');
  const status = document.querySelector('#status');
  const tracks = [];
  let context, master, playing = false, sleep, remaining = 0, deadline = 0;

  // Make each texture a continuous loop, including after lossy MP3 encoding.
  function seamless(audio, overlap) {
    const rate = audio.sampleRate;
    const skip = Math.round(rate * .22);
    const fade = Math.round(rate * overlap);
    const length = audio.length - 2*skip - fade;
    const loop = context.createBuffer(audio.numberOfChannels,length,rate);
    for(let i=0; i<audio.numberOfChannels; i++){
      const src = audio.getChannelData(i);
      const dst = loop.getChannelData(i);
      dst.set(src.subarray(skip,skip+length));
      for(let j=0; j<fade; j++) {
        const a = j/(fade-1) * Math.PI/2;
        dst[j] = src[skip+length+j]*Math.cos(a) + src[skip+j]*Math.sin(a);
      }
    }
    return loop;
  }

  async function load() {
    const decoded = await Promise.all(sources.map(async (input,i)=>{
      const response = await fetch(input.dataset.audio);
      if(!response.ok) throw Error('Audio load failed');
      return seamless(await context.decodeAudioData(await response.arrayBuffer()),[1.9,2.7,1.3][i]);
    }));
    const limiter = context.createDynamicsCompressor();
    limiter.threshold.value = -6;
    limiter.knee.value = 6;
    limiter.ratio.value = 12;
    master = context.createGain();
    master.gain.value = 0;
    master.connect(limiter).connect(context.destination);
    decoded.forEach((buffer,i)=>{
      const source = context.createBufferSource();
      source.buffer = buffer;
      source.loop = true;
      const volume = context.createGain();
      volume.gain.value = Number(sources[i].value) / 100;
      source.connect(volume).connect(master);
      tracks.push(volume);
      source.start();
    });
  }

  function volume(input,index) {
    input.style.setProperty('--level', input.value+'%');
    const label = input.previousElementSibling.querySelector('output');
    label.value = input.value+'%';
    input.setAttribute('aria-valuetext',label.value);
    tracks[index]?.gain.setTargetAtTime(input.value / 100,context.currentTime,.015);
  }
  sources.forEach((input,i)=>{
    volume(input,i);
    input.addEventListener('input',()=>volume(input,i));
  });
  const stamp = num=>String(num).padStart(2,'0');
  function tick() {
    if (playing && deadline) {
      remaining = Math.max(0,deadline-Date.now());
      if (!remaining) pause();
    }
    const sec = Math.ceil(remaining / 1000);
    clock.textContent = sec ? stamp(Math.floor(sec/60))+':'+stamp(sec%60) : 'Таймер';
    timer.setAttribute('aria-label',sec ? 'До отключения '+clock.textContent : 'Таймер отключения');
    if (!remaining) markTimer(0);
  }
  function markTimer(min) {
    menu.querySelectorAll('button').forEach(button=>button.setAttribute('aria-pressed',String(+button.dataset.time===min)));
  }
  function showMenu(open) {
    menu.hidden=!open;
    timer.setAttribute('aria-expanded',String(open));
    if(open) (menu.querySelector('[aria-pressed=true]') || menu.querySelector('button')).focus({preventScroll:true});
  }
  markTimer(0);
  timer.onclick=()=>showMenu(menu.hidden);
  menu.addEventListener('click',e=>{
    if(!e.target.matches('button')) return;
    const minutes = Number(e.target.dataset.time);
    remaining = minutes*60000;
    deadline = playing && remaining ? Date.now()+remaining : 0;
    markTimer(minutes);
    tick();
    showMenu(false);
    timer.focus({preventScroll:true});
  });
  document.addEventListener('click',e=>{ if(!e.target.closest('.timer')) showMenu(false); });
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape' && !menu.hidden){ showMenu(false); timer.focus({preventScroll:true}); }
  });
  function markPlaying(state) {
    playing=state;
    play.setAttribute('aria-pressed',String(state));
    play.setAttribute('aria-label', state ? 'Приостановить звуки' : 'Включить звуки');
  }
  let interval;
  function pause() {
    if(!playing) return;
    clearInterval(interval);
    if(deadline) remaining=Math.max(0,deadline-Date.now());
    deadline=0;
    master.gain.setTargetAtTime(0,context.currentTime,.05);
    markPlaying(false);
    sleep=setTimeout(()=>context.suspend().catch(()=>{}),330);
    tick();
  }
  async function start() {
    clearTimeout(sleep);
    status.textContent='';
    play.disabled=true;
    try {
      context ||= new AudioContext();
      await context.resume();
      if(!master) await load();
      master.gain.setTargetAtTime(.77, context.currentTime, .14);
      markPlaying(true);
      deadline = remaining ? Date.now()+remaining : 0;
      interval=setInterval(tick,250);
    } catch {
      status.textContent=location.protocol==='file:' ? 'Откройте автономную версию «Тише» или запустите сайт через HTTP.' : 'Не удалось загрузить звук. Попробуйте ещё раз.';
    } finally { play.disabled=false; }
  }
  play.onclick=()=>playing ? pause() : start();
  document.addEventListener('visibilitychange',tick);
  window.addEventListener('pagehide',()=>{ pause(); if(context) context.suspend().catch(()=>{}); });
})();
