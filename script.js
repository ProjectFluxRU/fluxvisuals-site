/* ============================================================
   FluxVisuals — прелоадер + FLIP-перелёт яблочка, i18n,
   плавный FAQ-аккордеон, scroll-reveal.
   Анимируются только transform/opacity (GPU-compositor).
   ============================================================ */
(() => {
  'use strict';

  const MIN_PRELOAD_MS = 1500;   // минимальное время прелоадера
  const t0 = performance.now();

  /* ---------- i18n ---------- */
  const applyLang = (lang) => {
    document.documentElement.lang = lang;
    document.querySelectorAll('[data-ru]').forEach(el => {
      const v = el.getAttribute('data-' + lang);
      if (v) el.textContent = v;
    });
    document.querySelectorAll('.lang-btn').forEach(b =>
      b.classList.toggle('act', b.dataset.lang === lang));
    try { localStorage.setItem('fw-lang', lang); } catch (_) {}
  };

  document.getElementById('lang').addEventListener('click', (e) => {
    const btn = e.target.closest('.lang-btn');
    if (btn) applyLang(btn.dataset.lang);
  });

  let saved = 'ru';
  try { saved = localStorage.getItem('fw-lang') || 'ru'; } catch (_) {}
  applyLang(saved);

  /* ---------- Scroll-reveal секций ---------- */
  const io = new IntersectionObserver((entries) => {
    entries.forEach(en => {
      if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
    });
  }, { threshold: .12, rootMargin: '0px 0px -40px 0px' });
  document.querySelectorAll('.sec .reveal, .sec-title.reveal').forEach(el => io.observe(el));

  /* ---------- FAQ: плавный аккордеон ---------- */
  const faqs = Array.from(document.querySelectorAll('.faq'));
  faqs.forEach(f => {
    const q = f.querySelector('.faq-q');
    q.addEventListener('click', () => {
      const willOpen = !f.classList.contains('open');
      faqs.forEach(o => {
        o.classList.remove('open');
        o.querySelector('.faq-q').setAttribute('aria-expanded', 'false');
      });
      if (willOpen) {
        f.classList.add('open');
        q.setAttribute('aria-expanded', 'true');
      }
    });
  });

  /* ---------- Этапы 1-3: прелоадер и перелёт яблочка ---------- */
  const preloader = document.getElementById('preloader');
  const preBg     = preloader.querySelector('.pre-bg');
  const preGlow   = preloader.querySelector('.pre-glow');
  const prelogo   = document.getElementById('prelogo');
  const happle    = document.getElementById('happle');

  const revealHero = () => {
    document.querySelectorAll('.hero .reveal').forEach((el, i) => {
      setTimeout(() => el.classList.add('in'), 120 + i * 160);
    });
  };

  const finishFlight = () => {
    // Яблочко встало на своё место: меняем летающее на штатное и убираем прелоадер
    happle.classList.add('landed');
    prelogo.style.opacity = '0';
    setTimeout(() => preloader.remove(), 100);
    revealHero();
  };

  const startFlight = () => {
    // 1) Фон загрузки растворяется САМ ПО СЕБЕ, яблоко остаётся видно
    preBg.classList.add('out');
    preGlow.style.transition = 'opacity .4s ease';
    preGlow.style.opacity = '0';

    // 2) FLIP: летим из центра экрана точно в координаты яблока в Hero
    const from = prelogo.getBoundingClientRect();
    const to   = happle.getBoundingClientRect();
    const dx = (to.left + to.width  / 2) - (from.left + from.width  / 2);
    const dy = (to.top  + to.height / 2) - (from.top  + from.height / 2);
    const s  = to.width / from.width;

    // отдаём кадр браузеру, чтобы стартовая позиция зафиксировалась до транзишена
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        prelogo.classList.add('flying');
        prelogo.style.transition = 'transform .85s cubic-bezier(.5, .05, .2, 1)';
        // принудительный reflow: гарантируем, что transition уже применён,
        // прежде чем менять transform — иначе браузер мог бы «тпхнуть» без анимации
        void prelogo.offsetWidth;
        prelogo.style.transform  = 'translate(' + dx + 'px,' + dy + 'px) scale(' + s + ')';

        let done = false;
        const once = () => { if (!done) { done = true; finishFlight(); } };
        prelogo.addEventListener('transitionend', (e) => {
          if (e.propertyName === 'transform') once();
        });
        setTimeout(once, 1100); // страховка, если transitionend не сработал
      });
    });
  };

  const skip = () => {
    happle.classList.add('landed');
    preloader.remove();
    document.querySelectorAll('.reveal').forEach(el => el.classList.add('in'));
  };

  const begin = () => {
    const wait = Math.max(0, MIN_PRELOAD_MS - (performance.now() - t0));
    // Сцена входа — визитная карточка сайта: проигрываем всегда,
    // независимо от системного prefers-reduced-motion
    setTimeout(startFlight, wait);
  };

  if (prelogo.complete) begin();
  else {
    prelogo.addEventListener('load', begin, { once: true });
    prelogo.addEventListener('error', skip, { once: true });
  }
})();
