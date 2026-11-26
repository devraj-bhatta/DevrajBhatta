/**
 * Blog for a static site (posts are written in /admin with Sveltia CMS).
 *   /blog/index.json          list of posts, built by scripts/build-blog.mjs
 *   /blog/posts/<slug>.json   one post
 *
 * Renders into:
 *   [data-posts="latest"]  homepage cards (data-limit)
 *   [data-blog-page]       blog.html: search, categories, cards, load more
 *   [data-post-page]       post.html?slug=...: article, sources, share, related
 */
(function () {
  'use strict';

  const SITE = 'https://devrajbhatta.com.np';
  const AVATAR = '/assets/img/favicon.png';
  const PAGE_SIZE = 9;
  // GitHub Pages caches files for 10 minutes; a per-minute version keeps lists fresh
  const v = () => 'v=' + Math.floor(Date.now() / 60000);

  const $ = (s, r = document) => r.querySelector(s);
  const esc = (s) =>
    String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmtDate = (d) => {
    const t = new Date(String(d).slice(0, 10) + 'T00:00:00');
    return isNaN(t) ? '' : t.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
  };
  const imgSrc = (src) => (!src ? AVATAR : /^(https?:)?\/\//.test(src) || src.startsWith('/') ? src : '/' + src);
  // After the GitHub build, every post has a static, SEO-ready page at /blog/<slug>.html
  let prerendered = false;
  const postUrl = (p) =>
    prerendered ? '/blog/' + encodeURIComponent(p.slug) + '.html' : '/post.html?slug=' + encodeURIComponent(p.slug);
  const blogUrl = (k, val) => '/blog.html?' + k + '=' + encodeURIComponent(val);

  /* ---------- Data ---------- */
  let indexPromise = null;
  const loadIndex = () =>
    (indexPromise =
      indexPromise ||
      fetch('/blog/index.json?' + v())
        .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
        .then((d) => {
          prerendered = !!d.prerendered;
          return d;
        })
        .then((d) =>
          (d.posts || [])
            .filter((p) => p && p.slug && p.title && !p.draft)
            .map((p) => Object.assign({}, p, { image: imgSrc(p.image), tags: p.tags || [] }))
        ));
  const loadPost = (slug) =>
    fetch('/blog/posts/' + encodeURIComponent(slug) + '.json?' + v()).then((r) => (r.ok ? r.json() : Promise.reject(r.status)));

  /* ---------- Pieces ---------- */
  const meta = (p) => `
    <div class="post-meta">
      <img src="${AVATAR}" alt="" class="post-avatar" width="36" height="36" loading="lazy">
      <div>
        <strong>${esc(p.author || 'Devraj Bhatta')}</strong>
        <span><time datetime="${esc(p.date)}">${fmtDate(p.date)}</time> · ${p.readTime || 1} min read</span>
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
        <h3 class="post-card-title"><a href="${postUrl(p)}">${esc(p.title)}</a></h3>
        <p class="post-card-desc">${esc(p.description)}</p>
        <div class="post-card-foot">
          ${meta(p)}
          <span class="post-read" aria-hidden="true">Read <i class="bx bx-right-arrow-alt"></i></span>
        </div>
      </div>
    </article>`;

  const rendered = () => document.dispatchEvent(new Event('content:rendered')); // lets ads.js fill ad slots
  const empty = (text) => `<div class="posts-empty"><i class="bx bx-edit-alt"></i><p>${text}</p></div>`;
  const skeletons = (n) => Array.from({ length: n }, () => '<div class="post-card is-skeleton"></div>').join('');

  /* ---------- Homepage ---------- */
  function renderLatest(el) {
    const limit = parseInt(el.getAttribute('data-limit'), 10) || 3;
    if (!el.children.length) el.innerHTML = skeletons(limit);
    loadIndex()
      .then((posts) => {
        el.innerHTML = posts.length ? posts.slice(0, limit).map(card).join('') : empty('New posts are on the way.');
        rendered();
      })
      .catch(() => (el.innerHTML = empty('New posts are on the way.')));
  }

  /* ---------- Blog page ---------- */
  function renderBlogPage(root) {
    const grid = $('[data-posts="all"]', root);
    const catsEl = $('[data-blog-cats]', root);
    const countEl = $('[data-blog-count]', root);
    const searchEl = $('[data-blog-search]', root);
    const moreBtn = $('[data-blog-more]', root);
    const params = new URLSearchParams(location.search);
    const state = { category: params.get('category') || '', tag: params.get('tag') || '', q: params.get('q') || '', shown: PAGE_SIZE };
    let posts = [];
    if (searchEl) searchEl.value = state.q;
    if (!grid.children.length) grid.innerHTML = skeletons(3);

    const syncUrl = () => {
      const url = new URL(location.href);
      ['category', 'tag', 'q'].forEach((k) => (state[k] ? url.searchParams.set(k, state[k]) : url.searchParams.delete(k)));
      history.replaceState(null, '', url);
    };

    const drawCats = () => {
      const counts = {};
      posts.forEach((p) => p.category && (counts[p.category] = (counts[p.category] || 0) + 1));
      const cats = Object.keys(counts).sort();
      catsEl.hidden = cats.length < 2;
      catsEl.innerHTML =
        `<button type="button" class="tag-chip${state.category ? '' : ' active'}" data-cat="">All</button>` +
        cats.map((c) => `<button type="button" class="tag-chip${c === state.category ? ' active' : ''}" data-cat="${esc(c)}">${esc(c)}</button>`).join('');
    };

    const draw = () => {
      const q = state.q.toLowerCase();
      const list = posts.filter(
        (p) =>
          (!state.category || p.category === state.category) &&
          (!state.tag || p.tags.includes(state.tag)) &&
          (!q || [p.title, p.description, p.category, p.tags.join(' ')].join(' ').toLowerCase().includes(q))
      );
      if (!posts.length) {
        grid.innerHTML = empty('No posts yet. New articles are on the way.');
      } else {
        const cards = list.slice(0, state.shown).map(card);
        if (cards.length > 6) cards.splice(6, 0, '<div class="ad-slot ad-infeed" data-ad="in-feed"></div>');
        grid.innerHTML = cards.length ? cards.join('') : empty('No posts match that. Try another search or category.');
      }
      rendered();
      moreBtn.hidden = list.length <= state.shown;
      const filtered = state.category || state.tag || state.q;
      countEl.hidden = !posts.length;
      countEl.innerHTML =
        `${list.length} ${list.length === 1 ? 'post' : 'posts'}` +
        (state.tag ? ` tagged <strong>#${esc(state.tag)}</strong>` : '') +
        (filtered ? ` <button type="button" class="blog-clear" data-blog-clear>Clear</button>` : '');
    };

    catsEl.addEventListener('click', (e) => {
      const b = e.target.closest('[data-cat]');
      if (!b) return;
      state.category = b.getAttribute('data-cat');
      state.shown = PAGE_SIZE;
      syncUrl();
      drawCats();
      draw();
    });
    let t;
    searchEl.addEventListener('input', () => {
      clearTimeout(t);
      t = setTimeout(() => {
        state.q = searchEl.value.trim();
        state.shown = PAGE_SIZE;
        syncUrl();
        draw();
      }, 150);
    });
    moreBtn.addEventListener('click', () => {
      state.shown += PAGE_SIZE;
      draw();
    });
    root.addEventListener('click', (e) => {
      if (!e.target.closest('[data-blog-clear]')) return;
      Object.assign(state, { category: '', tag: '', q: '', shown: PAGE_SIZE });
      searchEl.value = '';
      syncUrl();
      drawCats();
      draw();
    });

    loadIndex()
      .then((list) => {
        posts = list;
        drawCats();
        draw();
      })
      .catch(() => {
        posts = [];
        draw();
      });
  }

  /* ---------- Single post ---------- */
  function enhanceArticle(bodyEl) {
    const content = $('[data-post-content]', bodyEl);
    if (content) {
      // Ad slot after the 3rd paragraph: stays invisible until an ad unit is placed in it
      const paras = content.querySelectorAll(':scope > p');
      if (paras.length > 4 && !content.querySelector('.ad-in-article'))
        paras[2].insertAdjacentHTML('afterend', '<div class="ad-slot ad-in-article" data-ad="in-article"></div>');
    }
    const copy = $('.post-copy', bodyEl);
    if (copy && navigator.clipboard)
      copy.addEventListener('click', () =>
        navigator.clipboard.writeText(location.href).then(() => {
          copy.innerHTML = '<i class="bx bx-check"></i>';
          setTimeout(() => (copy.innerHTML = '<i class="bx bx-link"></i>'), 1800);
        })
      );
  }

  function renderPostPage(root) {
    // Static page built by GitHub Actions: content is already in the HTML
    if (root.hasAttribute('data-prerendered')) {
      enhanceArticle($('[data-post-body]', root));
      rendered();
      return;
    }
    const slug = new URLSearchParams(location.search).get('slug') || '';
    const heroEl = $('[data-post-hero]', root);
    const bodyEl = $('[data-post-body]', root);
    const moreGrid = $('[data-post-more]');
    const moreWrap = $('[data-post-more-wrap]');

    Promise.all([loadIndex().catch(() => []), loadPost(slug)])
      .then(([index, full]) => {
        if (full.draft) throw new Error('draft');
        const words = String(full.body || '').trim().split(/\s+/).length;
        const p = Object.assign({ readTime: Math.max(1, Math.round(words / 200)) }, index.find((x) => x.slug === slug) || {}, full, {
          slug,
          image: imgSrc(full.image),
          tags: full.tags || [],
        });
        setMeta(p);

        heroEl.innerHTML = `
          <nav class="post-breadcrumb" aria-label="Breadcrumb">
            <a href="/">Home</a><i class="bx bx-chevron-right"></i><a href="/blog.html">Blog</a>
            ${p.category ? `<i class="bx bx-chevron-right"></i><a href="${blogUrl('category', p.category)}">${esc(p.category)}</a>` : ''}
          </nav>
          <h1>${esc(p.title)}</h1>
          ${p.description ? `<p class="post-lead">${esc(p.description)}</p>` : ''}
          ${meta(p)}`;

        let html = '<p>' + esc(p.body).replace(/\n{2,}/g, '</p><p>') + '</p>';
        if (window.marked) {
          html = window.marked.parse(p.body || '');
          if (window.DOMPurify) html = window.DOMPurify.sanitize(html);
        }
        const sources = (p.sources || []).filter((s) => s && s.url);
        const shareUrl = encodeURIComponent(SITE + postUrl(p));
        const shareText = encodeURIComponent(p.title);

        bodyEl.innerHTML = `
          <figure class="post-cover"><img src="${esc(p.image)}" alt="${esc(p.title)}" decoding="async"></figure>
          <div class="post-content" data-post-content>${html}</div>
          ${sources.length ? `
          <section class="post-sources" aria-labelledby="sources-title">
            <h2 id="sources-title"><i class="bx bx-book-bookmark"></i> Sources</h2>
            <ol>${sources.map((s) => `<li><a href="${esc(s.url)}" target="_blank" rel="noopener nofollow">${esc(s.title || s.url)}</a></li>`).join('')}</ol>
          </section>` : ''}
          ${p.tags.length ? `<div class="post-tags post-tags-footer">${p.tags.map((t) => `<a class="post-tag" href="${blogUrl('tag', t)}">#${esc(t)}</a>`).join('')}</div>` : ''}
          <div class="post-share">
            <span>Share</span>
            <a href="https://www.linkedin.com/sharing/share-offsite/?url=${shareUrl}" target="_blank" rel="noopener" aria-label="Share on LinkedIn"><i class="bx bxl-linkedin"></i></a>
            <a href="https://x.com/intent/tweet?url=${shareUrl}&text=${shareText}" target="_blank" rel="noopener" aria-label="Share on X"><i class="bx bxl-twitter"></i></a>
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

        const content = $('[data-post-content]', bodyEl);
        content.querySelectorAll('a[href^="http"]').forEach((a) => {
          a.target = '_blank';
          a.rel = 'noopener';
        });
        content.querySelectorAll('img').forEach((img) => {
          img.loading = 'lazy';
          img.decoding = 'async';
        });
        enhanceArticle(bodyEl);

        // Related posts: same category first, then shared tags
        const score = (x) => (x.category === p.category ? 2 : 0) + x.tags.filter((t) => p.tags.includes(t)).length;
        const related = index.filter((x) => x.slug !== slug).map((x) => [score(x), x]).sort((a, b) => b[0] - a[0]).slice(0, 3).map((x) => x[1]);
        if (related.length && moreGrid && moreWrap) {
          moreGrid.innerHTML = related.map(card).join('');
          moreWrap.hidden = false;
        }
        rendered();
      })
      .catch(() => {
        document.title = 'Post not found | Devraj Bhatta';
        const robots = document.querySelector('meta[name="robots"]');
        if (robots) robots.setAttribute('content', 'noindex');
        heroEl.innerHTML = `<h1>Post not found</h1><p class="post-lead">It may have moved or been unpublished.</p>`;
        bodyEl.innerHTML = `<a class="posts-more-btn" href="/blog.html">Browse all posts <i class="bx bx-right-arrow-alt"></i></a>`;
      });
  }

  function setMeta(p) {
    document.title = p.title + ' | Devraj Bhatta';
    const url = SITE + postUrl(p);
    const img = /^https?:/.test(p.image) ? p.image : SITE + p.image;
    const set = (attr, key, val) => {
      let m = document.querySelector(`meta[${attr}="${key}"]`);
      if (!m) {
        m = document.createElement('meta');
        m.setAttribute(attr, key);
        document.head.appendChild(m);
      }
      m.setAttribute('content', val);
    };
    set('name', 'description', p.description || '');
    set('property', 'og:type', 'article');
    set('property', 'og:title', p.title);
    set('property', 'og:description', p.description || '');
    set('property', 'og:url', url);
    set('property', 'og:image', img);
    set('name', 'twitter:card', 'summary_large_image');
    set('name', 'twitter:title', p.title);
    set('name', 'twitter:description', p.description || '');
    set('name', 'twitter:image', img);
    let canon = document.querySelector('link[rel="canonical"]');
    if (!canon) {
      canon = document.createElement('link');
      canon.rel = 'canonical';
      document.head.appendChild(canon);
    }
    canon.href = url;
    const ld = document.createElement('script');
    ld.type = 'application/ld+json';
    ld.textContent = JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'BlogPosting',
      headline: p.title,
      description: p.description,
      image: img,
      datePublished: p.date,
      dateModified: p.date,
      author: { '@type': 'Person', name: p.author || 'Devraj Bhatta', url: SITE + '/' },
      publisher: { '@type': 'Person', name: 'Devraj Bhatta', url: SITE + '/' },
      mainEntityOfPage: url,
      keywords: (p.tags || []).join(', '),
      articleSection: p.category,
    });
    document.head.appendChild(ld);
  }

  document.querySelectorAll('[data-posts="latest"]').forEach(renderLatest);
  document.querySelectorAll('[data-blog-page]').forEach(renderBlogPage);
  document.querySelectorAll('[data-post-page]').forEach(renderPostPage);
})();
