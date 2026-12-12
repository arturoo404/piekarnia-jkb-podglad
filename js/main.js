// Piekarnia JKB – menu mobilne, ruch przy przewijaniu i wysyłka formularza bez przeładowania.
// Bez JS strona i formularz działają normalnie (zwykły POST).
(function () {
  'use strict';

  // --- menu mobilne ---
  var toggle = document.querySelector('.nav-toggle');
  var nav = document.getElementById('nav');
  if (toggle && nav) {
    var setOpen = function (open) {
      nav.classList.toggle('open', open);
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    };
    toggle.addEventListener('click', function () {
      setOpen(!nav.classList.contains('open'));
    });
    nav.addEventListener('click', function (e) {
      if (e.target.closest('a')) setOpen(false);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && nav.classList.contains('open')) { setOpen(false); toggle.focus(); }
    });
  }

  // --- ruch: pojawianie się przy przewijaniu i lekki paralaks zdjęć ---
  // Bez JS albo przy włączonym w systemie „ogranicz ruch” wszystko jest od razu widoczne.
  var still = !window.matchMedia || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var topBar = document.querySelector('.top');
  if (!still && 'IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      var k = 0;
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        // Elementy, które wchodzą razem, pojawiają się po kolei.
        en.target.style.setProperty('--rv-d', Math.min(k++, 5) * 90 + 'ms');
        en.target.classList.add('rv-in');
        io.unobserve(en.target);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.1 });

    var mark = function (sel, kind) {
      document.querySelectorAll(sel).forEach(function (el) {
        // Ukrywamy tylko to, czego jeszcze nie widać – treść nie mruga przy wczytaniu.
        if (el.getBoundingClientRect().top < window.innerHeight) return;
        el.classList.add('rv', 'rv-' + kind);
        io.observe(el);
      });
    };
    mark('.zwroty-txt, .piec-img, .piec-txt, .sec-head, .shot, .who, .kierunki > div, .dalej, .start h2, .steps > li, .terms-box, ' +
         '.onas-img, .onas-in > div, .faq > h2, .faq-list > details, .kontakt-txt, .foot-info', 'up');
    mark('.slip, .sheet, .form, .foot-map', 'paper');
  }

  var hero = document.querySelector('.hero');
  var heroBg = document.querySelector('.hero-bg');
  var frames = still ? [] : Array.prototype.slice.call(document.querySelectorAll('[data-px]'));
  var ticking = false;
  var onFrame = function () {
    ticking = false;
    var y = window.pageYOffset;
    var vh = window.innerHeight;
    if (topBar) topBar.classList.toggle('is-scrolled', y > 8);
    if (still) return;
    // Tło hero przesuwa się wolniej niż strona.
    if (hero && heroBg && y < hero.offsetHeight) heroBg.style.setProperty('--py', (y * 0.3).toFixed(1) + 'px');
    frames.forEach(function (box) {
      var r = box.getBoundingClientRect();
      if (r.bottom < 0 || r.top > vh) return;
      // p = 1 gdy ramka wchodzi od dołu, -1 gdy wychodzi górą; zdjęcie przesuwa się o maks. 5% wysokości ramki.
      var p = (r.top + r.height / 2 - vh / 2) / (vh / 2 + r.height / 2);
      box.style.setProperty('--py', (-p * r.height * 0.05).toFixed(1) + 'px');
    });
  };
  var onScroll = function () {
    if (!ticking) { ticking = true; window.requestAnimationFrame(onFrame); }
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll, { passive: true });
  onFrame();

  // --- mapa Google dopiero po kliknięciu (do tego czasu nic nie łączy się z Google) ---
  // Bez JS link po prostu otwiera Mapy Google w nowej karcie.
  var mapBox = document.querySelector('.map-box');
  if (mapBox) {
    mapBox.addEventListener('click', function (e) {
      if (e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      var live = document.createElement('div');
      live.className = 'map-box is-live';
      var frame = document.createElement('iframe');
      frame.src = 'https://maps.google.com/maps?q=' + encodeURIComponent('Podbory 17, 32-050 Skawina') + '&hl=pl&z=15&output=embed';
      frame.title = 'Mapa Google: Piekarnia JKB, ul. Podbory 17, 32-050 Skawina';
      frame.setAttribute('referrerpolicy', 'strict-origin-when-cross-origin');
      live.appendChild(frame);
      mapBox.parentNode.replaceChild(live, mapBox);
      var cap = document.querySelector('.map-cap');
      if (cap) cap.querySelectorAll('.map-src, .map-note').forEach(function (el) { el.hidden = true; });
      frame.focus();
    });
  }

  // Przycisk „Zapytaj o piec” zaznacza od razu pole o piecu w formularzu.
  document.addEventListener('click', function (e) {
    if (e.target.closest('[data-piec]')) {
      var cb = document.getElementById('piec');
      if (cb) cb.checked = true;
    }
  });

  // --- formularz ---
  var form = document.querySelector('.form');
  if (!form || !window.fetch || !window.FormData) return;

  var msg = form.querySelector('.form-msg');
  var done = document.querySelector('.form-done');
  var btn = form.querySelector('button[type="submit"]');
  var btnText = btn.textContent;

  var rules = {
    lokal: function (v) { return v.trim() ? '' : 'Podaj nazwę lokalu.'; },
    rodzaj: function (v) { return v ? '' : 'Wybierz rodzaj lokalu.'; },
    miejscowosc: function (v) { return v.trim() ? '' : 'Podaj miejscowość lub dzielnicę.'; },
    imie: function (v) { return v.trim() ? '' : 'Podaj imię.'; },
    telefon: function (v) {
      var main = v.trim().replace(/\s*(?:wew\.?|w\.)\s*\d{1,5}$/i, '');
      var d = main.replace(/\D/g, '');
      return (/^\+?[\d\s\-().\/]+$/.test(main) && d.length >= 9 && d.length <= 15) ? '' : 'Podaj poprawny numer telefonu.';
    },
    email: function (v) {
      v = v.trim();
      // Jak na serwerze: bez polskich znaków w adresie, bez spacji i znaków specjalnych.
      return (!v || /^[A-Za-z0-9.!#$%&'*+\/=?^_`{|}~-]+@[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?)+$/.test(v)) ? '' : 'Podaj poprawny e-mail albo zostaw puste.';
    },
    zgoda: function (v, el) { return el.checked ? '' : 'Zaznacz zgodę, żebyśmy mogli się z Tobą skontaktować.'; }
  };

  function showError(name, text) {
    var el = form.elements[name];
    var box = document.getElementById(name + '-err');
    if (!el || !box) return;
    box.textContent = text || '';
    if (text) {
      el.setAttribute('aria-invalid', 'true');
      el.setAttribute('aria-describedby', name + '-err');
    } else {
      el.removeAttribute('aria-invalid');
      el.removeAttribute('aria-describedby');
    }
  }

  function showMsg(text) {
    msg.textContent = text || '';
    msg.hidden = !text;
  }

  function validate() {
    var first = null;
    Object.keys(rules).forEach(function (name) {
      var el = form.elements[name];
      var err = rules[name](el.value || '', el);
      showError(name, err);
      if (err && !first) first = el;
    });
    return first;
  }

  // Czyść błąd pola, gdy użytkownik je poprawia.
  form.addEventListener('input', function (e) {
    var name = e.target.name;
    if (rules[name] && e.target.getAttribute('aria-invalid') === 'true') {
      showError(name, rules[name](e.target.value || '', e.target));
    }
  });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    showMsg('');
    var first = validate();
    if (first) { first.focus(); return; }

    btn.disabled = true;
    btn.textContent = 'Wysyłanie…';

    fetch(form.action, {
      method: 'POST',
      body: new FormData(form),
      headers: { 'Accept': 'application/json' },
      credentials: 'same-origin'
    })
      .then(function (r) {
        return r.json().catch(function () { return { ok: false }; });
      })
      .then(function (res) {
        if (res && res.ok) {
          form.hidden = true;
          done.hidden = false;
          done.focus();
          return;
        }
        var errs = (res && res.errors) || {};
        var firstBad = null;
        Object.keys(errs).forEach(function (name) {
          showError(name, errs[name]);
          if (!firstBad && form.elements[name]) firstBad = form.elements[name];
        });
        showMsg((res && res.message) || 'Nie udało się wysłać zgłoszenia. Zadzwoń: 504 670 529.');
        if (firstBad) { firstBad.focus(); } else { msg.focus(); }
      })
      .catch(function () {
        showMsg('Brak połączenia. Spróbuj ponownie albo zadzwoń: 504 670 529.');
      })
      .then(function () {
        btn.disabled = false;
        btn.textContent = btnText;
      });
  });
})();
