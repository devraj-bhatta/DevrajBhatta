/**
 * Blog renderer for a static site.
 * All posts live in /blog/posts.json. This script renders them in three places:
 *   [data-posts="latest"]  → homepage cards (use data-limit="3")
 *   [data-posts="all"]     → blog.html list, with #tag filter + search
 *   [data-post-single]     → post.html?slug=... full article
 * Post bodies are Markdown (rendered with marked + DOMPurify when present).
 */
(function () {
  'use strict';

  const POSTS_URL = '/blog/posts.json';
  const AVATAR = '/assets/img/favicon.png';

  const esc = (s) =>
    String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmtDate = (d) =>
    new Date(d + 'T00:00:00').toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
  const readTime = (body) => Math.max(1, Math.round(String(body || '').trim().split(/\s+/).length / 200));
  const postUrl = (p) => '/post.html?slug=' + encodeURIComponent(p.slug);
  const slugify = (t) =>
    String(t || '')
      .toLowerCase()
      .normalize('NFKD')
      .replace(/[̀-ͯ]/g, '') // strip accents
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
  // Accept "assets/img/x.png", "/assets/img/x.png" or full https:// URLs
  const imgSrc = (src) => (!src ? '/assets/img/favicon.png' : /^(https?:)?\/\//.test(src) || src.startsWith('/') ? src : '/' + src);

  let cache = null;
  function loadPosts() {
    if (!cache) {
      cache = fetch(POSTS_URL, { cache: 'no-cache' })
        .then((r) => {
          if (!r.ok) throw new Error('HTTP ' + r.status);
          return r.json();
        })
        .then((d) =>
          (d.posts || [])
            .map((p) => Object.assign({}, p, { slug: p.slug || slugify(p.title), image: imgSrc(p.image) }))
            .filter((p) => p.slug && p.title && !p.draft)
            .sort((a, b) => new Date(b.date) - new Date(a.date))
        );
    }
    return cache;
  }

  const tagList = (tags, asLinks) =>
    (tags || [])
      .map((t) =>
        asLinks
          ? `<a class="post-tag" href="/blog.html?tag=${encodeURIComponent(t)}">#${esc(t)}</a>`
          : `<span class="post-tag">#${esc(t)}</span>`
      )
      .join('');

  const meta = (p) => `
    <div class="post-meta">
      <img src="${AVATAR}" alt="" class="post-avatar" width="36" height="36">
      <div>
        <strong>${esc(p.author || 'Devraj Bhatta')}</strong>
        <span><time datetime="${esc(p.date)}">${fmtDate(p.date)}</time> · ${readTime(p.body)} min read</span>
      </div>
    </div>`;

  const card = (p) => `
    <article class="post-card">
      <div class="post-card-img">
        <img src="${esc(p.image)}" alt="" loading="lazy">
      </div>
      <div class="post-card-body">
        <div class="post-tags">${tagList(p.tags)}</div>
        <h3 class="post-card-title"><a href="${postUrl(p)}">${esc(p.title)}</a></h3>
        <p class="post-card-desc">${esc(p.description)}</p>
        <div class="post-card-foot">
          ${meta(p)}
          <span class="post-read" aria-hidden="true">Read <i class="bx bx-right-arrow-alt"></i></span>
        </div>
      </div>
    </article>`;

  const message = (text) => `<p class="posts-message">${text}</p>`;
  const skeletons = (n) => Array.from({ length: n }, () => '<div class="post-card is-skeleton"></div>').join('');

  /* ---------- Homepage: latest posts ---------- */
  function renderLatest(el) {
    const limit = parseInt(el.getAttribute('data-limit'), 10) || 3;
    el.innerHTML = skeletons(limit);
    loadPosts()
      .then((posts) => {
        el.innerHTML = posts.length ? posts.slice(0, limit).map(card).join('') : message('New posts are on the way.');
      })
      .catch(() => (el.innerHTML = message('Posts could not be loaded right now.')));
  }

  /* ---------- Blog page: all posts + #tag filter + search ---------- */
  function renderAll(el) {
    const tagsEl = document.querySelector('[data-post-tags]');
    const searchEl = document.querySelector('[data-post-search]');
    const params = new URLSearchParams(location.search);
    let activeTag = params.get('tag') || '';
    let query = '';
    el.innerHTML = skeletons(6);

    loadPosts()
      .then((posts) => {
        const allTags = [...new Set(posts.flatMap((p) => p.tags || []))].sort();

        const drawTags = () => {
          if (!tagsEl) return;
          tagsEl.innerHTML =
            `<button type="button" class="tag-chip${activeTag ? '' : ' active'}" data-tag="">All</button>` +
            allTags
              .map((t) => `<button type="button" class="tag-chip${t === activeTag ? ' active' : ''}" data-tag="${esc(t)}">#${esc(t)}</button>`)
              .join('');
        };

        const draw = () => {
          const q = query.toLowerCase();
          const list = posts.filter(
            (p) =>
              (!activeTag || (p.tags || []).includes(activeTag)) &&
              (!q || (p.title + ' ' + p.description + ' ' + (p.tags || []).join(' ')).toLowerCase().includes(q))
          );
          el.innerHTML = list.length ? list.map(card).join('') : message('No posts match that. Try another tag or search.');
        };

        if (tagsEl) {
          tagsEl.addEventListener('click', (e) => {
            const b = e.target.closest('[data-tag]');
            if (!b) return;
            activeTag = b.getAttribute('data-tag');
            const url = new URL(location.href);
            activeTag ? url.searchParams.set('tag', activeTag) : url.searchParams.delete('tag');
            history.replaceState(null, '', url);
            drawTags();
            draw();
          });
        }
        if (searchEl) {
          searchEl.addEventListener('input', () => {
            query = searchEl.value.trim();
            draw();
          });
        }
        drawTags();
        draw();
      })
      .catch(() => (el.innerHTML = message('Posts could not be loaded right now.')));
  }

  /* ---------- Single post ---------- */
  function renderSingle(el) {
    const slug = new URLSearchParams(location.search).get('slug');
    loadPosts()
      .then((posts) => {
        const p = posts.find((x) => x.slug === slug);
        if (!p) {
          el.innerHTML = `<div class="post-missing"><h1>Post not found</h1><p>It may have moved or been unpublished.</p><a class="posts-more-btn" href="/blog.html">Browse all posts</a></div>`;
          return;
        }
        document.title = p.title + ' | Devraj Bhatta';
        const desc = document.querySelector('meta[name="description"]');
        if (desc) desc.setAttribute('content', p.description || '');

        let html = esc(p.body).replace(/\n{2,}/g, '</p><p>');
        html = '<p>' + html + '</p>';
        if (window.marked) {
          html = window.marked.parse(p.body || '');
          if (window.DOMPurify) html = window.DOMPurify.sanitize(html);
        }

        const more = posts.filter((x) => x.slug !== p.slug).slice(0, 3);
        const moreGrid = document.querySelector('[data-post-more]');
        const moreWrap = document.querySelector('[data-post-more-wrap]');
        if (moreGrid && moreWrap && more.length) {
          moreGrid.innerHTML = more.map(card).join('');
          moreWrap.hidden = false;
        }
        const shareUrl = encodeURIComponent(location.href);
        const shareText = encodeURIComponent(p.title);

        el.innerHTML = `
          <header class="post-header">
            <a class="post-back" href="/blog.html"><i class="bx bx-left-arrow-alt"></i> All posts</a>
            <div class="post-tags">${tagList(p.tags, true)}</div>
            <h1>${esc(p.title)}</h1>
            <p class="post-lead">${esc(p.description)}</p>
            ${meta(p)}
          </header>
          <figure class="post-cover"><img src="${esc(p.image)}" alt=""></figure>
          <div class="post-content">${html}</div>
          <footer class="post-share">
            <span>Share this post</span>
            <a href="https://www.linkedin.com/sharing/share-offsite/?url=${shareUrl}" target="_blank" rel="noopener" aria-label="Share on LinkedIn"><i class="bx bxl-linkedin"></i></a>
            <a href="https://x.com/intent/tweet?url=${shareUrl}&text=${shareText}" target="_blank" rel="noopener" aria-label="Share on X"><i class="bx bxl-twitter"></i></a>
            <a href="https://www.facebook.com/sharer/sharer.php?u=${shareUrl}" target="_blank" rel="noopener" aria-label="Share on Facebook"><i class="bx bxl-facebook"></i></a>
            <button type="button" class="post-copy" aria-label="Copy link"><i class="bx bx-link"></i></button>
          </footer>`;

        const copy = el.querySelector('.post-copy');
        if (copy && navigator.clipboard) {
          copy.addEventListener('click', () => {
            navigator.clipboard.writeText(location.href).then(() => {
              copy.innerHTML = '<i class="bx bx-check"></i>';
              setTimeout(() => (copy.innerHTML = '<i class="bx bx-link"></i>'), 1800);
            });
          });
        }
      })
      .catch(() => (el.innerHTML = message('This post could not be loaded right now.')));
  }

  document.querySelectorAll('[data-posts="latest"]').forEach(renderLatest);
  document.querySelectorAll('[data-posts="all"]').forEach(renderAll);
  document.querySelectorAll('[data-post-single]').forEach(renderSingle);
})();
