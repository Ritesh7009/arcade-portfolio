import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { JSDOM } from 'jsdom';

const output = process.argv[2] ?? 'dist';
const html = readFileSync(join(output, 'index.html'), 'utf8');
const { document } = new JSDOM(html).window;
const root = document.querySelector('#root');
assert.equal(document.querySelectorAll('h1').length, 1);
assert.equal(root.querySelector('h1').textContent, 'Ritesh Choubey');
assert.equal(root.querySelectorAll('#work article').length, 6);
assert.match(root.querySelector('#contact form').textContent, /OPEN EMAIL APP/);
assert.match(root.querySelector('#scores').textContent, /THIS BROWSER ONLY/);
assert.equal(root.querySelectorAll('input[value]:not([value=""])').length, 0);
assert.equal(document.querySelector('link[rel="canonical"]').href, 'https://ritesh.dev/');
assert.equal(document.querySelector('meta[name="google-site-verification"]')?.content,
  process.env.GOOGLE_SITE_VERIFICATION?.trim() || undefined);
console.log('PASS static profile, projects, local score and email labels, canonical and verification settings');
