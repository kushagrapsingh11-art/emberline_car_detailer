/* ============================================================
   EMBERLINE — interaction & motion
   Hero side-view car: scroll down moves it forward, up reverses.
   Clean dark theme: restrained reveals, gallery, booking form.
   ============================================================ */
(() => {
  'use strict';

  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(Math.max(v, a), b);

  /* ---------- NAV: condense + mobile menu ---------- */
  const header = $('#site-header');
  const menuToggle = $('#menu-toggle');
  const mainNav = $('#main-nav');

  const setMenu = (open) => {
    mainNav.classList.toggle('is-open', open);
    menuToggle.setAttribute('aria-expanded', String(open));
    menuToggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  };
  menuToggle.addEventListener('click', () => setMenu(!mainNav.classList.contains('is-open')));
  mainNav.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape') setMenu(false); });

  const onHeaderScroll = () => header.classList.toggle('is-stuck', scrollY > 80);
  onHeaderScroll();
  addEventListener('scroll', onHeaderScroll, { passive: true });

  /* ---------- REVEALS ---------- */
  const reveals = $$('.reveal');
  if ('IntersectionObserver' in window && !RM) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry, i) => {
        if (entry.isIntersecting) {
          entry.target.style.transitionDelay = `${(i % 4) * 70}ms`;
          entry.target.classList.add('is-in');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    reveals.forEach((el) => io.observe(el));
  } else {
    reveals.forEach((el) => el.classList.add('is-in'));
  }

  /* ---------- HERO CAR: tied to scroll position ---------- */
  const hero = $('#hero');
  const stage = $('#car-stage');
  const car = $('#hero-car');

  if (!RM && hero && stage && car) {
    let ticking = false;
    let lastY = -1;

    const render = () => {
      // Down-scroll advances the car; up-scroll reverses it. No snapping back.
      const y = scrollY;
      const p = clamp(y / (innerHeight * 1.15), 0, 1);
      const x = p * 220;                 // forward movement
      const scale = 1.08 + p * 0.07;
      stage.style.transform = `translate3d(${x}px, ${p * 6}px, 0) scale(${scale})`;
      car.style.transform = `translate3d(${x * 0.12}px, 0, 0)`;
      lastY = y;
      ticking = false;
    };

    const kick = () => { if (!ticking) { ticking = true; requestAnimationFrame(render); } };
    addEventListener('scroll', kick, { passive: true });
    addEventListener('resize', kick);
    render();
  }

  /* ---------- GALLERY RAIL ---------- */
  const rail = $('#gallery-rail');
  const prev = $('#gallery-prev');
  const next = $('#gallery-next');

  if (rail && prev && next) {
    const card = $('.gallery-card', rail);
    const step = () => card ? card.getBoundingClientRect().width + 14 : 400;
    prev.addEventListener('click', () => rail.scrollBy({ left: -step(), behavior: RM ? 'auto' : 'smooth' }));
    next.addEventListener('click', () => rail.scrollBy({ left: step(), behavior: RM ? 'auto' : 'smooth' }));

    let down = false, startX = 0, startScroll = 0, moved = false;
    rail.addEventListener('pointerdown', (e) => {
      down = true; moved = false; startX = e.clientX; startScroll = rail.scrollLeft;
      rail.classList.add('is-dragging');
      rail.setPointerCapture?.(e.pointerId);
    });
    rail.addEventListener('pointermove', (e) => {
      if (!down) return;
      const dx = e.clientX - startX;
      if (Math.abs(dx) > 4) moved = true;
      rail.scrollLeft = startScroll - dx;
    });
    const endDrag = () => { down = false; rail.classList.remove('is-dragging'); };
    rail.addEventListener('pointerup', endDrag);
    rail.addEventListener('pointercancel', endDrag);
    rail.addEventListener('click', (e) => { if (moved) { e.preventDefault(); moved = false; } }, true);
  }

  /* ---------- BOOKING FORM ---------- */
  const form = $('#booking-form');
  const status = $('#form-status');
  const submitBtn = $('#submit-btn');

  $$('.package-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const pkg = btn.dataset.package;
      const select = $('#package');
      if (select && [...select.options].some((o) => o.value === pkg)) select.value = pkg;
    });
  });

  if (form && status && submitBtn) {
    const fields = ['name', 'phone', 'vehicle', 'package'];
    const validate = () => {
      let ok = true;
      fields.forEach((id) => {
        const input = $(`#${id}`);
        const err = $(`#error-${id}`);
        const value = input.value.trim();
        let msg = '';
        if (!value) msg = id === 'package' ? 'Please choose a package.' : 'This field is required.';
        else if (id === 'phone' && !/^(?:\+?\d[\d\s().-]{6,}\d|[^\s@]+@[^\s@]+\.[^\s@]+)$/.test(value)) msg = 'Enter a valid phone number or email.';
        input.classList.toggle('has-error', Boolean(msg));
        if (err) err.textContent = msg;
        if (msg) ok = false;
      });
      return ok;
    };

    fields.forEach((id) => {
      const input = $(`#${id}`);
      if (!input) return;
      input.addEventListener('input', () => {
        input.classList.remove('has-error');
        const err = $(`#error-${id}`);
        if (err) err.textContent = '';
        status.textContent = '';
        status.className = 'form-status';
      });
    });

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!validate()) {
        status.textContent = 'Please fix the highlighted fields.';
        status.className = 'form-status error';
        return;
      }
      submitBtn.classList.add('is-loading');
      submitBtn.disabled = true;
      status.textContent = '';
      setTimeout(() => {
        submitBtn.classList.remove('is-loading');
        submitBtn.disabled = false;
        status.textContent = 'Request received. We’ll contact you shortly to confirm your detail.';
        status.className = 'form-status success';
        form.reset();
      }, 900);
    });
  }
})();
