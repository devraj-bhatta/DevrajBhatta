// Builds the blog from blog/posts/*.json (written by the /admin editor).
//
//   node scripts/build-blog.mjs              → blog/index.json, feed.xml, sitemap.xml
//   node scripts/build-blog.mjs --prerender  → also writes a static, SEO-ready page per post
//                                              (blog/<slug>.html) and puts the latest posts
//                                              straight into blog.html and index.html.
//
// GitHub Actions runs the --prerender build on every push (see .github/workflows/deploy.yml).
// Pre-rendering needs the "marked" package: npm install --no-save marked@12.0.2
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, basename } from 'node:path';

const SITE = 'https://devrajbhatta.com.np';
const ROOT = process.cwd();
const POSTS_DIR = join(ROOT, 'blog', 'posts');
const AVATAR = '/assets/img/favicon.png';
const PRERENDER = process.argv.includes('--prerender');

const esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const words = (s) => String(s || '').trim().split(/\s+/).filter(Boolean).length;
const imgSrc = (src) => (!src ? AVATAR : /^(https?:)?\/\//.test(src) || src.startsWith('/') ? src : '/' + src);
const absUrl = (u) => (/^https?:\/\//.test(u) ? u : SITE + u);
const fmtDate = (d) => {
  const t = new Date(String(d).slice(0, 10) + 'T00:00:00Z');
  return isNaN(t) ? '' : t.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' });
};

/* ---------- Read posts ---------- */
const full = readdirSync(POSTS_DIR)
  .filter((f) => f.endsWith('.json'))
  .map((f) => {
    try {
      return { ...JSON.parse(readFileSync(join(POSTS_DIR, f), 'utf8')), slug: basename(f, '.json') };
    } catch (e) {
      console.warn(`Skipping ${f}: ${e.message}`);
      return null;
    }
  })
  .filter((p) => p && p.title && !p.draft)
  .map((p) => ({
    ...p,
    date: String(p.date || '').slice(0, 10),
    author: p.author || 'Devraj Bhatta',
    category: p.category || '',
    tags: Array.isArray(p.tags) ? p.tags : [],
    image: imgSrc(p.image),
    description: p.description || '',
    readTime: Math.max(1, Math.round(words(p.body) / 200)),
  }))
  .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : a.title.localeCompare(b.title)));

const pageUrl = (p) => (PRERENDER ? `/blog/${encodeURIComponent(p.slug)}.html` : `/post.html?slug=${encodeURIComponent(p.slug)}`);

/* ---------- blog/index.json ---------- */
const index = full.map(({ body, sources, ...meta }) => ({ ...meta, words: words(body) }));
writeFileSync(
  join(ROOT, 'blog', 'index.json'),
  JSON.stringify({ generated: new Date().toISOString(), prerendered: PRERENDER, posts: index }, null, 2) + '\n'
);

