/**
 * The shared page shell: nav, theme switch, footer, toast, back-to-top and share.
 * Every page imports this module. Pages mark where the nav and footer go with
 * <nav id="site-nav"> and <footer id="site-footer">, and say how deep they sit
 * with <html data-root="../"> so links work from any folder.
 */

/** Every tool on the site, in the order they appear in the nav and on the home page. */
export const TOOLS = [
  { id: 'acronyms', name: 'Tech acronyms', short: 'Acronyms', color: '#4338E8', kind: 'Field guide', data: 'acronyms', unit: 'terms',
    blurb: 'The abbreviations that fly around engineering, data, cloud and startup rooms, each with a plain-English gloss.' },
  { id: 'status-codes', name: 'HTTP status codes', short: 'Status codes', color: '#16A34A', kind: 'Field guide', data: 'status-codes', unit: 'codes',
    blurb: 'Every official code, plus the nginx, Cloudflare and AWS ones you meet in real logs.' },
  { id: 'headers', name: 'HTTP headers', short: 'Headers', color: '#0891B2', kind: 'Field guide', data: 'headers', unit: 'headers',
    blurb: 'The metadata browsers and servers attach to every request and response, from caching to CORS.' },
  { id: 'exceptions', name: 'Python exceptions', short: 'Exceptions', color: '#DC2626', kind: 'Field guide', data: 'exceptions', unit: 'errors & warnings',
    blurb: 'What each built-in error and warning means, why it happened, and the usual fix.' },
  { id: 'cron', name: 'Cron expressions', short: 'Cron', color: '#D97706', kind: 'Interactive tool', sample: '*/15 9-17 * * 1-5',
    blurb: 'Paste a schedule and see it explained field by field, with the next times it will run.' },
  { id: 'regex', name: 'Regular expressions', short: 'Regex', color: '#7C3AED', kind: 'Interactive tool', sample: '/(\\d{4})-(\\d{2})-(\\d{2})/g',
    blurb: 'Paste a pattern and see it explained token by token, then test it live against your own text.' },
  { id: 'cheat-sheets', name: 'Cheat sheets', short: 'Cheat sheets', color: '#DB2777', kind: 'Printable PDFs', sheets: true, unit: 'sheets',
    blurb: 'One-page references for Python, pandas, SQL, Git, NumPy, Matplotlib, AI tools and more. Free to print.' },
];

const root = document.documentElement.dataset.root || './';
const page = document.documentElement.dataset.page || '';
export const href = path => root + path;

const ICONS = {
  sun: '<svg class="sun" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>',
  moon: '<svg class="moon" viewBox="0 0 24 24" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>',
  up: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5M5 12l7-7 7 7"/></svg>',
};

/* ---------- Theme ---------- */
// The inline script in each page's <head> sets the theme before first paint.
// This keeps it in step with the device until the visitor picks one.
const THEME_KEY = 'dd-theme';
function savedTheme() {
  try { return localStorage.getItem(THEME_KEY); } catch { return null; }
}
function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  const btn = document.querySelector('.theme-toggle');
  if (btn) btn.setAttribute('aria-label', theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme');
}
const systemDark = window.matchMedia('(prefers-color-scheme: dark)');
systemDark.addEventListener?.('change', e => { if (!savedTheme()) applyTheme(e.matches ? 'dark' : 'light'); });

/* ---------- Nav ---------- */
function renderNav() {
  const nav = document.getElementById('site-nav');
  if (!nav) return;
  nav.className = 'site-nav';
  nav.setAttribute('aria-label', 'Main');
  const links = TOOLS.map(t => {
    const current = t.id === page ? ' aria-current="page"' : '';
    return `<li><a href="${href(`${t.id}/`)}" style="--tool:${t.color}"${current}>${t.short}</a></li>`;
  }).join('');
  nav.innerHTML = `
    <div class="wrap">
      <a class="brand" href="${href('')}"${page === 'home' ? ' aria-current="page"' : ''}>dev, decoded<span class="dot">.</span></a>
      <ul class="nav-links">${links}</ul>
      <button class="theme-toggle" type="button">${ICONS.sun}${ICONS.moon}</button>
    </div>`;
  nav.querySelector('.theme-toggle').addEventListener('click', () => {
    const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem(THEME_KEY, next); } catch { /* private mode: still switch for this visit */ }
    applyTheme(next);
  });
  applyTheme(document.documentElement.dataset.theme || 'light');
  // On phones the links scroll sideways, so bring the current one into view
  // (scrollLeft, not scrollIntoView, so the page itself never jumps)
  const list = nav.querySelector('.nav-links');
  const current = list.querySelector('[aria-current="page"]');
  if (current && list.scrollWidth > list.clientWidth) {
    list.scrollLeft = current.offsetLeft - (list.clientWidth - current.offsetWidth) / 2;
  }
}

