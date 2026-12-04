(function () {
  'use strict';
  var page = document.body.dataset.page || '';
  var member = ['dashboard', 'transactions', 'manage'].indexOf(page) > -1;
  var user = sessionStorage.getItem('bengUser');

  // Demo-only gate: a real app must enforce sessions on the server.
  if (member && !user) { location.replace('login.html'); return; }

  var links = user
    ? [['dashboard.html', 'Dashboard', 'dashboard'], ['transactions.html', 'Transactions', 'transactions'], ['manage.html', 'Account', 'manage'], ['#logout', 'Log out', '', 'nav-cta']]
    : [['index.html', 'Home', 'home'], ['index.html#services', 'Services', ''], ['contact.html', 'Contact', 'contact'], ['login.html', 'Log in', 'login', 'nav-cta']];

  var nav = links.map(function (l) {
    return '<li><a href="' + l[0] + '"' + (l[2] === page ? ' aria-current="page"' : '') + (l[3] ? ' class="' + l[3] + '"' : '') + '>' + l[1] + '</a></li>';
  }).join('');

  document.body.insertAdjacentHTML('afterbegin',
    '<a class="skip" href="#main">Skip to content</a><header class="site-header"><div class="container">' +
    '<a class="brand" href="index.html"><span>B</span>Beng Bank</a>' +
    '<button class="menu-btn" aria-expanded="false" aria-controls="nav">Menu</button>' +
    '<nav class="nav" id="nav" aria-label="Main"><ul>' + nav + '</ul></nav></div></header>');
  document.body.insertAdjacentHTML('beforeend',
    '<footer class="site-footer"><div class="container"><p>&copy; ' + new Date().getFullYear() +
    ' Beng Bank. All rights reserved.</p><p><a href="contact.html">Support</a><a href="#">Privacy</a><a href="#">Terms</a></p></div></footer>');

  var btn = document.querySelector('.menu-btn'), navEl = document.getElementById('nav');
  btn.addEventListener('click', function () {
    btn.setAttribute('aria-expanded', navEl.classList.toggle('open'));
  });
  navEl.addEventListener('click', function (e) {
    if (e.target.getAttribute('href') === '#logout') { e.preventDefault(); sessionStorage.removeItem('bengUser'); location.href = 'login.html'; }
  });

  var items = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { threshold: .12 });
    items.forEach(function (el, i) { el.style.transitionDelay = (i % 3) * 90 + 'ms'; io.observe(el); });
  } else items.forEach(function (el) { el.classList.add('in'); });

  function setErr(input, msg) {
    var e = document.getElementById(input.id + '-err');
    input.setAttribute('aria-invalid', msg ? 'true' : 'false');
    if (e) e.textContent = msg || '';
    return !msg;
  }
  function note(form, type, msg) {
    var n = form.querySelector('.notice'); n.className = 'notice show ' + type; n.textContent = msg;
  }
  var emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  document.querySelectorAll('form[data-form]').forEach(function (form) {
    form.setAttribute('novalidate', '');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var ok = true, kind = form.dataset.form;
      form.querySelectorAll('input:not([readonly]),textarea').forEach(function (f) {
        var v = f.value.trim(), m = '';
        if (f.hasAttribute('data-req') && !v) m = 'This field is required.';
        else if (v && f.type === 'email' && !emailRe.test(v)) m = 'Enter a valid email address.';
        else if (v && f.dataset.min && v.length < +f.dataset.min) m = 'Use at least ' + f.dataset.min + ' characters.';
        ok = setErr(f, m) && ok;
      });
      if (!ok) return note(form, 'bad', 'Please fix the highlighted fields.');
      if (kind === 'login') { sessionStorage.setItem('bengUser', form.username.value.trim()); location.href = 'dashboard.html'; }
      else if (kind === 'contact') { form.reset(); note(form, 'ok', 'Thanks! Your message has been sent. We reply within one business day.'); }
      else { form.password.value = ''; note(form, 'ok', 'Your details have been updated.'); }
    });
    form.addEventListener('input', function (e) { if (e.target.getAttribute('aria-invalid') === 'true') setErr(e.target, ''); });
  });

  var q = document.getElementById('q'), type = document.getElementById('type');
  function filter() {
    var s = q.value.toLowerCase(), t = type.value, shown = 0;
    document.querySelectorAll('#txn-body tr').forEach(function (r) {
      var show = (!s || r.textContent.toLowerCase().indexOf(s) > -1) && (!t || r.dataset.type === t);
      r.hidden = !show; if (show) shown++;
    });
    document.getElementById('empty').hidden = shown > 0;
  }
  if (q) { q.addEventListener('input', filter); type.addEventListener('change', filter); }

  var who = document.querySelector('[data-user]');
  if (who && user) who.textContent = user;
})();
