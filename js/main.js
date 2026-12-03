// Piekarnia JKB – menu mobilne i wysyłka formularza bez przeładowania.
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
