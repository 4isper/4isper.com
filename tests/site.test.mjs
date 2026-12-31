import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, statSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => readFileSync(join(ROOT, rel), 'utf8');
const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const PAGES = [
  { key: 'en', file: 'index.html', lang: 'en', url: 'https://4isper.com/', primaryStore: 'apkpure' },
  { key: 'ru', file: 'ru/index.html', lang: 'ru', url: 'https://4isper.com/ru/', primaryStore: 'rustore' },
];

const PACKAGES = [
  'rezify',
  'myjournaling',
  'contactsapp',
  'habittracker',
  'robotfactory',
  'planets',
  'gravity2048',
  'merge2048',
];

const ICONS = [
  'rezify',
  'myjournaling',
  'contacts',
  'habittracker',
  'robotfactory',
  'planets',
  'gravity2048',
  'merge2048',
];

const REQUIRED_LINKS = [
  'https://github.com/4isper',
  'https://boosty.to/4isper',
  'https://www.donationalerts.com/r/4isper',
  'https://mocksy-ashen.vercel.app',
  'https://github.com/4isper/Mocksy',
  'https://aether-orbit-three.vercel.app',
  'https://yandex.ru/games/app/dudl-prygaet-360898',
  'https://yandex.ru/games/app/fabrika-robotov-557386',
  'https://github.com/4isper/KMPMLBench',
];

const APP_CARD_RE = /<article class="app" data-app="([a-z0-9]+)">([\s\S]*?)<\/article>/g;
const HREF_RE = /\bhref="([^"]+)"/g;
const SRC_RE = /\bsrc="([^"]+)"/g;

function appCards(html) {
  return [...html.matchAll(APP_CARD_RE)].map((m) => {
    const body = m[2];
    const hrefs = [...body.matchAll(HREF_RE)].map((h) => h[1]);
    return {
      id: m[1],
      body,
      hrefs,
      stores: hrefs.filter((h) => h.includes('rustore.ru') || h.includes('apkpure.com')),
    };
  });
}

