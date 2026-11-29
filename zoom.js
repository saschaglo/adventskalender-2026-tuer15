// Zoom-Modus: Foto antippen öffnet es groß; Pfeiltasten, Buttons oder Wischen blättern, Esc schließt.
const links = [...document.querySelectorAll('.shot__link')];
const zoom = document.querySelector('.zoom');
const media = zoom.querySelector('.zoom__media');
const caption = zoom.querySelector('.zoom__caption');
let current = 0;

function show(index) {
  current = (index + links.length) % links.length;
  const link = links[current];
  const shot = link.closest('.shot');
  const img = link.querySelector('img').cloneNode();
  img.src = link.href; // große Fassung statt Vorschaubild
  img.loading = 'eager';
  media.replaceChildren(img);
  caption.textContent = shot.querySelector('figcaption')?.textContent ?? '';
}

links.forEach((link, i) => link.addEventListener('click', event => {
  event.preventDefault();
  show(i);
  zoom.showModal();
}));

zoom.addEventListener('click', event => {
  const step = event.target.closest('[data-step]')?.dataset.step;
  if (step) show(current + Number(step));
  else if (event.target === zoom || event.target.closest('.zoom__btn--close')) zoom.close();
});

zoom.addEventListener('keydown', event => {
  if (event.key === 'ArrowLeft') show(current - 1);
  if (event.key === 'ArrowRight') show(current + 1);
});

let touchX = 0;
zoom.addEventListener('touchstart', event => { touchX = event.touches[0].clientX; }, { passive: true });
zoom.addEventListener('touchend', event => {
  const dx = event.changedTouches[0].clientX - touchX;
  if (Math.abs(dx) > 50) show(current + (dx < 0 ? 1 : -1));
});
