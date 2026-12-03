# Changelog

All notable changes to this project are listed here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses [semantic versioning](https://semver.org/).

## [1.0.0] - 2026-12-03

The first release: seven separate repositories rebuilt from the ground up as one site.

### Added
- **One site** on GitHub Pages with a shared design, nav and two-tone footer, and light and dark themes that follow your device until you pick one.
- **Home page** with a search across all four field guides at once, and tool cards with counts drawn in [KNOK Matrix](https://github.com/ShazMoghaddam/knok-matrix) digits.
- **Content as data.** Every guide and cheat sheet is a JSON file in `docs/data/`, read by the pages.
- **One field guide engine** for acronyms, status codes, headers and exceptions. `?q=` and `#group` links open a guide already filtered.
- **"Last reviewed" month** on every guide and cheat sheet.
- **New entries:** 18 acronyms (SLM, A2A, PEFT, SBOM, MTTR and more), 14 headers including a new Proxies & forwarding group, 4 exceptions, and a new Warnings group.
- **Cheat sheets rebuilt from data:** ten sheets, 577 lines, each with its own page (filter box, click-to-copy code) and a one-page A4 PDF generated from it.
- **Regex:** explains `\p{...}` Unicode properties, `\cX` control characters and `(?i:...)` modifier groups. Supports the `v` flag. New Unicode letters preset.
- **Regex safety:** matching runs in a worker with a 0.75 second limit, so a runaway pattern such as `(a+)+$` no longer freezes the page.
- **Tests:** over 150 checks on the content, the cheat sheets, the cron and regex logic, and every page in headless Chromium at four widths. Run by GitHub Actions on every push and pull request.
- Link-preview images for every page, README banner and social preview, all built by `assets/build.mjs`.
- `CONTRIBUTING.md`, `SECURITY.md`, issue and pull request templates, Dependabot, sitemap and a 404 page.

### Fixed
- **Cut-off cheat sheets:** 7 of the 10 old PDFs had text cut off inside them ("Spotli" for Spotlight, half-finished `git` and SQL commands). Every line is now complete, and a test fails if a line ever overflows again.
- **Cron:** `5-7` and `fri-sun` were rejected, though 7 is Sunday too.
- **Cron:** any schedule using JUL or WED was rejected, mistaken for the Quartz `L` and `W` operators.
- **Cron:** "monkey" was accepted as Monday. Names must now be exactly three letters.
- **Cron:** `*/2` in the day field combined with a weekday gave the wrong run times. It now follows real cron.
- **Cron:** a date that never exists, such as 30 February, froze the page for a third of a second on every keystroke.
- **Regex:** an unknown flag made the whole pattern invalid, although the page said it would be ignored.
- **Regex:** `\p{L}` was explained as a literal "p", and `[]` and `[^]` were explained the PCRE way rather than the JavaScript way.
- **Facts:** SystemExit said a bare `except` won't catch it (it does). 561 was described too broadly. GraphQL was presented as an acronym.
- **Featured terms:** "MLOPS" and "SAAS" didn't match the entries "MLOps" and "SaaS".
- **Sharing:** the headers and exceptions pages shared themselves as "HTTP Status Codes, Decoded".
- **Accessibility:** the rotating hero example was announced to screen readers every three seconds, and faint text failed WCAG AA contrast.
- **Phones:** filters took three rows of the screen, and long regex presets made the page scroll sideways.
- Cheat sheet PDFs were titled "untitled", two had untidy file names, and the old README linked to a repo that didn't exist.

### Changed
- **Cheat sheets updated for current versions:** pandas `ffill()` and `DataFrame.map` (`applymap` is deprecated), NumPy 2 (`in1d` removed, `default_rng`).
- **AI tools refreshed for December 2026:** Windsurf is now Devin Desktop, ChatGPT Images replaced DALL·E, Amp replaced Cody's individual plans, and Udio was removed after it stopped downloads. The "50+ tools" claim is gone (the sheet listed 41).
- **Python libraries** adds Polars, DuckDB, Pydantic, uv, Ruff, Streamlit, the official LLM clients and Bezel Charts.
- Cheat sheet PDFs are light, so they print without using a page of ink.
- Fonts are hosted in the repository instead of Google Fonts: faster, no third-party requests, and identical PDFs wherever they are built.
- Weekday lists in cron summaries read naturally: "on Mondays, Wednesdays and Fridays".
- Visual polish: card colour strips follow the rounded corners, nav pills and filter chips get a border in their own colour on hover, bigger colour dots, a smaller theme toggle, and a bolder home title with an italic serif "dev,".
- Every page preloads its scripts and data, so they download in parallel.

### Removed
- The seven separate repositories: tech-acronyms, http-status-codes, http-headers, python-exceptions, cron-decoder, regex-decoder and Dev-Data-Science-Cheat-Sheets.

[1.0.0]: https://github.com/ShazMoghaddam/dev-decoded/releases/tag/v1.0.0
