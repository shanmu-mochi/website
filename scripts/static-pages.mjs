/* Plain HTML pages for every piece of writing, the art list and the about page, plus sitemap.xml, llms.txt and
   llms-full.txt, all built from the same data the site renders. The main site uses hash routes, which crawlers
   treat as one page, so these give each piece its own address and its full text in the HTML. */
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import { build } from 'esbuild'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const DIST = path.join(ROOT, 'dist')
const CONTENT = path.join(ROOT, 'content', 'writing')
const SITE = 'https://shanmuraja.com'
const TODAY = new Date().toISOString().slice(0, 10)

const bundled = await build({
  stdin: { contents: "export * from './src/pieces.js'; export { ABOUT } from './src/data/about.js'", resolveDir: ROOT, loader: 'js' },
  bundle: true, format: 'esm', platform: 'node', write: false, logLevel: 'silent',
})
const { CATS, META, PAINTINGS, ABOUT } = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'))
const cat = (id) => CATS.find((c) => c.id === id).items

const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const fmtDate = (iso) => new Date(iso + 'T12:00:00Z').toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' })

function readArticle(slug) {
  const f = path.join(CONTENT, slug + '.md')
  if (!fs.existsSync(f)) return null
  const raw = fs.readFileSync(f, 'utf8')
  const m = raw.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/)
  const front = Object.fromEntries(m[1].split('\n').map((l) => [l.slice(0, l.indexOf(':')).trim(), l.slice(l.indexOf(':') + 1).trim()]))
  return { ...front, body: m[2].trim() }
}

const inline = (s) => esc(s)
  .replace(/\*\*([^*]+?)\*\*/g, '<strong>$1</strong>')
  .replace(/\*([^*]+?)\*/g, '<em>$1</em>')
  .replace(/ {2}\n/g, '<br>\n')

function mdToHtml(md) {
  return md.split(/\n{2,}/).map((b) => {
    if (b === '* * *') return '<hr>'
    if (b.startsWith('### ')) return `<h2>${inline(b.slice(4))}</h2>`
    if (b.startsWith('>')) {
      const paras = b.split(/\n>\n/).map((p) => p.split('\n').map((l) => l.replace(/^> ?/, '')).join('\n'))
      return `<blockquote>${paras.map((p) => `<p>${inline(p)}</p>`).join('')}</blockquote>`
    }
    if (/^(- |\d+\. )/.test(b)) {
      const tag = b.startsWith('- ') ? 'ul' : 'ol'
      return `<${tag}>${b.split('\n').map((l) => `<li>${inline(l.replace(/^(- |\d+\. )/, ''))}</li>`).join('')}</${tag}>`
    }
    return `<p>${inline(b)}</p>`
  }).join('\n')
}

