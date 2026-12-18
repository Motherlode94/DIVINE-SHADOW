// Loads the campaign the way novela.html does: the same files, in the same order, without a browser.
import {readFileSync, existsSync, readdirSync} from 'node:fs';
import path from 'node:path';

export const root = path.resolve(import.meta.dirname, '..');
export const read = file => readFileSync(path.join(root, file), 'utf8');
export const exists = file => existsSync(path.join(root, file));
export const pages = readdirSync(root).filter(file => file.endsWith('.html')).sort();
export const scriptsOf = page => [...read(page).matchAll(/<script[^>]*\ssrc="\.\/([^"?]+)/g)].map(match => match[1]);
export const ENGINE = 'novela-campaign.js';

export function loadCampaign() {
  const window = {}, errors = [];
  const quiet = {log() {}, warn() {}, error: (...parts) => errors.push(parts.join(' '))};
  const files = scriptsOf('novela.html').filter(file => file !== ENGINE);
  for (const file of files) {
    try { new Function('window', 'console', 'document', read(file))(window, quiet, undefined); }
    catch (error) { errors.push(`${file}: ${error.message}`); }
  }
  return {campaign: window.DS_CAMPAIGN, cast: window.DS_CAST, files, errors};
}
