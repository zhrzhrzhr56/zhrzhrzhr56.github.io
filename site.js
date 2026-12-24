'use strict';

const get = selector => document.querySelector(selector);
const controls = get('.controller');
const steps = [...controls.querySelectorAll('[data-step]')];
const play = get('.play');
const caption = get('#fig-caption');
const descriptions = [
  caption.textContent,
  'The orange pod detaches and pulls over. The teal pod leaves the stop as the two blue pods continue together.',
  'The teal pod docks at the front. The orange pod stays at the stop and will join the next bus.'
];
const through = get('#through');
const joint = get('#front-joint');
const alighting = get('#alighting');
const boarding = get('#boarding');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const phases = [0, .49, 1];
let position = 0;
let frame;
let timer;
let playing = false;

function ease(start, end, t) {
  const f = Math.max(0, Math.min(1, (t - start) / (end - start)));
  return f * f * (3 - 2 * f);
}

function draw(t) {
  // The through pods travel at a constant speed. One pod brakes into
  // the bay while the other accelerates until it matches that speed.
  position = t;
  const x = 50 + 395 * t;
  const brakeAt = .2;
  const brakeDistance = 365 - (230 + 395 * brakeAt);
  const brakeDuration = 2 * brakeDistance / 395;
  const brake = Math.max(0, 1 - (t - brakeAt) / brakeDuration);
  const arriving = t < brakeAt ? x + 180 : 365 - brakeDistance * brake * brake;
  const launch = .18;
  const gap = 365 - 230 - 395 * launch / 2;
  const leaving = t < launch
    ? 365 + 395 * t * t / (2 * launch)
    : x + 180 + gap * (1 - ease(launch, 1, t));
  // Only show the passage once the adjacent pods are aligned.
  const coupled = 1 - ease(0, .045, t) + ease(.955, 1, t);
  joint.setAttribute('opacity', coupled);
  through.setAttribute('transform', 'translate(' + x + ' 200)');
  alighting.setAttribute('transform', 'translate(' + arriving + ' ' + (200 - 100 * ease(0, .40, t)) + ')');
  boarding.setAttribute('transform', 'translate(' + leaving + ' ' + (100 + 100 * ease(.09, .73, t)) + ')');
}

function select(step) {
  steps.forEach((item, i) => item.setAttribute('aria-pressed', String(i === step)));
  caption.textContent = descriptions[step];
}

function stop() {
  playing = false;
  clearTimeout(timer);
  cancelAnimationFrame(frame);
  play.classList.remove('playing');
  play.title = 'Play animation';
  play.setAttribute('aria-label', play.title);
}

function travel(to, duration, done) {
  const from = position;
  const startTime = performance.now();
  function move(now) {
    const f = Math.min(1, Math.max(0, (now - startTime) / duration));
    draw(from + (to - from) * f);
    if (f < 1) frame = requestAnimationFrame(move);
    else done();
  }
  frame = requestAnimationFrame(move);
}

steps.forEach((button, i) => button.addEventListener('click', () => {
  stop();
  select(i);
  if (reduced.matches || phases[i] <= position) draw(phases[i]);
  else travel(phases[i], 1200 * (phases[i] - position), () => {});
}));

function sequence() {
  if (position > .999) return stop();
  const step = position < phases[1] ? 1 : 2;
  const reach = () => {
    select(step);
    if (step === 2) stop();
    else timer = setTimeout(sequence, 1900);
  };
  if (reduced.matches) {
    draw(phases[step]);
    reach();
  } else travel(phases[step], (phases[step] - position) * 5200, reach);
}

play.addEventListener('click', () => {
  if (playing) return stop();
  if (position > .999) { draw(0); select(0); }
  playing = true;
  play.classList.add('playing');
  play.title = 'Pause animation';
  play.setAttribute('aria-label', play.title);
  timer = setTimeout(sequence, reduced.matches ? 1600 : 150);
});
controls.hidden = false;

const example = get('#research');
example.addEventListener('toggle', () => { if (!example.open) stop(); });
function openExample() {
  if (location.hash === '#research') example.open = true;
}
window.addEventListener('hashchange', openExample);
openExample();

const menu = get('#menu-toggle');
const navigation = get('#nav');
const narrow = matchMedia('(max-width: 650px)');
function setMenu(open) {
  menu.hidden = !narrow.matches;
  navigation.hidden = narrow.matches && !open;
  menu.setAttribute('aria-expanded', String(open));
}
setMenu(false);
narrow.addEventListener('change', () => setMenu(false));
menu.addEventListener('click', () => setMenu(navigation.hidden));
navigation.addEventListener('click', event => {
  if (event.target.closest('a')) setMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && narrow.matches && !navigation.hidden) {
    setMenu(false);
    menu.focus();
  }
});

const dialog = get('#cite-dialog');
if (typeof dialog.showModal === 'function') {
  const copy = get('#copy-cite');
  const label = copy.querySelector('span');
  const reference = get('#citation');
  for (const cite of document.querySelectorAll('button.cite')) {
    const article = cite.closest('article');
    cite.hidden = false;
    cite.setAttribute('aria-label', 'Cite ' + article.querySelector('h3').textContent);
    cite.addEventListener('click', () => {
      reference.textContent = article.querySelector('.reference-text').content.textContent.trim();
      label.textContent = 'Copy citation';
      dialog.showModal();
    });
  }
  copy.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(reference.textContent);
      label.textContent = 'Citation copied';
    } catch {
      const range = document.createRange();
      range.selectNodeContents(reference);
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      label.textContent = 'Selected — use your copy command';
    }
  });
}
