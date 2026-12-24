(() => {
const $ = id => document.getElementById(id);
const still = matchMedia('(prefers-reduced-motion:reduce)').matches;
const FONT = '"Familjen Grotesk","Helvetica Neue",Arial,"PingFang SC","Hiragino Sans","Apple SD Gothic Neo","Noto Sans SC",sans-serif';
const setup = canvas => {
  const d = Math.min(devicePixelRatio || 1, 2), w = canvas.clientWidth, h = canvas.clientHeight;
  canvas.width = w * d; canvas.height = h * d;
  const x = canvas.getContext('2d'); x.scale(d, d);
  return [x, w, h];
};
const noise = (seed, i) => { const s = Math.sin(seed * 127.1 + i * 311.7) * 43758.5453; return s - Math.floor(s); };

/* ---------- the wall: every language EchoMind hears, crossing from sound to text ---------- */
const spoken = [
  'and that’s the part nobody wrote down so say it once more',
  '先把 这一段 录下来 晚上 回去 再 慢慢听',
  'espera vuelve a poner esa última parte por favor',
  'attends il vient de dire quelque chose d’important',
  'もう一度 最初から 聞いて みましょう',
  'das müssen wir uns später noch einmal anhören',
  '방금 그 말을 다시 한번 들려주세요',
  'запишите это пока мы не забыли'
];
const joined = i => i === 1 || i === 4; // languages written without spaces
const wall = $('wave');
let ctx, W, H, rows = [], head = .56, want = .56, held = false;

function lay() {
  [ctx, W, H] = setup(wall);
  const top = 76, count = spoken.length, step = (H - top) / count;
  rows = spoken.map((text, i) => {
    const size = step * (joined(i) || i === 6 ? .62 : .76);
    ctx.font = `700 ${size}px ${FONT}`;
    if ('letterSpacing' in ctx) ctx.letterSpacing = `${-size * .035}px`;
    const gap = size * (joined(i) ? .1 : .3);
    let at = 0;
    const words = text.split(' ').map((word, k) => {
      const w = ctx.measureText(word).width, item = { word, x: at, w, seed: i * 40 + k };
      at += w + gap;
      return item;
    });
    return { words, size, length: at + size * .7, y: top + step * i, step, speed: 26 + noise(3, i) * 34, from: noise(9, i) * at };
  });
}
function drawWall(time) {
  ctx.clearRect(0, 0, W, H);
  head += (want - head) * .12;
  const X = head * W;
  const bar = Math.max(4, W / 260), pitch = bar * 1.9;
  rows.forEach((r, i) => {
    const mid = r.y + r.step / 2, shift = (r.from + time * r.speed / 1000) % r.length;
    ctx.font = `700 ${r.size}px ${FONT}`;
    if ('letterSpacing' in ctx) ctx.letterSpacing = `${-r.size * .035}px`;
    ctx.textBaseline = 'middle';
    // Words, up to the head
    ctx.save();
    ctx.beginPath(); ctx.rect(0, r.y, X, r.step); ctx.clip();
    ctx.fillStyle = '#1a0b04';
    for (let start = -shift; start < X; start += r.length)
      for (const w of r.words) if (start + w.x < X && start + w.x + w.w > 0) ctx.fillText(w.word, start + w.x, mid + r.size * .04);
    ctx.restore();
    // Sound, from the head on. Bars squeeze to nothing as they reach it.
    ctx.fillStyle = '#fff';
    for (let start = -shift; start < W; start += r.length)
      for (const w of r.words) {
        const x0 = start + w.x;
        if (x0 > W || x0 + w.w < X) continue;
        for (let b = 0, n = Math.max(2, w.w / pitch | 0); b < n; b++) {
          const x = x0 + (b + .5) * w.w / n;
          if (x < X + 2 || x > W + bar) continue;
          const shape = Math.sin((b + .5) / n * Math.PI) ** .6;
          const beat = .72 + .28 * Math.sin(time / 130 + w.seed + b * 1.7);
          const near = Math.min(1, (x - X) / 90);
          const h = Math.max(bar, r.step * .86 * shape * (.22 + .78 * noise(w.seed, b)) * beat * near);
          ctx.beginPath(); ctx.roundRect(x - bar / 2, mid - h / 2, bar, h, bar / 2); ctx.fill();
        }
      }
  });
  ctx.fillStyle = '#1a0b04';
  ctx.fillRect(X - 3, 76, 6, H - 76);
}
const point = e => { want = Math.max(.06, Math.min(.96, e.clientX / W)); };
wall.addEventListener('pointerdown', e => { held = true; point(e); });
wall.addEventListener('pointermove', e => { if (held || e.pointerType === 'mouse') point(e); });
addEventListener('pointerup', () => held = false);
wall.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') want = .56; });

/* ---------- one take ---------- */
const take = 'Okay, three things before Friday. Mina sends the new logo to the printer, Theo books the room for forty, not thirty, and I still have to call the caterer back about the vegetarian menu.';
const answers = {
  summary: ['Three jobs are due before Friday: the logo goes to the printer, a room for forty gets booked, and the caterer needs a call about the vegetarian menu.'],
  qa: ['How many people is the room for?', 'Forty. Theo is booking it.'],
  custom: ['☐ Mina: send the logo to the printer', '☐ Theo: book a room for forty', '☐ Me: call the caterer about the vegetarian menu']
};
const box = $('try'), live = $('live'), words = $('words');
let lx, LW, LH, level = [], started = 0, stopped = 0, typing;
const drawLive = time => {
  const on = box.dataset.state === 'recording';
  lx.clearRect(0, 0, LW, LH);
  const bar = 6, pitch = 11, n = Math.ceil(LW / pitch);
  if (on && (time - (drawLive.last || 0)) > 55) {
    drawLive.last = time;
    const s = time / 1000, phrase = Math.max(.05, Math.sin(s * 2.1) * .5 + .6) * (Math.sin(s * .9) > -.8 ? 1 : .1);
    level.push(phrase * (.25 + .75 * Math.random()));
  }
  const show = level.slice(-n);
  for (let i = 0; i < n; i++) {
    const v = show[show.length - n + i];
    const h = Math.min(LH, Math.max(bar, (v || 0) * LH));
    lx.fillStyle = v === undefined ? '#4a2a1b' : '#fff';
    lx.beginPath(); lx.roundRect(i * pitch, (LH - h) / 2, bar, h, 3); lx.fill();
  }
  if (on) {
    const s = (performance.now() - started) / 1000 | 0;
    $('clock').textContent = `${s / 60 | 0}:${String(s % 60).padStart(2, 0)}`;
    if (s >= 9) stop();
  }
};
function start() {
  clearInterval(typing);
  level = []; started = performance.now(); words.textContent = '';
  box.dataset.state = 'recording';
  $('rec').setAttribute('aria-label', 'Stop');
}
function stop() {
  stopped = performance.now();
  box.dataset.state = 'transcribed';
  $('rec').setAttribute('aria-label', 'Start');
  words.replaceChildren(...take.split(/(?<= )/).map(w => { const s = document.createElement('span'); s.textContent = w; return s; }));
  const all = [...words.children];
  let i = 0;
  clearInterval(typing);
  typing = setInterval(() => {
    all[i++]?.classList.add('in');
    if (i > all.length + 8) { clearInterval(typing); box.dataset.state = 'asked'; answer($('ask').dataset.task || 'summary'); }
  }, still ? 1 : 38);
}
$('rec').onclick = () => box.dataset.state === 'recording' ? stop() : start();

function answer(task) {
  $('ask').dataset.task = task;
  document.querySelectorAll('#tasks button').forEach(b => b.setAttribute('aria-checked', b.dataset.task === task));
  const out = $('answer');
  out.replaceChildren();
  const lines = answers[task].map((text, i) => { const p = document.createElement('p'); if (task === 'qa' && !i) p.className = 'q'; out.append(p); return [p, text]; });
  let line = 0, at = 0;
  clearInterval(typing);
  if (still) return lines.forEach(([p, text]) => p.textContent = text);
  typing = setInterval(() => {
    if (!lines[line]) return clearInterval(typing);
    const [p, text] = lines[line];
    at += 4; p.textContent = text.slice(0, at);
    if (at >= text.length) { line++; at = 0; }
  }, 16);
}
document.querySelectorAll('#tasks button').forEach(b => b.onclick = () => answer(b.dataset.task));
document.querySelectorAll('#models button').forEach(b => b.onclick = () => {
  document.querySelectorAll('#models button').forEach(o => o.setAttribute('aria-checked', o === b));
  answer($('ask').dataset.task);
});
$('copy').onclick = async () => {
  try { await navigator.clipboard.writeText('chrome://extensions'); $('copy').textContent = 'Copied'; }
  catch { getSelection().selectAllChildren(document.querySelector('#install code')); }
  setTimeout(() => $('copy').textContent = 'Copy', 1500);
};

/* ---------- run only what is on screen ---------- */
const seen = new Set();
const watch = new IntersectionObserver(list => list.forEach(e => e.isIntersecting ? seen.add(e.target) : seen.delete(e.target)), { rootMargin: '200px' });
watch.observe(wall); watch.observe(live);
const fitAll = () => { lay(); [lx, LW, LH] = setup(live); if (still) { drawWall(4000); drawLive(0); } };
new ResizeObserver(fitAll).observe(wall);
new ResizeObserver(() => { [lx, LW, LH] = setup(live); drawLive(0); }).observe(live);
fitAll();
document.fonts?.load(`700 40px "Familjen Grotesk"`).then(fitAll);
if (!still) (function frame(time) {
  if (seen.has(wall)) drawWall(time);
  if (seen.has(live)) drawLive(time);
  requestAnimationFrame(frame);
})(0);
else { wall.addEventListener('pointermove', () => { head = want; drawWall(4000); }); setInterval(() => box.dataset.state === 'recording' && drawLive(performance.now()), 100); }
})();
