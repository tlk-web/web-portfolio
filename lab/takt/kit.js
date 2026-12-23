// Один и тот же такт используется для воспроизведения и экспорта.
const DrumKit = (() => {
  const rate = 44100;
  let seed = 41;
  function noise() {
    seed = (1664525 * seed + 1013904223) >>> 0;
    return seed / 2147483648 - 1;
  }
  function drum(voice) {
    const data = new Float32Array(Math.round(rate * [.48, .29, .094, .34][voice]));
    const tau = 2 * Math.PI;
    let last = 0;
    for (let i = 0; i < data.length; i++) {
      const t = i / rate;
      const n = noise();
      const high = (n - last) * .65;
      last = n;
      const fade = Math.min(1, i / 25, (data.length - i) / 140);
      let value;
      if (voice === 0) {
        const phase = tau * (49 * t + 3.6 * (1 - Math.exp(-44 * t)));
        value = Math.sin(phase) * Math.exp(-9.8 * t) + n * .26 * Math.exp(-385 * t);
      } else if (voice === 1) {
        value = .5 * Math.sin(tau * (176 * t + .31 * (1 - Math.exp(-90 * t)))) * Math.exp(-21*t)
          + (.3 * n + .4 * high) * Math.exp(-16*t);
      } else if (voice === 2) {
        value = (high * .28 + .04 * Math.sin(tau * 6701 * t)) * Math.exp(-51 * t);
      } else {
        const burst = t < .037 ? Math.exp(-240 * (t % .012)) : 0;
        value = (n + high) * (.28 * burst + .19 * Math.exp(-15 * t));
      }
      data[i] = value * fade;
    }
    return data;
  }
  const sounds = [0,1,2,3].map(drum);

  function mix(pattern, bpm) {
    const frames = Math.round(rate * 240 / bpm);
    const audio = new Float32Array(frames);
    pattern.forEach((row, voice) => row.forEach((active, step) => {
      if (!active) return;
      const start = Math.round(frames * step / 16);
      const volume = step % 4 === 0 ? 1 : .86;
      sounds[voice].forEach((value,i) => { audio[(start + i) % frames] += value * volume; });
    }));
    for (let i = 0; i < frames; i++) audio[i] = Math.tanh(audio[i] * 1.16) * .94;
    return audio;
  }

  function wav(audio) {
    const data = new ArrayBuffer(44 + audio.length * 2);
    const view = new DataView(data);
    const label = (offset, text) => [...text].forEach((c,i) => view.setUint8(offset + i, c.charCodeAt(0)));
    label(0, 'RIFF');
    view.setUint32(4, data.byteLength - 8, true);
    label(8, 'WAVEfmt ');
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);
    view.setUint16(22, 1, true);
    view.setUint32(24, rate, true);
    view.setUint32(28, rate * 2, true);
    view.setUint16(32, 2, true);
    view.setUint16(34, 16, true);
    label(36, 'data');
    view.setUint32(40, audio.length * 2, true);
    audio.forEach((s,i) => view.setInt16(44 + i*2, Math.round(s * 32767), true));
    return new Blob([data], {type:'audio/wav'});
  }
  return { rate, mix, wav };
})();
