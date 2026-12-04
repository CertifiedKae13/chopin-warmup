'use strict';
/* The on-screen host: reads the four answers aloud and reveals each one as he starts it. */
const Host = (() => {
  const el = id => document.getElementById(id);
  const audio = new Audio();
  let run = 0, timers = [], raf = 0, current = null;
  const ART = `<svg viewBox="0 0 200 230" aria-hidden="true">
  <ellipse cx="100" cy="224" rx="86" ry="6" fill="#000" opacity=".4"/>
  <g class="body">
    <path d="M24 230C26 168 52 142 82 136L100 150L118 136C148 142 174 168 176 230Z" fill="#171a33" stroke="#8ea2f4" stroke-width="1.5"/>
    <path d="M82 136L100 218L118 136L100 146Z" fill="#f4f6ff"/>
    <path d="M82 136L68 150L84 164L78 172L100 218ZM118 136L132 150L116 164L122 172L100 218Z" fill="#262b52"/>
    <path d="M100 149L84 141V159ZM100 149L116 141V159Z" fill="#ffc53d"/><circle cx="100" cy="150" r="4.5" fill="#d98d0c"/>
    <circle cx="100" cy="178" r="2" fill="#171a33"/><circle cx="100" cy="192" r="2" fill="#171a33"/>
    <rect x="88" y="112" width="24" height="30" rx="9" fill="#c98a66"/>
    <g class="head">
      <ellipse cx="59" cy="81" rx="7" ry="11" fill="#d99a73"/><ellipse cx="141" cy="81" rx="7" ry="11" fill="#d99a73"/>
      <path d="M60 72C60 38 78 26 100 26S140 38 140 72C140 104 124 128 100 128S60 104 60 72Z" fill="#e8ac84"/>
      <path d="M58 80C50 36 74 14 104 16C130 14 152 36 142 80C139 66 136 56 130 49C112 58 84 57 72 46C65 55 61 66 58 80Z" fill="#2b1c17"/>
      <path d="M74 31C88 20 112 19 126 29" stroke="#6b4636" stroke-width="3" fill="none" stroke-linecap="round"/>
      <path class="brow" d="M72 66Q82 60 92 65M108 65Q118 60 128 66" stroke="#2b1c17" stroke-width="4" fill="none" stroke-linecap="round"/>
      <g class="eyes"><ellipse cx="82" cy="77" rx="7" ry="5" fill="#fff"/><ellipse cx="118" cy="77" rx="7" ry="5" fill="#fff"/><circle cx="83" cy="77" r="3.4" fill="#27324f"/><circle cx="117" cy="77" r="3.4" fill="#27324f"/><circle cx="84.5" cy="75.5" r="1.1" fill="#fff"/><circle cx="118.5" cy="75.5" r="1.1" fill="#fff"/></g>
      <path d="M100 78L95 95Q100 99 106 95" stroke="#b97a58" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M84 102Q92 97 100 101Q108 97 116 102Q108 106 100 104Q92 106 84 102Z" fill="#2b1c17"/>
      <ellipse id="mouth" cx="100" cy="110" rx="10" ry="1.6" fill="#5c1a1c" stroke="#a4574a" stroke-width="1.5"/>
    </g>
    <g class="arm"><path d="M160 196Q190 184 178 142" stroke="#20244a" stroke-width="20" fill="none" stroke-linecap="round"/><path d="M168 141C165 128 168 120 172 120L173 128L176 114C180 112 182 114 181 120L180 129L186 119C190 119 190 122 188 127L183 137L190 134C193 136 190 141 183 146C178 150 170 149 168 141Z" fill="#e8ac84"/></g>
  </g></svg>`;
  el('hostArt').innerHTML = ART;

  const mouth = v => { const m = el('mouth'); m.setAttribute('ry', (1.6 + v * 8).toFixed(1)); m.setAttribute('rx', (10 - v * 2.2).toFixed(1)); };
  function say(text) { el('bubble').textContent = text; }
  function lips(id) {
    cancelAnimationFrame(raf);
    const t0 = performance.now(), env = VOICE[current] ? VOICE[current][1] : '';
    (function tick() {
      if (id !== run) return;
      // follow the audio clock when it is playing; otherwise the wall clock (muted reading)
      const at = !audio.paused && !audio.muted ? audio.currentTime : (performance.now() - t0) / 1000;
      mouth((+env[Math.floor(at * 20)] || 0) / 9);
      raf = requestAnimationFrame(tick);
    })();
  }
  // Plays one clip. onStart fires when sound actually begins, so the pop-up lines up with the voice.
  function clip(key, id, audible, onStart) {
    return new Promise(done => {
      if (id !== run) return;
      const dur = VOICE[key] ? VOICE[key][0] : 1.5;
      let started = false, finished = false;
      const begin = () => { if (started || id !== run) return; started = true; current = key; lips(id); if (onStart) onStart(); };
      const end = () => { if (finished || id !== run) return; finished = true; begin(); cancelAnimationFrame(raf); mouth(0); audio.onplaying = audio.onended = audio.onerror = null; done(); };
      const silently = () => { if (id !== run || finished) return; audio.pause(); begin(); timers.push(setTimeout(end, dur * 1000)); };
      if (!audible) return silently();
      audio.onplaying = begin; audio.onended = end; audio.onerror = silently;
      audio.src = `voice/${key}.mp3`;
      audio.play().catch(() => { if (id === run) silently(); });
      // never leave the game stuck if the browser stalls the clip
      timers.push(setTimeout(end, dur * 1000 + 2500));
    });
  }
  const pause = (ms, id) => new Promise(r => { if (id === run) timers.push(setTimeout(r, ms)); });

  function stop() {
    run++; timers.forEach(clearTimeout); timers = []; cancelAnimationFrame(raf);
    audio.onplaying = audio.onended = audio.onerror = null; audio.pause(); mouth(0);
    el('host').classList.remove('talking'); FX.duck(false);
  }
  /* qi: question index; order: answer index shown at each position; audible(): whether to play sound;
     reveal(pos): show that answer; done(): all four have been read. */
  async function read(qi, order, audible, reveal, done) {
    stop(); const id = run;
    say('Here are your answers…'); await pause(900, id);
    el('host').classList.add('talking'); FX.duck(true);
    for (let pos = 0; pos < order.length; pos++) {
      const letter = 'ABCD'[pos];
      await clip('letter-' + letter, id, audible(), () => { say(`Answer ${letter}…`); reveal(pos); });
      await pause(90, id);
      await clip(`q${String(qi + 1).padStart(2, '0')}-${order[pos]}`, id, audible());
      await pause(320, id);
    }
    el('host').classList.remove('talking'); FX.duck(false); say('What’s your answer?'); done();
  }
  return { read, stop, say, audio };
})();
