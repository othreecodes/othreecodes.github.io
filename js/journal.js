const book = document.querySelector('.book');
const pages = [...book.children];
const controls = document.querySelector('.controls');
const previous = document.querySelector('#prev');
const next = document.querySelector('#next');
const reading = document.querySelector('#reading');
const status = document.querySelector('.status');
const corners = document.querySelectorAll('.corner');
const chapters = [...document.querySelectorAll('#contents a')].map(link => {
  const tab = document.createElement('a');
  tab.href = link.hash;
  tab.title = link.textContent.replace(/\d+$/, '').trim();
  tab.setAttribute('aria-label', tab.title);
  tab.append(link.querySelector('svg').cloneNode(true));
  document.querySelector('.tabs').append(tab);
  return { tab, index: pages.indexOf(document.querySelector(link.hash)) };
});
const narrow = matchMedia('(max-width: 900px)');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let current = 0;
const journal = document.querySelector('.journal');
let drag;
let frame;

pages.forEach((page, i) => {
  page.dataset.number = String(i + 1).padStart(2, '0');
  page.tabIndex = -1;
});

function pageIndex() {
  return Math.max(0, pages.findIndex(page => '#' + page.id === location.hash));
}

function step() {
  return narrow.matches ? 1 : 2;
}

function resetTurn() {
  cancelAnimationFrame(frame);
  journal.classList.remove('turning');
  book.style.perspectiveOrigin = '';
  pages.forEach((page, i) => {
    page.style.transform = page.style.transformOrigin = page.style.filter = '';
    page.style.zIndex = page.style.boxShadow = page.style.visibility = '';
    page.hidden = i < current || i >= current + step();
  });
}

// Stack the two faces of the moving leaf above the stationary pages.
function prepareTurn(old, target) {
  const forward = target > old;
  const spread = step() === 2;
  const front = pages[old + (spread && forward ? 1 : 0)];
  const back = spread ? pages[target + (forward ? 0 : 1)] : null;
  const side = forward ? 'left' : 'right';
  journal.classList.add('turning');
  book.style.perspectiveOrigin = spread ? 'center' : side;
  for (const start of [old, target]) {
    for (let i = start; i < start + step(); i++) pages[i].hidden = false;
  }
  front.style.transformOrigin = side;
  front.style.zIndex = '3';
  if (back) {
    back.style.transformOrigin = forward ? 'right' : 'left';
    back.style.zIndex = '3';
  }

  return progress => {
    // Match the projected paper edge to the pointer, not just the angle.
    const x = 1 - progress * (spread ? 2 : 1);
    const reverse = x < 0;
    const face = reverse ? back : front;
    const angle = Math.acos(Math.abs(x)) * (forward !== reverse ? -1 : 1);
    const lift = Math.abs(Math.sin(angle));
    // An edge-on face can still project above and below the spine.
    front.style.visibility = x > 0 ? 'visible' : 'hidden';
    if (back) back.style.visibility = reverse ? 'visible' : 'hidden';
    face.style.transform = `rotateY(${angle}rad)`;
    face.style.filter = `brightness(${1 - .24 * lift})`;
    face.style.boxShadow = `0 3px ${3 + lift * 46}px #29140266`;
  };
}

function settle(draw, from, to, done) {
  const start = performance.now();
  const duration = Math.max(130, Math.abs(to - from) * 520);
  function tick(now) {
    const t = Math.min(1, Math.max(0, (now - start) / duration));
    const eased = from === 0 ? t * t * (3 - 2 * t) : 1 - (1 - t) ** 3;
    draw(from + (to - from) * eased);
    if (t < 1) frame = requestAnimationFrame(tick);
    else done();
  }
  tick(start);
}

