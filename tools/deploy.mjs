import './build.mjs';
import { execFileSync } from 'node:child_process';
import { withPrevious } from './previous.mjs';

// A different checkout must not silently drop the current release's files.
// The site before versioning has no marker.
const response = await fetch('https://sobrevuela.cl/cache-version.txt', { cache: 'no-store' });
if (!response.ok && response.status !== 404) throw Error('Live cache version: HTTP ' + response.status);
const live = response.ok ? (await response.text()).trim() : null;
withPrevious(live, () => execFileSync('wrangler', ['deploy'], { stdio: 'inherit' }));
