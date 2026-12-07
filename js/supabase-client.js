/* Sup'Ply Portal — Supabase Client & Persistence Layer
 * 1. Create a free project at https://supabase.com
 * 2. Run supabase-schema.sql in your Supabase SQL Editor
 * 3. Paste your Project URL and anon public key below
 */
(function () {
  'use strict';

  var SUPABASE_URL = 'https://nahgiywvkfikatwtrykl.supabase.co';
  var SUPABASE_ANON_KEY = 'sb_publishable_uT8IuzGNnkCV00v6VXTQaQ_4DnrsrR1';

  var configured =
    SUPABASE_URL &&
    SUPABASE_ANON_KEY &&
    SUPABASE_URL.indexOf('YOUR_SUPABASE') === -1 &&
    SUPABASE_ANON_KEY.indexOf('YOUR_SUPABASE') === -1 &&
    typeof window.supabase !== 'undefined';

  var client = configured ? window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY) : null;

  function saveLocalAvatar(email, avatar) {
    try {
      if (avatar) localStorage.setItem('supply_avatar_' + email, avatar);
      else localStorage.removeItem('supply_avatar_' + email);
    } catch (e) {}
  }
  function getLocalAvatar(email) {
    try { return localStorage.getItem('supply_avatar_' + email) || ''; } catch (e) { return ''; }
  }
  function toUserRow(u, includeAvatar) {
    var row = { email: u.email, password: u.password, role: u.role || 'employee', name: u.name, office: u.office, dept: u.dept };
    if (includeAvatar !== false) row.avatar_url = u.avatar || '';
    return row;
  }
  function fromUserRow(r) {
    return { email: r.email, password: r.password, role: r.role, name: r.name, office: r.office, dept: r.dept, avatar: r.avatar_url || getLocalAvatar(r.email) };
  }

  function toInvRow(i) {
    return {
      id: i.id,
      stock_no: i.stockNo || '',
      name: i.name,
      specification: i.specification || '',
      location: i.location || '',
      unit: i.unit || 'pc',
      category: i.category,
      sub_category: i.subCategory || '',
      stock: Number(i.stock) || 0,
      threshold: Number(i.threshold) || 5
    };
  }
  function fromInvRow(r) {
    return {
      id: Number(r.id),
      stockNo: r.stock_no || '',
      name: r.name,
      specification: r.specification || '',
      location: r.location || '',
      unit: r.unit || 'pc',
      category: r.category,
      subCategory: r.sub_category || '',
      stock: Number(r.stock) || 0,
      threshold: Number(r.threshold) || 5
    };
  }

  function toReqRow(q) {
    return {
      id: q.id,
      req_no: q.reqNo,
      item: q.item,
      category: q.category,
      unit: q.unit || 'pc',
      qty: Number(q.qty) || 1,
      stock_no: q.stockNo || '',
      purpose: q.purpose || '',
      remarks: q.remarks || '',
      requester: q.requester,
      requester_email: q.requesterEmail,
      office: q.office || '',
      dept: q.dept || '',
      date: q.date,
      status: q.status || 'Pending',
      approved_date: q.approvedDate || null
    };
  }
  function fromReqRow(r) {
    return {
      id: Number(r.id),
      reqNo: r.req_no,
      item: r.item,
      category: r.category,
      unit: r.unit || 'pc',
      qty: Number(r.qty) || 1,
      stockNo: r.stock_no || '',
      purpose: r.purpose || '',
      remarks: r.remarks || '',
      requester: r.requester,
      requesterEmail: r.requester_email,
      office: r.office || '',
      dept: r.dept || '',
      date: r.date,
      status: r.status || 'Pending',
      approvedDate: r.approved_date || ''
    };
  }

  function toRetRow(t) {
    return {
      id: t.id,
      request_id: t.requestId,
      req_no: t.reqNo,
      item: t.item,
      unit: t.unit || 'pc',
      qty: Number(t.qty) || 1,
      returned_by: t.returnedBy,
      office: t.office || '',
      date_returned: t.dateReturned,
      date_issued: t.dateIssued || '',
      inspection_status: t.inspectionStatus || 'Pending Inspection',
      condition: t.condition || '',
      remarks: t.remarks || '',
      disposition: t.disposition || ''
    };
  }
  function fromRetRow(r) {
    return {
      id: Number(r.id),
      requestId: Number(r.request_id),
      reqNo: r.req_no,
      item: r.item,
      unit: r.unit || 'pc',
      qty: Number(r.qty) || 1,
      returnedBy: r.returned_by,
      office: r.office || '',
      dateReturned: r.date_returned,
      dateIssued: r.date_issued || '',
      inspectionStatus: r.inspection_status || 'Pending Inspection',
      condition: r.condition || '',
      remarks: r.remarks || '',
      disposition: r.disposition || ''
    };
  }

  function toNotifRow(n) {
    return {
      id: Math.floor(Number(n.id)),
      text: n.text,
      time: n.time || 'Just now',
      unread: Boolean(n.unread),
      type: n.type || 'info',
      to_email: n.to || 'admin'
    };
  }
  function fromNotifRow(r) {
    return {
      id: Number(r.id),
      text: r.text,
      time: r.time || 'Just now',
      unread: Boolean(r.unread),
      type: r.type || 'info',
      to: r.to_email || 'admin'
    };
  }

  function logErr(ctx, res) {
    if (res && res.error) {
      var msg = res.error.message || String(res.error);
      console.error('[Supabase ' + ctx + ']', msg);
      if (typeof toast === 'function') toast('Database error: ' + msg, 'error');
    }
  }

  var loadPromise = null;
  var bc = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('supply-portal-sync') : null;
  function notifyTabs() {
    try { if (bc) bc.postMessage({ type: 'sync', ts: Date.now() }); } catch (e) {}
  }

  window.SupplyDB = {
    enabled: Boolean(client),
    client: client,

    ensureLoaded: function () {
      return loadPromise || Promise.resolve(null);
    },

    loadAll: function () {
      if (!client) return Promise.resolve(null);
      loadPromise = (async function () {
        try {
          var res = await Promise.all([
            client.from('app_users').select('*').order('id', { ascending: true }),
            client.from('inventory').select('*').order('id', { ascending: true }),
            client.from('requests').select('*').order('id', { ascending: false }),
            client.from('returns').select('*').order('id', { ascending: false }),
            client.from('notifications').select('*').order('id', { ascending: false }).limit(100)
          ]);
          res.forEach(function (r, idx) { logErr('load_' + idx, r); });
          return {
            users: (res[0].data || []).map(fromUserRow),
            inventory: (res[1].data || []).map(fromInvRow),
            requests: (res[2].data || []).map(fromReqRow),
            returns: (res[3].data || []).map(fromRetRow),
            notifications: (res[4].data || []).map(fromNotifRow)
          };
        } catch (err) {
          console.error('[Supabase loadAll]', err);
          return null;
        }
      })();
      return loadPromise;
    },

    insertUser: function (u) {
      saveLocalAvatar(u.email, u.avatar || '');
      if (!client) return;
      client.from('app_users').insert(toUserRow(u, true)).then(function (r) {
        if (r && r.error && /avatar_url/i.test(r.error.message || '')) {
          client.from('app_users').insert(toUserRow(u, false)).then(function (r2) { logErr('insertUser', r2); });
        } else {
          logErr('insertUser', r);
        }
      });
    },
    updateUser: function (prevEmail, u) {
      saveLocalAvatar(u.email, u.avatar || '');
      if (!client) return;
      client.from('app_users').update(toUserRow(u, true)).eq('email', prevEmail).then(function (r) {
        if (r && r.error && /avatar_url/i.test(r.error.message || '')) {
          client.from('app_users').update(toUserRow(u, false)).eq('email', prevEmail).then(function (r2) { logErr('updateUser', r2); });
        } else {
          logErr('updateUser', r);
        }
      });
    },

    upsertInventory: function (item) {
      if (!client) return;
      client.from('inventory').upsert(toInvRow(item)).then(function (r) { logErr('upsertInventory', r); notifyTabs(); });
    },
    deleteInventory: function (id) {
      if (!client) return;
      client.from('inventory').delete().eq('id', id).then(function (r) { logErr('deleteInventory', r); notifyTabs(); });
    },

    upsertRequest: function (req) {
      if (!client) return;
      client.from('requests').upsert(toReqRow(req)).then(function (r) { logErr('upsertRequest', r); notifyTabs(); });
    },

    upsertReturn: function (ret) {
      if (!client) return;
      client.from('returns').upsert(toRetRow(ret)).then(function (r) { logErr('upsertReturn', r); notifyTabs(); });
    },

    insertNotification: function (n) {
      if (!client) return;
      client.from('notifications').upsert(toNotifRow(n)).then(function (r) { logErr('insertNotification', r); notifyTabs(); });
    },
    markNotifRead: function (id) {
      if (!client) return;
      client.from('notifications').update({ unread: false }).eq('id', Math.floor(Number(id))).then(function (r) { logErr('markNotifRead', r); notifyTabs(); });
    },
    markAllNotifsRead: function (toEmailOrNull) {
      if (!client) return;
      var q = client.from('notifications').update({ unread: false });
      if (toEmailOrNull) q = q.eq('to_email', toEmailOrNull);
      else q = q.eq('unread', true);
      q.then(function (r) { logErr('markAllNotifsRead', r); notifyTabs(); });
    },

    startRealtimeSync: function (onSync) {
      if (!client || typeof onSync !== 'function') return;
      var timer = null;
      var busy = false;
      function triggerSync() {
        clearTimeout(timer);
        timer = setTimeout(async function () {
          if (busy || document.visibilityState === 'hidden') return;
          busy = true;
          try {
            var data = await window.SupplyDB.loadAll();
            if (data) onSync(data);
          } finally {
            busy = false;
          }
        }, 200);
      }

      try {
        client
          .channel('supply-portal-live')
          .on('postgres_changes', { event: '*', schema: 'public', table: 'inventory' }, triggerSync)
          .on('postgres_changes', { event: '*', schema: 'public', table: 'requests' }, triggerSync)
          .on('postgres_changes', { event: '*', schema: 'public', table: 'returns' }, triggerSync)
          .on('postgres_changes', { event: '*', schema: 'public', table: 'notifications' }, triggerSync)
          .on('postgres_changes', { event: '*', schema: 'public', table: 'app_users' }, triggerSync)
          .subscribe();
      } catch (e) {}

      /* Instant same-browser tab sync + 2s background sync & focus sync */
      if (bc) {
        bc.onmessage = function () { triggerSync(); };
      }
      setInterval(function () {
        if (document.visibilityState === 'visible') triggerSync();
      }, 2000);
      window.addEventListener('focus', triggerSync);
      document.addEventListener('visibilitychange', function () {
        if (document.visibilityState === 'visible') triggerSync();
      });
    }
  };
})();
