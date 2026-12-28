/* =========================================================
   Центр ездового спорта Хабаровского края — main.js
   Без зависимостей. Все обработчики — по делегированию/прямой.
   ========================================================= */
(function () {
  'use strict';

  /* ---------- Шапка при скролле ---------- */
  var header = document.getElementById('site-header');
  function onScrollHeader() {
    header.classList.toggle('scrolled', window.scrollY > 24);
  }
  window.addEventListener('scroll', onScrollHeader, { passive: true });
  onScrollHeader();

  /* ---------- Мобильное меню ---------- */
  var burger = document.getElementById('burger');
  var nav = document.getElementById('site-nav');

  function closeNav() {
    nav.classList.remove('open');
    burger.setAttribute('aria-expanded', 'false');
    burger.setAttribute('aria-label', 'Открыть меню');
  }
  function toggleNav() {
    var open = nav.classList.toggle('open');
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
  }
  burger.addEventListener('click', toggleNav);
  nav.addEventListener('click', function (e) {
    if (e.target.closest('a')) closeNav();
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') closeNav();
  });
  document.addEventListener('click', function (e) {
    if (!nav.classList.contains('open')) return;
    if (!e.target.closest('#site-nav') && !e.target.closest('#burger')) closeNav();
  });

  /* ---------- Появление блоков при скролле ---------- */
  var revealTargets = document.querySelectorAll(
    '.section-head, .card, .step, .stat, .event-card, .series, .cta-strip, ' +
    '.gallery-grid li, .accordion details, .contacts-info, .lead-form'
  );
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (reduced || !('IntersectionObserver' in window)) {
    revealTargets.forEach(function (el) { el.classList.add('in'); });
  } else {
    revealTargets.forEach(function (el) { el.classList.add('reveal'); });
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('in');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    revealTargets.forEach(function (el) { io.observe(el); });
  }

  /* ---------- FAQ: только один открытый пункт ---------- */
  var faqItems = document.querySelectorAll('.accordion details');
  faqItems.forEach(function (item) {
    item.addEventListener('toggle', function () {
      if (!item.open) return;
      faqItems.forEach(function (other) {
        if (other !== item) other.open = false;
      });
    });
  });

  /* ---------- Лайтбокс галереи ---------- */
  var shots = Array.prototype.slice.call(document.querySelectorAll('.shot'));
  var lightbox = document.getElementById('lightbox');
  var lbImg = document.getElementById('lb-img');
  var lbCaption = document.getElementById('lb-caption');
  var lbCounter = document.getElementById('lb-counter');
  var current = -1;
  var lastFocused = null;

  function renderSlide(index) {
    var shot = shots[index];
    var full = shot.getAttribute('data-full');
    var caption = shot.getAttribute('data-caption') || '';
    lbImg.src = full;
    lbImg.alt = shot.querySelector('img').alt;
    lbCaption.textContent = caption;
    lbCounter.textContent = (index + 1) + ' / ' + shots.length;
    current = index;
  }

  function openLightbox(index) {
    lastFocused = document.activeElement;
    renderSlide(index);
    lightbox.hidden = false;
    document.body.style.overflow = 'hidden';
    document.getElementById('lb-close').focus();
  }

  function closeLightbox() {
    lightbox.hidden = true;
    document.body.style.overflow = '';
    lbImg.removeAttribute('src');
    lbImg.alt = '';
    if (lastFocused) lastFocused.focus();
  }

  function step(delta) {
    if (!shots.length) return;
    var next = (current + delta + shots.length) % shots.length;
    renderSlide(next);
  }

  shots.forEach(function (shot, index) {
    shot.addEventListener('click', function () { openLightbox(index); });
    shot.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openLightbox(index);
      }
    });
  });

  document.getElementById('lb-close').addEventListener('click', closeLightbox);
  document.getElementById('lb-prev').addEventListener('click', function () { step(-1); });
  document.getElementById('lb-next').addEventListener('click', function () { step(1); });

  lightbox.addEventListener('click', function (e) {
    if (e.target === lightbox) closeLightbox();
  });

  document.addEventListener('keydown', function (e) {
    if (lightbox.hidden) return;
    if (e.key === 'Escape') closeLightbox();
    else if (e.key === 'ArrowLeft') step(-1);
    else if (e.key === 'ArrowRight') step(1);
  });

  /* Свайп */
  var touchX = null;
  lightbox.addEventListener('touchstart', function (e) {
    touchX = e.changedTouches[0].clientX;
  }, { passive: true });
  lightbox.addEventListener('touchend', function (e) {
    if (touchX === null) return;
    var dx = e.changedTouches[0].clientX - touchX;
    touchX = null;
    if (Math.abs(dx) > 50) step(dx > 0 ? -1 : 1);
  }, { passive: true });

  /* ---------- Маска телефона ---------- */
  var phone = document.getElementById('f-phone');
  var phoneDigits = '';

  function formatPhone(value) {
    var d = value.replace(/\D/g, '');
    if (d.startsWith('8')) d = '7' + d.slice(1);
    if (!d.startsWith('7')) d = '7' + d;
    d = d.slice(0, 11);

    var out = '+7';
    if (d.length > 1) out += ' (' + d.slice(1, 4);
    if (d.length >= 4) out += ')';
    if (d.length > 4) out += ' ' + d.slice(4, 7);
    if (d.length > 7) out += '-' + d.slice(7, 9);
    if (d.length > 9) out += '-' + d.slice(9, 11);
    return out.trim();
  }

  phone.addEventListener('input', function () {
    var caret = phone.selectionStart;
    var prev = phone.value;
    phone.value = formatPhone(phone.value);
    phoneDigits = phone.value.replace(/\D/g, '');
    if (caret < prev.length) phone.setSelectionRange(caret, caret);
    phone.removeAttribute('aria-invalid');
  });

  /* ---------- Валидация и отправка формы ---------- */
  var form = document.getElementById('lead-form');
  var status = document.getElementById('form-status');
  var EMAIL = 'zayvka_sleddog27@mail.ru';

  function setError(input, message) {
    var slot = form.querySelector('[data-error-for="' + input.id + '"]');
    if (slot) slot.textContent = message || '';
    if (message) input.setAttribute('aria-invalid', 'true');
    else input.removeAttribute('aria-invalid');
  }

  function validName() {
    var v = form.name.value.trim();
    if (v.length < 2) { setError(form.name, 'Напишите имя — минимум 2 символа.'); return null; }
    setError(form.name, '');
    return v;
  }

  function validPhone() {
    var digits = phone.value.replace(/\D/g, '');
    if (digits.length !== 11) { setError(phone, 'Введите номер полностью: +7 (___) ___-__-__.'); return null; }
    setError(phone, '');
    return digits;
  }

  function validConsent() {
    if (!form.consent.checked) { setError(form.consent, 'Нужно согласие на обработку персональных данных.'); return false; }
    setError(form.consent, '');
    return true;
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    status.className = 'form-status';
    status.textContent = '';

    var name = validName();
    var phoneDigits = validPhone();
    var consent = validConsent();

    if (!name || !phoneDigits || !consent) {
      var firstInvalid = form.querySelector('[aria-invalid="true"]');
      if (firstInvalid) firstInvalid.focus();
      status.className = 'form-status err';
      status.textContent = 'Проверьте выделенные поля — не всё заполнено.';
      return;
    }

    var discipline = form.discipline.value || 'не выбрана';
    var comment = form.comment.value.trim() || '—';

    var subject = 'Заявка с сайта — Центр ездового спорта Хабаровского края';
    var body = [
      'Имя: ' + name,
      'Телефон: +' + phoneDigits,
      'Дисциплина: ' + discipline,
      'Комментарий: ' + comment
    ].join('\n');

    var href = 'mailto:' + EMAIL + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
    window.location.assign(href);

    status.className = 'form-status ok';
    status.textContent = 'Письмо подготовлено и отправляется на ' + EMAIL + '. Если почтовый клиент не открылся — напишите нам вручную.';
  });

  /* Снимаем ошибку при вводе */
  form.addEventListener('input', function (e) {
    if (e.target.matches('input, textarea, select')) e.target.removeAttribute('aria-invalid');
  });
  form.addEventListener('change', function (e) {
    if (e.target.matches('input[type="checkbox"]')) e.target.removeAttribute('aria-invalid');
  });
})();
