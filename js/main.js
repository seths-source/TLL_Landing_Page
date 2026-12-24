// CAP landing page: demo form, revenue calculator and the looping demos.
// The page is readable without this file; it only adds behaviour.

const $ = (id) => document.getElementById(id);

/* ---------- Header ---------- */
// Slides in once the hero button has scrolled out of view.
const header = document.querySelector('.site-header');
const showHeader = () => header.classList.toggle('shown', document.querySelector('.hero-btn').getBoundingClientRect().bottom < 0);
addEventListener('scroll', showHeader, { passive: true });
addEventListener('resize', showHeader);
showHeader();

/* ---------- Demo form ---------- */
const demoDialog = $('demo');
document.querySelectorAll('a[href="#demo"]').forEach((link) => link.addEventListener('click', (e) => {
  e.preventDefault();
  demoDialog.showModal();
}));
demoDialog.querySelector('.demo-close').addEventListener('click', () => demoDialog.close());
// A press on the dimmed page closes it. Presses inside the form have another target or land within its box.
demoDialog.addEventListener('mousedown', (e) => {
  const box = demoDialog.getBoundingClientRect();
  const inside = e.clientX >= box.left && e.clientX <= box.right && e.clientY >= box.top && e.clientY <= box.bottom;
  if (e.target === demoDialog && !inside) demoDialog.close();
});
demoDialog.addEventListener('close', () => {
  $('demo-form').hidden = false;
  $('demo-sent').hidden = true;
});

// Preview only: nothing is sent yet. Send the form's data here before launch.
$('demo-form').addEventListener('submit', (e) => {
  e.preventDefault();
  $('demo-form').hidden = true;
  $('demo-sent').hidden = false;
});

/* ---------- Revenue calculator ---------- */
const money = (n) => n >= 1e6
  ? '$' + (n / 1e6).toFixed(1) + 'M'
  : '$' + Math.round(n / 1000).toLocaleString('en-US') + 'K';

function calculate() {
  const [units, rate, net, cap] = ['units', 'rate', 'net', 'cap'].map((k) => Number($('calc-' + k).value));
  const enrolled = Math.round(units * rate / 100);
  const annual = enrolled * net * 12;
  $('out-units').textContent = units.toLocaleString('en-US');
  $('out-rate').textContent = rate + '%';
  $('out-net').textContent = '$' + net.toFixed(2);
  $('out-cap').textContent = cap + '%';
  $('out-annual').textContent = money(annual);
  $('out-value').textContent = '~' + money(annual / (cap / 100));
  $('out-enrolled').textContent = enrolled.toLocaleString('en-US');
}
['units', 'rate', 'net', 'cap'].forEach((k) => $('calc-' + k).addEventListener('input', calculate));
calculate();

/* ---------- Looping demos ---------- */
// The text threads and the AI assistant play like real chats: replies are typed
// into the input bar, answers stream in, and the thread scrolls as it fills.
//
// Times are in ticks. data-at is when an item appears; data-cycle is the length
// of the loop. Each demo has its own clock, which only runs while it is on screen.
const TICK_MS = 650;
const TYPING = 2; // ticks the "..." bubble shows before a message
const COMPOSE = 2.4; // most ticks a reply takes to type

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const sheet = $('verify');
let paused = false;

const setText = (el, text) => { if (el.textContent !== text) el.textContent = text; };
const portion = (text, from, to, t) =>
  text.slice(0, Math.round(text.length * Math.min(1, Math.max(0, (t - from) / (to - from)))));

// Wrap each word of an answer so it can stream in.
function splitWords(el) {
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  const texts = [];
  while (walker.nextNode()) if (walker.currentNode.data.trim()) texts.push(walker.currentNode);
  return texts.flatMap((node) => {
    const words = node.data.match(/\s*\S+\s*$|\s*\S+/g).map((word) => {
      const span = document.createElement('span');
      span.textContent = word;
      return span;
    });
    node.replaceWith(...words);
    return words;
  });
}

function makeDots() {
  const dots = document.createElement('span');
  dots.className = 'dots';
  dots.innerHTML = '<i></i><i></i><i></i>';
  return dots;
}

