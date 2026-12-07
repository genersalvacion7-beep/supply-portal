(function () {
  var page = document.getElementById('page-login'); if (!page) return;
  var card = page.querySelector('.login-card'), img = page.querySelector('.login-hero'), left = page.querySelector('.login-left');
  var wrap = null;
  if (card && img) {
    wrap = document.createElement('div'); wrap.className = 'login-logo-top';
    img.alt = "Sup'Ply Inventory System"; wrap.appendChild(img); card.insertBefore(wrap, card.firstChild);
  }
  if (card) {
    card.addEventListener('pointermove', function (e) {
      var r = card.getBoundingClientRect();
      card.style.setProperty('--mx', (e.clientX - r.left) + 'px'); card.style.setProperty('--my', (e.clientY - r.top) + 'px');
      if (wrap) {
        var w = wrap.getBoundingClientRect();
        var dx = (e.clientX - (w.left + w.width / 2)) / r.width, dy = (e.clientY - (w.top + w.height / 2)) / r.height;
        wrap.style.setProperty('--ry', Math.max(-14, Math.min(14, dx * 18)) + 'deg');
        wrap.style.setProperty('--rx', Math.max(-10, Math.min(10, -dy * 12)) + 'deg');
      }
    });
    card.addEventListener('pointerleave', function () { if (wrap) { wrap.style.setProperty('--rx', '0deg'); wrap.style.setProperty('--ry', '0deg'); } });
  }
  page.addEventListener('pointermove', function (e) {
    if (!left) return;
    left.style.setProperty('--ox', ((e.clientX / window.innerWidth - .5) * 70) + 'px');
    left.style.setProperty('--oy', ((e.clientY / window.innerHeight - .5) * 70) + 'px');
  }, { passive: true });
})();
