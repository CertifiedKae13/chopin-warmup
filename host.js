'use strict';
/* The on-screen host: speaks recorded lines with lip sync and captions,
   reads each question, and reveals each answer as he announces it. */
const Host = (() => {
  const el = id => document.getElementById(id);
  const audio = new Audio(); audio.preload = 'auto';
  const pad = n => String(n).padStart(2, '0');
  let run = 0, raf = 0, audible = () => true, readState = null;
  const waiting = new Set(), timers = new Set();
  const ART = `<svg viewBox="28 22 184 236" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
<defs>
  <linearGradient id="hSkin" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f6c9a3"/><stop offset=".55" stop-color="#e8a97f"/><stop offset="1" stop-color="#c98560"/></linearGradient>
  <linearGradient id="hNeck" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b8734f"/><stop offset=".5" stop-color="#d99a72"/></linearGradient>
  <linearGradient id="hSuit" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3a4180"/><stop offset=".5" stop-color="#1d2250"/><stop offset="1" stop-color="#0d1030"/></linearGradient>
  <linearGradient id="hLapel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4b53a0"/><stop offset="1" stop-color="#181c46"/></linearGradient>
  <linearGradient id="hHair" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5a3a28"/><stop offset=".6" stop-color="#2e1d14"/><stop offset="1" stop-color="#1e130d"/></linearGradient>
  <linearGradient id="hGold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff1b8"/><stop offset=".45" stop-color="#ffc53d"/><stop offset="1" stop-color="#b9740c"/></linearGradient>
  <linearGradient id="hTie" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffd06a"/><stop offset="1" stop-color="#c46a08"/></linearGradient>
  <linearGradient id="hPod" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#26307e"/><stop offset="1" stop-color="#070a2a"/></linearGradient>
  <radialGradient id="hBlush" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#e8707a" stop-opacity=".35"/><stop offset="1" stop-color="#e8707a" stop-opacity="0"/></radialGradient>
  <radialGradient id="hEmblem" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#9fb4ff" stop-opacity=".9"/><stop offset="1" stop-color="#9fb4ff" stop-opacity="0"/></radialGradient>
  <clipPath id="hMouthClip"><path class="mo" d="M109 136Q120 135.5 131 136Q120 137 109 136Z"/></clipPath>
</defs>
<g class="hbody">
  <!-- jacket -->
  <path d="M30 320C30 252 36 206 66 194C78 189 88 185 98 180L120 200L142 180C152 185 162 189 174 194C204 206 210 252 210 320Z" fill="url(#hSuit)"/>
  <path d="M66 194C54 200 44 214 40 236" stroke="#5a64b8" stroke-width="2" fill="none" opacity=".6"/>
  <path d="M199 250C203 270 205 292 206 320H196C196 296 195 272 191 252Z" fill="#8ea2f4" opacity=".35"/>
  <!-- shirt, tie -->
  <path d="M98 182L120 268L142 182L120 198Z" fill="#f4f6ff"/>
  <path d="M98 182L120 198L112 206ZM142 182L120 198L128 206Z" fill="#dfe4fb"/>
  <path d="M113 199L127 199L132 252L120 266L108 252Z" fill="url(#hTie)"/>
  <path d="M112 191L128 191L125 201L115 201Z" fill="#d88a12"/>
  <path d="M117 210L123 210M116 226L124 226M115 242L125 242" stroke="#a85a06" stroke-width="1.4" opacity=".55"/>
  <!-- lapels -->
  <path d="M96 180L80 200L100 216L91 228L120 270L104 196Z" fill="url(#hLapel)"/>
  <path d="M144 180L160 200L140 216L149 228L120 270L136 196Z" fill="url(#hLapel)"/>
  <path d="M157 222L171 220L168 230Z" fill="url(#hGold)"/>
  <circle cx="120" cy="286" r="3" fill="#0d1030"/>
  <!-- neck -->
  <path d="M104 146H136V184L120 200L104 184Z" fill="url(#hNeck)"/>
  <path d="M104 160Q120 172 136 160V170Q120 180 104 170Z" fill="#a8664a" opacity=".5"/>
  <g transform="translate(0 12)"><g class="hhead">
    <ellipse cx="77" cy="104" rx="8" ry="13" fill="#d99a72"/><path d="M74 98Q78 104 75 112" stroke="#b8734f" stroke-width="2" fill="none"/>
    <ellipse cx="163" cy="104" rx="8" ry="13" fill="#d99a72"/><path d="M166 98Q162 104 165 112" stroke="#b8734f" stroke-width="2" fill="none"/>
    <path d="M78 96C78 52 98 34 120 34S162 52 162 96C162 134 146 160 120 160S78 134 78 96Z" fill="url(#hSkin)"/>
    <path d="M150 64C160 82 162 110 152 136C146 148 136 156 124 159C140 150 152 128 154 102C155 88 154 76 150 64Z" fill="#b8734f" opacity=".35"/>
    <ellipse cx="96" cy="124" rx="11" ry="7" fill="url(#hBlush)"/><ellipse cx="144" cy="124" rx="11" ry="7" fill="url(#hBlush)"/>
    <!-- hair -->
    <path d="M74 104C64 50 92 18 126 20C156 22 174 44 166 104C163 86 159 72 152 62C138 74 104 72 90 54C83 64 78 82 74 104Z" fill="url(#hHair)"/>
    <path d="M90 54C106 64 130 66 152 62C138 60 124 54 116 44C108 50 100 53 90 54Z" fill="#24170f" opacity=".7"/>
    <path d="M98 34C112 24 136 24 150 36M104 30C118 22 138 24 146 30" stroke="#8a5e42" stroke-width="2.4" fill="none" stroke-linecap="round" opacity=".8"/>
    <path d="M76 104L80 122L84 104Z" fill="#2e1d14"/><path d="M164 104L160 122L156 104Z" fill="#2e1d14"/>
    <!-- brows -->
    <g class="hbrows"><path class="hbl" d="M94 86Q104 79 114 85" stroke="#2e1d14" stroke-width="4.2" fill="none" stroke-linecap="round"/><path class="hbr" d="M126 85Q136 79 146 86" stroke="#2e1d14" stroke-width="4.2" fill="none" stroke-linecap="round"/></g>
    <!-- eyes -->
    <g class="heyes">
      <path d="M95 100Q104 92 113 100Q104 106 95 100Z" fill="#fff"/><path d="M127 100Q136 92 145 100Q136 106 127 100Z" fill="#fff"/>
      <g class="hpupils"><circle cx="104" cy="99.5" r="3.9" fill="#3d5f96"/><circle cx="136" cy="99.5" r="3.9" fill="#3d5f96"/><circle cx="104" cy="99.5" r="2" fill="#0d1226"/><circle cx="136" cy="99.5" r="2" fill="#0d1226"/><circle cx="105.4" cy="98" r="1.1" fill="#fff"/><circle cx="137.4" cy="98" r="1.1" fill="#fff"/></g>
      <path d="M94 100Q104 90 114 100M126 100Q136 90 146 100" stroke="#3b2418" stroke-width="1.8" fill="none" stroke-linecap="round"/>
    </g>
    <!-- nose -->
    <path d="M120 102L114 121Q120 126 127 121" stroke="#b8734f" stroke-width="2.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M114 121Q120 124 127 121" stroke="#c98560" stroke-width="3" fill="none" opacity=".4"/>
    <!-- mouth: open shape scales with the voice; the smile line shows when closed -->
    <g class="hmouth">
      <path class="mo" d="M109 136Q120 135.5 131 136Q120 137 109 136Z" fill="#5c1a1c"/>
      <g clip-path="url(#hMouthClip)"><rect x="107" y="132" width="26" height="6.5" rx="2" fill="#fff"/><ellipse cx="120" cy="146" rx="8" ry="4" fill="#c4505a"/></g>
      <path class="hsmile" d="M106 136Q120 145 134 136" stroke="#9b4a3c" stroke-width="2.6" fill="none" stroke-linecap="round"/>
    </g>
    <path d="M110 151Q120 155 130 151" stroke="#c98560" stroke-width="2" fill="none" opacity=".6"/>
  </g>
  </g>
  <!-- arm holding the cue cards -->
  <path d="M60 214C56 236 70 256 92 252L98 238C84 238 76 230 78 214Z" fill="url(#hSuit)"/>
  <g class="hcards"><rect x="80" y="214" width="40" height="28" rx="3" fill="#cfe0ff" transform="rotate(-8 100 228)"/><rect x="82" y="216" width="40" height="28" rx="3" fill="#eef4ff" transform="rotate(-4 100 228)"/><path d="M88 224H114M88 230H110M88 236H113" stroke="#8ea2f4" stroke-width="1.6" transform="rotate(-4 100 228)"/></g>
  <path d="M92 236C88 230 94 226 100 228L106 232C108 238 102 244 96 242Z" fill="#e8a97f"/>
  <!-- resting arm on the desk -->
  <g class="harmd">
    <path d="M156 198C174 192 192 202 199 222L201 244H160L161 230C171 230 180 228 183 224C179 214 170 208 156 206Z" fill="url(#hSuit)"/>
    <path d="M159 228H166L165 244H158Z" fill="#f4f6ff"/>
    <path d="M158 232C150 228 138 230 134 236C132 240 136 244 142 244H158Z" fill="#e8a97f"/>
    <path d="M140 236C144 234 150 234 154 236" stroke="#c98560" stroke-width="1.4" fill="none"/>
  </g>
  <!-- gesturing arm -->
  <g class="harm">
    <path d="M160 204C186 214 204 196 204 168L184 160C184 178 178 186 166 186Z" fill="url(#hSuit)"/>
    <path d="M184 166L204 172L203 178L184 172Z" fill="#f4f6ff"/>
    <path d="M183 162C180 150 182 140 186 138L188 148L190 132C194 130 197 132 196 138L195 149L199 136C203 135 204 138 203 143L199 154L205 149C208 150 207 155 201 161C196 166 186 168 183 162Z" fill="#e8a97f"/>
  </g>
</g>
<!-- podium -->
<g class="hpodium">
  <path d="M24 250H216L204 320H36Z" fill="url(#hPod)"/>
  <path d="M24 250H216L214 260H26Z" fill="#000" opacity=".35"/>
  <rect x="18" y="242" width="204" height="10" rx="4" fill="url(#hGold)"/>
  <path d="M30 262H210M32 312H208" stroke="#8ea2f4" stroke-width="1.2" opacity=".5"/>
  <circle cx="120" cy="286" r="26" fill="url(#hEmblem)"/>
  <path d="M120 266L138 286L120 306L102 286Z" fill="none" stroke="url(#hGold)" stroke-width="3"/>
  <path d="M120 274L130 286L120 298L110 286Z" fill="url(#hGold)"/>
</g>
</svg>`;
  el('hostArt').innerHTML = ART;

  const art = el('hostArt'), mos = art.querySelectorAll('.mo');
  // v 0..1: the lower lip drops and narrows a little; teeth and tongue show through the clip as it opens
  let lip = 0;
  const mouth = v => {
    const w = 11 - v * 1.6, d = `M${(120 - w).toFixed(1)} 136Q120 ${(135.5 - v * 1.5).toFixed(1)} ${(120 + w).toFixed(1)} 136Q120 ${(137 + v * 15).toFixed(1)} ${(120 - w).toFixed(1)} 136Z`;
    mos.forEach(m => m.setAttribute('d', d)); art.classList.toggle('open', v > .12);
    if (!v) lip = 0;
  };
  // pose classes on #host: talking (any speech), reading (eyes on the cards) or gesture (hand up)
  const pose = (...on) => { el('host').classList.remove('talking', 'reading', 'gesture'); el('host').classList.add(...on); };
  let moodTimer = 0;
  const mood = m => { const h = el('host'); h.classList.remove('mood-right', 'mood-wrong'); clearTimeout(moodTimer); if (!m) return; void h.offsetWidth; h.classList.add('mood-' + m); moodTimer = setTimeout(() => h.classList.remove('mood-' + m), 3400); };
  const say = text => { el('bubble').textContent = text; };
  // Every wait goes through here, so stop() can release a sequence that is mid-wait.
  const wait = (ms, fn) => new Promise(done => {
    waiting.add(done);
    const t = setTimeout(() => { timers.delete(t); waiting.delete(done); done(); }, ms);
    timers.add(t);
    if (fn) fn(() => { clearTimeout(t); timers.delete(t); waiting.delete(done); done(); });
  });
  function lips(key, id) {
    cancelAnimationFrame(raf);
    const t0 = performance.now(), env = VOICE[key] ? VOICE[key][1] : '';
    (function tick() {
      if (id !== run) return;
      // follow the audio clock while it plays; otherwise the wall clock (silent reading)
      const at = !audio.paused && !audio.muted ? audio.currentTime : (performance.now() - t0) / 1000;
      lip += ((+env[Math.floor(at * 20)] || 0) / 9 - lip) * .5; mouth(lip || 1e-4);
      raf = requestAnimationFrame(tick);
    })();
  }
  // Plays one clip. onStart fires when sound actually begins, so a pop-up lines up with the voice.
  async function clip(key, id, onStart) {
    const dur = VOICE[key] ? VOICE[key][0] : 1.2;
    let started = false;
    const begin = () => { if (started || id !== run) return; started = true; lips(key, id); if (onStart) onStart(); };
    if (!audible() || !VOICE[key]) { begin(); await wait(dur * 1000); }
    else {
      // the long timeout only guards against a clip the browser never finishes
      await wait(dur * 1000 + 2500, finish => {
        audio.muted = false; audio.onplaying = begin; audio.onended = finish;
        audio.onerror = () => { begin(); timers.add(setTimeout(finish, dur * 1000)); };
        audio.src = `voice/${key}.mp3`;
        audio.play().catch(() => { if (id !== run) return; begin(); timers.add(setTimeout(finish, dur * 1000)); });
      });
      begin();
    }
    // an interrupted clip must not clear the handlers of the clip that replaced it
    if (id === run) { audio.onplaying = audio.onended = audio.onerror = null; cancelAnimationFrame(raf); mouth(0); }
  }
  function stop() {
    run++; readState = null;
    timers.forEach(clearTimeout); timers.clear(); waiting.forEach(d => d()); waiting.clear();
    cancelAnimationFrame(raf); audio.onplaying = audio.onended = audio.onerror = null; audio.pause(); mouth(0);
    el('host').classList.remove('talking', 'reading', 'gesture'); FX.duck(false);
  }
  /* Plays items in order: {key, cap, go} speaks a clip (cap = caption, go = called as it starts); a number pauses.
     Resolves true when it finished, false when something else interrupted it. */
  async function seq(items, canHear, style = 'gesture') {
    stop(); const id = run; audible = canHear;
    pose('talking', style); FX.duck(true);
    for (const it of items) {
      if (id !== run) return false;
      if (typeof it === 'number') await wait(it);
      else await clip(it.key, id, () => { if (it.cap != null) say(it.cap); if (it.go) it.go(); });
    }
    if (id !== run) return false;
    pose(); FX.duck(false);
    return true;
  }
  const hostOn = () => FX.set.host;
  const capOf = key => { const l = HOST_LINES[key]; return Array.isArray(l) ? l[0] : l; };
  // A random line of one kind (see HOST_LINES), then any extra items.
  function line(kind, extra = []) {
    const keys = Object.keys(HOST_LINES).filter(k => k.split('-')[0] === kind), key = keys[Math.random() * keys.length | 0];
    if (kind === 'right' || kind === 'wrong') mood(kind);
    return seq([{ key, cap: capOf(key) }, ...extra], hostOn);
  }
  /* Reads question qi for one team, then the answers in display order.
     reveal(pos) shows that answer as its letter is spoken; done() runs once all four are out. */
  function read(qi, order, teamKey, teamCap, reveal, done) {
    let out = 0;
    const k = 'q' + pad(qi + 1), items = [
      { key: 'num-' + pad(qi + 1), cap: `Question ${qi + 1} · ${teamCap}` }, { key: teamKey }, 250,
      { key: k + '-q', cap: 'Here’s your question…' }, 450];
    order.forEach((ai, pos) => {
      const L = 'ABCD'[pos];
      items.push({ key: 'letter-' + L, cap: `Answer ${L}…`, go: () => { out = pos + 1; reveal(pos); } }, 90, { key: `${k}-${ai}` }, 320);
    });
    const state = { finish() { for (let p = out; p < 4; p++) reveal(p); out = 4; say('What’s your answer?'); done(); } };
    mood(null);
    seq(items, hostOn, 'reading').then(ok => { if (ok && readState === state) { readState = null; done(); line('think'); } });
    readState = state;
  }
  // Teacher skip: stop talking and show every answer at once.
  function skip() { const s = readState; if (!s) return false; stop(); s.finish(); return true; }
  // Cutscene narration; tells the cutscene how long to hold, then when it finished.
  function narrate(shot) {
    const key = 'cine-' + shot.id, dur = VOICE[key] ? VOICE[key][0] : 0;
    if (!FX.set.narrate || !dur) return;
    FX.hold(dur * 1000 + 4000);
    seq([{ key }], () => FX.set.narrate).then(ok => { if (ok && FX.cine.on) FX.hold(1400); });
  }
  return { read, skip, line, narrate, stop, say, audio, get reading() { return !!readState; },
    refresh() { if (!audio.paused) audio.muted = !audible(); } };
})();
