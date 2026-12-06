(function () {
  'use strict';
  function el(t, c, h) { var e = document.createElement(t); if (c) e.className = c; if (h != null) e.innerHTML = h; return e; }
  function tst(m, t) { try { toast(m, t); } catch (e) {} }
  document.querySelectorAll('.logout-btn').forEach(function (b) { b.title = 'Log out'; b.setAttribute('aria-label', 'Log out'); });

  var ICONS = { 'Writing Instruments': 'fa-pen', 'Paper Products': 'fa-file-lines', 'Printer Consumables': 'fa-print', 'Filing & Organization': 'fa-folder-open', 'Cleaning Materials': 'fa-broom', 'Other Supplies': 'fa-box', 'Computer Equipment': 'fa-laptop', 'Network Equipment': 'fa-network-wired', 'Hand Tools': 'fa-screwdriver-wrench', 'Laboratory Equipment': 'fa-flask', 'Other Equipment': 'fa-toolbox' };

  function chips(selId, label) {
    var sel = document.getElementById(selId); if (!sel) return null;
    var g = el('div', 'filter-chip-group'), row = el('div', 'chips');
    g.appendChild(el('span', 'chip-label', label)); g.appendChild(row);
    Array.prototype.forEach.call(sel.options, function (o) {
      var b = el('button', 'chip'); b.type = 'button'; b.textContent = o.textContent.replace(/^All .*/, 'All'); b.dataset.v = o.value;
      b.onclick = function () { sel.value = o.value; sel.dispatchEvent(new Event('change', { bubbles: true })); };
      row.appendChild(b);
    });
    function sync() { row.querySelectorAll('.chip').forEach(function (c) { c.classList.toggle('active', c.dataset.v === sel.value); }); }
    sel.addEventListener('change', sync); sync();
    sel.parentNode.insertBefore(g, sel); sel.style.display = 'none';
    return g;
  }
  function labelBefore(id, text) { var s = document.getElementById(id); if (s) s.parentNode.insertBefore(el('span', 'chip-label', text), s); }

  function setup(c) {
    var page = document.getElementById(c.page); if (!page) return;
    var search = document.getElementById(c.search), tbody = document.getElementById(c.tbody);
    var table = tbody && tbody.closest('table'), panel = tbody && tbody.closest('.panel-table-full');
    var addBtn = page.querySelector('.page-content > div > .btn-primary');
    var box = page.querySelector('.employee-filter');
    if (!search || !panel || !table) return;
    panel.classList.add('themed');

    /* left panel: chip filters + labels + reset */
    var anchor = box.firstElementChild;
    c.chips.forEach(function (x) { var g = chips(x[0], x[1]); if (g) { box.insertBefore(g, anchor.nextSibling); anchor = g; } });
    (c.labels || []).forEach(function (x) { labelBefore(x[0], x[1]); });
    var sortSel = null;
    if (c.addSort) {
      var sg = el('div', 'filter-chip-group'); sg.appendChild(el('span', 'chip-label', 'SORT BY'));
      sortSel = el('select', '', '<option value="">Default order</option><option value="1|asc">Name (A–Z)</option><option value="1|desc">Name (Z–A)</option><option value="6|asc">Stock (Low → High)</option><option value="6|desc">Stock (High → Low)</option>');
      sortSel.id = 'inv-sort-ui'; sg.appendChild(sortSel); box.appendChild(sg);
      sortSel.onchange = function () {
        if (!window.SupplyUI) return;
        if (!sortSel.value) return SupplyUI.clearSort(table);
        var p = sortSel.value.split('|'); SupplyUI.sortBy(table, +p[0], p[1]);
      };
    }
    function reset() {
      c.reset.forEach(function (id) { var s = document.getElementById(id); if (s) { s.value = s.options[0].value; s.dispatchEvent(new Event('change', { bubbles: true })); } });
      if (sortSel) sortSel.value = '';
      if (window.SupplyUI) SupplyUI.clearSort(table);
      search.value = ''; search.dispatchEvent(new Event('keyup', { bubbles: true }));
    }
    var rb = el('button', 'reset-filters', '<i class="fas fa-rotate-left"></i> Reset Filters'); rb.type = 'button'; rb.onclick = function () { reset(); tst('Filters reset.', 'info'); };
    box.appendChild(rb);

    /* toolbar: search (+Scan), view toggle, more menu, Add button */
    var tb = el('div', 'list-toolbar'), sbar = search.closest('.search-bar');
    var scan = el('button', 'scan-btn', '<i class="fas fa-barcode"></i> Scan'); scan.type = 'button'; scan.title = 'Scan a barcode or type a stock number';
    scan.onclick = function () { search.focus(); search.select(); tst('Scanner ready: scan or type a stock number.', 'info'); };
    sbar.appendChild(scan); tb.appendChild(sbar);
    var vt = el('div', 'view-toggle'), bl = el('button', 'active', '<i class="fas fa-list"></i>'), bg = el('button', '', '<i class="fas fa-table-cells-large"></i>');
    bl.type = bg.type = 'button'; bl.title = 'List view'; bg.title = 'Grid view'; bl.setAttribute('aria-label', 'List view'); bg.setAttribute('aria-label', 'Grid view');
    bl.onclick = function () { panel.classList.remove('view-grid'); bl.classList.add('active'); bg.classList.remove('active'); };
    bg.onclick = function () { panel.classList.add('view-grid'); bg.classList.add('active'); bl.classList.remove('active'); };
    vt.appendChild(bl); vt.appendChild(bg); tb.appendChild(vt);
    var more = el('button', 'more-btn', '<i class="fas fa-ellipsis"></i>'); more.type = 'button'; more.setAttribute('aria-label', 'More actions'); more.title = 'More actions';
    var menu = el('div', 'more-menu');
    [['fa-plus', 'Add new item', 'Register a new supply or equipment item', function () { openModal('modal-add-item'); }],
     ['fa-file-csv', 'Export to CSV', 'Download the rows currently shown', function () { var b = panel.querySelector('.export-csv-btn'); if (b) b.click(); }],
     ['fa-print', 'Print list', 'Open the print dialog or save as PDF', function () { window.print(); }],
     ['fa-rotate-left', 'Reset filters', 'Clear search, filters and sorting', function () { reset(); }]
    ].forEach(function (m) {
      var it = el('div', 'more-item', '<i class="fas ' + m[0] + '"></i><div><b>' + m[1] + '</b><span>' + m[2] + '</span></div>');
      it.onclick = function () { menu.classList.remove('open'); m[3](); }; menu.appendChild(it);
    });
    more.onclick = function (e) { e.stopPropagation(); menu.classList.toggle('open'); };
    document.addEventListener('click', function () { menu.classList.remove('open'); });
    tb.appendChild(more); if (addBtn) tb.appendChild(addBtn); tb.appendChild(menu);
    panel.insertBefore(tb, panel.firstChild);

    /* title count */
    var ht = page.querySelector('.header-title'), cnt = el('div', 'total-count');
    if (ht) ht.insertBefore(cnt, ht.children[1] || null);
    function count() { try { cnt.innerHTML = '<b>' + inventory.length + '</b> total items'; } catch (e) {} }

    /* thumbnails + subtitle on each (re)rendered row */
    function decorate() {
      Array.prototype.forEach.call(tbody.rows, function (tr) {
        if (tr.cells.length < 2 || tr.querySelector('.thumb')) return;
        var td = tr.cells[1], no = tr.cells[0].textContent.trim(), item = null;
        try { item = inventory.find(function (i) { return i.stockNo === no; }); } catch (e) {}
        var cat = item ? item.category : (tr.cells[4] ? tr.cells[4].textContent.trim() : '');
        var th = el('div', 'thumb' + (cat === 'Equipment' ? ' eq' : ''), '<i class="fas ' + ((item && ICONS[item.subCategory]) || (cat === 'Equipment' ? 'fa-toolbox' : 'fa-box')) + '"></i>');
        var w = el('div', 'name-wrap'), txt = el('div', 'nm');
        while (td.firstChild) txt.appendChild(td.firstChild);
        var sub = el('span', 'sub'); sub.dataset.sub = (item ? item.subCategory + ' · ' : '') + no; txt.appendChild(sub);
        w.appendChild(th); w.appendChild(txt); td.appendChild(w);
      });
      count();
    }
    new MutationObserver(decorate).observe(tbody, { childList: true }); decorate();
  }

  setup({ page: 'page-admin-inventory', search: 'inv-search', tbody: 'inventory-table-body', addSort: true,
    chips: [['inv-status-filter', 'STOCK STATUS'], ['inv-category-filter', 'CATEGORY']], labels: [['inv-subcategory-filter', 'SUB-CATEGORY']],
    reset: ['inv-category-filter', 'inv-subcategory-filter', 'inv-status-filter'] });
  setup({ page: 'page-admin-masterlist', search: 'master-search', tbody: 'master-table-body',
    chips: [['master-status-filter', 'STOCK STATUS'], ['master-category-filter', 'CATEGORY']], labels: [['master-sort', 'SORT BY']],
    reset: ['master-category-filter', 'master-status-filter', 'master-sort'] });
})();