/* ---------- RSS ---------- */
writeFileSync(
  join(ROOT, 'feed.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>Devraj Bhatta | Blog</title>
    <link>${SITE}/blog.html</link>
    <atom:link href="${SITE}/feed.xml" rel="self" type="application/rss+xml"/>
    <description>Practical articles on Flutter, mobile apps, AI and building software for businesses.</description>
    <language>en</language>
    <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>
${full
  .slice(0, 30)
  .map(
    (p) => `    <item>
      <title>${esc(p.title)}</title>
      <link>${SITE}${pageUrl(p)}</link>
      <guid isPermaLink="true">${SITE}${pageUrl(p)}</guid>
      <pubDate>${new Date(p.date + 'T00:00:00Z').toUTCString()}</pubDate>${p.category ? `\n      <category>${esc(p.category)}</category>` : ''}
      <description>${esc(p.description)}</description>
    </item>`
  )
  .join('\n')}
  </channel>
</rss>
`
);

/* ---------- Sitemap ---------- */
const today = new Date().toISOString().slice(0, 10);
const urls = [
  { loc: `${SITE}/`, lastmod: today, priority: '1.0' },
  { loc: `${SITE}/blog.html`, lastmod: full[0]?.date || today, priority: '0.9' },
  ...full.map((p) => ({ loc: SITE + pageUrl(p), lastmod: p.updated || p.date, priority: '0.8' })),
  { loc: `${SITE}/nepali-payment-speaker.html`, lastmod: '2026-12-29', priority: '0.8' },
  ...['website-development', 'flutter-app-development', 'ai-integration-backend', 'devops', 'ui-ux-design', 'graphics-design',
    'ai-automation', 'video-editing-ai-video', 'digital-marketing']
    .map((s) => ({ loc: `${SITE}/services/${s}.html`, lastmod: '2026-11-27', priority: '0.7' })),
  { loc: `${SITE}/privacy-policy.html`, lastmod: '2026-11-26', priority: '0.3' },
  { loc: `${SITE}/terms.html`, lastmod: '2026-11-26', priority: '0.3' },
];
writeFileSync(
  join(ROOT, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `  <url><loc>${esc(u.loc)}</loc><lastmod>${u.lastmod}</lastmod><priority>${u.priority}</priority></url>`).join('\n')}
</urlset>
`
);

console.log(`Built blog index (${full.length} posts), feed.xml and sitemap.xml`);
if (!PRERENDER) process.exit(0);

/* =================================================================
 * Pre-rendering (CI): static HTML for every post + lists in pages
 * (Markup mirrors assets/js/posts.js so the page looks identical.)
 * =============================================================== */
let marked;
try {
  ({ marked } = await import('marked'));
} catch {
  console.error('Pre-rendering needs "marked": npm install --no-save marked@12.0.2');
  process.exit(1);
}

const meta = (p) => `
    <div class="post-meta">
      <img src="${AVATAR}" alt="" class="post-avatar" width="36" height="36" loading="lazy">
      <div>
        <strong>${esc(p.author)}</strong>
        <span><time datetime="${esc(p.date)}">${fmtDate(p.date)}</time> · ${p.readTime} min read</span>
      </div>
    </div>`;

const card = (p) => `
    <article class="post-card">
      <div class="post-card-img">
        <img src="${esc(p.image)}" alt="" loading="lazy" decoding="async">
        ${p.category ? `<span class="post-cat">${esc(p.category)}</span>` : ''}
      </div>
      <div class="post-card-body">
        ${p.tags.length ? `<div class="post-tags">${p.tags.slice(0, 3).map((t) => `<span class="post-tag">#${esc(t)}</span>`).join('')}</div>` : ''}
        <h3 class="post-card-title"><a href="${pageUrl(p)}">${esc(p.title)}</a></h3>
        <p class="post-card-desc">${esc(p.description)}</p>
        <div class="post-card-foot">
          ${meta(p)}
          <span class="post-read" aria-hidden="true">Read <i class="bx bx-right-arrow-alt"></i></span>
        </div>
      </div>
    </article>`;

const ld = (obj) => `  <script type="application/ld+json">${JSON.stringify(obj).replace(/</g, '\\u003c')}</script>\n`;

function setHead(html, { title, description, url, image, type = 'website', extra = '' }) {
  const rep = (re, val) => {
    if (!re.test(html)) throw new Error('Template is missing ' + re);
    html = html.replace(re, val);
  };
  rep(/<title>[\s\S]*?<\/title>/, `<title>${esc(title)}</title>`);
  rep(/<meta name="description" content="[^"]*">/, `<meta name="description" content="${esc(description)}">`);
  rep(/<link rel="canonical" href="[^"]*">/, `<link rel="canonical" href="${url}">`);
  rep(/<meta property="og:type" content="[^"]*">/, `<meta property="og:type" content="${type}">`);
  rep(/<meta property="og:title" content="[^"]*">/, `<meta property="og:title" content="${esc(title)}">`);
  rep(/<meta property="og:description" content="[^"]*">/, `<meta property="og:description" content="${esc(description)}">`);
  rep(/<meta property="og:url" content="[^"]*">/, `<meta property="og:url" content="${url}">`);
  rep(/<meta property="og:image" content="[^"]*">/, `<meta property="og:image" content="${image}">`);
  return html.replace('</head>', extra + '</head>');
}

const breadcrumb = (items) => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: items.map(([name, item], i) => ({ '@type': 'ListItem', position: i + 1, name, item })),
});

