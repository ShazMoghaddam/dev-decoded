/** Small shared values for the tests. */
import { readFileSync } from 'node:fs';

/** How many tools the nav lists, read from the TOOLS array in shell.js. */
const shell = readFileSync(new URL('../docs/assets/js/shell.js', import.meta.url), 'utf8');
const tools = shell.slice(shell.indexOf('export const TOOLS'), shell.indexOf('];', shell.indexOf('export const TOOLS')));
export const TOOLS_COUNT = (tools.match(/\{ id: '/g) || []).length;
