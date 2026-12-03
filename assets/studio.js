(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];

  // gallery lightbox
  const d = $('#gallery-dialog'), img = $('#dialog-image'), cap = $('#dialog-caption');
  let dragged = false;
  $$('.shot').forEach(b => b.addEventListener('click', () => {
    if (dragged) return;
    img.src = b.dataset.full; img.alt = b.querySelector('img').alt; cap.textContent = b.dataset.caption; d.showModal();
  }));
  $('#close-dialog').addEventListener('click', () => d.close());
  d.addEventListener('click', e => { if (e.target === d) d.close(); });
  $('#year').textContent = new Date().getFullYear();

  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;

  // drag the gallery sideways with the mouse (touch already swipes)
  const g = $('.gallery');
  if (fine) {
    let x0 = 0, s0 = 0, down = false;
    g.addEventListener('pointerdown', e => { down = true; dragged = false; x0 = e.clientX; s0 = g.scrollLeft; });
    addEventListener('pointermove', e => {
      if (!down) return;
      const dx = e.clientX - x0;
      if (Math.abs(dx) > 5 && !dragged) { dragged = true; g.classList.add('dragging'); }
      if (dragged) g.scrollLeft = s0 - dx;
    });
    addEventListener('pointerup', () => { if (!down) return; down = false; g.classList.remove('dragging'); setTimeout(() => dragged = false, 0); });
  }

  if (calm || !fine) return;

  // hero: art and text drift against the pointer
  const hero = $('.hero');
  hero.addEventListener('pointermove', e => {
    const r = hero.getBoundingClientRect();
    hero.style.setProperty('--px', ((e.clientX - r.left) / r.width - .5).toFixed(3));
    hero.style.setProperty('--py', ((e.clientY - r.top) / r.height - .5).toFixed(3));
  });
  hero.addEventListener('pointerleave', () => { hero.style.setProperty('--px', 0); hero.style.setProperty('--py', 0); });

  // buttons lean toward the pointer
  $$('.magnetic').forEach(b => {
    b.addEventListener('pointermove', e => {
      const r = b.getBoundingClientRect();
      b.style.translate = `${(e.clientX - r.left - r.width / 2) * .25}px ${(e.clientY - r.top - r.height / 2) * .35}px`;
    });
    b.addEventListener('pointerleave', () => b.style.translate = '');
  });

  // tool cards: tilt + spotlight, ShapeForge plays its clip
  $$('.tool').forEach(c => {
    const v = $('video', c);
    c.addEventListener('pointermove', e => {
      const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      c.style.setProperty('--x', `${x * 100}%`); c.style.setProperty('--y', `${y * 100}%`);
      c.style.setProperty('--rx', `${(.5 - y) * 6}deg`); c.style.setProperty('--ry', `${(x - .5) * 8}deg`);
    });
    c.addEventListener('pointerenter', () => { if (v) { v.play().catch(() => {}); c.classList.add('playing'); } });
    c.addEventListener('pointerleave', () => {
      c.style.setProperty('--rx', '0deg'); c.style.setProperty('--ry', '0deg');
      if (v) { v.pause(); c.classList.remove('playing'); }
    });
  });
})();
