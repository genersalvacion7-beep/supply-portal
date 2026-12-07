/* Bespoke SVG product illustrations matched to each item's stockNo, name, and specification */
(function () {
  'use strict';

  function svgUri(body) {
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 90" fill="none">' + body + '</svg>';
    return 'data:image/svg+xml;utf8,' + encodeURIComponent(svg);
  }

  function penSvg(color, accent) {
    return svgUri(
      '<rect x="14" y="37" width="76" height="14" rx="5" fill="' + color + '"/>' +
      '<rect x="26" y="39" width="44" height="4" rx="2" fill="rgba(255,255,255,0.22)"/>' +
      '<path d="M90 37 L107 44 L90 51 Z" fill="#cbd5e1"/>' +
      '<path d="M102 42 L108 44 L102 46 Z" fill="' + accent + '"/>' +
      '<rect x="20" y="34" width="24" height="3" rx="1.5" fill="#94a3b8"/>' +
      '<rect x="10" y="39" width="6" height="10" rx="2" fill="' + accent + '"/>'
    );
  }

  function inkBottleSvg(bottleColor, labelColor) {
    return svgUri(
      '<rect x="46" y="10" width="28" height="12" rx="3" fill="#1e293b"/>' +
      '<rect x="43" y="22" width="34" height="6" rx="2" fill="#334155"/>' +
      '<rect x="36" y="28" width="48" height="52" rx="8" fill="#0f172a" stroke="' + bottleColor + '" stroke-width="2.5"/>' +
      '<rect x="42" y="38" width="36" height="30" rx="4" fill="' + bottleColor + '"/>' +
      '<rect x="46" y="44" width="28" height="10" rx="2" fill="#ffffff" fill-opacity="0.9"/>' +
      '<text x="60" y="52" text-anchor="middle" font-family="Arial,sans-serif" font-size="8" font-weight="bold" fill="' + labelColor + '">70ml</text>' +
      '<text x="60" y="63" text-anchor="middle" font-family="Arial,sans-serif" font-size="7" font-weight="bold" fill="#ffffff">EPSON</text>'
    );
  }

  function tonerSvg(labelText, accent) {
    return svgUri(
      '<rect x="14" y="26" width="92" height="38" rx="8" fill="#1e293b" stroke="#475569" stroke-width="2"/>' +
      '<rect x="20" y="32" width="80" height="14" rx="4" fill="#334155"/>' +
      '<rect x="28" y="50" width="64" height="8" rx="3" fill="' + accent + '"/>' +
      '<text x="60" y="42" text-anchor="middle" font-family="Arial,sans-serif" font-size="8" font-weight="bold" fill="#e2e8f0">' + labelText + '</text>' +
      '<circle cx="22" cy="45" r="4" fill="#64748b"/><circle cx="98" cy="45" r="4" fill="#64748b"/>'
    );
  }

  function envelopeSvg(fill, flap, hasGarter, pockets) {
    return svgUri(
      '<rect x="20" y="18" width="80" height="54" rx="5" fill="' + fill + '" stroke="rgba(0,0,0,0.22)" stroke-width="2"/>' +
      '<path d="M20 22 L60 48 L100 22" fill="' + flap + '" stroke="rgba(0,0,0,0.18)" stroke-width="1.5"/>' +
      (hasGarter ? '<line x1="20" y1="45" x2="100" y2="45" stroke="#1e293b" stroke-width="3" stroke-dasharray="4 2"/><circle cx="60" cy="45" r="4" fill="#475569"/>' : '') +
      (pockets ? '<line x1="26" y1="54" x2="94" y2="54" stroke="rgba(255,255,255,0.35)" stroke-width="1.5"/><line x1="26" y1="61" x2="94" y2="61" stroke="rgba(255,255,255,0.35)" stroke-width="1.5"/><text x="60" y="68" text-anchor="middle" font-family="Arial,sans-serif" font-size="7" fill="rgba(255,255,255,0.8)">12-POCKET</text>' : '')
    );
  }

  function paperSvg(isCert) {
    return svgUri(
      '<rect x="30" y="14" width="56" height="66" rx="4" fill="#cbd5e1"/>' +
      '<rect x="34" y="10" width="56" height="66" rx="4" fill="#ffffff" stroke="#94a3b8" stroke-width="1.5"/>' +
      (isCert
        ? '<rect x="40" y="16" width="44" height="54" rx="2" fill="none" stroke="#d97706" stroke-width="1.5"/><circle cx="62" cy="54" r="7" fill="#f59e0b"/><path d="M58 60 L56 68 L62 64 L68 68 L66 60" fill="#d97706"/>'
        : '<line x1="42" y1="26" x2="82" y2="26" stroke="#cbd5e1" stroke-width="2"/><line x1="42" y1="36" x2="82" y2="36" stroke="#cbd5e1" stroke-width="2"/><line x1="42" y1="46" x2="72" y2="46" stroke="#cbd5e1" stroke-width="2"/>')
    );
  }

  var BY_STOCK = {
    'B-001-D': penSvg('#1e293b', '#0f172a'),
    'B-001-E': penSvg('#dc2626', '#991b1b'),
    'B-016-R': penSvg('#2563eb', '#1d4ed8'),
    'C-002-H': tonerSvg('XEROX DCS2020', '#38bdf8'),
    'C-004-V': tonerSvg('HP 85A CE285A', '#10b981'),
    'C-004-P': paperSvg(true),
    'C-004-T': paperSvg(true),
    'P-002-A': paperSvg(false),
    'C-004-U': svgUri(
      '<path d="M22 46 C22 30 40 24 62 24 L86 30 C94 32 98 38 98 46 C98 54 92 60 82 60 L38 60 C28 60 22 54 22 46 Z" fill="#0ea5e9"/>' +
      '<circle cx="48" cy="43" r="9" fill="#e0f2fe"/><circle cx="72" cy="43" r="6" fill="#e0f2fe"/>' +
      '<path d="M96 42 L108 45 L96 48 Z" fill="#f8fafc"/>'
    ),
    'C-003-M': svgUri(
      '<rect x="18" y="34" width="68" height="20" rx="5" fill="#f8fafc" stroke="#334155" stroke-width="2"/>' +
      '<rect x="26" y="38" width="42" height="12" rx="2" fill="#1e293b"/>' +
      '<rect x="86" y="38" width="12" height="12" rx="2" fill="#0f172a"/>' +
      '<path d="M98 40 L106 42 L106 46 L98 48 Z" fill="#0f172a"/>'
    ),
    'D-001-O': envelopeSvg('#c28e5c', '#a87444', false, false),
    'D-001-P': envelopeSvg('#b8804e', '#9e6839', false, false),
    'D-003-C': envelopeSvg('#1e293b', '#334155', false, true),
    'D-003-D': envelopeSvg('#1d4ed8', '#2563eb', false, true),
    'E-001-P': envelopeSvg('#b47b48', '#996234', true, false),
    'F-001-J': svgUri(
      '<path d="M22 22 L48 22 L54 28 L98 28 L98 70 L22 70 Z" fill="#c28e5c" stroke="#925e32" stroke-width="2"/>' +
      '<rect x="26" y="34" width="68" height="32" rx="2" fill="#d4a373"/>'
    ),
    'I-001-E': inkBottleSvg('#1e293b', '#0f172a'),
    'I-001-F': inkBottleSvg('#06b6d4', '#0e7490'),
    'I-001-G': inkBottleSvg('#ec4899', '#be185d'),
    'I-001-H': inkBottleSvg('#eab308', '#a16207'),
    'E-001-X': svgUri(
      '<rect x="24" y="16" width="72" height="44" rx="5" fill="#1e293b" stroke="#475569" stroke-width="2"/>' +
      '<rect x="29" y="21" width="62" height="34" rx="2" fill="#0ea5e9" fill-opacity="0.25"/>' +
      '<path d="M16 60 L104 60 L110 72 L10 72 Z" fill="#64748b"/>' +
      '<rect x="48" y="65" width="24" height="4" rx="1.5" fill="#94a3b8"/>'
    ),
    'E-002-N': svgUri(
      '<rect x="16" y="30" width="88" height="30" rx="5" fill="#0f766e" stroke="#14b8a6" stroke-width="2"/>' +
      '<rect x="24" y="40" width="72" height="12" rx="2" fill="#042f2e"/>' +
      '<circle cx="30" cy="35" r="2" fill="#34d399"/><circle cx="38" cy="35" r="2" fill="#34d399"/>' +
      '<rect x="28" y="43" width="6" height="6" fill="#38bdf8"/><rect x="37" y="43" width="6" height="6" fill="#38bdf8"/><rect x="46" y="43" width="6" height="6" fill="#38bdf8"/><rect x="55" y="43" width="6" height="6" fill="#38bdf8"/>'
    )
  };

  var PHOTO_BY_STOCK = {
    'B-001-D': 'assets/img/items/ballpen-black.jpg',
    'B-001-E': 'assets/img/items/ballpen-black.jpg',
    'B-016-R': 'assets/img/items/ballpen-black.jpg',
    'C-002-H': 'assets/img/items/toner-cartridge.jpg',
    'C-004-V': 'assets/img/items/toner-cartridge.jpg',
    'C-004-P': 'assets/img/items/certificate-paper.jpg',
    'C-004-T': 'assets/img/items/certificate-paper.jpg',
    'P-002-A': 'assets/img/items/certificate-paper.jpg',
    'D-001-O': 'assets/img/items/brown-envelope.jpg',
    'D-001-P': 'assets/img/items/brown-envelope.jpg',
    'E-001-P': 'assets/img/items/brown-envelope.jpg',
    'F-001-J': 'assets/img/items/brown-envelope.jpg',
    'I-001-E': 'assets/img/items/ink-bottle.jpg',
    'I-001-F': 'assets/img/items/ink-bottle.jpg',
    'I-001-G': 'assets/img/items/ink-bottle.jpg',
    'I-001-H': 'assets/img/items/ink-bottle.jpg',
    'E-001-X': 'assets/img/items/laptop-dell.jpg'
  };

  window.getItemImage = function (item) {
    if (!item) return paperSvg(false);
    if (item.imageUrl) return item.imageUrl;
    if (item.stockNo && PHOTO_BY_STOCK[item.stockNo]) return PHOTO_BY_STOCK[item.stockNo];
    if (item.stockNo && BY_STOCK[item.stockNo]) return BY_STOCK[item.stockNo];
    var nm = (item.name + ' ' + (item.specification || '')).toLowerCase();
    if (/cyan/.test(nm)) return inkBottleSvg('#06b6d4', '#0e7490');
    if (/magenta/.test(nm)) return inkBottleSvg('#ec4899', '#be185d');
    if (/yellow/.test(nm)) return inkBottleSvg('#eab308', '#a16207');
    if (/ink bottle|t664/.test(nm)) return inkBottleSvg('#1e293b', '#0f172a');
    if (/toner/.test(nm)) return tonerSvg('TONER', '#10b981');
    if (/red/.test(nm) && /pen/.test(nm)) return penSvg('#dc2626', '#991b1b');
    if (/blue/.test(nm) && /pen/.test(nm)) return penSvg('#2563eb', '#1d4ed8');
    if (/pen/.test(nm)) return penSvg('#1e293b', '#0f172a');
    if (/envelope|folder/.test(nm)) return envelopeSvg('#c28e5c', '#a87444', /expand/.test(nm), /12-pocket/.test(nm));
    if (/certificate/.test(nm)) return paperSvg(true);
    if (/laptop|dell|computer/.test(nm)) return BY_STOCK['E-001-X'];
    if (/switch|router|network/.test(nm)) return BY_STOCK['E-002-N'];
    return paperSvg(false);
  };
})();
