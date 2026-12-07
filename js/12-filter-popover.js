/* Unified upper-right Search + Filter Popover in .top-header .header-actions across all Admin & Employee pages */
(function () {
  'use strict';

  function el(tag, cls, html) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (html != null) node.innerHTML = html;
    return node;
  }

  function closeAllPopovers(except) {
    document.querySelectorAll('.filter-popover.open').forEach(function (p) {
      if (p !== except) {
        p.classList.remove('open');
        var btn = p.parentNode && p.parentNode.querySelector('.filter-toggle-btn');
        if (btn) btn.setAttribute('aria-expanded', 'false');
      }
    });
  }

  function updateFilterBadge(wrap) {
    var pop = wrap.querySelector('.filter-popover');
    var btn = wrap.querySelector('.filter-toggle-btn');
    var badge = wrap.querySelector('.filter-badge');
    if (!pop || !btn || !badge) return;
    var activeCount = 0;
    pop.querySelectorAll('select').forEach(function (sel) {
      if (sel.options.length && sel.selectedIndex > 0) activeCount++;
    });
    pop.querySelectorAll('input[type="date"], input[type="month"]').forEach(function (inp) {
      if (inp.value) activeCount++;
    });
    btn.classList.toggle('has-active', activeCount > 0);
    badge.textContent = activeCount;
    badge.style.display = activeCount > 0 ? 'inline-flex' : 'none';
  }

  function buildPopover(filterEl, extraResetFn) {
    var wrap = el('div', 'filter-popover-wrap');
    var btn = el('button', 'filter-toggle-btn', '<i class="fas fa-sliders-h"></i><span>Filter</span><span class="filter-badge" style="display:none">0</span>');
    btn.type = 'button';
    btn.setAttribute('aria-expanded', 'false');
    btn.title = 'Filter options';

    var pop = el('div', 'filter-popover');
    var head = el('div', 'filter-popover-header', '<span>Filter Options</span>');
    pop.appendChild(head);

    var body = el('div', 'filter-popover-body');
    while (filterEl.firstChild) {
      var child = filterEl.firstChild;
      if (child.nodeType === 1 && child.tagName === 'SPAN' && /^FILTER/i.test(child.textContent.trim())) {
        filterEl.removeChild(child);
        continue;
      }
      body.appendChild(child);
    }

    if (!body.querySelector('.reset-filters')) {
      var resetBtn = el('button', 'reset-filters', '<i class="fas fa-rotate-left"></i> Reset Filters');
      resetBtn.type = 'button';
      resetBtn.onclick = function () {
        body.querySelectorAll('select').forEach(function (s) {
          if (s.options.length) {
            s.value = s.options[0].value;
            s.dispatchEvent(new Event('change', { bubbles: true }));
          }
        });
        body.querySelectorAll('input[type="date"], input[type="month"]').forEach(function (inp) {
          inp.value = '';
          inp.dispatchEvent(new Event('change', { bubbles: true }));
        });
        if (typeof extraResetFn === 'function') extraResetFn();
        updateFilterBadge(wrap);
      };
      body.appendChild(resetBtn);
    }

    pop.appendChild(body);
    wrap.appendChild(btn);
    wrap.appendChild(pop);

    btn.addEventListener('click', function (e) {
      e.stopPropagation();
      var willOpen = !pop.classList.contains('open');
      closeAllPopovers(pop);
      pop.classList.toggle('open', willOpen);
      btn.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
    });

    pop.addEventListener('click', function (e) { e.stopPropagation(); });
    pop.addEventListener('change', function () { updateFilterBadge(wrap); });
    updateFilterBadge(wrap);

    return wrap;
  }

  function getMasterListRows() {
    var table = document.querySelector('#page-admin-masterlist table.data-table');
    if (!table) return { headers: [], rows: [] };
    var headers = Array.prototype.map.call(table.tHead.rows[0].cells, function (th) {
      return th.textContent.trim();
    });
    var rows = Array.prototype.filter.call(table.tBodies[0].rows, function (tr) {
      return tr.style.display !== 'none';
    }).map(function (tr) {
      return Array.prototype.map.call(tr.cells, function (td, idx) {
        if (idx === 1) {
          var nm = td.querySelector('.nm');
          if (nm) {
            var clone = nm.cloneNode(true);
            var sub = clone.querySelector('.sub');
            if (sub) sub.remove();
            return clone.textContent.trim();
          }
        }
        return td.textContent.trim();
      });
    });
    return { headers: headers, rows: rows };
  }

  function buildMasterTableHtml(data) {
    var thStyle = 'border:1px solid #000; padding:6px 8px; text-align:left; background:#eef2f7; font-size:11px;';
    var tdStyle = 'border:1px solid #000; padding:6px 8px; text-align:left; font-size:11px;';
    var thead = '<tr>' + data.headers.map(function (h) { return '<th style="' + thStyle + '">' + h + '</th>'; }).join('') + '</tr>';
    var tbody = data.rows.length
      ? data.rows.map(function (r) {
          return '<tr>' + r.map(function (c) { return '<td style="' + tdStyle + '">' + String(c).replace(/</g, '&lt;') + '</td>'; }).join('') + '</tr>';
        }).join('')
      : '<tr><td colspan="' + data.headers.length + '" style="' + tdStyle + ' text-align:center;">No items to display.</td></tr>';
    return '<table style="width:100%; border-collapse:collapse;"><thead>' + thead + '</thead><tbody>' + tbody + '</tbody></table>';
  }

  function downloadBlob(content, mime, filename) {
    var blob = new Blob([content], { type: mime });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }

  function exportMasterPDF() {
    var data = getMasterListRows();
    var area = document.getElementById('pdf-print-area');
    if (!area || typeof openModal !== 'function') return window.print();
    area.innerHTML = '<h2 style="text-align:center; font-size:18px; margin-bottom:4px;">COMPLETE ITEM CATALOGUE — MASTER LIST</h2>' +
      '<p style="text-align:center; font-size:11px; color:#555; margin-bottom:14px;">Generated ' + new Date().toLocaleDateString() + ' &bull; ' + data.rows.length + ' items</p>' +
      buildMasterTableHtml(data);
    openModal('modal-print-pdf');
  }

  function exportMasterWord() {
    var data = getMasterListRows();
    var html = '<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">' +
      '<head><meta charset="utf-8"><title>Master List</title></head><body style="font-family:Segoe UI,Arial,sans-serif;">' +
      '<h2 style="text-align:center;">COMPLETE ITEM CATALOGUE — MASTER LIST</h2>' +
      '<p style="text-align:center;font-size:11px;color:#555;">Generated ' + new Date().toLocaleDateString() + ' &bull; ' + data.rows.length + ' items</p>' +
      buildMasterTableHtml(data) + '</body></html>';
    downloadBlob('\ufeff' + html, 'application/msword', 'master-list.doc');
    try { toast('Exported Master List to Word (.doc).', 'success'); } catch (e) {}
  }

  function exportMasterExcel() {
    var data = getMasterListRows();
    var html = '<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">' +
      '<head><meta charset="utf-8"><!--[if gte mso 9]><xml><x:ExcelWorkbook><x:ExcelWorksheets><x:ExcelWorksheet><x:Name>Master List</x:Name><x:WorksheetOptions><x:DisplayGridlines/></x:WorksheetOptions></x:ExcelWorksheet></x:ExcelWorksheets></x:ExcelWorkbook></xml><![endif]--></head>' +
      '<body>' + buildMasterTableHtml(data) + '</body></html>';
    downloadBlob('\ufeff' + html, 'application/vnd.ms-excel', 'master-list.xls');
    try { toast('Exported Master List to Excel (.xls).', 'success'); } catch (e) {}
  }

  function buildMasterExportControl() {
    var wrap = el('div', 'filter-popover-wrap print-export-wrap');
    var btn = el('button', 'filter-toggle-btn print-export-btn', '<i class="fas fa-print"></i><span>Print / Export</span><i class="fas fa-chevron-down" style="font-size:10px;opacity:.75;"></i>');
    btn.type = 'button';
    btn.setAttribute('aria-expanded', 'false');
    var menu = el('div', 'filter-popover print-export-menu');
    [
      ['fa-file-pdf', 'Print / Save as PDF', exportMasterPDF],
      ['fa-file-word', 'Export to Word (.doc)', exportMasterWord],
      ['fa-file-excel', 'Export to Excel (.xls)', exportMasterExcel]
    ].forEach(function (opt) {
      var item = el('button', 'print-export-option', '<i class="fas ' + opt[0] + '"></i><span>' + opt[1] + '</span>');
      item.type = 'button';
      item.onclick = function () {
        menu.classList.remove('open');
        btn.setAttribute('aria-expanded', 'false');
        opt[2]();
      };
      menu.appendChild(item);
    });
    btn.addEventListener('click', function (e) {
      e.stopPropagation();
      var willOpen = !menu.classList.contains('open');
      closeAllPopovers(menu);
      menu.classList.toggle('open', willOpen);
      btn.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
    });
    wrap.appendChild(btn);
    wrap.appendChild(menu);
    return wrap;
  }

  /* Place search bar + optional filter popover at the start of .top-header .header-actions (upper right) */
  function placeInHeader(page, searchNode, popWrap) {
    var actions = page.querySelector('.top-header .header-actions');
    if (!actions) return;
    var anchor = actions.querySelector('#theme-toggle, .notification-wrapper, .employee-user-info, .logout-btn');
    if (searchNode) {
      if (anchor) actions.insertBefore(searchNode, anchor);
      else actions.appendChild(searchNode);
    }
    if (popWrap) {
      if (anchor) actions.insertBefore(popWrap, anchor);
      else actions.appendChild(popWrap);
    }
  }

  /* Merge .panel-header title into .list-toolbar left side */
  function ensureToolbar(panel) {
    var tb = panel.querySelector('.list-toolbar');
    if (!tb) {
      tb = el('div', 'list-toolbar');
      panel.insertBefore(tb, panel.firstChild);
    }
    var left = tb.querySelector('.toolbar-left');
    if (!left) {
      left = el('div', 'toolbar-left');
      tb.insertBefore(left, tb.firstChild);
    }
    var ph = panel.querySelector('.panel-header');
    if (ph && !left.querySelector('.toolbar-title')) {
      var title = el('div', 'toolbar-title');
      while (ph.firstChild) title.appendChild(ph.firstChild);
      left.appendChild(title);
      ph.remove();
    }
    var right = tb.querySelector('.toolbar-right');
    if (!right) {
      right = el('div', 'toolbar-right');
      tb.appendChild(right);
    }
    return { tb: tb, left: left, right: right };
  }

  /* 1. Inventory & Master List */
  ['page-admin-inventory', 'page-admin-masterlist'].forEach(function (pageId) {
    var page = document.getElementById(pageId);
    if (!page) return;
    var panel = page.querySelector('.panel-table-full');
    var filter = page.querySelector('.employee-filter');
    if (!panel || !filter) return;

    var slots = ensureToolbar(panel);
    var tb = slots.tb, right = slots.right;

    var addBtn = tb.querySelector('.btn-primary');
    var sbar = tb.querySelector('.search-bar');
    var vt = tb.querySelector('.view-toggle');

    var oldWrap = filter.parentElement;
    placeInHeader(page, sbar, buildPopover(filter));

    if (vt) right.appendChild(vt);
    if (pageId === 'page-admin-masterlist') {
      right.appendChild(buildMasterExportControl());
    }
    if (addBtn) right.appendChild(addBtn);

    if (filter.parentElement) filter.remove();
    if (oldWrap && oldWrap !== page.querySelector('.page-content') && !oldWrap.children.length) {
      oldWrap.remove();
    }
  });

  /* 2. Admin Requisition Hub */
  (function () {
    var page = document.getElementById('page-admin-requisition');
    if (!page) return;
    var panel = page.querySelector('.panel-table-full');
    var search = document.getElementById('admin-req-search');
    var filter = page.querySelector('.employee-filter');
    if (!panel || !search || !filter) return;

    var slots = ensureToolbar(panel);
    var reportBtn = filter.querySelector('.btn-primary');
    filter.querySelectorAll('.btn-secondary').forEach(function (b) { b.remove(); });

    var sbar = search.closest('.search-bar');
    var oldWrap = filter.parentElement;
    placeInHeader(page, sbar, buildPopover(filter));

    if (reportBtn) slots.right.appendChild(reportBtn);
    if (filter.parentElement) filter.remove();
    if (oldWrap && oldWrap !== page.querySelector('.page-content') && !oldWrap.children.length) {
      oldWrap.remove();
    }
  })();

  /* 3. Admin Approval Review */
  (function () {
    var page = document.getElementById('page-admin-approval');
    if (!page) return;
    var search = document.getElementById('approval-search');
    var filter = page.querySelector('.employee-filter');
    if (!search || !filter) return;

    var sbar = search.closest('.search-bar');
    placeInHeader(page, sbar, buildPopover(filter));
    if (filter.parentElement) filter.remove();
  })();

  /* 4. Admin Return & Repair */
  (function () {
    var page = document.getElementById('page-admin-return');
    if (!page) return;
    var main = page.querySelector('.layout-return-main');
    var search = document.getElementById('return-search');
    var filter = page.querySelector('.employee-filter');
    if (!main || !search || !filter) return;

    var sbar = search.closest('.search-bar');
    placeInHeader(page, sbar, buildPopover(filter));
    if (filter.parentElement) filter.remove();

    var panels = main.querySelectorAll(':scope > .panel-table-full');
    if (panels.length >= 3) {
      var split = el('div', 'split-layout even');
      split.appendChild(panels[1]);
      split.appendChild(panels[2]);
      main.appendChild(split);
    }
  })();

  /* 5. Admin Borrower Analytics */
  (function () {
    var page = document.getElementById('page-admin-borrowers');
    if (!page) return;
    var search = document.getElementById('borrower-search');
    var filter = page.querySelector('.employee-filter');
    if (!search || !filter) return;

    var sbar = search.closest('.search-bar');
    placeInHeader(page, sbar, buildPopover(filter));
    if (filter.parentElement) filter.remove();
  })();

  /* 5b. Admin Office Usage */
  (function () {
    var page = document.getElementById('page-admin-office-usage');
    if (!page) return;
    var search = document.getElementById('office-usage-search');
    var filter = page.querySelector('.employee-filter');
    if (!search || !filter) return;

    page.querySelectorAll('.panel-table-full').forEach(function (p) {
      p.classList.add('themed');
      ensureToolbar(p);
    });
    var sbar = search.closest('.search-bar');
    placeInHeader(page, sbar, buildPopover(filter));
    if (filter.parentElement) filter.remove();
  })();

  /* 5c. Admin Walk-In Release */
  (function () {
    var page = document.getElementById('page-admin-walkin');
    if (!page) return;
    var search = document.getElementById('walkin-search');
    var panel = page.querySelector('.panel-table-full');
    var risBtn = document.getElementById('walkin-new-ris-btn');
    if (panel) {
      panel.classList.add('themed');
      var slots = ensureToolbar(panel);
      if (risBtn) slots.right.appendChild(risBtn);
    }
    if (search) {
      placeInHeader(page, search.closest('.search-bar'), null);
    }
  })();

  /* 6. Employee Catalog */
  (function () {
    var page = document.getElementById('page-employee-catalog');
    if (!page) return;
    var area = page.querySelector('.employee-search-area');
    var search = document.getElementById('employee-search');
    var filter = area && area.querySelector('.employee-filter');
    if (!area || !search || !filter) return;

    var sWrap = search.closest('.employee-search-input');
    if (sWrap) sWrap.className = 'search-bar header-search-bar';
    placeInHeader(page, sWrap, buildPopover(filter));
    area.remove();
  })();

  /* 7. Employee My Request Status */
  (function () {
    var page = document.getElementById('page-employee-requests');
    if (!page) return;
    var panel = page.querySelector('.panel-table-full');
    var area = page.querySelector('.employee-search-area');
    var search = document.getElementById('emp-req-search');
    var filter = area && area.querySelector('.employee-filter');
    if (!area || !search || !filter) return;

    if (panel) {
      panel.classList.add('themed');
      ensureToolbar(panel);
    }
    var sWrap = search.closest('.employee-search-input');
    if (sWrap) sWrap.className = 'search-bar header-search-bar';
    placeInHeader(page, sWrap, buildPopover(filter));
    area.remove();
  })();

  /* 8. Employee Return Equipment */
  (function () {
    var page = document.getElementById('page-employee-return');
    if (!page) return;
    var panel = page.querySelector('.panel-table-full');
    var area = page.querySelector('.employee-search-area');
    var search = document.getElementById('emp-return-search');
    if (!area || !search) return;

    if (panel) {
      panel.classList.add('themed');
      ensureToolbar(panel);
    }
    var sWrap = search.closest('.employee-search-input');
    if (sWrap) sWrap.className = 'search-bar header-search-bar';
    placeInHeader(page, sWrap, null);
    area.remove();
  })();

  document.addEventListener('click', function () { closeAllPopovers(null); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') closeAllPopovers(null);
  });
})();
