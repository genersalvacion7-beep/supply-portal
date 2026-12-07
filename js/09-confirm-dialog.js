(function () {
  'use strict';
  var bypass = false, busy = false, overlay, card, iconEl, titleEl, textEl, okBtn, cancelBtn, lastFocus, armTimer, resolver;

  /* Safe lookups into the app's own data (read-only; any failure just falls back to generic wording) */
  function findIn(listName, id) {
    try { var l = (listName === 'requests') ? requests : returns; return l.find(function (x) { return x.id === id; }); } catch (e) { return null; }
  }
  function describe(r) { return r ? (r.qty ? r.qty + ' ' + (r.unit || '') + ' of ' : '') + '“' + r.item + '”' : 'this item'; }

  /* One rule per function that needs a second look. a = parsed arguments from the button's onclick. */
  var RULES = {
    handleLogout: function () {
      return { icon: 'fa-sign-out-alt', tone: 'primary', title: 'Log out of Sup’Ply?', text: 'You’ll return to the sign-in screen.', ok: 'Log out' };
    },
    initiateReturn: function (a) {
      var r = findIn('requests', a[0]);
      return { icon: 'fa-undo-alt', tone: 'primary', title: 'Return this item?', text: describe(r) + ' will be sent to the admin for inspection. This can’t be undone from here.', ok: 'Yes, return it' };
    },
    handleApproval: function (a) {
      var r = findIn('requests', a[0]), rej = a[1] === 'reject';
      return rej
        ? { icon: 'fa-times', tone: 'danger', title: 'Reject this request?', text: (r ? 'Request ' + r.reqNo + ' for ' + describe(r) : 'This request') + ' will be rejected and the employee notified.', ok: 'Reject request' }
        : { icon: 'fa-check-circle', tone: 'success', title: 'Approve this request?', text: (r ? describe(r) : 'The requested items') + ' will be approved, deducted from stock and the employee notified.', ok: 'Approve request' };
    },
    finalizeInspection: function (a) {
      var r; try { r = findIn('returns', currentInspectId); } catch (e) {}
      return a[0] === 'reject'
        ? { icon: 'fa-tools', tone: 'danger', title: 'Reject and flag for repair?', text: describe(r) + ' will go to the maintenance queue instead of back to stock, and the return will be closed.', ok: 'Flag for repair' }
        : { icon: 'fa-check-circle', tone: 'success', title: 'Accept and restock?', text: describe(r) + ' will go back into inventory and the return will be closed.', ok: 'Accept & restock' };
    },
    markRepairDone: function (a) {
      var r = findIn('returns', a[0]);
      return { icon: 'fa-tools', tone: 'success', title: 'Mark repair as done?', text: describe(r) + ' will be restocked and the employee notified.', ok: 'Mark as done' };
    },
    submitRequisitionForm: function () {
      var rows = document.querySelectorAll('#ris-items-body .ris-item-row');
      if (rows.length > 1) {
        return { icon: 'fa-paper-plane', tone: 'primary', title: 'Submit ' + rows.length + ' items?', text: 'All ' + rows.length + ' items on this RIS will be submitted to the admin for review.', ok: 'Submit all (' + rows.length + ')' };
      }
      var item = (document.getElementById('form-requisition') || {}).value || 'this item';
      var qty = (document.getElementById('form-qty') || {}).value || '1';
      var unit = (document.getElementById('form-unit') || {}).value || 'pc';
      return { icon: 'fa-paper-plane', tone: 'primary', title: 'Submit this request?', text: 'Request ' + qty + ' ' + unit + ' of “' + item.trim() + '”? It will be sent to the admin for review.', ok: 'Submit request' };
    },
    confirmRejectRequest: function () {
      var r; try { r = findIn('requests', currentRejectReqId); } catch (e) {}
      return { icon: 'fa-times-circle', tone: 'danger', title: 'Confirm request rejection?', text: (r ? 'Request ' + r.reqNo + ' for ' + describe(r) : 'This request') + ' will be marked as Rejected and the employee will see your reason.', ok: 'Reject request' };
    }
  };

  function build() {
    if (overlay) return;
    overlay = document.createElement('div'); overlay.className = 'cd-overlay'; overlay.setAttribute('aria-hidden', 'true');
    card = document.createElement('div'); card.className = 'cd-card'; card.setAttribute('role', 'alertdialog'); card.setAttribute('aria-modal', 'true');
    card.setAttribute('aria-labelledby', 'cd-title'); card.setAttribute('aria-describedby', 'cd-text');
    iconEl = document.createElement('div'); iconEl.className = 'cd-icon';
    titleEl = document.createElement('h3'); titleEl.id = 'cd-title';
    textEl = document.createElement('p'); textEl.id = 'cd-text';
    var actions = document.createElement('div'); actions.className = 'cd-actions';
    cancelBtn = document.createElement('button'); cancelBtn.type = 'button'; cancelBtn.className = 'btn btn-secondary'; cancelBtn.textContent = 'Cancel';
    okBtn = document.createElement('button'); okBtn.type = 'button'; okBtn.id = 'cd-ok';
    actions.appendChild(cancelBtn); actions.appendChild(okBtn);
    card.appendChild(iconEl); card.appendChild(titleEl); card.appendChild(textEl); card.appendChild(actions);
    overlay.appendChild(card); document.body.appendChild(overlay);
    cancelBtn.addEventListener('click', function () { close(false); });
    okBtn.addEventListener('click', function () { if (okBtn.getAttribute('data-armed') === '1') close(true); });
    overlay.addEventListener('click', function (e) { if (e.target === overlay) close(false); });
  }

  function ask(cfg) {
    build(); busy = true; lastFocus = document.activeElement;
    card.className = 'cd-card cd-tone-' + (cfg.tone || 'primary');
    iconEl.innerHTML = '<i class="fas ' + cfg.icon + '"></i>';
    titleEl.textContent = cfg.title; textEl.textContent = cfg.text; okBtn.textContent = cfg.ok;
    okBtn.className = 'btn ' + (cfg.tone === 'danger' ? 'btn-danger' : cfg.tone === 'success' ? 'btn-success' : 'btn-primary');
    /* brief arming delay so a double-click can't confirm by accident */
    okBtn.setAttribute('data-armed', '0'); clearTimeout(armTimer); armTimer = setTimeout(function () { okBtn.setAttribute('data-armed', '1'); }, 450);
    overlay.classList.add('open'); overlay.setAttribute('aria-hidden', 'false');
    cancelBtn.focus();
    return new Promise(function (res) { resolver = res; });
  }

  function close(result) {
    if (!overlay) return;
    overlay.classList.remove('open'); overlay.setAttribute('aria-hidden', 'true'); clearTimeout(armTimer);
    busy = false; var r = resolver; resolver = null;
    try { if (lastFocus && lastFocus.focus) lastFocus.focus(); } catch (e) {}
    if (r) r(result);
  }

  function parseArgs(str) {
    if (!str.trim()) return [];
    return str.split(',').map(function (s) { s = s.trim().replace(/^['"]|['"]$/g, ''); return (s !== '' && !isNaN(s)) ? Number(s) : s; });
  }

  /* Capture-phase interception: runs before the button's own inline handler, which is only allowed through after the user confirms */
  document.addEventListener('click', function (e) {
    if (bypass) return;
    var el = e.target && e.target.closest ? e.target.closest('[onclick]') : null;
    if (!el) return;
    var m = (el.getAttribute('onclick') || '').match(/^\s*([A-Za-z_$][\w$]*)\s*\(([^)]*)\)/);
    if (!m || !RULES[m[1]]) return;
    e.preventDefault(); e.stopImmediatePropagation();
    if (busy) return;
    var cfg; try { cfg = RULES[m[1]](parseArgs(m[2])); } catch (err) { cfg = null; }
    if (!cfg) { bypass = true; try { el.click(); } finally { bypass = false; } return; }
    ask(cfg).then(function (ok) { if (!ok) return; bypass = true; try { el.click(); } finally { bypass = false; } });
  }, true);

  /* Keyboard while the dialog is open: Esc cancels (and doesn't reach the app's own Esc handler); Tab stays inside the dialog */
  document.addEventListener('keydown', function (e) {
    if (!busy) return;
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(false); }
    else if (e.key === 'Tab') {
      e.preventDefault(); e.stopPropagation();
      (document.activeElement === cancelBtn ? okBtn : cancelBtn).focus();
    }
  }, true);
})();