function localRefs(html) {
  const refs = [...html.matchAll(HREF_RE), ...html.matchAll(SRC_RE)].map((m) => m[1]);
  return refs.filter((r) => !/^(https?:|mailto:|#)/.test(r));
}

function resolveLocal(ref) {
  const clean = ref.split('#')[0].split('?')[0];
  let rel = clean.startsWith('/') ? clean.slice(1) : clean;
  if (rel === '' || rel.endsWith('/')) rel += 'index.html';
  return join(ROOT, rel);
}

function assertBalancedTags(html, label) {
  const tags = ['html', 'head', 'body', 'header', 'main', 'footer', 'section', 'nav', 'div', 'article', 'p', 'h1', 'h2', 'h3', 'span', 'a', 'ul', 'li'];
  const stack = [];
  const re = new RegExp(`<(/?)(${tags.join('|')})(?=[\\s>])([^>]*)>`, 'g');
  for (const m of html.matchAll(re)) {
    const [, closing, tag, rest] = m;
    if (closing) {
      const open = stack.pop();
      assert.equal(open, tag, `${label}: closing </${tag}> does not match <${open}>`);
    } else if (!rest.trimEnd().endsWith('/')) {
      stack.push(tag);
    }
  }
  assert.deepEqual(stack, [], `${label}: unclosed tags`);
}

for (const page of PAGES) {
  test(`${page.key}: page exists with lang, title, description, canonical and og tags`, () => {
    assert.ok(existsSync(join(ROOT, page.file)), `${page.file} is missing`);
    const html = read(page.file);
    assert.match(html, new RegExp(`<html lang="${page.lang}">`));
    assert.match(html, /<title>[^<]{10,}<\/title>/);
    assert.match(html, /<meta name="description" content="[^"]{50,}">/);
    assert.match(html, new RegExp(`<link rel="canonical" href="${escapeRe(page.url)}">`));
    assert.match(html, new RegExp(`<meta property="og:url" content="${escapeRe(page.url)}">`));
    assert.match(html, /<meta property="og:image" content="https:\/\/4isper\.com\/assets\/og\.png">/);
    assert.match(html, /<meta name="twitter:card" content="summary_large_image">/);
  });

  test(`${page.key}: markup is well formed`, () => {
    assertBalancedTags(read(page.file), page.file);
  });

  test(`${page.key}: eight app cards, each linked to both stores for its own package`, () => {
    const cards = appCards(read(page.file));
    assert.equal(cards.length, 8);
    assert.deepEqual(cards.map((c) => c.id).sort(), [...PACKAGES].sort());
    for (const card of cards) {
      const expected = [
        `https://apkpure.com/p/com.m4isper.${card.id}`,
        `https://www.rustore.ru/catalog/app/com.m4isper.${card.id}`,
      ];
      assert.deepEqual([...card.stores].sort(), expected.sort(), `${card.id}: store links`);
    }
  });

  test(`${page.key}: the primary store matches the page language`, () => {
    for (const card of appCards(read(page.file))) {
      const first = card.stores[0];
      assert.ok(first.includes(page.primaryStore), `${card.id}: expected ${page.primaryStore} first, got ${first}`);
    }
  });

  test(`${page.key}: every app card has an icon and a non-empty description`, () => {
    for (const card of appCards(read(page.file))) {
      assert.match(card.body, /<img[^>]+src="\/assets\/icons\/[a-z0-9]+\.webp"[^>]*>/, `${card.id}: icon`);
      assert.match(card.body, /<p class="app-desc">[^<]{8,}<\/p>/, `${card.id}: description`);
    }
  });

  test(`${page.key}: external links are present and open safely`, () => {
    const html = read(page.file);
    const hrefs = [...html.matchAll(HREF_RE)].map((m) => m[1]);
    for (const link of REQUIRED_LINKS) assert.ok(hrefs.includes(link), `missing ${link}`);
    for (const m of html.matchAll(/<a\b[^>]*href="https?:[^"]*"[^>]*>/g)) {
      const tag = m[0];
      assert.match(tag, /target="_blank"/, `no target=_blank: ${tag}`);
      assert.match(tag, /rel="[^"]*noopener[^"]*"/, `no rel=noopener: ${tag}`);
    }
  });

  test(`${page.key}: local references resolve to real files and no placeholder links remain`, () => {
    const html = read(page.file);
    assert.doesNotMatch(html, /href="(#)?"/, 'placeholder href found');
    for (const ref of localRefs(html)) {
      assert.ok(existsSync(resolveLocal(ref)), `broken local reference: ${ref}`);
    }
  });

  test(`${page.key}: language switch points at the sibling page`, () => {
    const html = read(page.file);
    const other = page.lang === 'en' ? '/ru/' : '/';
    assert.ok(html.includes(`href="${other}"`), `missing language link to ${other}`);
  });
}

test('css: theme tokens, light scheme, focus ring, reduced motion, no remote assets', () => {
  const css = read('assets/css/style.css');
  assert.match(css, /:root\s*\{/);
  assert.match(css, /@media \(prefers-color-scheme: light\)/);
  assert.match(css, /@media \(prefers-reduced-motion: reduce\)/);
  assert.match(css, /:focus-visible/);
  assert.doesNotMatch(css, /@import/);
  assert.doesNotMatch(css, /url\(\s*['"]?https?:/);
});

test('icons: all eight webp icons exist and are referenced', () => {
  const html = read('index.html');
  for (const name of ICONS) {
    const rel = `assets/icons/${name}.webp`;
    assert.ok(existsSync(join(ROOT, rel)), `${rel} is missing`);
    assert.ok(statSync(join(ROOT, rel)).size > 500, `${rel} looks empty`);
    assert.ok(html.includes(`/assets/icons/${name}.webp`), `${rel} not referenced`);
  }
});

test('og image: 1200x630 png', () => {
  const buf = readFileSync(join(ROOT, 'assets/og.png'));
  assert.equal(buf.toString('ascii', 1, 4), 'PNG');
  assert.deepEqual([buf.readUInt32BE(16), buf.readUInt32BE(20)], [1200, 630]);
});

test('robots.txt and sitemap.xml list both language pages', () => {
  const robots = read('robots.txt');
  assert.match(robots, /Sitemap: https:\/\/4isper\.com\/sitemap\.xml/);
  const sitemap = read('sitemap.xml');
  assert.match(sitemap, /<urlset/);
  assert.ok(sitemap.includes('<loc>https://4isper.com/</loc>'));
  assert.ok(sitemap.includes('<loc>https://4isper.com/ru/</loc>'));
  assert.match(sitemap, /<\/urlset>/);
});

test('404 page exists and links home', () => {
  assert.ok(existsSync(join(ROOT, '404.html')));
  assert.match(read('404.html'), /href="\/"/);
});

test('deploy: worker serves the custom 404 page and keeps repo-only files private', () => {
  const cfg = JSON.parse(read('wrangler.jsonc'));
  assert.equal(cfg.name, '4isper');
  assert.equal(cfg.assets.directory, '.');
  assert.equal(cfg.assets.not_found_handling, '404-page');

  const ignored = read('.assetsignore')
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith('#'));

  for (const priv of ['tests', 'tools', 'README.md', 'LICENSE', 'package.json', '.gitignore', 'wrangler.jsonc', '.assetsignore']) {
    assert.ok(ignored.includes(priv), `${priv} must be excluded from the deployed assets`);
  }
  for (const pub of ['index.html', '404.html', 'ru', 'assets', 'robots.txt', 'sitemap.xml']) {
    assert.ok(!ignored.includes(pub), `${pub} must stay public`);
  }
});

test('in-progress section lists upcoming work in both languages without promising dates', () => {
  const words = {
    en: ['In progress', 'no dates', 'MyFinances', 'Rezify', 'Messages'],
    ru: ['В работе', 'без сроков', 'MyFinances', 'Rezify', 'Сообщения'],
  };
  const shared = ['Flappy Pigeon', 'ClassicSnake', 'PixelFlood', 'Aero', 'Runekeep'];

  for (const page of PAGES) {
    const html = read(page.file);
    assert.match(html, /<section class="section" id="progress">/, `${page.key}: progress section is missing`);
    for (const word of [...words[page.key], ...shared]) {
      assert.ok(html.includes(word), `${page.key}: missing "${word}"`);
    }
    const section = html.split('id="progress"')[1].split('</section>')[0];
    assert.equal((section.match(/<article class="progress-item">/g) || []).length, 3, `${page.key}: expected three items`);
    assert.match(section, /<p class="progress-more">/, `${page.key}: expected the "also in the works" line`);
  }
});

const APP_IDS = ['rezify', 'myjournaling', 'contactsapp', 'habittracker', 'robotfactory', 'planets', 'gravity2048', 'merge2048'];
const appPath = (page, id) => (page.key === 'en' ? `apps/${id}/index.html` : `ru/apps/${id}/index.html`);

test('index cards link to their detail pages in both languages', () => {
  for (const page of PAGES) {
    const html = read(page.file);
    for (const id of APP_IDS) {
      const href = page.key === 'en' ? `/apps/${id}/` : `/ru/apps/${id}/`;
      assert.ok(html.includes(`href="${href}"`), `${page.key}: card ${id} does not link to ${href}`);
    }
  }
});

test('app pages: both languages, store order, back link, sibling lang link, screenshots, og', () => {
  for (const page of PAGES) {
    for (const id of APP_IDS) {
      const file = appPath(page, id);
      assert.ok(existsSync(join(ROOT, file)), `${file} is missing`);
      const html = read(file);
      assert.match(html, new RegExp(`<html lang="${page.lang}">`));
      assertBalancedTags(html, file);
      assert.match(html, /<h1>[^<]{2,}<\/h1>/);
      const canonical = `https://4isper.com${page.key === 'en' ? '' : '/ru'}/apps/${id}/`;
      assert.ok(html.includes(`<link rel="canonical" href="${canonical}">`), `${file}: canonical`);

      assert.ok(html.includes(`https://apkpure.com/p/com.m4isper.${id}`), `${file}: apkpure link`);
      assert.ok(html.includes(`https://www.rustore.ru/catalog/app/com.m4isper.${id}`), `${file}: rustore link`);
      const apkAt = html.indexOf(`apkpure.com/p/com.m4isper.${id}`);
      const ruAt = html.indexOf(`rustore.ru/catalog/app/com.m4isper.${id}`);
      const [first, second] = page.primaryStore === 'apkpure' ? [apkAt, ruAt] : [ruAt, apkAt];
      assert.ok(first > 0 && first < second, `${file}: primary store must come first`);

      const back = page.key === 'en' ? '/#apps' : '/ru/#apps';
      assert.ok(html.includes(`href="${back}"`), `${file}: back link to ${back}`);
      const sibling = page.key === 'en' ? `/ru/apps/${id}/` : `/apps/${id}/`;
      assert.ok(html.includes(`href="${sibling}"`), `${file}: sibling language link ${sibling}`);

      const shots = [...html.matchAll(/src="(\/assets\/screens(?:-en)?\/[a-z0-9-]+\.webp)"/g)].map((m) => m[1]);
      assert.ok(shots.length >= 4, `${file}: expected at least 4 screenshots, got ${shots.length}`);
      for (const shot of shots) assert.ok(existsSync(join(ROOT, shot.slice(1))), `${file}: missing ${shot}`);

      for (const ref of localRefs(html)) assert.ok(existsSync(resolveLocal(ref)), `${file}: broken local reference ${ref}`);
      for (const m of html.matchAll(/<a\b[^>]*href="https?:[^"]*"[^>]*>/g)) {
        assert.match(m[0], /target="_blank"/, `${file}: no target=_blank on ${m[0]}`);
        assert.match(m[0], /rel="[^"]*noopener[^"]*"/, `${file}: no rel=noopener on ${m[0]}`);
      }

      assert.ok(html.includes(`<meta property="og:image" content="https://4isper.com/assets/og/${id}.png">`), `${file}: og image`);
      assert.ok(existsSync(join(ROOT, `assets/og/${id}.png`)), `assets/og/${id}.png is missing`);

      if (id === 'robotfactory') {
        assert.ok(html.includes('https://yandex.ru/games/app/fabrika-robotov-557386'), `${file}: browser version link`);
      }
    }
  }
});

test('sitemap lists every app page in both languages', () => {
  const sitemap = read('sitemap.xml');
  for (const id of APP_IDS) {
    assert.ok(sitemap.includes(`<loc>https://4isper.com/apps/${id}/</loc>`), `sitemap: EN ${id}`);
    assert.ok(sitemap.includes(`<loc>https://4isper.com/ru/apps/${id}/</loc>`), `sitemap: RU ${id}`);
  }
});

test('web section lists five projects, including Robot Factory on Yandex Games', () => {
  const gameUrl = 'https://yandex.ru/games/app/fabrika-robotov-557386';
  for (const page of PAGES) {
    const html = read(page.file);
    const web = html.split('id="web"')[1].split('</section>')[0];
    assert.equal((web.match(/<article class="web-card">/g) || []).length, 5, `${page.key}: expected five web cards`);
    assert.ok(web.includes(gameUrl), `${page.key}: missing Robot Factory on Yandex Games`);
    const count = page.key === 'en' ? '5 projects' : '5 проектов';
    assert.ok(web.includes(count), `${page.key}: counter should say "${count}"`);
  }
});

test('support block credits the author with the Boosty portrait', () => {
  for (const page of PAGES) {
    const html = read(page.file);
    const section = html.split('id="support"')[1].split('</section>')[0];
    assert.ok(section.includes('src="/assets/avatar.webp"'), `${page.key}: avatar image missing in support block`);
    assert.match(section, /<p class="support-sign">[^<]{10,}<\/p>/, `${page.key}: author signature missing`);
    const name = page.key === 'en' ? 'Dmitrii — ' : 'Дмитрий — ';
    assert.ok(section.includes(`<p class="support-sign">${name}`), `${page.key}: signature should start with "${name}"`);
  }
  assert.ok(existsSync(join(ROOT, 'assets/avatar.webp')), 'assets/avatar.webp is missing');
});

test('EN My Journaling page uses the English screenshot set, RU keeps the shared one', () => {
  const en = read('apps/myjournaling/index.html');
  const ru = read('ru/apps/myjournaling/index.html');
  const enShots = [...en.matchAll(/src="(\/assets\/screens-en\/myjournaling-\d+\.webp)"/g)].map((m) => m[1]);
  assert.equal(enShots.length, 5, 'EN page should reference five screens-en images');
  assert.ok(!en.includes('/assets/screens/myjournaling-'), 'EN page must not fall back to shared screenshots');
  for (let n = 1; n <= 5; n++) {
    assert.ok(existsSync(join(ROOT, `assets/screens-en/myjournaling-${n}.webp`)), `missing assets/screens-en/myjournaling-${n}.webp`);
  }
  assert.ok(ru.includes('/assets/screens/myjournaling-1.webp'), 'RU page keeps the shared screenshot set');
  assert.ok(!ru.includes('/assets/screens-en/'), 'RU page must not use the EN screenshot set');
});

test('every app with an EN screenshot set uses it on the EN page and only there', () => {
  const dir = join(ROOT, 'assets/screens-en');
  const ids = existsSync(dir) ? [...new Set(readdirSync(dir).map((f) => f.split('-')[0]))].sort() : [];
  assert.ok(ids.includes('myjournaling') && ids.includes('merge2048'), `unexpected EN sets: ${ids.join(', ')}`);
  for (const id of ids) {
    const en = read(`apps/${id}/index.html`);
    const ru = read(`ru/apps/${id}/index.html`);
    assert.ok(en.includes(`/assets/screens-en/${id}-1.webp`), `${id}: EN page should use screens-en`);
    assert.ok(!new RegExp(`/assets/screens/${id}-`).test(en), `${id}: EN page must not fall back to shared`);
    assert.ok(ru.includes(`/assets/screens/${id}-1.webp`), `${id}: RU page keeps the shared set`);
    assert.ok(!ru.includes('/assets/screens-en/'), `${id}: RU page must not use the EN set`);
  }
});

test('theme: every page picks the saved theme in <head> before the stylesheet', () => {
  const files = ['index.html', 'ru/index.html', '404.html', ...APP_IDS.flatMap((id) => [appPath(PAGES[0], id), appPath(PAGES[1], id)])];
  for (const file of files) {
    const html = read(file);
    const head = html.split('</head>')[0];
    const beforeCss = head.split('<link rel="stylesheet"')[0];
    assert.ok(beforeCss.includes("localStorage.getItem('theme')"), `${file}: theme init must run before CSS`);
    assert.ok(beforeCss.includes('prefers-color-scheme: light'), `${file}: theme init must respect system preference`);
    assert.ok(head.includes('<meta name="theme-color" content="#0a0b0d" id="theme-color">'), `${file}: dynamic theme-color meta`);
    assert.ok(!head.includes('media="(prefers-color-scheme'), `${file}: media-based theme-color metas should be gone`);
  }
});

test('theme: header has a localized toggle button on every page with a header', () => {
  const cases = [
    ['index.html', 'Switch to light theme', 'Switch to dark theme'],
    ['ru/index.html', 'Включить светлую тему', 'Включить тёмную тему'],
  ];
  for (const id of APP_IDS) {
    cases.push([appPath(PAGES[0], id), 'Switch to light theme', 'Switch to dark theme']);
    cases.push([appPath(PAGES[1], id), 'Включить светлую тему', 'Включить тёмную тему']);
  }
  for (const [file, toLight, toDark] of cases) {
    const html = read(file);
    const button = html.match(/<button class="theme-toggle"[^>]*>/);
    assert.ok(button, `${file}: toggle button is missing`);
    assert.match(button[0], /type="button"/, `${file}: type=button`);
    assert.match(button[0], /\bhidden\b/, `${file}: button must be hidden until JS is ready`);
    assert.ok(button[0].includes(`data-label-to-light="${toLight}"`), `${file}: label to light`);
    assert.ok(button[0].includes(`data-label-to-dark="${toDark}"`), `${file}: label to dark`);
    assert.ok(html.includes('src="/assets/js/theme.js"'), `${file}: theme.js`);
    assert.ok(html.includes('class="theme-icon-sun"') && html.includes('class="theme-icon-moon"'), `${file}: sun and moon icons`);
  }
});

test('theme: css supports a manual override on top of the system preference', () => {
  const css = read('assets/css/style.css');
  assert.match(css, /:root\[data-theme="light"\]\s*\{/);
  assert.match(css, /:root:not\(\[data-theme="dark"\]\)\s*\{/);
  assert.match(css, /\.theme-toggle\s*\{/);
  assert.match(css, /\.theme-toggle\[hidden\]\s*\{[^}]*display:\s*none/);
});