/* ---------- One static page per post ---------- */
const postTemplate = readFileSync(join(ROOT, 'post.html'), 'utf8');
for (const p of full) {
  const url = SITE + pageUrl(p);
  const image = absUrl(p.image);
  const html = marked.parse(p.body || '');
  const sources = (p.sources || []).filter((s) => s && s.url);
  const shareUrl = encodeURIComponent(url);
  const shareText = encodeURIComponent(p.title);
  const blogQ = (k, v) => `/blog.html?${k}=${encodeURIComponent(v)}`;

  // Add rel/target to external links and lazy-load images inside the article
  const content = html
    .replace(/<a href="(https?:\/\/[^"]+)"/g, '<a href="$1" target="_blank" rel="noopener"')
    .replace(/<img /g, '<img loading="lazy" decoding="async" ');

  const hero = `
          <nav class="post-breadcrumb" aria-label="Breadcrumb">
            <a href="/">Home</a><i class="bx bx-chevron-right"></i><a href="/blog.html">Blog</a>
            ${p.category ? `<i class="bx bx-chevron-right"></i><a href="${blogQ('category', p.category)}">${esc(p.category)}</a>` : ''}
          </nav>
          <h1>${esc(p.title)}</h1>
          ${p.description ? `<p class="post-lead">${esc(p.description)}</p>` : ''}
          ${meta(p)}`;

  const body = `
          <figure class="post-cover"><img src="${esc(p.image)}" alt="${esc(p.title)}" decoding="async"></figure>
          <div class="post-content" data-post-content>${content}</div>
          ${sources.length ? `
          <section class="post-sources" aria-labelledby="sources-title">
            <h2 id="sources-title"><i class="bx bx-book-bookmark"></i> Sources</h2>
            <ol>${sources.map((s) => `<li><a href="${esc(s.url)}" target="_blank" rel="noopener nofollow">${esc(s.title || s.url)}</a></li>`).join('')}</ol>
          </section>` : ''}
          ${p.tags.length ? `<div class="post-tags post-tags-footer">${p.tags.map((t) => `<a class="post-tag" href="${blogQ('tag', t)}">#${esc(t)}</a>`).join('')}</div>` : ''}
          <div class="post-share">
            <span>Share</span>
            <a href="https://www.linkedin.com/sharing/share-offsite/?url=${shareUrl}" target="_blank" rel="noopener" aria-label="Share on LinkedIn"><i class="bx bxl-linkedin"></i></a>
            <a href="https://x.com/intent/tweet?url=${shareUrl}&amp;text=${shareText}" target="_blank" rel="noopener" aria-label="Share on X"><i class="bx bxl-twitter"></i></a>
            <a href="https://www.facebook.com/sharer/sharer.php?u=${shareUrl}" target="_blank" rel="noopener" aria-label="Share on Facebook"><i class="bx bxl-facebook"></i></a>
            <a href="https://wa.me/?text=${shareText}%20${shareUrl}" target="_blank" rel="noopener" aria-label="Share on WhatsApp"><i class="bx bxl-whatsapp"></i></a>
            <button type="button" class="post-copy" aria-label="Copy link"><i class="bx bx-link"></i></button>
          </div>
          <aside class="author-box" aria-label="About the author">
            <img src="${AVATAR}" alt="Devraj Bhatta" width="64" height="64" loading="lazy">
            <div>
              <span class="author-label">About the author</span>
              <h2>Devraj Bhatta</h2>
              <p>Flutter app developer and founder of Silicon Infotech in Kathmandu, Nepal. I build fast, secure and reliable apps and websites for businesses, and write about what I learn.</p>
              <a href="/#about">More about me</a> · <a href="/#contact">Work with me</a>
            </div>
          </aside>
          <div class="ad-slot ad-post-end" data-ad="post-end"></div>`;

  const score = (x) => (x.category && x.category === p.category ? 2 : 0) + x.tags.filter((t) => p.tags.includes(t)).length;
  const related = full.filter((x) => x.slug !== p.slug).map((x) => [score(x), x]).sort((a, b) => b[0] - a[0]).slice(0, 3).map((x) => x[1]);

  let out = setHead(postTemplate, {
    title: `${p.title} | Devraj Bhatta`,
    description: p.description || p.title,
    url,
    image,
    type: 'article',
    extra:
      `  <meta property="article:published_time" content="${p.date}">\n` +
      (p.updated ? `  <meta property="article:modified_time" content="${String(p.updated).slice(0, 10)}">\n` : '') +
      (p.category ? `  <meta property="article:section" content="${esc(p.category)}">\n` : '') +
      p.tags.map((t) => `  <meta property="article:tag" content="${esc(t)}">\n`).join('') +
      `  <meta name="twitter:title" content="${esc(p.title)}">\n  <meta name="twitter:description" content="${esc(p.description)}">\n  <meta name="twitter:image" content="${image}">\n` +
      ld({
        '@context': 'https://schema.org',
        '@type': 'BlogPosting',
        headline: p.title,
        description: p.description,
        image,
        datePublished: p.date,
        dateModified: String(p.updated || p.date).slice(0, 10),
        author: { '@type': 'Person', name: p.author, url: SITE + '/' },
        publisher: { '@type': 'Person', name: 'Devraj Bhatta', url: SITE + '/' },
        mainEntityOfPage: url,
        keywords: p.tags.join(', '),
        articleSection: p.category || undefined,
        wordCount: words(p.body),
      }) +
      ld(breadcrumb([['Home', SITE + '/'], ['Blog', SITE + '/blog.html'], [p.title, url]])),
  });
  out = out
    .replace('<div data-post-page>', '<div data-post-page data-prerendered>')
    .replace(/<div class="post-narrow" data-post-hero>[\s\S]*?<\/div>\r?\n\s*<\/div>/, `<div class="post-narrow" data-post-hero>${hero}\n          </div>`)
    .replace('<article class="post-narrow" data-post-body></article>', `<article class="post-narrow" data-post-body>${body}\n          </article>`)
    // Markdown is already rendered: drop the client-side renderer scripts
    .replace(/\s*<script src="https:\/\/cdn\.jsdelivr\.net\/npm\/marked[^"]*" defer><\/script>/, '')
    .replace(/\s*<script src="https:\/\/cdn\.jsdelivr\.net\/npm\/dompurify[^"]*" defer><\/script>/, '')
    .replace(/\s*<link rel="preconnect" href="https:\/\/cdn\.jsdelivr\.net" crossorigin>/, '');
  if (related.length) {
    out = out
      .replace('<section class="post-more section-bg" data-post-more-wrap hidden>', '<section class="post-more section-bg" data-post-more-wrap>')
      .replace('<div class="posts-grid" data-post-more></div>', `<div class="posts-grid" data-post-more>${related.map(card).join('')}\n        </div>`);
  }
  writeFileSync(join(ROOT, 'blog', `${p.slug}.html`), out);
}