const demos = [...document.querySelectorAll('[data-cycle]')].map((el, index) => {
  const track = document.createElement('div');
  track.className = 'track';
  track.append(...el.childNodes);
  el.append(track);
  el.classList.add('live');

  const items = [...track.querySelectorAll('[data-at]')].map((item) => {
    const composed = item.matches('.out, .ai-q');
    const check = item.matches('.ai-check');
    const answer = item.matches('.ai') && !composed && !check;
    const data = { el: item, at: Number(item.dataset.at), composed, check, text: item.textContent.trim() };
    data.typing = item.matches('.in') || answer;
    if (answer) {
      data.steps = item.querySelector('.ai-row') ? [...item.children] : splitWords(item);
      data.stepTicks = item.querySelector('.ai-row') ? 0.45 : 0.11;
      item.prepend(makeDots());
    }
    if (item.matches('.out')) {
      data.receipt = document.createElement('small');
      data.receipt.textContent = 'Delivered';
      item.append(data.receipt);
    }
    return data;
  });
  items.forEach((item, i) => {
    const gap = i ? item.at - items[i - 1].at : COMPOSE;
    item.compose = Math.min(COMPOSE, gap - 0.6);
  });

  const input = el.parentElement.querySelector('.pill, .ai-input');
  const lead = Math.max(0, TYPING + 0.4 - items[0].at); // room to type the first message
  const cycle = Number(el.dataset.cycle) + lead;
  return {
    el, track, items, input, lead, cycle,
    placeholder: input.textContent,
    sheet: el.parentElement.contains(sheet) ? sheet : null,
    tick: -(index % 4) * 0.8, // neighbours start a beat apart
    visible: false,
  };
});

function drawSheet(t, still) {
  const field = (key, text) => setText(sheet.querySelector(`[data-v="${key}"]`), text);
  sheet.classList.toggle('open', !still && t >= 9.7 && t < 17);
  sheet.querySelector('[data-step="login"]').hidden = t >= 14.8;
  sheet.querySelector('[data-step="done"]').hidden = t < 14.8;
  field('insurer', t >= 10.7 ? 'Your insurer' : 'Choose');
  field('email', portion('carl@example.com', 11, 12.2, t));
  field('pass', portion('••••••••', 12.4, 13.2, t));
  field('button', t >= 13.6 ? 'Pulling your policy…' : 'Log in and verify');
}

function draw(demo) {
  const still = reducedMotion.matches; // show everything, no motion
  const t = still ? Infinity : demo.tick - demo.lead;
  let typed = '';
  const lastSent = demo.items.filter((i) => i.receipt && t >= i.at + 0.8).pop();

  for (const item of demo.items) {
    const shown = t >= item.at;
    const typing = !shown && item.typing && t >= item.at - TYPING;
    item.el.hidden = !shown && !typing;
    item.el.classList.toggle('typing', typing);
    if (item.composed && !shown && t >= item.at - item.compose) {
      typed = portion(item.text, item.at - item.compose, item.at - 0.35, t);
    }
    if (item.steps) {
      const count = still ? Infinity : (t - item.at) / item.stepTicks;
      item.steps.forEach((step, i) => { step.hidden = i > count; });
    }
    if (item.check) {
      const checking = t < item.at + 1.2;
      item.el.classList.toggle('checking', checking);
      setText(item.el, checking ? 'Checking CAP compliance…' : item.text);
    }
    if (item.receipt) item.receipt.hidden = still || item !== lastSent;
  }

  setText(demo.input, typed || demo.placeholder);
  demo.input.parentElement.classList.toggle('composing', Boolean(typed));
  demo.input.scrollLeft = typed ? demo.input.scrollWidth : 0;
  if (demo.sheet) drawSheet(t, still);

  const overflow = still ? 0 : Math.max(0, demo.track.offsetHeight - demo.el.clientHeight);
  demo.track.style.transform = overflow ? `translateY(${-overflow}px)` : '';
  demo.track.classList.toggle('ending', !still && demo.tick > demo.cycle - 0.7);
}
const drawAll = () => demos.forEach(draw);

const inView = new IntersectionObserver((entries) => {
  for (const entry of entries) {
    demos.find((d) => d.el === entry.target).visible = entry.isIntersecting;
  }
}, { threshold: 0.3 });
demos.forEach((d) => inView.observe(d.el));

const toggles = document.querySelectorAll('[data-toggle-animation]');
toggles.forEach((button) => button.addEventListener('click', () => {
  paused = !paused;
  document.documentElement.classList.toggle('paused', paused);
  toggles.forEach((b) => { b.textContent = paused ? 'Play animation' : 'Pause animation'; });
}));

let lastFrame = 0;
function frame(now) {
  const elapsed = Math.min(now - lastFrame, 100) / TICK_MS; // no jump after a hidden tab
  lastFrame = now;
  if (!paused && !reducedMotion.matches) {
    for (const demo of demos) {
      if (!demo.visible) continue;
      demo.tick += elapsed;
      if (demo.tick >= demo.cycle) demo.tick = 0;
      draw(demo);
    }
  }
  requestAnimationFrame(frame);
}
reducedMotion.addEventListener('change', drawAll);
drawAll();
requestAnimationFrame(frame);