const CSS = `
@font-face { font-family: 'Inter'; src: url('/fonts/inter-latin.woff2') format('woff2'); font-weight: 400 700; font-display: swap; }
* { margin: 0; box-sizing: border-box; }
body { background: #fdfcfa; color: #0b0b0b; font-family: 'Palatino', 'Palatino Linotype', 'Book Antiqua', Georgia, serif; padding: clamp(1.5rem, 6vw, 5rem) clamp(1.25rem, 6vw, 5rem) 6rem; }
header, main, footer { max-width: 36rem; margin: 0 auto; }
header { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 0.75rem 1.5rem; padding-bottom: 1rem; border-bottom: 2px solid #0b0b0b; margin-bottom: clamp(2.5rem, 7vh, 4rem); }
header a, .k, nav.links a, .meta { font-family: 'Inter', sans-serif; font-size: 0.66rem; text-transform: uppercase; letter-spacing: 0.2em; }
header nav { display: flex; gap: 1.1rem; flex-wrap: wrap; }
a { color: inherit; text-decoration: none; border-bottom: 1px solid rgba(0,0,0,0.3); }
a:hover { border-bottom-color: #0b0b0b; }
header a { border: 0; }
.k { color: #8c8c8c; margin-bottom: 1.2rem; }
h1 { font-size: clamp(2.2rem, 7vw, 3.6rem); line-height: 1; letter-spacing: -0.03em; margin-bottom: 1.4rem; }
.meta { color: #5a5a5a; line-height: 1.9; margin-bottom: 2.6rem; }
article p, main > p { font-size: 1.12rem; line-height: 1.7; margin-bottom: 1.15rem; color: #1e1e1e; }
article h2 { font-size: 1.3rem; margin: 2.2rem 0 1rem; }
article blockquote { margin: 1.6rem 0; padding-left: 1.2rem; border-left: 2px solid #0b0b0b; }
article blockquote p { font-style: italic; }
article hr { border: 0; text-align: center; margin: 2.2rem 0; }
article hr::after { content: '* * *'; letter-spacing: 0.6em; color: #8c8c8c; }
article ul, article ol { margin: 0 0 1.15rem 1.3rem; font-size: 1.12rem; line-height: 1.7; }
.note { font-family: 'Inter', sans-serif; font-size: 0.85rem; line-height: 1.6; color: #5a5a5a; margin-top: 2.6rem; padding-top: 1.2rem; border-top: 1px solid rgba(0,0,0,0.2); }
ul.list { list-style: none; padding: 0; }
ul.list li { padding: 1.1rem 0; border-bottom: 1px solid rgba(0,0,0,0.14); font-size: 1.05rem; line-height: 1.55; }
ul.list li .k { margin: 0.35rem 0 0; }
ul.list li p { color: #3a3a3a; margin-top: 0.35rem; }
ul.art li { display: flex; gap: 1rem; align-items: center; }
ul.art img { width: 72px; height: 72px; object-fit: cover; flex: none; background: #e9e6df; }
h2.sec { font-family: 'Inter', sans-serif; font-size: 0.7rem; text-transform: uppercase; letter-spacing: 0.22em; margin: 3rem 0 0.4rem; }
footer { margin-top: 4rem; padding-top: 1.2rem; border-top: 2px solid #0b0b0b; font-family: 'Inter', sans-serif; font-size: 0.75rem; color: #5a5a5a; }
`

const PERSON = { '@type': 'Person', name: 'Shanmu Raja', url: SITE + '/', sameAs: ['https://orcid.org/0009-0009-8068-7239'] }

function page({ url, title, description, body, jsonld, alt, type = 'website' }) {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${SITE}${url}">
${alt ? `<link rel="alternate" type="text/markdown" href="${alt}">\n` : ''}<link rel="icon" type="image/svg+xml" href="/favicon.svg">
<meta property="og:type" content="${type}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${SITE}${url}">
<meta property="og:site_name" content="Shanmu Raja">
<script type="application/ld+json">${JSON.stringify(jsonld).replace(/</g, '\\u003c')}</script>
<style>${CSS}</style>
</head>
<body>
<header><a href="/">Shanmu Raja</a><nav><a href="/writing/">Writing</a><a href="/papers/">Papers</a><a href="/art">Art</a><a href="/about">About</a></nav></header>
<main>
${body}
</main>
<footer>Shanmu Raja · <a href="/">shanmuraja.com</a> · <a href="mailto:shanmur@uclawsf.edu">shanmur@uclawsf.edu</a></footer>
</body>
</html>
`
}

function write(rel, text) {
  const f = path.join(DIST, rel)
  fs.mkdirSync(path.dirname(f), { recursive: true })
  fs.writeFileSync(f, text)
}

/* Writing */
const writing = cat('prose').map((x) => {
  const a = readArticle(x.slug)
  const venue = (x.by || '').split(' · ')[0]
  return { ...x, article: a, venue, url: `/writing/${x.slug}`, published: a && a.published }
})

for (const w of writing) {
  const kind = [w.kind, w.subject].filter(Boolean).join(' · ')
  const desc = w.quote || w.title
  const original = w.href ? `<a href="${esc(w.href)}">${esc(w.venue)}</a>` : null
  const metaLine = [
    'By Shanmu Raja',
    w.published ? fmtDate(w.published) : null,
    original ? `First published on ${original}` : esc(w.venue),
  ].filter(Boolean).join('<br>')
  let body, md
  if (w.article) {
    body = `<article>\n<div class="k">${esc(kind)}</div>\n<h1>${esc(w.title)}</h1>\n<div class="meta">${metaLine}</div>\n${mdToHtml(w.article.body)}\n</article>`
    md = `# ${w.title}\n\nBy Shanmu Raja. ${kind}.${w.published ? ` ${fmtDate(w.published)}.` : ''}${w.href ? ` First published on ${w.venue}: ${w.href}` : ''}\n\nCanonical: ${SITE}${w.url}\n\n${w.article.body}\n`
  } else {
    const why = w.href ? `The full text is on ${original}.` : `${esc(w.venue === 'Forthcoming' ? 'This story is forthcoming.' : 'This story is not yet published.')}`
    body = `<article>\n<div class="k">${esc(kind)}</div>\n<h1>${esc(w.title)}</h1>\n<div class="meta">${metaLine}</div>\n${w.quote ? `<p>${esc(w.quote)}</p>` : ''}\n<p class="note">${why}</p>\n</article>`
    md = null
  }
  const jsonld = {
    '@context': 'https://schema.org', '@type': w.kind === 'Essay' ? 'Article' : 'CreativeWork', genre: kind,
    headline: w.title, name: w.title, description: desc, author: PERSON, url: SITE + w.url,
    ...(w.published ? { datePublished: w.published } : {}), ...(w.href ? { isBasedOn: w.href } : {}),
    ...(w.article ? { wordCount: w.article.body.split(/\s+/).length } : {}),
  }
  write(`writing/${w.slug}.html`, page({ url: w.url, title: `${w.title} · Shanmu Raja`, description: desc, body, jsonld, alt: md ? `${w.url}.md` : null, type: 'article' }))
  if (md) write(`writing/${w.slug}.md`, md)
}