/* ---------- Blog list + homepage: real links in the HTML ---------- */
let blog = readFileSync(join(ROOT, 'blog.html'), 'utf8');
blog = blog.replace('<div class="posts-grid" data-posts="all"></div>', `<div class="posts-grid" data-posts="all">${full.slice(0, 9).map(card).join('')}\n          </div>`);
blog = blog.replace(
  '</head>',
  ld({
    '@context': 'https://schema.org',
    '@type': 'Blog',
    name: 'Devraj Bhatta | Blog',
    url: SITE + '/blog.html',
    description: 'Practical articles on Flutter, mobile app development, AI and building software for businesses.',
    author: { '@type': 'Person', name: 'Devraj Bhatta', url: SITE + '/' },
    blogPost: full.slice(0, 20).map((p) => ({ '@type': 'BlogPosting', headline: p.title, url: SITE + pageUrl(p), datePublished: p.date })),
  }) + '</head>'
);
writeFileSync(join(ROOT, 'blog.html'), blog);

let home = readFileSync(join(ROOT, 'index.html'), 'utf8');
home = home.replace(
  /<div class="posts-grid" data-posts="latest" data-limit="3"([^>]*)><\/div>/,
  (m, rest) => `<div class="posts-grid" data-posts="latest" data-limit="3"${rest}>${full.slice(0, 3).map(card).join('')}\n        </div>`
);
writeFileSync(join(ROOT, 'index.html'), home);

console.log(`Pre-rendered ${full.length} post pages, blog.html and homepage cards`);
