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
// One shared clock drives every demo. data-at is the tick an item appears on,
// data-cycle is how many ticks a text thread runs before it starts over.
const TICK_MS = 650;
const TYPING_TICKS = 2;
const VERIFY_CYCLE = 20;
const ASSISTANT_CYCLE = 40;

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const threads = [...document.querySelectorAll('.msgs[data-cycle]')].map((el) => ({
  cycle: Number(el.dataset.cycle),
  messages: [...el.querySelectorAll('[data-at]')].map((m) => ({
    el: m, bubble: m.querySelector('.b'), at: Number(m.dataset.at), incoming: m.classList.contains('in'),
  })),
}));
const assistant = [...$('assistant').querySelectorAll('[data-at]')];
const sheet = $('verify');

let tick = 96;
let paused = false;

function drawSheet(still) {
  const t = tick % VERIFY_CYCLE;
  const set = (key, text) => { sheet.querySelector(`[data-v="${key}"]`).textContent = text; };
  sheet.hidden = still || t < 9 || t >= 16;
  sheet.querySelector('[data-step="login"]').hidden = t >= 14;
  sheet.querySelector('[data-step="done"]').hidden = t < 14;
  set('insurer', t >= 10 ? 'Your insurer' : 'Choose');
  set('email', t >= 11 ? 'carl@example.com' : '');
  set('pass', t >= 12 ? '••••••••' : '');
  set('button', t >= 13 ? 'Pulling your policy…' : 'Log in and verify');
}

function draw() {
  const still = reducedMotion.matches; // show everything, no motion
  for (const { cycle, messages } of threads) {
    const t = tick % cycle;
    for (const { el, bubble, at, incoming } of messages) {
      bubble.classList.toggle('on', still || t >= at);
      el.classList.toggle('typing', !still && incoming && t >= at - TYPING_TICKS && t < at);
    }
  }
  const t = tick % ASSISTANT_CYCLE;
  assistant.forEach((el) => el.classList.toggle('on', still || t >= Number(el.dataset.at)));
  drawSheet(still);
}

const toggles = document.querySelectorAll('[data-toggle-animation]');
toggles.forEach((button) => button.addEventListener('click', () => {
  paused = !paused;
  toggles.forEach((b) => { b.textContent = paused ? 'Play animation' : 'Pause animation'; });
}));

reducedMotion.addEventListener('change', draw);
setInterval(() => {
  if (paused || reducedMotion.matches) return;
  tick += 1;
  draw();
}, TICK_MS);
draw();
