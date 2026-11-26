/**
 * Reading progress line at the very top of the page.
 * On post pages it tracks the article; elsewhere it tracks the whole page.
 */
(function () {
  'use strict';
  const bar = document.createElement('div');
  bar.className = 'read-progress';
  bar.setAttribute('aria-hidden', 'true');
  bar.innerHTML = '<span></span>';
  document.body.appendChild(bar);
  const fill = bar.firstElementChild;

  let ticking = false;
  const update = () => {
    ticking = false;
    const article = document.querySelector('[data-post-content]');
    let p;
    if (article) {
      const r = article.getBoundingClientRect();
      p = (window.innerHeight * 0.6 - r.top) / Math.max(1, r.height);
    } else {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      p = max > 0 ? window.scrollY / max : 0;
    }
    p = Math.min(1, Math.max(0, p));
    fill.style.transform = `scaleX(${p.toFixed(4)})`;
  };
  const onScroll = () => {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(update);
    }
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  update();
})();
