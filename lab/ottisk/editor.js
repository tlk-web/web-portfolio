(() => {
  const poster = document.querySelector('#poster');
  const g = poster.getContext('2d', {alpha:false});
  const name = document.querySelector('#name');
  const date = document.querySelector('#date');
  const city = document.querySelector('#city');
  const amount = document.querySelector('#density');
  const save = document.querySelector('#save');
  const shapes = [...document.querySelectorAll('.shapes button')];
  const colors = [...document.querySelectorAll('.swatches button')];
  let shape = 0, color = 0;

  // One geometric construction for the export, live preview and tool thumbnails.
  function figure(ctx, kind, n, x, y, width, height, ink, small = false) {
    ctx.save();
    ctx.translate(x,y);
    ctx.scale(width/620, height/460);
    ctx.lineWidth = small ? 5 : 3.3;
    ctx.strokeStyle = ink;
    if (kind === 2) {
      ctx.lineWidth = small ? 8 : 6;
      for(let i=0; i<n; i++) {
        const a = i * Math.PI*2/n;
        ctx.beginPath();
        ctx.moveTo(310,230);
        ctx.lineTo(310 + (small ? 254 : 304)*Math.cos(a), 230 + 222*Math.sin(a));
        ctx.stroke();
      }
    } else for(let i=0; i<n; i++) {
      const t = i/(n-1);
      ctx.beginPath();
      if(kind === 0) {
        const mx = 73 + 474*t;
        const cy = 230 - 127*Math.sin((t-.5)*Math.PI*1.22)/.96;
        const tilt = -.19 + .9 * Math.sin(Math.PI*t) ** 2;
        ctx.ellipse(mx,cy,70,100,tilt,0,Math.PI*2);
      } else {
        ctx.save();
        ctx.translate(155+310*t,322-184*t);
        ctx.rotate(-.43+t*1.03);
        ctx.rect(-110,-90,220,180);
        ctx.restore();
      }
      ctx.stroke();
    }
    ctx.restore();
  }
  function fit(text,font,x,y,w,h,align='left') {
    if(!text) return;
    g.save();
    g.font=font;
    if(h>60) g.letterSpacing='5px';
    const m=g.measureText(text);
    const tw=Math.max(1,m.actualBoundingBoxLeft+m.actualBoundingBoxRight);
    const th=Math.max(1,m.actualBoundingBoxAscent+m.actualBoundingBoxDescent);
    const sx=Math.min(w/tw,h/th*(h<60 ? .78 : 1.75));
    if(align==='right') x-=tw*sx;
    if(align==='center') x+=(w-tw*sx)*.5;
    g.translate(x,y);
    g.scale(sx,h/th);
    if(h>60) {
      g.lineWidth=2;
      g.lineJoin='round';
      g.strokeStyle=g.fillStyle;
      g.strokeText(text,m.actualBoundingBoxLeft,m.actualBoundingBoxAscent);
    }
    g.fillText(text,m.actualBoundingBoxLeft,m.actualBoundingBoxAscent);
    g.restore();
  }
  function draw(){
    const ink=color===1 ? '#fff7df' : '#030303';
    g.setTransform(poster.width/660,0,0,poster.height/852,0,0);
    g.fillStyle=colors[color].style.getPropertyValue('--paper');
    g.fillRect(0,0,660,852);
    g.fillStyle=ink;
    const title=name.value.trim().toUpperCase();
    const lines=title.length>10 ? title.replace(/^(.{4,13}) (.{2,13})$/u,'$1\n$2').split('\n') : [title];
    const th=lines.length===2 ? 136 : 283;
    lines.forEach((s,i)=>fit(s,'1000 260px Display, sans-serif',20,17+i*147,620,th,'center'));
    figure(g,shape,+amount.value,20,305,620,460,ink);
    fit(date.value.trim().toUpperCase(),'900 72px Onest, sans-serif',19,780,222,45);
    fit(city.value.trim().toUpperCase(),'900 72px Onest, sans-serif',641,780,377,45,'right');
    poster.setAttribute('aria-label',[title,date.value,city.value,shapes[shape].ariaLabel,colors[color].ariaLabel].join(', '));
    document.querySelector('output').value=amount.value;
  }
  [name,date,city,amount].forEach(field=>field.addEventListener('input',draw));
  [shapes,colors].forEach((group,idx)=>group.forEach((btn,i)=>{
    if(!idx) {
      const thumb=btn.querySelector('canvas');
      figure(thumb.getContext('2d'),i,[19,10,26][i],10,10,288,220,'black',true);
    }
    btn.addEventListener('click',()=>{
      group.forEach(b=>b.setAttribute('aria-pressed',String(b===btn)));
      if(idx) color=i; else shape=i;
      draw();
    });
  }));
  save.addEventListener('click',()=>{
    draw();
    poster.toBlob(blob=>{
      if(!blob) return;
      const link=document.createElement('a');
      link.href=URL.createObjectURL(blob);
      link.download=(name.value.trim().replace(/[^\p{L}\p{N}-]+/gu,'-') || 'Оттиск')+'.png';
      link.click();
      setTimeout(()=>URL.revokeObjectURL(link.href),30000);
    },'image/png');
  });
  Promise.allSettled(['1000 260px Display','900 72px Onest'].map(font=>document.fonts.load(font,'ВОЛНА 01234 ABC'))).then(()=>{
    draw();
    save.disabled=false;
  });
  window.addEventListener('pageshow',draw);
})();
