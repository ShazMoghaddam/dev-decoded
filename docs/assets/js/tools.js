/**
 * Every tool on the site. The nav, the home page cards, the link-preview images
 * (assets/build.mjs) and the tests all read this list, so a new tool is added here once.
 * Pure data with no page access, so Node can import it too.
 */

/** In the order they appear in the nav and on the home page. */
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
