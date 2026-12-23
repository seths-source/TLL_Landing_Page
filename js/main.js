// CAP landing page: demo form, revenue calculator and the looping demos.
// The page is readable without this file; it only adds behaviour.

const $ = (id) => document.getElementById(id);

/* ---------- Header ---------- */
// Hidden at the top of the page, slides in after a little scrolling.
const header = document.querySelector('.site-header');
const showHeader = () => header.classList.toggle('shown', scrollY > 120);
addEventListener('scroll', showHeader, { passive: true });
showHeader();

/* ---------- Demo form ---------- */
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
// Each demo has its own clock. It starts the first time the demo scrolls into
// view and waits while it is off screen, so visitors see it from the beginning.
// data-at is the tick an item appears on; data-cycle is the length of the loop.
const TICK_MS = 650;
const TYPING_TICKS = 2;

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const sheet = $('verify');
let paused = false;

const demos = [...document.querySelectorAll('[data-cycle]')].map((el) => ({
  el,
  cycle: Number(el.dataset.cycle),
  tick: 0,
  visible: false,
  sheet: el.parentElement.contains(sheet) ? sheet : null,
  items: [...el.querySelectorAll('[data-at]')].map((item) => ({
    el: item,
    target: item.querySelector('.b') || item,
    at: Number(item.dataset.at),
    typing: item.classList.contains('in'),
  })),
}));

function drawSheet(t, still) {
  const set = (key, text) => { sheet.querySelector(`[data-v="${key}"]`).textContent = text; };
  sheet.classList.toggle('open', !still && t >= 9 && t < 17);
  sheet.querySelector('[data-step="login"]').hidden = t >= 14;
  sheet.querySelector('[data-step="done"]').hidden = t < 14;
  set('insurer', t >= 10 ? 'Your insurer' : 'Choose');
  set('email', t >= 11 ? 'carl@example.com' : '');
  set('pass', t >= 12 ? '••••••••' : '');
  set('button', t >= 13 ? 'Pulling your policy…' : 'Log in and verify');
}

function draw(demo) {
  const still = reducedMotion.matches; // show everything, no motion
  const t = demo.tick;
  for (const { el, target, at, typing } of demo.items) {
    target.classList.toggle('on', still || t >= at);
    el.classList.toggle('typing', !still && typing && t >= at - TYPING_TICKS && t < at);
  }
  if (demo.sheet) drawSheet(t, still);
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
  toggles.forEach((b) => { b.textContent = paused ? 'Play animation' : 'Pause animation'; });
}));

reducedMotion.addEventListener('change', drawAll);
setInterval(() => {
  if (paused || reducedMotion.matches) return;
  for (const demo of demos) {
    if (!demo.visible) continue;
    demo.tick = (demo.tick + 1) % demo.cycle;
    draw(demo);
  }
}, TICK_MS);
drawAll();
