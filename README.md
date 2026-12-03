<p align="center">
  <a href="https://shazmoghaddam.github.io/dev-decoded/">
    <img src="assets/banner.png" alt="dev, decoded: plain-English guides and tools for the things developers look up every day. 507 entries across tech acronyms, HTTP status codes, HTTP headers and Python exceptions, plus cron, regex and cheat sheets." width="100%">
  </a>
</p>

# dev, decoded.

[![Check](https://github.com/ShazMoghaddam/dev-decoded/actions/workflows/ci.yml/badge.svg)](https://github.com/ShazMoghaddam/dev-decoded/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![Version](https://img.shields.io/badge/version-1.0.0-4338E8)](CHANGELOG.md)
[![Site](https://img.shields.io/badge/site-live-16A34A)](https://shazmoghaddam.github.io/dev-decoded/)
![Dependencies](https://img.shields.io/badge/runtime%20dependencies-none-DB2777)

Plain-English guides and tools for the things developers look up every day: tech acronyms, HTTP status codes and headers, Python errors, cron schedules, regular expressions and printable cheat sheets. One fast site, free and open source.

**[Open the site →](https://shazmoghaddam.github.io/dev-decoded/)** Seven tools, 507 entries, ten cheat sheets, light and dark.

**Contents:** [What's inside](#whats-inside) · [Features](#features) · [Keeping it current](#keeping-it-current) · [How it's built](#how-its-built) · [Run it](#run-it) · [Add or fix an entry](#add-or-fix-an-entry) · [Layout](#layout) · [Licence](#licence)

## What's inside

| Tool | What it does | Size |
|---|---|---|
| **[Tech acronyms](https://shazmoghaddam.github.io/dev-decoded/acronyms/)** | The abbreviations that fly around engineering, data, cloud and startup rooms, each with a plain-English gloss | 288 terms in 7 fields |
| **[HTTP status codes](https://shazmoghaddam.github.io/dev-decoded/status-codes/)** | Every official code, plus the nginx, Cloudflare and AWS ones you meet in real logs | 92 codes in 7 groups |
| **[HTTP headers](https://shazmoghaddam.github.io/dev-decoded/headers/)** | Request, response, caching, CORS, proxy and security headers | 75 headers in 8 groups |
| **[Python exceptions](https://shazmoghaddam.github.io/dev-decoded/exceptions/)** | What each built-in error and warning means, why it happened and the usual fix | 52 errors and warnings in 8 groups |
| **[Cron expressions](https://shazmoghaddam.github.io/dev-decoded/cron/)** | Paste a schedule and see it explained field by field, with the next run times | 5 and 6-field cron, names, shortcuts |
| **[Regular expressions](https://shazmoghaddam.github.io/dev-decoded/regex/)** | Paste a pattern and see it explained token by token, then test it live | JavaScript flavour, all flags |
| **[Cheat sheets](https://shazmoghaddam.github.io/dev-decoded/cheat-sheets/)** | One-page references for Python, pandas, SQL, Git, NumPy, Matplotlib and Seaborn, AI tools, prompt engineering, Python libraries and Mac | 10 sheets, each a one-page A4 PDF |

## Features

- **Search everything at once.** The home page searches all four guides together. Type `404` and press Enter to land on that code.
- **Links that share a view.** `status-codes/?q=timeout` opens a guide already searched, `acronyms/#security` opens one group, and the cron and regex tools keep your expression in the link.
- **Explains as you type.** The cron tool lists the next six runs in your own time zone. The regex tool highlights matches and capture groups, and stops a runaway pattern such as `(a+)+$` after 0.75 seconds instead of freezing the page.
- **Print-ready.** Every guide has a Save as PDF layout, and every cheat sheet prints onto one A4 page.
- **Light and dark.** Follows your device until you pick one, with no white flash on load.
- **Works everywhere.** Tested at 320, 390, 768 and 1280 px, with keyboard shortcuts (`/` to search, `Esc` to clear), labelled controls and WCAG AA contrast.
- **Private.** No cookies, no analytics and no third-party requests. Even the fonts are hosted here.

## Keeping it current

> **Last reviewed December 2026.** Tech moves fast, and AI tools fastest of all. Something that is right today can be out of date in three or four months, so every guide and cheat sheet shows the month it was last checked. If you spot something that has changed, please [report it](https://github.com/ShazMoghaddam/dev-decoded/issues/new/choose) and it will be fixed.

The December 2026 review, for example, found that Windsurf had become Devin Desktop, DALL·E had been retired in favour of ChatGPT Images, and pandas' `applymap` and NumPy's `in1d` had been deprecated or removed. All of these are updated.

## How it's built

- **Content is data.** Every entry lives in a JSON file in [`docs/data/`](docs/data/), one per guide and one per cheat sheet. The pages read the data, so adding an entry never means touching code.
- **One engine, four guides.** [`guide.js`](docs/assets/js/guide.js) powers acronyms, status codes, headers and exceptions. The cron and regex logic sit in their own modules ([`cron.js`](docs/assets/js/cron.js), [`regex.js`](docs/assets/js/regex.js)) with no page code, so they can be tested in Node.
- **Tests guard the content.** Over 150 tests check the shape and house style of every entry, and that every Python exception named is a real built-in (Python itself is asked). They also check that every status code is filed under the right class, every cheat sheet line is complete, and every featured term exists.
- **Tests guard the pages.** Every page is loaded in headless Chromium at four screen widths and must show no errors and no sideways scrolling. Search, filters, themes, every internal link, the 404 page and the runaway-regex guard are all exercised.
- **PDFs can't get cut off.** [`scripts/build-pdfs.mjs`](scripts/build-pdfs.mjs) prints each cheat sheet page to an A4 PDF. A test prints every sheet on every run and fails if one spills onto a second page or any line is wider than its box.
- **No build step for the site.** Plain HTML, CSS and JavaScript modules in `docs/`, served by GitHub Pages. The only npm package, Playwright, is used for tests and images and never ships to visitors.
- **Counts in KNOK Matrix.** The numbers on the home page are drawn with [KNOK Matrix](https://github.com/ShazMoghaddam/knok-matrix), an open-source set of geometric SVG digits by the same author.

## Run it

The site is static, so you only need a local server to look at it. With Node 20 or later:

```bash
npm install
npx playwright install chromium   # only for tests, PDFs and images
npm run serve                     # http://127.0.0.1:8000/dev-decoded/
```

| Command | What it does |
|---|---|
| `npm test` | Every test: content, cheat sheets, cron, regex and the browser checks |
| `npm run test:unit` | Just the fast tests, no browser needed |
| `npm run test:site` | Just the browser tests |
| `npm run build:pdfs` | Rebuild the cheat sheet PDFs (add sheet ids to rebuild only some) |
| `npm run build:assets` | Rebuild the README banner, social preview and link-preview images |

## Add or fix an entry

Find the guide's file in [`docs/data/`](docs/data/) and add a line to the right group:

```json
{ "term": "SBOM", "label": "Software Bill of Materials", "detail": "A list of every component and dependency in a piece of software" }
```

- `term` is what people search for, `label` is the short meaning, `detail` is one plain-English sentence.
- No full stop at the end, no en or em dashes, and keep `detail` under 220 characters. The tests check all three.
- If you checked the whole guide, update its `reviewed` month.

Cheat sheets work the same way, in [`docs/data/cheat-sheets/`](docs/data/cheat-sheets/): each line is `["code or text", "short note"]`. Run `npm run build:pdfs` afterwards so the PDF matches. [CONTRIBUTING.md](CONTRIBUTING.md) has the full guide.

## Layout

```
docs/                  the site, published by GitHub Pages
  data/                every guide and cheat sheet as JSON
  assets/css/          one stylesheet: tokens, components, print layouts
  assets/js/           shell (nav, footer, theme), guide engine, cron, regex, cheat sheets
  assets/fonts/        Space Grotesk, Space Mono and Newsreader (SIL OFL)
  assets/img/og/       link-preview images, built by assets/build.mjs
  cheat-sheets/pdf/    the ten PDFs, built by scripts/build-pdfs.mjs
  <tool>/index.html    one page per tool
scripts/               local server and the PDF builder
assets/                README banner and social preview, built by assets/build.mjs
tests/                 content, cheat sheet, cron, regex and browser tests
```

## History

dev, decoded. brings together seven earlier repositories into one site, rebuilt from the ground up in December 2026: tech-acronyms, http-status-codes, http-headers, python-exceptions, cron-decoder, regex-decoder and Dev-Data-Science-Cheat-Sheets. [CHANGELOG.md](CHANGELOG.md) lists everything that was fixed and added along the way.

## Licence

[MIT](LICENSE). The fonts in [`docs/assets/fonts/`](docs/assets/fonts/) are under the [SIL Open Font License](docs/assets/fonts/OFL.txt).

---

Created by **Shaz Moghaddam** · London  
[Website](https://shazmoghaddam.github.io/) · [LinkedIn](https://www.linkedin.com/in/shazmoghaddam/)