function show(index, animate = true) {
  const size = step();
  const start = index - index % size;
  const old = current;
  drag = null;
  current = start;
  const moveFocus = book.contains(document.activeElement) || controls.contains(document.activeElement);
  resetTurn();
  pages.forEach((page, i) => {
    page.style.gridArea = `1 / ${1 + i % size}`;
    page.inert = page.hidden;
  });
  previous.disabled = start === 0;
  next.disabled = start + size === pages.length;
  corners[0].hidden = previous.disabled;
  corners[1].hidden = next.disabled;
  const active = chapters.findLast(chapter => chapter.index <= start);
  chapters.forEach(chapter => {
    if (chapter === active) chapter.tab.setAttribute('aria-current', 'location');
    else chapter.tab.removeAttribute('aria-current');
  });
  status.textContent = pages.slice(start, start + size)
    .map(page => page.querySelector('h1, h2').innerText).join(', ');
  if (moveFocus && !controls.contains(document.activeElement)) pages[index].focus({preventScroll: true});
  if (scrollY > book.offsetTop) scrollTo(0, 0);
  if (!animate || reduced.matches || old === start) return;

  settle(prepareTurn(old, start), 0, 1, resetTurn);
}

function navigate(index, animate = true) {
  if (!pages[index]) return;
  history.pushState(null, '', '#' + pages[index].id);
  show(index, animate);
}

document.querySelectorAll('a[href^="#"]').forEach(link => {
  link.addEventListener('click', event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    navigate(pages.indexOf(document.querySelector(link.hash)));
  });
});
previous.onclick = () => navigate(current - step());
next.onclick = () => navigate(current + step());
corners[0].onclick = () => previous.click();
corners[1].onclick = () => next.click();
reading.onclick = () => {
  const plain = book.classList.toggle('plain');
  reading.setAttribute('aria-pressed', plain);
  reading.title = plain ? 'Handwriting' : 'Plain text';
};
window.addEventListener('keydown', event => {
  if (event.altKey || event.ctrlKey || event.metaKey) return;
  if (event.key === 'ArrowLeft') previous.click();
  if (event.key === 'ArrowRight') next.click();
});
// Capture only after a horizontal drag so taps and vertical scrolling still work.
journal.addEventListener('pointerdown', event => {
  if (!event.isPrimary || event.button !== 0 || event.target.closest('a') ||
      journal.classList.contains('turning')) return;
  drag = {
    id: event.pointerId, x: event.clientX, y: event.clientY,
    time: event.timeStamp, width: book.offsetWidth,
    direction: event.target === corners[0] ? -1 : event.target === corners[1] ? 1 : 0
  };
});
window.addEventListener('pointermove', event => {
  if (drag?.id !== event.pointerId) return;
  const distance = drag.x - event.clientX;
  if (drag.progress === undefined) {
    if (Math.abs(distance) < 6) return;
    if (Math.abs(distance) < Math.abs(event.clientY - drag.y)) {
      drag = null;
      return;
    }
    drag.direction ||= Math.sign(distance);
    drag.target = current + drag.direction * step();
    if (!pages[drag.target]) {
      drag = null;
      return;
    }
    journal.setPointerCapture(event.pointerId);
    if (!reduced.matches) drag.draw = prepareTurn(current, drag.target);
  }
  drag.progress = Math.min(1, Math.max(0, distance * drag.direction / drag.width));
  drag.draw?.(drag.progress);
});
function release(event) {
  if (drag?.id !== event.pointerId) return;
  const { progress, time, width, draw, target } = drag;
  drag = null;
  if (progress === undefined) return;
  const flick = progress * width > 45 && event.timeStamp - time < 300;
  const commit = event.type === 'pointerup' && (progress >= .32 || flick);
  const done = () => commit ? navigate(target, false) : resetTurn();
  if (draw) settle(draw, progress, commit ? 1 : 0, done);
  else done();
}
window.addEventListener('pointerup', release);
window.addEventListener('pointercancel', release);
journal.addEventListener('lostpointercapture', event => {
  if (event.target === journal) release(event);
});
narrow.addEventListener('change', () => show(pageIndex(), false));
window.addEventListener('popstate', () => show(pageIndex()));
show(pageIndex(), false);
controls.hidden = reading.hidden = false;
