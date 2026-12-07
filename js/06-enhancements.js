/* Enhancement layer: wraps/extends existing behavior without altering original functions' logic. */
(function () {
  'use strict';
  function safeToast(m, t) { try { toast(m, t); } catch (e) {} }

  /* 1. Password show/hide */
  var pw = document.getElementById('login-password');
  if (pw && !pw.parentNode.classList.contains('pw-wrap')) {
    var wrap = document.createElement('div'); wrap.className = 'pw-wrap';
    pw.parentNode.insertBefore(wrap, pw); wrap.appendChild(pw);
    var eye = document.createElement('button'); eye.type = 'button'; eye.className = 'pw-toggle';
    eye.setAttribute('aria-label', 'Show password'); eye.innerHTML = '<i class="fas fa-eye"></i>';
    eye.onclick = function () {
      var show = pw.type === 'password'; pw.type = show ? 'text' : 'password';
      eye.innerHTML = '<i class="fas ' + (show ? 'fa-eye-slash' : 'fa-eye') + '"></i>';
      eye.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
    };
    wrap.appendChild(eye);
  }

  /* 2. Enter key signs in; "Forgot password?" gives feedback; Remember-me remembers the email */
  var emailEl = document.getElementById('login-email');
  var remember = document.querySelector('.login-options input[type="checkbox"]');
  var RKEY = 'supply-remember-email';
  try { var saved = localStorage.getItem(RKEY); if (saved && emailEl && remember) { emailEl.value = saved; remember.checked = true; } } catch (e) {}
  [emailEl, pw].forEach(function (el) {
    if (el) el.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); handleLogin(); } });
  });
  var forgot = document.querySelector('.login-options a');
  if (forgot) forgot.addEventListener('click', function (e) { e.preventDefault(); safeToast('Please contact your administrator to reset your password.', 'info'); });
  var _hl = handleLogin;
  handleLogin = function () {
    var em = emailEl ? emailEl.value.trim() : '';
    var r = _hl.apply(this, arguments);
    try { if (remember && currentUser) { if (remember.checked) localStorage.setItem(RKEY, em); else localStorage.removeItem(RKEY); } } catch (e) {}
    return r;
  };

  var _ho = handleLogout;
  handleLogout = function () {
    var r = _ho.apply(this, arguments);
    try { var sv = localStorage.getItem(RKEY); if (sv && emailEl && remember) { emailEl.value = sv; remember.checked = true; } } catch (e) {}
    return r;
  };

  /* 3. Page change scrolls to top; modals focus their first text field */
  var _sp = showPage; showPage = function (id) { _sp.apply(this, arguments); window.scrollTo(0, 0); };
  var _om = openModal; openModal = function (id) {
    var r = _om.apply(this, arguments);
    setTimeout(function () {
      var m = document.getElementById(id); if (!m) return;
      var f = m.querySelector('input:not([type="hidden"]):not([type="checkbox"]):not([type="radio"]):not([disabled]), textarea:not([disabled])');
      if (f && f.offsetParent !== null) { try { f.focus({ preventScroll: true }); } catch (e) {} }
    }, 60);
    return r;
  };

  /* 4. Keyboard shortcuts: Esc closes top modal, Ctrl/Cmd+K or "/" focuses search */
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      var open = document.querySelectorAll('.modal-overlay.active');
      if (open.length) { open[open.length - 1].classList.remove('active'); return; }
    }
    var typing = /^(INPUT|TEXTAREA|SELECT)$/.test((e.target || {}).tagName || '') || (e.target && e.target.isContentEditable);
    if ((e.key === 'k' && (e.ctrlKey || e.metaKey)) || (e.key === '/' && !typing && !e.ctrlKey && !e.metaKey)) {
      var s = document.querySelector('.page-container.active .search-bar input, .page-container.active .employee-search-input input');
      if (s) { e.preventDefault(); s.focus(); s.select(); }
    }
  });

  /* 5. Keyboard access for nav items & tabs, and aria-labels for icon-only buttons */
  function a11y() {
    document.querySelectorAll('.nav-item, .employee-tab').forEach(function (n) {
      if (!n.hasAttribute('tabindex')) { n.setAttribute('tabindex', '0'); n.setAttribute('role', 'button'); }
    });
    document.querySelectorAll('button').forEach(function (b) {
      if (!b.textContent.trim() && !b.getAttribute('aria-label')) b.setAttribute('aria-label', b.title || 'Action');
    });
  }
  document.addEventListener('keydown', function (e) {
    if ((e.key === 'Enter' || e.key === ' ') && e.target && e.target.matches && e.target.matches('.nav-item, .employee-tab')) { e.preventDefault(); e.target.click(); }
  });
  a11y();

  /* 6. Tables: click-to-sort headers, CSV export, visible row count */
  var state = new WeakMap();
  function cleanText(c) { return (c.textContent || '').replace(/\s+/g, ' ').trim(); }
  function dataRows(tb) { return Array.prototype.filter.call(tb.rows, function (r) { return !(r.cells.length === 1 && r.cells[0].colSpan > 1) && r.style.display !== 'none'; }); }
  function skipCol(th) { var t = cleanText(th).toLowerCase(); return !t || t === 'actions' || t === 'action'; }
  function num(s) { s = String(s).trim(); if (!/^[+\-]?[$\u20B1\u20AC\u00A3]?\s*\d[\d,]*(\.\d+)?\s*%?$/.test(s)) return null; return parseFloat(s.replace(/[^\d.\-]/g, '')); }
  function applySort(table) {
    var st = state.get(table), tb = table.tBodies[0]; if (!st || !tb) return;
    var rows = dataRows(tb); if (rows.length < 2) return;
    var sorted = rows.slice().sort(function (a, b) {
      var x = cleanText(a.cells[st.col] || { textContent: '' }), y = cleanText(b.cells[st.col] || { textContent: '' });
      var nx = num(x), ny = num(y), c = (nx !== null && ny !== null) ? nx - ny : x.localeCompare(y, undefined, { numeric: true, sensitivity: 'base' });
      return st.dir === 'asc' ? c : -c;
    });
    st.busy = true; sorted.forEach(function (r) { tb.appendChild(r); });
    setTimeout(function () { st.busy = false; }, 0);
  }
  function setupTable(table) {
    var tb = table.tBodies[0]; if (!tb || table.closest('.modal-overlay')) return;
    var ths = table.tHead ? table.tHead.rows[0].cells : [];
    Array.prototype.forEach.call(ths, function (th, i) {
      if (skipCol(th)) return;
      th.classList.add('sortable'); th.tabIndex = 0; th.title = 'Click to sort';
      var go = function () {
        var st = state.get(table) || {};
        var dir = (st.col === i && st.dir === 'asc') ? 'desc' : 'asc';
        state.set(table, { col: i, dir: dir });
        Array.prototype.forEach.call(ths, function (h) { h.removeAttribute('data-sort'); h.removeAttribute('aria-sort'); });
        th.setAttribute('data-sort', dir); th.setAttribute('aria-sort', dir === 'asc' ? 'ascending' : 'descending');
        applySort(table);
      };
      th.addEventListener('click', go);
      th.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
    });
    var panel = table.closest('.panel, .panel-table-full'), head = panel && panel.querySelector('.panel-header');
    var tools = null, count = null;
    if (head) {
      tools = document.createElement('span'); tools.className = 'panel-tools';
      count = document.createElement('span'); count.className = 'row-count';
      var btn = document.createElement('button'); btn.type = 'button'; btn.className = 'export-csv-btn';
      btn.innerHTML = '<i class="fas fa-file-csv"></i> Export CSV';
      btn.onclick = function () { exportCsv(table, head); };
      tools.appendChild(count); tools.appendChild(btn); head.appendChild(tools);
    }
    function refresh() { if (count) { var n = dataRows(tb).length; count.textContent = n + (n === 1 ? ' row' : ' rows'); } }
    refresh();
    new MutationObserver(function () {
      var st = state.get(table);
      if (st && !st.busy) applySort(table);
      refresh();
    }).observe(tb, { childList: true });
  }
  function exportCsv(table, head) {
    var cols = [], ths = table.tHead.rows[0].cells;
    Array.prototype.forEach.call(ths, function (th, i) { if (!skipCol(th)) cols.push(i); });
    var rows = dataRows(table.tBodies[0]);
    if (!rows.length) return safeToast('Nothing to export.', 'warning');
    var q = function (v) { return '"' + String(v).replace(/"/g, '""') + '"'; };
    var lines = [cols.map(function (i) { return q(cleanText(ths[i])); }).join(',')];
    rows.forEach(function (r) { lines.push(cols.map(function (i) { return q(r.cells[i] ? cleanText(r.cells[i]) : ''); }).join(',')); });
    var name = cleanText(head.querySelector('span') || head).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'export';
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' }));
    a.download = name + '-' + new Date().toISOString().slice(0, 10) + '.csv';
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
    safeToast('Exported ' + rows.length + ' row' + (rows.length === 1 ? '' : 's') + ' to CSV.', 'success');
  }
  document.querySelectorAll('table.data-table').forEach(setupTable);
  /* The Master List has its own sort dropdown: using it hands control back to that dropdown. */
  document.addEventListener('change', function (e) {
    if (e.target && e.target.id === 'master-sort') {
      var t = document.getElementById('master-table-body'); t = t && t.closest('table');
      if (t) { state.delete(t); t.querySelectorAll('th').forEach(function (h) { h.removeAttribute('data-sort'); h.removeAttribute('aria-sort'); }); }
    }
  }, true);

  /* Small API so later UI layers can drive the table sorting */
  window.SupplyUI = {
    clearSort: function (t) { if (!t) return; state.delete(t); t.querySelectorAll('th').forEach(function (h) { h.removeAttribute('data-sort'); h.removeAttribute('aria-sort'); }); },
    sortBy: function (t, col, dir) {
      if (!t || !t.tHead) return; var th = t.tHead.rows[0].cells[col]; if (!th || !th.classList.contains('sortable')) return;
      state.set(t, { col: col, dir: dir });
      Array.prototype.forEach.call(t.tHead.rows[0].cells, function (h) { h.removeAttribute('data-sort'); h.removeAttribute('aria-sort'); });
      th.setAttribute('data-sort', dir); th.setAttribute('aria-sort', dir === 'asc' ? 'ascending' : 'descending'); applySort(t);
    }
  };

  /* 7. Back-to-top button */
  var up = document.createElement('button'); up.type = 'button'; up.className = 'to-top';
  up.setAttribute('aria-label', 'Back to top'); up.title = 'Back to top'; up.innerHTML = '<i class="fas fa-arrow-up"></i>';
  up.onclick = function () { window.scrollTo({ top: 0 }); };
  document.body.appendChild(up);
  window.addEventListener('scroll', function () { up.classList.toggle('show', window.scrollY > 420); }, { passive: true });
})();
