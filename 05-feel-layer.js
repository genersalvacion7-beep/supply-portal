/* Feel layer: haptics (vibration on supported phones), ripple, bell ring, hero logo. No app logic changed. */
(function () {
  function vib(p) { if (navigator.vibrate) { try { navigator.vibrate(p); } catch (e) {} } }
  var SEL = 'button,.btn,.btn-sm,.nav-item,.employee-tab,.seg-btn,.notif-chip,.calendar-day,.btn-request';
  var RIP = '.btn,.btn-sm,.login-btn,.btn-request,.logout-btn,.nav-item,.employee-tab';
  document.addEventListener('pointerdown', function (e) {
    if (!e.target.closest(SEL)) return; vib(8);
    var r = e.target.closest(RIP); if (!r) return;
    var b = r.getBoundingClientRect(), d = Math.max(b.width, b.height) * 2, sp = document.createElement('span');
    sp.className = 'ripple';
    sp.style.cssText = 'width:' + d + 'px;height:' + d + 'px;left:' + (e.clientX - b.left - d / 2) + 'px;top:' + (e.clientY - b.top - d / 2) + 'px';
    r.appendChild(sp); setTimeout(function () { sp.remove(); }, 650);
  }, { passive: true });
  var _t = toast; toast = function (m, t) { _t(m, t); vib(t === 'error' ? [30, 40, 30] : t === 'warning' ? [20, 30, 20] : t === 'success' ? [12, 30, 12] : 6); };
  var _a = addNotification; addNotification = function () {
    _a.apply(this, arguments);
    var i = document.querySelector('#notification-bell i'); if (i) { i.classList.remove('bell-ring'); void i.offsetWidth; i.classList.add('bell-ring'); }
  };
  var sp = document.querySelector('.splash-logo'), host = document.querySelector('#page-login .login-main-text');
  if (sp && host) { var im = document.createElement('img'); im.src = sp.src; im.className = 'login-hero'; im.alt = ''; host.insertBefore(im, host.firstChild); }
})();