write('writing/index.html', page({
  url: '/writing/', title: 'Writing · Shanmu Raja', description: 'Short stories and essays by Shanmu Raja, with the full text of each published piece.',
  jsonld: { '@context': 'https://schema.org', '@type': 'CollectionPage', name: 'Writing', author: PERSON, url: SITE + '/writing/' },
  body: `<div class="k">Writing</div>\n<h1>Stories and essays</h1>\n<ul class="list">\n${writing.map((w) =>
    `<li><a href="${w.url}">${esc(w.title)}</a><div class="k">${esc([w.kind, w.subject, w.published ? w.published.slice(0, 4) : w.venue].filter(Boolean).join(' · '))}</div>${w.quote ? `<p>${esc(w.quote)}</p>` : ''}</li>`).join('\n')}\n</ul>`,
}))

/* Art */
const paintings = PAINTINGS.map((k) => ({ file: k, ...META[k] }))
write('art.html', page({
  url: '/art', title: 'Art that I love · Shanmu Raja', description: `${paintings.length} paintings Shanmu Raja loves, from Raja Ravi Varma and Amrita Sher-Gil to Hopper, Wyeth and Vallotton.`,
  jsonld: { '@context': 'https://schema.org', '@type': 'CollectionPage', name: 'Art that I love', author: PERSON, url: SITE + '/art' },
  body: `<div class="k">${paintings.length} paintings</div>\n<h1>Art that I love</h1>\n<ul class="list art">\n${paintings.map((p) => {
    const label = [p.title, p.artist, p.year].filter(Boolean).join(', ')
    return `<li><img src="/paintings/${p.file.replace(/\.jpg$/, '')}-480.webp" alt="${esc(label)}" loading="lazy" width="72" height="72"><span>${esc(p.title)}<div class="k">${esc([p.artist, p.year].filter(Boolean).join(' · '))}</div></span></li>`
  }).join('\n')}\n</ul>`,
}))

/* About */
const pubs = cat('publications')
const honours = cat('luck')
write('about.html', page({
  url: '/about', title: 'About · Shanmu Raja', description: ABOUT[0] + ' ' + ABOUT[1],
  jsonld: { '@context': 'https://schema.org', '@type': 'ProfilePage', mainEntity: PERSON, url: SITE + '/about' },
  body: `<div class="k">About</div>\n<h1>Shanmu Raja</h1>\n${ABOUT.map((p) => `<p>${esc(p)}</p>`).join('\n')}
<h2 class="sec">Honours</h2>\n<ul class="list">\n${honours.map((h) => `<li>${esc(h.title)}${h.kind ? `<div class="k">${esc(h.kind)}</div>` : ''}</li>`).join('\n')}\n</ul>
<h2 class="sec">Elsewhere</h2>\n<ul class="list">\n<li><a href="/writing/">Writing</a></li>\n<li><a href="/papers/">Papers</a></li>\n<li><a href="/art">Art that I love</a></li>\n<li><a href="https://orcid.org/0009-0009-8068-7239">ORCID</a></li>\n</ul>`,
}))

