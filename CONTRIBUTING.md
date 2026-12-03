# Contributing

Thanks for your interest. Corrections are the most useful contribution of all: if an entry is wrong or out of date, please say so. You don't need to write any code.

- **Spotted a mistake or something out of date?** [Report it](https://github.com/ShazMoghaddam/dev-decoded/issues/new?template=correction.yml).
- **Know something that's missing?** [Suggest an entry](https://github.com/ShazMoghaddam/dev-decoded/issues/new?template=suggest-entry.yml).
- **Found a bug in a page?** [Report a bug](https://github.com/ShazMoghaddam/dev-decoded/issues/new?template=bug.yml).

## Getting set up

You need Node 20 or later.

```bash
npm install
npx playwright install chromium
npm run serve        # http://127.0.0.1:8000/dev-decoded/
npm test
```

## Editing a field guide

Each guide is a JSON file in `docs/data/`: `acronyms.json`, `status-codes.json`, `headers.json` and `exceptions.json`. Entries sit inside their group:

```json
{ "term": "ETag", "label": "Version fingerprint", "detail": "A short id for this version of a resource, so the client can ask if it has changed" }
```

The house style, which `tests/data.test.mjs` checks:

- `term` is what people search for. `label` is the short meaning. `detail` is one plain-English sentence of up to 220 characters.
- No full stop at the end of `label` or `detail`, and no en or em dashes. Use a comma, a colon or two sentences instead.
- A term may only appear twice in a guide if it means two different things (SME is both Small and Medium Enterprise and Subject Matter Expert).
- Status codes stay in number order, under the right class.
- Exceptions must be real Python built-ins. The test asks Python itself.
- `featured.terms` and the hero `demo` terms must match an entry exactly.

When you have checked a whole guide against current sources, set its `reviewed` month, for example `"2026-12"`.

## Editing a cheat sheet

Each sheet is a JSON file in `docs/data/cheat-sheets/`. Each line is a pair:

```json
["git switch -c <name>", "Create a branch and move to it"]
```

- Every line must stand on its own: no indented continuation lines.
- Notes stay under 60 characters with no full stop at the end.
- After editing, rebuild the PDF and commit it: `npm run build:pdfs -- git` (or with no names to rebuild all).
- Every sheet must still print onto one A4 page. `npm run test:site` checks this.

To add a new sheet, add its JSON file, add its id to `docs/assets/js/sheets-list.js`, create its page in `docs/cheat-sheets/<id>/index.html` by copying an existing one, then build its PDF.

## Changing the pages

- The site is plain HTML, CSS and JavaScript modules in `docs/`, with no build step. Keep it that way.
- All styles live in `docs/assets/css/decoded.css`. Use the colour tokens at the top so both themes keep working, and check pages in light and dark at phone width.
- The list of tools is in `docs/assets/js/tools.js`. The nav, the home page, the images and the tests all read it.
- If you change how the site looks, rebuild the images with `npm run build:assets` and commit them.

## Before you open a pull request

- Run `npm test`. CI runs the same tests.
- Add a line to `CHANGELOG.md` under an "Unreleased" heading.
- Keep explanations plain and short. Write for someone new to the topic.
