/**
 * Google AdSense, switched on from one place.
 *
 * Before approval: leave enabled = false. The site only carries the
 * verification meta tag + /ads.txt, so no ad script slows pages down.
 *
 * After approval:
 *   1. set enabled: true
 *   2. (optional) paste ad-unit IDs into `slots` for fixed placements.
 *      Leave a slot empty to let Auto ads decide placements instead.
 */
window.SITE_ADS = {
  enabled: false,
  client: 'ca-pub-9245375599469429',
  slots: {
    'blog-top': '',   // blog page, under the search bar
    'in-feed': '',    // blog page, between post cards
    'in-article': '', // inside a post, after the 3rd paragraph
    'post-end': '',   // end of a post, before related posts
  },
};

(function () {
  'use strict';
  const cfg = window.SITE_ADS;
  if (!cfg || !cfg.enabled || !cfg.client) return;

  let loaded = false;
  const loadScript = () => {
    if (loaded) return;
    loaded = true;
    const s = document.createElement('script');
    s.async = true;
    s.crossOrigin = 'anonymous';
    s.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' + encodeURIComponent(cfg.client);
    document.head.appendChild(s);
  };

  const fill = () => {
    loadScript(); // also enables Auto ads if they're switched on in AdSense
    document.querySelectorAll('.ad-slot[data-ad]:not([data-filled])').forEach((el) => {
      const id = cfg.slots[el.getAttribute('data-ad')];
      if (!id) return;
      el.setAttribute('data-filled', '');
      el.innerHTML =
        `<ins class="adsbygoogle" style="display:block" data-ad-client="${cfg.client}" data-ad-slot="${id}"` +
        ` data-ad-format="auto" data-full-width-responsive="true"></ins>`;
      (window.adsbygoogle = window.adsbygoogle || []).push({});
    });
  };

  // Blog content is rendered by posts.js, which announces "content:rendered"
  document.addEventListener('content:rendered', fill);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fill);
  else fill();
})();
