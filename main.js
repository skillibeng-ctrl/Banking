(function () {
  'use strict';

  // ---------------------------------------------------------------------------
  // Storage layer — swap internals for fetch('/api/...') later. Same API shape.
  // ---------------------------------------------------------------------------
  var store = {
    get: function (k) { try { return JSON.parse(localStorage.getItem('beng.' + k)); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem('beng.' + k, JSON.stringify(v)); } catch (e) {} },
    del: function (k) { try { localStorage.removeItem('beng.' + k); } catch (e) {} }
  };

  function delay(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

  var demoTransactions = [
    { id: 'TX-1049', date: '2025-04-01', type: 'deposit',    desc: 'Deposit',    amount: 200,  status: 'completed' },
    { id: 'TX-1048', date: '2025-03-29', type: 'withdrawal', desc: 'Withdrawal', amount: -50,  status: 'completed' },
    { id: 'TX-1047', date: '2025-03-25', type: 'deposit',    desc: 'Deposit',    amount: 300,  status: 'completed' },
    { id: 'TX-1046', date: '2025-03-22', type: 'deposit',    desc: 'Payroll',    amount: 1200, status: 'pending' }
  ];

  // Stub API — replace bodies with real fetch() calls when backend exists.
  var api = {
    me: function () {
      return delay(120).then(function () {
        var u = store.get('user');
        if (!u) throw { code: 401, message: 'Not signed in.' };
        return u;
      });
    },
    login: function (username, password) {
      return delay(320).then(function () {
        if (!username || !password) throw { code: 400, message: 'Missing credentials.' };
        var existing = store.get('user');
        var displayName = username.trim().replace(/[._-]+/g, ' ').replace(/\b\w/g, function (c) { return c.toUpperCase(); });
        var user = {
          name: existing && existing.name ? existing.name : displayName,
          username: username,
          email: existing && existing.email ? existing.email : username.toLowerCase().replace(/\s+/g, '.') + '@example.com',
          lastLogin: new Date().toISOString(),
          balance: existing ? existing.balance : 5320.00,
          available: existing ? existing.available : 5120.00,
          account: '•••• 4821'
        };
        store.set('user', user);
        return user;
      });
    },
    logout: function () { store.del('user'); return delay(60); },
    balance: function () {
      return delay(180).then(function () {
        var u = store.get('user');
        if (!u) throw { code: 401, message: 'Not signed in.' };
        return { current: u.balance, available: u.available, asOf: new Date().toISOString() };
      });
    },
    transactions: function () {
      return delay(160).then(function () {
        var u = store.get('user');
        if (!u) throw { code: 401, message: 'Not signed in.' };
        var rows = store.get('transactions') || demoTransactions.map(function (row) {
          return Object.assign({}, row);
        });
        var running = 0;
        rows.forEach(function (r) { running += r.amount; r.balance = running; });
        return rows;
      });
    },
    transfer: function (recipient, amount) {
      return delay(500).then(function () {
        var u = store.get('user');
        if (!u) throw { code: 401, message: 'Not signed in.' };
        amount = Number(amount);
        if (!recipient || !Number.isFinite(amount) || amount <= 0) throw { code: 400, message: 'Enter a recipient and a valid amount.' };
        if (amount > u.available) throw { code: 400, message: 'This transfer exceeds your available balance.' };
        u.balance -= amount;
        u.available -= amount;
        store.set('user', u);
        var rows = store.get('transactions') || demoTransactions.map(function (row) {
          return Object.assign({}, row);
        });
        rows.unshift({
          id: 'TX-' + String(Date.now()).slice(-4),
          date: new Date().toISOString().slice(0, 10),
          type: 'withdrawal',
          desc: 'Transfer to ' + recipient,
          amount: -amount,
          status: 'completed'
        });
        store.set('transactions', rows);
        return { balance: u.balance, available: u.available };
      });
    },
    contact: function (payload) {
      return delay(420).then(function () {
        store.set('lastContact', payload);
        return { ok: true };
      });
    },
    updateProfile: function (payload) {
      return delay(360).then(function () {
        var u = store.get('user') || {};
        if (payload.name) u.name = payload.name;
        if (payload.email) u.email = payload.email;
        store.set('user', u);
        return u;
      });
    }
  };

  // ---------------------------------------------------------------------------
  // Boot
  // ---------------------------------------------------------------------------
  var page = document.body.dataset.page || '';
  var memberPages = ['dashboard', 'transactions', 'manage'];
  var isMember = memberPages.indexOf(page) > -1;

  if (isMember) {
    api.me().catch(function () { location.replace('login.html'); });
  }

  // ---------------------------------------------------------------------------
  // Nav (rendered before paint would be nicer; kept after-body for demo parity)
  // ---------------------------------------------------------------------------
  var loggedIn = !!store.get('user');
  var links = loggedIn
    ? [['dashboard.html','Dashboard','dashboard'],['transactions.html','Transactions','transactions'],['manage.html','Account','manage'],['#logout','Log out','','nav-cta']]
    : [['index.html','Home','home'],['index.html#services','Services',''],['contact.html','Contact','contact'],['login.html','Log in','login','nav-cta']];

  var navHTML = links.map(function (l) {
    var cur = l[2] === page ? ' aria-current="page"' : '';
    var cls = l[3] ? ' class="' + l[3] + '"' : '';
    return '<li><a href="' + l[0] + '"' + cur + cls + '>' + l[1] + '</a></li>';
  }).join('');

  document.body.insertAdjacentHTML('afterbegin',
    '<a class="skip" href="#main">Skip to content</a>' +
    '<header class="site-header"><div class="container">' +
    '<a class="brand" href="index.html"><span>B</span>Beng Bank</a>' +
    '<button class="menu-btn" type="button" aria-expanded="false" aria-controls="nav" aria-label="Main menu">Menu</button>' +
    '<nav class="nav" id="nav" aria-label="Main"><ul>' + navHTML + '</ul></nav></div></header>');

  document.body.insertAdjacentHTML('beforeend',
    '<footer class="site-footer"><div class="container"><p>&copy; ' + new Date().getFullYear() +
    ' Beng Bank. All rights reserved.</p><p><a href="contact.html">Support</a><a href="#">Privacy</a><a href="#">Terms</a></p></div></footer>' +
    '<div class="session-bar" role="status" aria-live="polite">' +
    '<span>You\u2019ll be signed out in 2 minutes.</span>' +
    '<button type="button" id="stay-signed-in">Stay signed in</button></div>');

  var btn = document.querySelector('.menu-btn'), navEl = document.getElementById('nav');
  btn.addEventListener('click', function () {
    btn.setAttribute('aria-expanded', navEl.classList.toggle('open'));
  });
  navEl.addEventListener('click', function (e) {
    var a = e.target.closest('a[href="#logout"]');
    if (!a) return;
    e.preventDefault();
    api.logout().then(function () { location.href = 'login.html'; });
  });

  // ---------------------------------------------------------------------------
  // Reveal-on-scroll
  // ---------------------------------------------------------------------------
  var items = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { threshold: .12 });
    items.forEach(function (el, i) { el.style.transitionDelay = (i % 3) * 90 + 'ms'; io.observe(el); });
  } else { items.forEach(function (el) { el.classList.add('in'); }); }

  // ---------------------------------------------------------------------------
  // Form validation + submit
  // ---------------------------------------------------------------------------
  function setErr(input, msg) {
    var e = document.getElementById(input.id + '-err');
    input.setAttribute('aria-invalid', msg ? 'true' : 'false');
    if (e) e.textContent = msg || '';
    return !msg;
  }

  function note(form, type, msg) {
    var n = form.querySelector('.notice');
    if (!n) return;
    n.className = 'notice show ' + type;
    n.textContent = msg;
  }

  var emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  function collect(form) {
    var out = {};
    Array.prototype.forEach.call(form.elements, function (el) {
      if (!el.name || el.disabled || el.readOnly) return;
      out[el.name] = el.value.trim();
    });
    return out;
  }

  function validate(form) {
    var ok = true;
    var els = form.querySelectorAll('input:not([readonly]):not([type=checkbox]),textarea,select[data-req]');
    Array.prototype.forEach.call(els, function (f) {
      var v = f.value.trim(), m = '';
      if (f.hasAttribute('data-req') && !v) m = 'This field is required.';
      else if (v && f.type === 'email' && !emailRe.test(v)) m = 'Enter a valid email address.';
      else if (v && f.dataset.min && v.length < +f.dataset.min) m = 'Use at least ' + f.dataset.min + ' characters.';
      ok = setErr(f, m) && ok;
    });
    return ok;
  }

  function withBusy(button, fn) {
    if (!button) return fn();
    var text = button.textContent;
    button.disabled = true;
    button.textContent = 'Working\u2026';
    return Promise.resolve().then(fn).finally(function () {
      button.disabled = false;
      button.textContent = text;
    });
  }

  document.querySelectorAll('form[data-form]').forEach(function (form) {
    form.setAttribute('novalidate', '');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!validate(form)) { note(form, 'bad', 'Please fix the highlighted fields.'); return; }
      var kind = form.dataset.form;
      var submit = form.querySelector('button[type=submit]');
      var data = collect(form);

      if (kind === 'login') {
        withBusy(submit, function () {
          return api.login(data.username, data.password).then(function (u) {
            store.set('justLoggedIn', true);
            location.href = 'dashboard.html';
          }).catch(function (err) {
            note(form, 'bad', err.message || 'Unable to sign in.');
          });
        });
      } else if (kind === 'contact') {
        withBusy(submit, function () {
          return api.contact(data).then(function () {
            form.reset();
            note(form, 'ok', 'Thanks, ' + (data.name || 'friend') + '! Your message has been sent. We reply within one business day.');
          }).catch(function () {
            note(form, 'bad', 'Sorry, we couldn\u2019t send that. Please try again.');
          });
        });
      } else if (kind === 'manage') {
        withBusy(submit, function () {
          return api.updateProfile(data).then(function () {
            if (form.password) form.password.value = '';
            note(form, 'ok', 'Your details have been updated.');
          }).catch(function () {
            note(form, 'bad', 'Could not save changes. Please try again.');
          });
        });
      }
    });

    form.addEventListener('input', function (e) {
      if (e.target.getAttribute('aria-invalid') === 'true') setErr(e.target, '');
    });
  });

  // ---------------------------------------------------------------------------
  // Password visibility toggles
  // ---------------------------------------------------------------------------
  document.querySelectorAll('.pw-wrap input[type=password]').forEach(function (input) {
    var toggle = input.parentElement.querySelector('.pw-toggle');
    if (!toggle) return;
    toggle.addEventListener('click', function () {
      var show = input.type === 'password';
      input.type = show ? 'text' : 'password';
      toggle.textContent = show ? 'Hide' : 'Show';
      toggle.setAttribute('aria-pressed', String(show));
    });
  });

  // ---------------------------------------------------------------------------
  // Dashboard
  // ---------------------------------------------------------------------------
  var who = document.querySelector('[data-user]');
  if (who) {
    api.me().then(function (u) {
      who.textContent = u.name;
      var meta = document.querySelector('[data-last-login]');
      if (meta && u.lastLogin) {
        meta.textContent = 'Last login: ' + new Date(u.lastLogin).toLocaleString(undefined, {
          dateStyle: 'medium', timeStyle: 'short'
        });
      }
    }).catch(function () {});
  }

  var manageForm = document.querySelector('[data-form="manage"]');
  if (manageForm) {
    api.me().then(function (u) {
      var username = manageForm.querySelector('[name="username"]');
      var name = manageForm.querySelector('[name="name"]');
      var email = manageForm.querySelector('[name="email"]');
      if (username) username.value = u.username || '';
      if (name) name.value = u.name || '';
      if (email) email.value = u.email || '';
    }).catch(function () {});
  }

  var balanceEl = document.querySelector('[data-balance]');
  if (balanceEl) {
    api.balance().then(function (b) {
      balanceEl.textContent = '$' + b.current.toLocaleString(undefined, { minimumFractionDigits: 2 });
      var avail = document.querySelector('[data-available]');
      if (avail) avail.textContent = '$' + b.available.toLocaleString(undefined, { minimumFractionDigits: 2 }) + ' available';
      var transferAvail = document.querySelector('[data-transfer-available]');
      if (transferAvail) transferAvail.textContent = '$' + b.available.toLocaleString(undefined, { minimumFractionDigits: 2 });
    }).catch(function () {});
  }

  var transferDialog = document.querySelector('[data-transfer-dialog]');
  var openTransfer = document.querySelector('[data-open-transfer]');
  if (transferDialog && openTransfer) {
    openTransfer.addEventListener('click', function () {
      transferDialog.showModal();
      document.getElementById('recipient').focus();
    });
    var closeTransfer = document.querySelector('[data-close-transfer]');
    if (closeTransfer) closeTransfer.addEventListener('click', function () { transferDialog.close(); });
    transferDialog.addEventListener('click', function (e) {
      if (e.target === transferDialog) transferDialog.close();
    });
  }

  var transferForm = document.querySelector('[data-transfer-form]');
  if (transferForm) {
    transferForm.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!validate(transferForm)) { note(transferForm, 'bad', 'Check the transfer details below.'); return; }
      var submit = transferForm.querySelector('button[type="submit"]');
      var data = collect(transferForm);
      withBusy(submit, function () {
        return api.transfer(data.recipient, data.amount).then(function (result) {
          transferForm.reset();
          transferDialog.close();
          if (balanceEl) balanceEl.textContent = '$' + result.balance.toLocaleString(undefined, { minimumFractionDigits: 2 });
          var avail = document.querySelector('[data-available]');
          if (avail) avail.textContent = '$' + result.available.toLocaleString(undefined, { minimumFractionDigits: 2 }) + ' available';
          location.reload();
        }).catch(function (err) {
          note(transferForm, 'bad', err.message || 'Unable to complete the transfer.');
        });
      });
    });
  }

  var recentList = document.querySelector('[data-recent]');
  if (recentList) {
    api.transactions().then(function (rows) {
      recentList.innerHTML = rows.slice(0, 3).map(function (r) {
        var sign = r.amount >= 0 ? '+' : '\u2212';
        var cls = r.amount >= 0 ? 'in' : 'out';
        var d = new Date(r.date).toLocaleDateString(undefined, { day: '2-digit', month: 'short', year: 'numeric' });
        return '<li><div><div class="txn-name">' + r.desc + '</div><div class="txn-date">' + d + '</div></div>' +
               '<span class="amt ' + cls + '">' + sign + '$' + Math.abs(r.amount).toFixed(2) + '</span></li>';
      }).join('');
    }).catch(function () {});
  }

  // ---------------------------------------------------------------------------
  // Transactions page
  // ---------------------------------------------------------------------------
  var tbody = document.getElementById('txn-body');
  if (tbody) {
    var allRows = [];
    api.transactions().then(function (rows) {
      allRows = rows;
      render();
    });

    function render() {
      var q = (document.getElementById('q').value || '').toLowerCase();
      var type = document.getElementById('type').value;
      var shown = 0;
      tbody.innerHTML = allRows.filter(function (r) {
        var matchQ = !q || (r.desc + ' ' + r.id + ' ' + r.date).toLowerCase().indexOf(q) > -1;
        var matchT = !type || r.type === type;
        return matchQ && matchT;
      }).map(function (r) {
        shown++;
        var sign = r.amount >= 0 ? '+' : '\u2212';
        var cls = r.amount >= 0 ? 'in' : 'out';
        var d = new Date(r.date).toLocaleDateString(undefined, { day: '2-digit', month: '2-digit', year: 'numeric' });
        var badge = r.status === 'pending'
          ? '<span class="badge pending">Pending</span>'
          : '<span class="badge done">Completed</span>';
        return '<tr data-type="' + r.type + '">' +
          '<td>' + d + '<div class="txn-date">' + r.id + '</div></td>' +
          '<td>' + r.desc + '</td>' +
          '<td class="num amt ' + cls + '">' + sign + '$' + Math.abs(r.amount).toFixed(2) + '</td>' +
          '<td>' + badge + '</td></tr>';
      }).join('');
      var empty = document.getElementById('empty');
      if (empty) empty.hidden = shown > 0;
    }

    var debounce;
    function filterLater() {
      clearTimeout(debounce);
      debounce = setTimeout(render, 120);
    }
    document.getElementById('q').addEventListener('input', filterLater);
    document.getElementById('type').addEventListener('change', render);

    var exportBtn = document.querySelector('[data-export]');
    if (exportBtn) {
      exportBtn.addEventListener('click', function () {
        var q = (document.getElementById('q').value || '').toLowerCase();
        var type = document.getElementById('type').value;
        var filtered = allRows.filter(function (r) {
          var matchQ = !q || (r.desc + ' ' + r.id + ' ' + r.date).toLowerCase().indexOf(q) > -1;
          return matchQ && (!type || r.type === type);
        });
        var csv = 'Date,Reference,Description,Amount,Status\n' + filtered.map(function (r) {
          return [r.date, r.id, '"' + r.desc.replace(/"/g, '""') + '"', r.amount, r.status].join(',');
        }).join('\n');
        var blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
        var url = URL.createObjectURL(blob);
        var link = document.createElement('a');
        link.href = url;
        link.download = 'beng-bank-transactions.csv';
        link.click();
        URL.revokeObjectURL(url);
      });
    }
  }

  // ---------------------------------------------------------------------------
  // Session timeout (demo: 15 min of inactivity, warn at 2 min)
  // ---------------------------------------------------------------------------
  if (isMember) {
    var SESSION_MS = 15 * 60 * 1000;
    var WARN_MS = 2 * 60 * 1000;
    var timer, warnTimer;
    var bar = document.querySelector('.session-bar');

    function reset() {
      clearTimeout(timer); clearTimeout(warnTimer);
      if (bar) bar.classList.remove('show');
      warnTimer = setTimeout(function () { if (bar) bar.classList.add('show'); }, SESSION_MS - WARN_MS);
      timer = setTimeout(function () {
        api.logout().then(function () { location.replace('login.html?reason=timeout'); });
      }, SESSION_MS);
    }
    ['click', 'keydown', 'scroll'].forEach(function (ev) {
      document.addEventListener(ev, reset, { passive: true });
    });
    var stay = document.getElementById('stay-signed-in');
    if (stay) stay.addEventListener('click', reset);
    reset();
  }
})();
