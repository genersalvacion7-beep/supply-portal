/* Splash screen: shows briefly, then fades into the login page (no app logic touched). */
(function () {
  var start = Date.now(), MIN = 2900;
  function hideSplash() {
    var sp = document.getElementById('splash-screen'); if (!sp) return;
    sp.classList.add('hide');
    var lg = document.getElementById('page-login'); if (lg) lg.classList.add('login-reveal');
    setTimeout(function () { sp.remove(); }, 900);
  }
  window.addEventListener('load', function () { setTimeout(hideSplash, Math.max(0, MIN - (Date.now() - start))); });
})();
