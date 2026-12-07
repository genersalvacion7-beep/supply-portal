/* Night mode toggle (visual only). Remembers the choice; follows the header of the active page. */
(function () {
  var KEY = 'supply-theme', root = document.documentElement;
  var btn = document.createElement('button'); btn.id = 'theme-toggle'; btn.type = 'button'; btn.className = 'theme-toggle floating';
  function paint() { var d = root.getAttribute('data-theme') === 'dark'; btn.innerHTML = '<i class="fas ' + (d ? 'fa-sun' : 'fa-moon') + '"></i>'; btn.title = d ? 'Switch to light mode' : 'Switch to night mode'; }
  btn.onclick = function () {
    var d = root.getAttribute('data-theme') === 'dark', next = d ? 'light' : 'dark';
    root.classList.add('theme-anim'); root.setAttribute('data-theme', next);
    try { localStorage.setItem(KEY, next); } catch (e) {}
    paint(); setTimeout(function () { root.classList.remove('theme-anim'); }, 450);
  };
  function place(id) {
    var host = document.querySelector('#' + id + ' .header-actions, #' + id + ' .employee-header-right');
    if (host) { btn.classList.remove('floating'); host.insertBefore(btn, host.querySelector('.notification-wrapper') || host.querySelector('.logout-btn')); }
    else { btn.classList.add('floating'); document.body.appendChild(btn); }
  }
  var _sp = showPage; showPage = function (id) { _sp(id); place(id); };
  document.body.appendChild(btn); paint();
})();
