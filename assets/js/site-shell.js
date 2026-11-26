/**
 * Shared page shell for pages other than the homepage (blog.html, post.html):
 * mobile nav toggle and the back-to-top button, matching the homepage.
 */
(function () {
  'use strict';

  const body = document.body;
  const toggle = document.querySelector('.mobile-nav-toggle');

  const closeMenu = () => {
    if (!body.classList.contains('mobile-nav-active')) return;
    body.classList.remove('mobile-nav-active');
    toggle.classList.add('bi-list');
    toggle.classList.remove('bi-x');
  };

  if (toggle) {
    toggle.addEventListener('click', () => {
      body.classList.toggle('mobile-nav-active');
      toggle.classList.toggle('bi-list');
      toggle.classList.toggle('bi-x');
    });
    document.querySelectorAll('#navbar a').forEach((a) => a.addEventListener('click', closeMenu));
  }

  const backToTop = document.querySelector('.back-to-top');
  if (backToTop) {
    const update = () => backToTop.classList.toggle('active', window.scrollY > 100);
    window.addEventListener('scroll', update, { passive: true });
    update();
    backToTop.addEventListener('click', (e) => {
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }
})();
