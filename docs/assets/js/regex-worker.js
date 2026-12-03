/**
 * Runs regex matching off the main thread. A pattern like (a+)+$ can take
 * exponential time on some text ("catastrophic backtracking"). In here it can
 * only freeze this worker, which the page stops after a short time limit.
 */
const LIMIT = 10000;

self.onmessage = ({ data: { id, pattern, flags, text } }) => {
  try {
    const re = new RegExp(pattern, flags);
    const matches = [];
    let m;
    while ((m = re.exec(text)) !== null && matches.length < LIMIT) {
      matches.push({ index: m.index, str: m[0], groups: m.slice(1), named: m.groups ? { ...m.groups } : null });
      // An empty match would loop forever, so step past it (a whole code point with u or v)
      if (m[0] === '') re.lastIndex += /[uv]/.test(flags) && text.codePointAt(re.lastIndex) > 0xffff ? 2 : 1;
    }
    self.postMessage({ id, matches, capped: matches.length >= LIMIT });
  } catch (error) {
    self.postMessage({ id, error: error.message });
  }
};