/* sitemap.xml */
const paperPages = fs.readdirSync(path.join(DIST, 'papers')).filter((f) => f.endsWith('.html') && f !== 'index.html').map((f) => `/papers/${f.replace(/\.html$/, '')}`)
const urls = [
  ['/', TODAY, '1.0'], ['/writing/', TODAY, '0.9'], ['/papers/', TODAY, '0.9'],
  ...paperPages.map((u) => [u, TODAY, '0.9']),
  ...writing.map((w) => [w.url, w.published || TODAY, w.article ? '0.8' : '0.5']),
  ['/art', TODAY, '0.6'], ['/about', TODAY, '0.7'],
]
write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map(([u, d, p]) => `  <url><loc>${SITE}${u}</loc><lastmod>${d}</lastmod><priority>${p}</priority></url>`).join('\n')}
</urlset>
`)

/* llms.txt and llms-full.txt */
const abs = (u) => (u.startsWith('/') ? SITE + u.replace(/\.html$/, '') : u)
const whitePapers = pubs.filter((p) => p.href && /^\/papers\/[^/]+\.html$/.test(p.href))
const otherPapers = pubs.filter((p) => !whitePapers.includes(p))
const head = `# Shanmu Raja

> Product manager at Mochi Health and health-economics researcher. Writes fiction and essays, and research on
> GLP-1 outcomes at scale, the economics of automating clinical work, and Medicaid access. ORCID 0009-0009-8068-7239.

${ABOUT.join(' ')}
`
const llms = `${head}
## Writing

${writing.map((w) => `- [${w.title}](${SITE}${w.url}): ${[w.kind, w.subject].filter(Boolean).join(', ')}${w.published ? `, ${w.published.slice(0, 4)}` : ''}. ${w.quote || ''}${w.article ? ` Full text: ${SITE}${w.url}.md` : w.href ? ` Full text on ${w.venue}: ${w.href}` : ' Not yet published; opening line only.'}`).join('\n')}

## White papers

${whitePapers.map((p) => `- [${p.title}](${abs(p.href)}): ${p.finding || p.line}${p.doi ? ` DOI ${p.doi}.` : ''} Full text: ${abs(p.href)}.md`).join('\n')}

## Research papers

${otherPapers.map((p) => {
  const u = p.doi ? `https://doi.org/${p.doi}` : p.href ? abs(p.href) : null
  const desc = [p.line, p.finding].filter(Boolean).join('. ')
  return `- ${u ? `[${p.title}](${u})` : p.title}: ${p.authors ? p.authors + '. ' : ''}${desc}${p.kind ? ` (${p.kind})` : ''}`
}).join('\n')}

## Honours

${honours.map((h) => `- ${h.title}${h.kind ? `: ${h.kind}` : ''}`).join('\n')}

## Optional

- [All writing in one file](${SITE}/llms-full.txt): Full text of every published story and essay, and every white paper.
- [Writing index](${SITE}/writing/)
- [Papers index](${SITE}/papers/)
- [Art that I love](${SITE}/art): ${paintings.length} favourite paintings.
- [About](${SITE}/about)
- [ORCID](https://orcid.org/0009-0009-8068-7239): Verified author identity.
`
write('llms.txt', llms)

const fullParts = [
  ...writing.filter((w) => w.article).map((w) => fs.readFileSync(path.join(DIST, `writing/${w.slug}.md`), 'utf8')),
  ...whitePapers.map((p) => {
    const f = path.join(DIST, p.href.replace(/\.html$/, '.md').slice(1))
    return fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : null
  }).filter(Boolean),
]
write('llms-full.txt', `${head}\nThis file holds the full text of every published story and essay on shanmuraja.com, followed by the white papers.\n\n${fullParts.map((t) => t.trim()).join('\n\n---\n\n')}\n`)

console.log(`  static pages: ${writing.length} writing (${writing.filter((w) => w.article).length} full text), art (${paintings.length}), about, sitemap (${urls.length} urls), llms.txt, llms-full.txt`)
