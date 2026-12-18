import type { Project } from '../src/types';
import { fallbackProjects } from '../src/data/fallback.ts';

const origin = 'https://ritesh.dev';
const titles: Record<string, string> = {
  mandisaathi: 'Voice search for mandi prices',
  netawatch: 'Tracking India’s Lok Sabha MPs',
  kisansarthi: 'Real-time mandi queues',
  'reposentry-ai': 'Code review in GitLab CI',
  'nicsys-tea': 'Tea storefront and checkout',
  shopaura: 'Social shopping app design',
};

function escape(value: string) {
  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;').replaceAll('"', '&quot;');
}

function section(title: string, items: string[]) {
  if (!items.length) return '';
  return `<h2>${title}</h2><ul>${items.map(item => `<li>${escape(item)}</li>`).join('')}</ul>`;
}

function page(p: Project, next: Project) {
  const url = origin + '/projects/' + p.id + '/';
  const title = escape([p.name, titles[p.id] || 'Project case study', 'Ritesh Choubey'].join(' | '));
  const image = origin + (p.screenshotUrl || '/og-card.png');
  const description = escape(p.shortDescription);
  const data = {
    '@context': 'https://schema.org',
    '@type': 'Article', url, headline: p.name + ' case study', image,
    description: p.shortDescription,
    author: { '@type': 'Person', '@id': origin + '/#person', name: 'Ritesh Choubey', url: origin + '/' },
    isPartOf: { '@id': origin + '/#website' },
  };
  return `<!doctype html>
<html lang="en"><head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<link rel="canonical" href="${url}">
<link rel="icon" href="/apple-touch-icon.png">
<meta name="description" content="${description}">
<meta property="og:type" content="article">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${description}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${escape(image)}">
<meta name="twitter:card" content="summary_large_image">
<script type="application/ld+json">${JSON.stringify(data).replaceAll('<', '\\u003c')}</script>
<style>
*{box-sizing:border-box}body{background:#f5f0e4;color:#191918;margin:auto;max-width:52rem;padding:2rem 5vw 4rem;font:1.1rem/1.6 system-ui,sans-serif;overflow-wrap:anywhere}
nav,footer,.links{display:flex;justify-content:space-between;align-items:center;gap:1rem;flex-wrap:wrap}
nav,footer,.stack,.links{font:bold .9rem/1.6 monospace}a{color:inherit;text-underline-offset:.24em}a:hover,a:focus-visible{background:#ffda48}
h1,h2{line-height:1.08;letter-spacing:-.045em}h1{font-size:clamp(2rem,8vw,4.5rem);margin:.25em 0}h2{margin:1.4em 0 .4em}
header{border:2px solid;padding:clamp(1rem,4vw,2rem);background:#ffda48;box-shadow:5px 5px;margin:2rem 0}
header p{margin-bottom:0}.links{justify-content:start}img{display:block;width:100%;border:2px solid;margin:2rem 0}
ul{padding-left:1.2em}li+li{margin-top:.6em}footer{border-top:2px solid;padding-top:1rem;margin-top:3rem}
</style></head><body>
<nav><a href="/#work">← All projects</a><a href="/">Ritesh Choubey</a></nav>
<main><article><header><span class="stack">PROJECT CASE STUDY</span>
<h1>${escape(p.name)}</h1><p>${description}</p></header>
<p class="stack">${escape(p.tech.join(' · '))}</p>
<div class="links">
${p.liveUrl ? `<a href="${escape(p.liveUrl)}">Visit ${escape(p.name)} ↗</a>` : ''}
${p.repoUrl ? `<a href="${escape(p.repoUrl)}">Source code ↗</a>` : ''}
</div>
<h2>The problem</h2><p>${escape(p.problem)}</p>
<h2>My contribution</h2><p>${escape(p.contribution)}</p>
${p.screenshotUrl ? `<img src="${escape(p.screenshotUrl)}" alt="${escape(p.screenshotAlt || p.name)}">` : ''}
${section('Challenges', p.challenges)}
${section('How it works', p.highlights)}
${section('Results', p.outcomes)}
</article></main>
<footer><a href="/#contact">Contact Ritesh</a><a href="/projects/${next.id}/">Next project · ${escape(next.name)} →</a></footer>
</body></html>`;
}

export function projectFiles() {
  const files = new Map<string, string>();
  const urls = [origin + '/'];
  fallbackProjects.forEach((p, i, projects) => {
    const path = 'projects/' + p.id + '/';
    if (!/^[a-z0-9-]+$/.test(p.id) || files.has(path + 'index.html')) {
      throw new Error('Invalid or duplicate project ID: ' + p.id);
    }
    files.set(path + 'index.html', page(p, projects[(i + 1) % projects.length]));
    urls.push(origin + '/' + path);
  });
  files.set('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map(url => `  <url><loc>${url}</loc></url>`).join('\n')}
</urlset>\n`);
  return files;
}
