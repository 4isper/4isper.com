# 4isper.com

Статический двуязычный сайт-витрина: приложения, web-проекты и поддержка.
Без сборки и зависимостей — HTML, CSS и ~20 строк JS (прогрессивное улучшение).

- Английская версия — `/` (`index.html`)
- Русская версия — `/ru/` (`ru/index.html`)

## Структура

```
index.html              EN-версия (корень)
ru/index.html           RU-версия
apps/<id>/index.html    EN-страница приложения (+ скриншоты, описание, факты)
ru/apps/<id>/index.html RU-страница приложения
404.html                страница ошибки (отдаётся с кодом 404 через not_found_handling)
assets/css/style.css    все стили: токены, тёмная/светлая тема, сетки
assets/js/lang.js       переносит текущую секцию при смене языка (≈30 строк)
assets/js/theme.js      переключатель темы: localStorage, data-theme, theme-color (≈50 строк)
assets/icons/*.webp     иконки приложений, 192×192
assets/screens/*.webp   скриншоты приложений, 480×854 (EN/RU общие)
assets/screens-en/*.webp  опционально: английские скриншоты только для EN-страниц
assets/og.png           превью для соцсетей, 1200×630
assets/og/<id>.png      превью для соцсетей у страниц приложений
assets/favicon.png      фавикон, 64×64
assets/apple-touch-icon.png
tools/apps.json         контент страниц приложений (EN/RU): имена, теглайны, реклама, блоки описания
tools/gen_apps.py       генерирует apps/* + ru/apps/* + sitemap.xml из tools/apps.json
tools/gen_og.py         генерирует assets/og/<id>.png из иконок и tools/apps.json
robots.txt              sitemap.xml
wrangler.jsonc          конфиг Cloudflare Worker: статика из корня + кастомная 404
.assetsignore           что не отдавать публично (тесты, README, tools, конфиг)
tests/site.test.mjs     структурные проверки (node --test)
```

## Деплой (Cloudflare Workers, статические ассеты)

Сайт раздаётся воркером `4isper` как статика из корня репозитория — без сборки.
Живёт на `https://4isper.com/` (воркер также доступен на `https://4isper.79314053593dima.workers.dev/`).

- `wrangler.jsonc`: `assets.directory: "."`, `not_found_handling: "404-page"` —
  неизвестные пути получают `404.html` с кодом 404, `/ru` редиректится на `/ru/`.
- `.assetsignore` прячет из раздачи `tests/`, `README.md`, `package.json`, конфиги —
  без него всё содержимое репо торчит в открытом доступе.
- Автодеплой: push в `main` (Workers Builds). Вручную: `npx wrangler deploy`.
- Домен: Workers → `4isper` → Settings → Domains & Routes → Add custom domain
  `4isper.com`; для `www` — Redirect Rule на апекс (Cloudflare → Rules → Redirect Rules).
- `4isper.zil` → редирект на `https://4isper.com` в панели Unstoppable Domains.

## Как добавить или поправить приложение

1. Иконку 192×192 положить в `assets/icons/<name>.webp`.
2. Скриншоты (от 4 штук, портретные) — в `assets/screens/<id>-1.webp`, `-2.webp`, …
   (480×854, WebP; сейчас взяты с RuStore, 384-пресет). Если для EN есть отдельный
   англоязычный набор — клади его в `assets/screens-en/<id>-N.webp`: генератор
   подхватит его автоматически, для RU останутся общие.
3. В `tools/apps.json` добавить запись: `id`, `icon`, для `en` и `ru` — `name`, `tagline`,
   `ads` и `blocks` (`{"h": …}` / `{"p": …}` / `{"ul": […]}`).
4. `python3 tools/gen_og.py` — превью 1200×630 в `assets/og/<id>.png`.
5. `python3 tools/gen_apps.py` — страницы `apps/<id>/` и `ru/apps/<id>/` + `sitemap.xml`.
6. В `index.html` и `ru/index.html` добавить карточку `<article class="app" data-app="<id>">`:
   - `<a class="app-top app-link" href="/apps/<id>/">` (в RU — `/ru/apps/<id>/`);
   - две ссылки: `https://apkpure.com/p/com.m4isper.<id>` и `https://www.rustore.ru/catalog/app/com.m4isper.<id>`;
   - **порядок магазинов зависит от языка:** в EN первым идёт APKPure (класс `store-primary`), в RU — RuStore.
7. Обновить счётчик в шапке секции (`8 apps · Android 8+ · free`) и список `APP_IDS` в тесте.
8. `npm test` — должно быть зелёным (27 проверок).

## Тесты

```bash
npm test   # node --test tests/site.test.mjs, Node 22+
```

Проверяют то, что важно браузеру и поисковику: обе главные страницы на месте, теги сбалансированы,
у каждой из 8 карточек ровно две ссылки на свой пакет и правильный «главный» магазин,
карточки ведут на страницы приложений (обе языковые версии, canonical, og, ≥4 скриншота,
обратная ссылка, переключатель языка, безопасные внешние ссылки), все внешние ссылки
с `target="_blank" rel="noopener"`, локальные пути существуют, OG-картинка 1200×630,
`robots.txt` и `sitemap.xml` перечисляют обе языковые версии и все страницы приложений.

## Лицензия

Код сайта — [MIT](LICENSE): бери, меняй, используй как основу.
Контент — тексты, иконки приложений, название 4isper и OG-картинка — © 4isper;
под своим именем переиспользовать не нужно.

## Заметки

- Темы: тёмная по умолчанию, светлая — через `prefers-color-scheme: light`; токены в `:root`,
  светлые — в `:root[data-theme="light"]` и (без JS) в `:root:not([data-theme="dark"])` под медиа-запросом.
  В шапке — кнопка-переключатель (солнце/луна): выбор хранится в `localStorage.theme`, пока выбора нет —
  тема следует системе (и реагирует на смену `prefers-color-scheme` на лету). Без JS кнопка скрыта,
  автопереключение по системе работает. Инлайн-скрипт в `<head>` ставит `data-theme` до отрисовки — без вспышки.
- JS — один файл `assets/js/lang.js` (≈30 строк): при клике по `EN | RU` дописывает к ссылке
  текущую секцию (`#apps` / `#web` / `#progress` / `#support`), чтобы страница открылась на том же
  месте, а не в начале. На страницах приложений секций с id нет — переключатель ведёт просто
  на соседнюю страницу того же приложения. Без скрипта переключатель работает как обычные ссылки.
  У секций `scroll-margin-top`, чтобы якорь не уходил под липкую шапку.
- Шрифты системные, внешних запросов нет.
- `4isper.zil` — редирект на `4isper.com` (настраивается в Unstoppable Domains), в футере просто упомянут.
