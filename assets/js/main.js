/**
 * Site script: lightweight, no dependencies.
 * Mobile nav, smooth scrolling, active nav link, back-to-top, reveal on scroll,
 * skill bars, hero pointer spotlight and a lazy-loaded LinkedIn badge.
 */
(function () {
  'use strict';

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const body = document.body;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Mobile nav ---------- */
  const toggle = $('.mobile-nav-toggle');
  const setMenu = (open) => {
    body.classList.toggle('mobile-nav-active', open);
    if (toggle) {
      toggle.classList.toggle('bx-menu', !open);
      toggle.classList.toggle('bx-x', open);
      toggle.setAttribute('aria-expanded', String(open));
    }
  };
  if (toggle) toggle.addEventListener('click', () => setMenu(!body.classList.contains('mobile-nav-active')));

  /* ---------- Smooth scroll for in-page links ---------- */
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"], a.scrollto');
    if (!a || !a.hash) return;
    const target = document.getElementById(a.hash.slice(1));
    if (!target || a.pathname !== location.pathname) return;
    e.preventDefault();
    setMenu(false);
    window.scrollTo({ top: target.offsetTop, behavior: reduceMotion ? 'auto' : 'smooth' });
    history.replaceState(null, '', a.hash);
  });

  /* ---------- Active nav link + back to top (one throttled scroll handler) ---------- */
  const navLinks = $$('#navbar .nav-link').filter((a) => a.hash && document.getElementById(a.hash.slice(1)));
  const backToTop = $('.back-to-top');
  let ticking = false;
  const onScroll = () => {
    ticking = false;
    const pos = window.scrollY + 200;
    navLinks.forEach((a) => {
      const s = document.getElementById(a.hash.slice(1));
      a.classList.toggle('active', pos >= s.offsetTop && pos <= s.offsetTop + s.offsetHeight);
    });
    if (backToTop) backToTop.classList.toggle('active', window.scrollY > 100);
  };
  window.addEventListener('scroll', () => {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(onScroll);
    }
  }, { passive: true });
  onScroll();
  if (backToTop)
    backToTop.addEventListener('click', (e) => {
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
    });

  /* ---------- Reveal on scroll ([data-aos]) + skill bars ---------- */
  const revealEls = $$('[data-aos]');
  const skills = $('.skills-content');
  const fillSkills = () =>
    $$('.progress .progress-bar').forEach((el) => (el.style.width = el.getAttribute('aria-valuenow') + '%'));

  if ('IntersectionObserver' in window && !reduceMotion) {
    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((en) => {
          if (!en.isIntersecting) return;
          en.target.classList.add('aos-animate');
          if (en.target === skills) fillSkills();
          io.unobserve(en.target);
        }),
      { rootMargin: '0px 0px -10% 0px' }
    );
    revealEls.forEach((el) => io.observe(el));
    if (skills) io.observe(skills);
  } else {
    revealEls.forEach((el) => el.classList.add('aos-animate'));
    fillSkills();
  }

  /* ---------- Hero spotlight follows the pointer ---------- */
  const hero = $('#hero');
  if (hero && !reduceMotion && window.matchMedia('(pointer: fine)').matches) {
    let raf = 0, px = 0, py = 0;
    hero.addEventListener('pointermove', (e) => {
      const r = hero.getBoundingClientRect();
      px = e.clientX - r.left;
      py = e.clientY - r.top;
      if (!raf)
        raf = requestAnimationFrame(() => {
          raf = 0;
          hero.style.setProperty('--x', px + 'px');
          hero.style.setProperty('--y', py + 'px');
        });
    });
  }

  /* ---------- Contact form: send in the background, show an inline message ---------- */
  const form = $('#form');
  if (form && window.fetch) {
    const status = $('.form-status', form);
    const button = $('[type="submit"]', form);
    const show = (text, ok) => {
      status.textContent = text;
      status.className = 'form-status ' + (ok ? 'is-success' : 'is-error');
      status.hidden = false;
    };
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!form.checkValidity()) {
        form.reportValidity();
        return;
      }
      button.disabled = true;
      button.value = 'Sending…';
      status.hidden = true;
      fetch(form.action, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } })
        .then((r) => {
          if (!r.ok) throw new Error(r.status);
          form.reset();
          show('Message sent successfully. I\'ll get back to you soon.', true);
        })
        .catch(() => show('Sorry, your message could not be sent. Please try again or email hey@devrajbhatta.com.np.', false))
        .finally(() => {
          button.disabled = false;
          button.value = 'Send Message';
        });
    });
  }

  /* ---------- LinkedIn badge: load its script only when the badge is near ---------- */
  const badge = $('.LI-profile-badge');
  if (badge && 'IntersectionObserver' in window) {
    const lio = new IntersectionObserver((entries) => {
      if (!entries[0].isIntersecting) return;
      lio.disconnect();
      const s = document.createElement('script');
      s.src = 'https://platform.linkedin.com/badges/js/profile.js';
      s.async = true;
      document.body.appendChild(s);
    }, { rootMargin: '400px' });
    lio.observe(badge);
  }
})();