/* ---------- Footer ---------- */
function renderFooter() {
  const footer = document.getElementById('site-footer');
  if (!footer) return;
  footer.className = 'site-footer';
  const year = 2026;
  // The second layer is a visual copy clipped to the upper-left triangle, so the
  // text takes the right colour on each side of the line. Screen readers read only the first.
  const layer = hidden => `
    <div class="ft-layer ft-layer--${hidden ? 'a' : 'b'}"${hidden ? ' aria-hidden="true" inert' : ''}>
      <div class="wrap ft-inner">
        <div class="ft-top">
          <a class="ft-brand" href="${href('')}"${hidden ? ' tabindex="-1"' : ''}>dev, decoded.</a>
          <ul class="ft-links">
            <li><a href="https://shazmoghaddam.github.io/"${hidden ? ' tabindex="-1"' : ''}>Website</a></li>
            <li><a href="https://www.linkedin.com/in/shazmoghaddam/"${hidden ? ' tabindex="-1"' : ''}>LinkedIn</a></li>
            <li><a href="https://github.com/ShazMoghaddam/dev-decoded"${hidden ? ' tabindex="-1"' : ''}>Source</a></li>
          </ul>
        </div>
        <div class="ft-rule" aria-hidden="true"></div>
        <div class="ft-legal">
          <p>© ${year} Shaz Moghaddam · London</p>
          <p>MIT licence · Digits by <a href="https://github.com/ShazMoghaddam/knok-matrix"${hidden ? ' tabindex="-1"' : ''}>KNOK Matrix</a></p>
        </div>
      </div>
    </div>`;
  footer.innerHTML = layer(false) + layer(true);
}

/* ---------- Toast ---------- */
let toastEl, toastTimer;
export function flash(message) {
  if (!toastEl) {
    toastEl = document.createElement('div');
    toastEl.className = 'toast';
    toastEl.setAttribute('role', 'status');
    toastEl.setAttribute('aria-live', 'polite');
    document.body.append(toastEl);
  }
  toastEl.textContent = message;
  toastEl.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('show'), 1800);
}

/** Share with the device's share sheet, or copy the link where there isn't one. */
export async function share({ title, text, url = location.href }) {
  if (navigator.share) {
    try { await navigator.share({ title, text, url }); } catch { /* the visitor closed the sheet */ }
    return;
  }
  await copy(url, 'Link copied');
}

export async function copy(value, message = 'Copied') {
  try {
    await navigator.clipboard.writeText(value);
    flash(message);
  } catch {
    flash('Copy failed, your browser blocked it');
  }
}

/* ---------- Back to top ---------- */
function renderBackToTop() {
  const btn = document.createElement('button');
  btn.className = 'totop';
  btn.type = 'button';
  btn.setAttribute('aria-label', 'Back to top');
  btn.innerHTML = ICONS.up;
  btn.tabIndex = -1;
  document.body.append(btn);
  const update = () => {
    const show = window.scrollY > 600;
    btn.classList.toggle('show', show);
    btn.tabIndex = show ? 0 : -1;
  };
  window.addEventListener('scroll', update, { passive: true });
  btn.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
}

/** Escape text for safe use inside HTML. */
export function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
}

/** "2026-12" becomes "December 2026". */
export function monthName(reviewed) {
  const [y, m] = reviewed.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' });
}

export const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

renderNav();
renderFooter();
renderBackToTop();
