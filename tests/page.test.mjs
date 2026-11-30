// Static checks for the door-15 page: no browser, no dependencies (node:test).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const css = readFileSync(new URL('../styles.css', import.meta.url), 'utf8');
const count = (src, re) => (src.match(re) || []).length;

test('page is German and about 15. Dezember', () => {
  assert.match(html, /<html lang="de">/);
  assert.match(html, /<meta name="viewport"/);
  assert.match(html, /class="hero__door">15</);
  assert.match(html, /15\. Dezember/);
  assert.equal(count(html, /<h1[ >]/g), 1);
});

test('stylesheet is linked and every block/element class is styled', () => {
  assert.match(html, /<link rel="stylesheet" href="styles.css">/);
  // BEM modifiers (e.g. snowman--left) may be unstyled hooks, so only blocks/elements are checked
  const used = new Set([...html.matchAll(/class="([^"]+)"/g)]
    .flatMap(m => m[1].split(/\s+/)).filter(c => !c.includes('--')));
  const missing = [...used].filter(c => !new RegExp(`\\.${c}(?![\\w-])`).test(css));
  assert.deepEqual(missing, []);
});

test('snowfall: three decorative layers animated by @keyframes snowfall', () => {
  assert.match(html, /<div class="snow" aria-hidden="true">/);
  assert.equal(count(html, /class="snow__layer /g), 3);
  assert.match(css, /@keyframes snowfall/);
  assert.match(css, /\.snow\s*\{[^}]*pointer-events:\s*none/);
  // seamless loop: keyframe distance must equal the tile size each layer defines
  assert.match(css, /background-position:\s*0 var\(--tile\)/);
  for (const layer of ['far', 'mid', 'near']) {
    assert.match(css, new RegExp(`\\.snow__layer--${layer}\\s*\\{[^}]*--tile:[^}]*background-size:\\s*var\\(--tile\\) var\\(--tile\\)`));
  }
});

test('snowmen: two decorative snowmen with head, body, hat, scarf', () => {
  assert.equal(count(html, /class="snowman snowman--/g), 2);
  assert.equal(count(html, /class="snowman snowman--[a-z]+" aria-hidden="true"/g), 2);
  for (const part of ['ball--bottom', 'ball--middle', 'ball--head', 'scarf', 'hat']) {
    assert.equal(count(html, new RegExp(`snowman__${part}"`, 'g')), 2, part);
  }
});

test('cress: green sprouts grow via animation, each with height and delay index', () => {
  assert.match(html, /class="cress" role="img" aria-label="[^"]+"/);
  const sprouts = [...html.matchAll(/class="sprout" style="--i:(\d+);--h:(\d+)px"/g)];
  assert.ok(sprouts.length >= 8, `only ${sprouts.length} sprouts`);
  assert.equal(sprouts.length, count(html, /class="sprout"/g), 'every sprout sets --i and --h');
  for (const [, , h] of sprouts) assert.ok(+h <= 110, `sprout ${h}px exceeds the 110px container`);
  assert.match(css, /@keyframes grow\s*\{\s*from\s*\{\s*scale:\s*1 0;/);
  assert.match(css, /\.sprout\s*\{[^}]*animation:\s*grow[^;]*calc\(var\(--i\)[^;]*both/);
  assert.match(css, /--cress:\s*#[0-9a-f]{6}/i);
});

test('usage guide: five numbered steps right after the scene, before the making-of part', () => {
  assert.ok(html.indexOf('<main>') < html.indexOf('class="scene"') && html.indexOf('class="scene"') < html.indexOf('class="guide"'));
  const guide = html.slice(html.indexOf('<section class="guide"'), html.indexOf('</section>', html.indexOf('<section class="guide"')));
  assert.equal(count(guide, /<li>/g), 5);
  assert.ok(html.indexOf('class="guide"') < html.indexOf('Ein Blick hinter die Kulissen'));
  assert.match(css, /\.guide__steps > li::before\s*\{[^}]*content:\s*counter\(step\)/);
});

test('chapters follow the agreed order: print, set, cress, wrap-up, printer, materials, crafting', () => {
  const ids = [...html.matchAll(/<section class="chapter" id="([\w-]+)"/g)].map(m => m[1]);
  assert.deepEqual(ids, ['druck', 'set', 'kresse', 'abschluss', 'drucker', 'materialien', 'basteln']);
});

test('every photo is a zoomable link with thumbnail, alt text and caption', () => {
  const shots = html.split('<figure class="shot').slice(1);
  assert.equal(shots.length, 19, '17 Fotos + Zertifikat + Bio-Siegel');
  for (const shot of shots) {
    const [, href, src, alt] = shot.match(/<a class="shot__link" href="(assets\/[\w/-]+\.jpg)"><img src="(assets\/[\w/-]+\.jpg)" alt="([^"]+)" width="\d+" height="\d+" loading="lazy"><\/a>/) ?? [];
    assert.ok(href, shot.slice(0, 120));
    for (const file of [href, src]) assert.ok(existsSync(new URL(`../${file}`, import.meta.url)), file);
    assert.match(shot, /<figcaption>[^<]{10,}<\/figcaption>/);
  }
});

test('published photos carry no camera metadata (EXIF stripped)', () => {
  const dirs = ['assets/fotos', 'assets/fotos/klein', 'assets/zertifikate'];
  const files = dirs.flatMap(dir => readdirSync(new URL(`../${dir}`, import.meta.url))
    .filter(name => name.endsWith('.jpg')).map(name => `${dir}/${name}`));
  assert.ok(files.length >= 36, `only ${files.length} images`);
  // the originals name the camera model ("iPhone") in their EXIF block
  for (const file of files) assert.ok(!readFileSync(new URL(`../${file}`, import.meta.url)).includes('iPhone'), file);
});

test('zoom dialog has close/prev/next and its script is loaded', () => {
  assert.match(html, /<script src="zoom.js" defer><\/script>/);
  assert.match(html, /<dialog class="zoom" aria-label="[^"]+">/);
  assert.match(html, /zoom__btn--close" type="button" aria-label=/);
  assert.match(html, /data-step="-1"/);
  assert.match(html, /data-step="1"/);
  assert.ok(existsSync(new URL('../zoom.js', import.meta.url)));
});

test('downloads (certificate + crafting PDFs) exist', () => {
  const files = [...html.matchAll(/<a class="(?:card download|button)" href="([^"]+)" download>/g)].map(m => m[1]);
  assert.equal(files.length, 3);
  for (const file of files) assert.ok(existsSync(new URL(`../${file}`, import.meta.url)), file);
});

test('respects prefers-reduced-motion', () => {
  assert.match(css, /@media \(prefers-reduced-motion: reduce\)\s*\{[^}]*animation:\s*none !important/);
});

test('every animation name used has a matching @keyframes', () => {
  const defined = new Set([...css.matchAll(/@keyframes ([\w-]+)/g)].map(m => m[1]));
  const used = [...css.matchAll(/animation:\s*([^;]+);/g)]
    .flatMap(m => m[1].replace(/\([^()]*\)/g, '').split(',').map(part => part.trim().split(/\s+/)[0]))
    .filter(name => name !== 'none');
  assert.ok(used.length > 0);
  for (const name of used) assert.ok(defined.has(name), `missing @keyframes ${name}`);
});
