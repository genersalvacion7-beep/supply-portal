/* ================= DATA & VARIABLES ================= */
let users = [
  { email:'admin@gmail.com', password:'admin123', role:'admin', name:'Gener Salvacion', office:'Admin Office', dept:'Administration' },
  { email:'employee@gmail.com', password:'employee123', role:'employee', name:'Gener Salvation', office:'USTP-Jasaan', dept:'Information Technology' }
];
let currentUser = null;

const UNITS = ['pc','box','dozen','pack','ream','set','roll','bottle','pair','bundle'];
const LOCATIONS = ['R1-A01','R1-A02','R1-B01','R2-A01','R2-B01','R3-A01','R3-B01','R4-A01','R4-B01','Storage Room A','Storage Room B','Lab Storage','IT Storage','Supply Closet'];

const SUB_CATEGORIES = {
  Supplies: ['Writing Instruments','Paper Products','Printer Consumables','Filing & Organization','Cleaning Materials','Other Supplies'],
  Equipment: ['Computer Equipment','Network Equipment','Hand Tools','Laboratory Equipment','Other Equipment']
};

/* SAMPLE DATA */
let inventory = [
  { id: 1, stockNo: 'B-001-D', name: 'Ballpen, Black', specification: '0.5mm smooth-writing', location: 'R1-A01', unit: 'box', category: 'Supplies', subCategory: 'Writing Instruments', stock: 50, threshold: 10 },
  { id: 2, stockNo: 'P-002-A', name: 'A4 Bond Paper', specification: '70gsm, sub-24', location: 'Storage Room A', unit: 'ream', category: 'Supplies', subCategory: 'Paper Products', stock: 120, threshold: 20 },
  { id: 3, stockNo: 'E-001-X', name: 'Dell Latitude 5420', specification: 'i5, 16GB RAM, 512GB SSD', location: 'IT Storage', unit: 'pc', category: 'Equipment', subCategory: 'Computer Equipment', stock: 5, threshold: 2 },
  { id: 4, stockNo: 'E-002-N', name: 'TP-Link 8-Port Switch', specification: 'Gigabit Unmanaged', location: 'Network Rack', unit: 'pc', category: 'Equipment', subCategory: 'Network Equipment', stock: 2, threshold: 1 },
  { id: 5, stockNo: 'C-003-M', name: 'Whiteboard Marker', specification: 'Black, Bullet Tip', location: 'R1-B01', unit: 'pack', category: 'Supplies', subCategory: 'Writing Instruments', stock: 8, threshold: 10 }
];

let requests = [
  { id: 1001, reqNo: 'REQ-1001', item: 'Dell Latitude 5420', category: 'Equipment', unit: 'pc', qty: 1, stockNo: 'E-001-X', purpose: 'For remote work setup', remarks: '', requester: 'Gener Salvation', requesterEmail: 'employee@gmail.com', office: 'USTP-Jasaan', dept: 'Information Technology', date: '2026-10-15', status: 'Approved', approvedDate: '2026-10-16' },
  { id: 1002, reqNo: 'REQ-1002', item: 'Ballpen, Black', category: 'Supplies', unit: 'box', qty: 2, stockNo: 'B-001-D', purpose: 'Departmental use', remarks: '', requester: 'Gener Salvation', requesterEmail: 'employee@gmail.com', office: 'USTP-Jasaan', dept: 'Information Technology', date: '2026-10-20', status: 'Pending' }
];

let returns = [];
let notifications = [];

let requestCounter = 1003;
let currentInspectId = null;
let currentRestockItemId = null;
let notificationFilter = 'all';
let topMode = 'requested';
let selectedCalendarDate = today();
let calendarMonth = new Date(); calendarMonth.setDate(1);

const NOTIF_META = {
  request:  { icon:'fa-file-alt',           color:'#0f9f6e', label:'Request' },
  approval: { icon:'fa-check-circle',       color:'#3fa37a', label:'Approval' },
  return:   { icon:'fa-undo-alt',           color:'#e8923a', label:'Return' },
  repair:   { icon:'fa-tools',              color:'#8574c9', label:'Repair' },
  stock:    { icon:'fa-exclamation-triangle', color:'#d9625f', label:'Stock Alert' },
  info:     { icon:'fa-info-circle',        color:'#66758a', label:'General' }
};
const NOTIF_FILTERS = [
  { key:'all', label:'All' }, { key:'request', label:'Requests' }, { key:'approval', label:'Approvals' },
  { key:'return', label:'Returns' }, { key:'stock', label:'Alerts' }
];

/* ================= HELPERS ================= */
function today() { return new Date().toISOString().split('T')[0]; }
function daysBetween(from, to) {
  if (!from) return 0;
  const a = new Date(from); const b = to ? new Date(to) : new Date();
  return Math.max(0, Math.round((b - a) / (1000 * 60 * 60 * 24)));
}
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
function initials(name) { return name.split(' ').map(n => n[0]).slice(0,2).join('').toUpperCase(); }
function notifMatchesFilter(n, f) {
  if (f === 'all') return true;
  if (f === 'return') return n.type === 'return' || n.type === 'repair';
  return n.type === f;
}

/* ================= TOAST & NOTIFICATIONS ================= */
function toast(message, type = 'info') {
  const container = document.getElementById('toast-container');
  const el = document.createElement('div');
  el.className = `toast toast-${type}`;
  const icons = { success:'fa-check-circle', error:'fa-exclamation-circle', warning:'fa-exclamation-triangle', info:'fa-info-circle' };
  el.innerHTML = `<i class="fas ${icons[type] || icons.info}"></i><span>${esc(message)}</span>`;
  container.appendChild(el);
  setTimeout(() => { el.classList.add('hiding'); setTimeout(() => el.remove(), 300); }, 3000);
}
function myNotifs() { return currentUser && currentUser.role === 'employee' ? notifications.filter(n => n.to === currentUser.email) : notifications; }
function reqEmailFor(id) { const q = requests.find(x => x.id === id); return q ? q.requesterEmail : 'admin'; }
function addNotification(text, type = 'info', to = 'admin') {
  const n = { id: Math.floor(Date.now() * 1000 + Math.random() * 1000), text, time: 'Just now', unread: true, type, to };
  notifications.unshift(n);
  if (window.SupplyDB) window.SupplyDB.insertNotification(n);
  renderNotifications();
}
function renderNotificationFilters() {
  const el = document.getElementById('notification-filters');
  if (!el) return;
  el.innerHTML = NOTIF_FILTERS.map(f => {
    const unread = myNotifs().filter(n => notifMatchesFilter(n, f.key) && n.unread).length;
    return `<span class="notif-chip ${notificationFilter === f.key ? 'active' : ''}" onclick="setNotificationFilter('${f.key}')">${f.label}${unread ? ' (' + unread + ')' : ''}</span>`;
  }).join('');
}
function setNotificationFilter(k) { notificationFilter = k; renderNotifications(); }
function markNotifRead(id) { const n = notifications.find(x => x.id === id); if (n) { n.unread = false; if (window.SupplyDB) window.SupplyDB.markNotifRead(id); renderNotifications(); } }
function renderNotifications() {
  renderNotificationFilters();
  const list = document.getElementById('notification-list');
  const countEl = document.getElementById('notif-count');
  if (!list) return;
  const unreadTotal = myNotifs().filter(n => n.unread).length;
  if (countEl) { countEl.textContent = unreadTotal > 99 ? '99+' : unreadTotal; countEl.style.display = unreadTotal ? 'flex' : 'none'; }
  const filtered = myNotifs().filter(n => notifMatchesFilter(n, notificationFilter));
  if (!filtered.length) {
    list.innerHTML = `<div class="empty-state" style="padding:20px;"><i class="fas fa-check-circle"></i> ${myNotifs().length ? 'Nothing in this category.' : "You're all caught up!"}</div>`;
    return;
  }
  list.innerHTML = filtered.map(n => {
    const meta = NOTIF_META[n.type] || NOTIF_META.info;
    return `<div class="notification-item ${n.unread ? 'unread' : ''}" onclick="markNotifRead(${n.id})">
      <div class="notif-icon" style="background-color:${meta.color}1a; color:${meta.color};"><i class="fas ${meta.icon}"></i></div>
      <div class="notif-body"><p>${esc(n.text)}</p><span>${meta.label} • ${n.time}</span></div>
    </div>`;
  }).join('');
}
function toggleNotifications(e) { e.stopPropagation(); document.getElementById('notification-dropdown').classList.toggle('active'); }
function markAllRead() { myNotifs().forEach(n => n.unread = false); if (window.SupplyDB) window.SupplyDB.markAllNotifsRead(currentUser && currentUser.role === 'employee' ? currentUser.email : null); renderNotifications(); toast("All notifications marked as read.", "success"); }
document.addEventListener('click', e => {
  const d = document.getElementById('notification-dropdown'); const b = document.getElementById('notification-bell');
  if (d && b && d.classList.contains('active') && !d.contains(e.target) && !b.contains(e.target)) d.classList.remove('active');
});

/* ================= AUTH ================= */
function handleLogin() {
  const email = document.getElementById('login-email').value.trim();
  const pass = document.getElementById('login-password').value.trim();
  if (!email || !pass) return toast("Please enter email and password.", "error");
  const user = users.find(u => u.email === email && u.password === pass);
  if (!user) return toast("Invalid email or password.", "error");
  currentUser = user;
  updateEmployeeHeaders();
  toast(`Welcome back, ${user.name}!`, "success");
  if (user.role === 'admin') showPage('page-admin-dashboard');
  else showPage('page-employee-catalog');
}
function handleLogout() {
  currentUser = null;
  document.getElementById('login-email').value = '';
  document.getElementById('login-password').value = '';
  showPage('page-login');
  toast("Logged out successfully.", "info");
}
function handleRegister() {
  const fname = document.getElementById('reg-fname').value.trim();
  const lname = document.getElementById('reg-lname').value.trim();
  const email = document.getElementById('reg-email').value.trim();
  const pass = document.getElementById('reg-password').value.trim();
  const office = document.getElementById('reg-office').value.trim();
  if (!fname || !lname || !email || !pass || !office) return toast("Please fill in all fields.", "error");
  if (users.some(u => u.email === email)) return toast("Email is already registered.", "error");
  const newUser = { email, password: pass, role:'employee', name:`${fname} ${lname}`, dept: office, office };
  users.push(newUser);
  if (window.SupplyDB) window.SupplyDB.insertUser(newUser);
  currentUser = newUser;
  updateEmployeeHeaders();
  toast("Registration successful!", "success");
  closeModal('modal-register');
  ['reg-fname','reg-lname','reg-email','reg-password','reg-office'].forEach(id => document.getElementById(id).value = '');
  showPage('page-employee-catalog');
}
function updateEmployeeHeaders() {
  if (!currentUser) return;
  document.querySelectorAll('.sidebar-footer .user-info h4').forEach(e => e.textContent = currentUser.name);
  document.querySelectorAll('.sidebar-footer .user-avatar').forEach(e => e.textContent = initials(currentUser.name));
  const display = `${currentUser.dept} • ${currentUser.office}`;
  ['emp-name-header','emp-name-header-req','emp-name-header-ret','emp-name-header-prof'].forEach(id => { const el = document.getElementById(id); if (el) el.textContent = currentUser.name; });
  ['emp-office-header','emp-office-header-req','emp-office-header-ret','emp-office-header-prof'].forEach(id => { const el = document.getElementById(id); if (el) el.textContent = display; });
}

/* ================= NAVIGATION ================= */
function showPage(pageId) {
  document.querySelectorAll('.page-container').forEach(p => p.classList.remove('active'));
  const target = document.getElementById(pageId);
  if (target) target.classList.add('active');

  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
  const navMap = { 'page-admin-dashboard':0, 'page-admin-inventory':1, 'page-admin-masterlist':2, 'page-admin-requisition':3, 'page-admin-approval':4, 'page-admin-return':5, 'page-admin-borrowers':6 };
  if (navMap[pageId] !== undefined) {
    const sidebar = document.querySelector(`#${pageId} .sidebar-nav`);
    if (sidebar) sidebar.children[navMap[pageId]].classList.add('active');
  }

  const empTabMap = { 'page-employee-catalog':0, 'page-employee-requests':1, 'page-employee-return':2, 'page-employee-profile':3 };
  if (empTabMap[pageId] !== undefined) {
    const page = document.getElementById(pageId);
    if (page) {
      const tabs = page.querySelectorAll('.employee-tab');
      tabs.forEach(t => t.classList.remove('active'));
      if (tabs[empTabMap[pageId]]) tabs[empTabMap[pageId]].classList.add('active');
    }
  }

  if (pageId === 'page-admin-dashboard') renderDashboard();
  if (pageId === 'page-admin-inventory') renderInventory();
  if (pageId === 'page-admin-masterlist') renderMasterList();
  if (pageId === 'page-admin-requisition') renderAdminRequisitions();
  if (pageId === 'page-admin-approval') renderApprovalQueue();
  if (pageId === 'page-admin-return') renderAdminReturns();
  if (pageId === 'page-admin-borrowers') renderBorrowerAnalytics();
  if (pageId === 'page-employee-catalog') renderEmployeeCatalog();
  if (pageId === 'page-employee-requests') renderEmployeeRequests();
  if (pageId === 'page-employee-return') renderEmployeeReturn();
  if (pageId === 'page-employee-profile') renderEmployeeProfile();
  const nw = document.querySelector('.notification-wrapper');
  const host = document.querySelector('#' + pageId + ' .header-actions, #' + pageId + ' .employee-header-right');
  if (nw && host) { host.insertBefore(nw, host.querySelector('.logout-btn')); nw.querySelector('.notification-dropdown').classList.remove('active'); renderNotifications(); }
}

/* ================= MODAL HELPERS ================= */
function openModal(id) { document.getElementById(id).classList.add('active'); }
function closeModal(id) { document.getElementById(id).classList.remove('active'); }
window.addEventListener('click', e => { if (e.target.classList.contains('modal-overlay')) e.target.classList.remove('active'); });

function syncSubCategoryOptions(catSelectId, subSelectId, allLabel) {
  const catEl = document.getElementById(catSelectId); const subEl = document.getElementById(subSelectId);
  if (!catEl || !subEl) return;
  const cat = catEl.value; const prev = subEl.value;
  let subs = [];
  if (cat === 'all') Object.values(SUB_CATEGORIES).forEach(a => subs.push(...a));
  else subs = SUB_CATEGORIES[cat] || [];
  subs = [...new Set(subs)];
  subEl.innerHTML = `<option value="all">${allLabel}</option>` + subs.map(s => `<option value="${s}"${s === prev ? ' selected' : ''}>${s}</option>`).join('');
}
function updateAddItemSubCategories() {
  const cat = document.getElementById('add-item-category').value;
  const sel = document.getElementById('add-item-subcategory');
  sel.innerHTML = (SUB_CATEGORIES[cat] || []).map(s => `<option>${s}</option>`).join('');
}
function populateUnitSelect(sel) { sel.innerHTML = UNITS.map(u => `<option value="${u}">${u}</option>`).join(''); }
function populateLocationSelect(sel) { sel.innerHTML = LOCATIONS.map(l => `<option value="${l}">${l}</option>`).join(''); }

function toggleSidebar() {
  const page = document.querySelector('.page-container.active'); if (!page || !page.querySelector('.sidebar')) return;
  const c = !page.querySelector('.sidebar').classList.contains('collapsed');
  document.querySelectorAll('.sidebar').forEach(x => x.classList.toggle('collapsed', c));
  document.querySelectorAll('.main-content').forEach(x => x.classList.toggle('expanded', c));
}

/* ================= STATS ================= */
function getStats() {
  return {
    totalItems: inventory.length,
    lowStock: inventory.filter(i => i.stock <= i.threshold).length,
    pendingApprovals: requests.filter(r => r.status === 'Pending').length,
    pendingInspection: returns.filter(r => r.inspectionStatus === 'Pending Inspection').length,
    underMaintenance: returns.filter(r => r.inspectionStatus === 'Sent for Repair').length
  };
}
function updateStats() {
  const stats = getStats();
  ['stat-total-items','stat-low-stock','stat-pending-approvals','stat-under-maintenance'].forEach((id,i) => {
    const key = ['totalItems','lowStock','pendingApprovals','underMaintenance'][i];
    const el = document.getElementById(id); if (el) el.textContent = stats[key];
  });
  const badges = { 'dash-badge': stats.totalItems, 'approval-badge': stats.pendingApprovals, 'approval-badge-nav': stats.pendingApprovals, 'return-badge': stats.pendingInspection, 'return-badge-nav': stats.pendingInspection, 'pending-inspection-badge': stats.pendingInspection, 'alert-count': stats.lowStock };
  Object.entries(badges).forEach(([id, val]) => { const el = document.getElementById(id); if (el) el.textContent = val; });
}

/* ================= DASHBOARD ================= */
function renderDashboard() { updateStats(); renderTopItems(); renderStockChart(); renderAlertCenter(); renderRecentActivity(); }
function setTopMode(mode) {
  topMode = mode;
  document.getElementById('seg-requested').classList.toggle('active', mode === 'requested');
  document.getElementById('seg-borrowed').classList.toggle('active', mode === 'borrowed');
  renderTopItems();
}
function getTopItems(mode) {
  const map = {};
  requests.forEach(r => {
    if (mode === 'borrowed' && r.status !== 'Approved') return;
    const key = r.item;
    if (!map[key]) map[key] = { item:r.item, category:r.category || 'Supplies', count:0, qty:0 };
    map[key].count++;
    map[key].qty += r.qty;
  });
  const arr = Object.values(map);
  arr.sort((a,b) => {
    if (mode === 'borrowed') return (b.qty - a.qty) || (b.count - a.count);
    return (b.count - a.count) || (b.qty - a.qty);
  });
  return arr.slice(0,5);
}
function renderTopItems() {
  const body = document.getElementById('top-items-body'); if (!body) return;
  const data = getTopItems(topMode);
  if (!data.length) { body.innerHTML = `<div class="empty-state"><i class="fas fa-trophy"></i> ${topMode === 'borrowed' ? 'No items borrowed yet.' : 'No items requested yet.'}</div>`; return; }
  const metricKey = topMode === 'borrowed' ? 'qty' : 'count';
  const max = data[0][metricKey] || 1;
  body.innerHTML = data.map((d,i) => {
    const val = d[metricKey]; const pct = Math.max(6, Math.round((val / max) * 100));
    const catClass = d.category === 'Equipment' ? 'cat-equipment' : 'cat-supplies';
    return `<div class="top-item"><div class="top-rank">${i+1}</div><div class="top-main"><div class="top-name">${esc(d.item)} <span class="cat-badge ${catClass}">${d.category}</span></div><div class="top-meta">${d.count} total request${d.count > 1 ? 's' : ''} • ${d.qty} unit${d.qty > 1 ? 's' : ''} ${topMode === 'borrowed' ? 'issued' : 'requested'}</div><div class="top-bar"><div class="top-bar-fill" style="width:${pct}%"></div></div></div><div class="top-value">${val}<span>${topMode === 'borrowed' ? 'units' : 'reqs'}</span></div></div>`;
  }).join('');
}
function renderStockChart() {
  const container = document.getElementById('stock-chart-container'); if (!container) return;
  container.innerHTML = '';
  const cats = [...new Set(inventory.map(i => i.category))];
  cats.forEach(cat => {
    const items = inventory.filter(i => i.category === cat);
    const total = items.reduce((s,i) => s + i.stock, 0);
    const max = Math.max(...items.map(i => i.stock), 1);
    const pct = Math.min(100, (total / (max * items.length || 1)) * 100);
    let cls = 'fill-green'; if (pct < 30) cls = 'fill-red'; else if (pct < 60) cls = 'fill-yellow';
    const bar = document.createElement('div'); bar.className = 'stock-bar-item';
    bar.innerHTML = `<div class="stock-bar-label"><span>${cat}</span><span>${items.length} item${items.length !== 1 ? 's' : ''} • ${total} units</span></div><div class="stock-bar-track"><div class="stock-bar-fill ${cls}" style="width:${pct}%"></div></div>`;
    container.appendChild(bar);
  });
  if (!cats.length) container.innerHTML = '<div class="empty-state"><i class="fas fa-boxes"></i> No inventory data.</div>';
}
function renderAlertCenter() {
  const list = document.getElementById('low-stock-list'); if (!list) return;
  const alerts = inventory.filter(i => i.stock <= i.threshold).sort((a,b) => {
    if (a.stock === 0 && b.stock !== 0) return -1; if (b.stock === 0 && a.stock !== 0) return 1;
    return (a.stock / (a.threshold || 1)) - (b.stock / (b.threshold || 1));
  });
  if (!alerts.length) { list.innerHTML = '<div class="empty-state"><i class="fas fa-check-circle"></i> All stock levels are healthy.</div>'; return; }
  list.innerHTML = alerts.map(item => {
    const critical = item.stock <= 0;
    return `<div class="list-item"><div class="list-item-info"><h4>${esc(item.name)} <span class="status-badge ${critical ? 'status-red' : 'status-yellow'}" style="font-size:10px; padding:2px 8px;">${critical ? 'Out of Stock' : 'Low Stock'}</span></h4><p>${item.category}${item.subCategory ? ' • ' + item.subCategory : ''} • ${item.stock} unit${item.stock === 1 ? '' : 's'} left (threshold ${item.threshold})</p></div><button class="btn-restock" onclick="openRestockModal(${item.id})">Restock</button></div>`;
  }).join('');
}
function renderRecentActivity() {
  const c = document.getElementById('recent-activity-list'); if (!c) return;
  c.innerHTML = '';
  if (!notifications.length) { c.innerHTML = '<div class="empty-state" style="padding:40px 20px;"><i class="fas fa-clock"></i> No recent activity yet.</div>'; return; }
  notifications.slice(0,5).forEach(n => {
    const meta = NOTIF_META[n.type] || NOTIF_META.info;
    const div = document.createElement('div'); div.className = 'activity-item';
    div.innerHTML = `<div class="activity-label" style="color:${meta.color};"><i class="fas ${meta.icon}"></i> ${meta.label}</div><div class="activity-value" style="margin-bottom:0;">${esc(n.text)}</div>`;
    c.appendChild(div);
  });
}

/* ================= RESTOCK ================= */
function openRestockModal(itemId) {
  const item = inventory.find(i => i.id === itemId); if (!item) return;
  currentRestockItemId = itemId;
  document.getElementById('restock-item-name').value = item.name;
  document.getElementById('restock-current-stock').value = item.stock + ' ' + (item.unit || 'units');
  document.getElementById('restock-amount').value = 10;
  openModal('modal-restock-item');
}
function confirmRestock() {
  const item = inventory.find(i => i.id === currentRestockItemId); if (!item) return;
  const amt = parseInt(document.getElementById('restock-amount').value, 10);
  if (isNaN(amt) || amt < 1) return toast('Please enter a valid restock amount (min 1).', 'error');
  item.stock += amt;
  if (window.SupplyDB) window.SupplyDB.upsertInventory(item);
  toast(`Restocked ${item.name} (+${amt}). New stock: ${item.stock}`, 'success');
  addNotification(`Restocked "${item.name}" (+${amt} ${item.unit}). Stock now ${item.stock}.`, 'stock');
  closeModal('modal-restock-item'); currentRestockItemId = null;
  renderDashboard(); renderInventory(); renderMasterList(); updateStats();
}

/* ================= INVENTORY ================= */
function renderCategorySummary() {
  const el = document.getElementById('cat-summary'); if (!el) return;
  el.innerHTML = ['Supplies','Equipment'].map(c => {
    const items = inventory.filter(i => i.category === c);
    const units = items.reduce((s,i) => s + i.stock, 0);
    const low = items.filter(i => i.stock <= i.threshold).length;
    const cls = c === 'Supplies' ? 'cat-supplies' : 'cat-equipment';
    return `<div class="cat-card"><div class="cat-card-top"><span class="cat-badge ${cls}">${c}</span><span class="cat-card-units">${units} units</span></div><div class="cat-card-value">${items.length}</div><div class="cat-card-label">item${items.length !== 1 ? 's' : ''} in catalog${low ? ` • <span style="color:#b45309; font-weight:600;">${low} need restock</span>` : ''}</div></div>`;
  }).join('');
}
function renderInventory() {
  renderCategorySummary();
  const tbody = document.getElementById('inventory-table-body'); if (!tbody) return;
  const q = (document.getElementById('inv-search')?.value || '').toLowerCase();
  const cat = document.getElementById('inv-category-filter')?.value || 'all';
  const sub = document.getElementById('inv-subcategory-filter')?.value || 'all';
  const stat = document.getElementById('inv-status-filter')?.value || 'all';
  tbody.innerHTML = '';
  let count = 0;
  inventory.forEach(item => {
    const status = item.stock <= 0 ? 'Out of Stock' : item.stock <= item.threshold ? 'Low Stock' : 'In Stock';
    const matches = (item.name.toLowerCase().includes(q) || (item.stockNo || '').toLowerCase().includes(q) || (item.specification || '').toLowerCase().includes(q)) && (cat === 'all' || item.category === cat) && (sub === 'all' || item.subCategory === sub) && (stat === 'all' || stat === status);
    if (!matches) return;
    count++;
    const badge = status === 'In Stock' ? 'status-green' : status === 'Low Stock' ? 'status-yellow' : 'status-red';
    const catCls = item.category === 'Equipment' ? 'cat-equipment' : 'cat-supplies';
    const tr = document.createElement('tr');
    tr.dataset.itemId = item.id;
    tr.innerHTML = `<td>${esc(item.stockNo || '-')}</td><td>${esc(item.name)}</td><td><span style="font-size:11px; color:var(--text-muted);">${esc(item.specification || '-')}</span></td><td>${esc(item.location || '-')}</td><td><span class="cat-badge ${catCls}">${item.category}</span></td><td>${esc(item.unit || 'pc')}</td><td><strong>${item.stock}</strong></td><td><span class="status-badge ${badge}">${status}</span></td><td><div class="table-actions"><span onclick="openRestockModal(${item.id})"><i class="fas fa-plus"></i> Restock</span><div class="row-dots-wrap"><button type="button" class="row-dots-btn" onclick="toggleRowMenu(event, ${item.id})" title="Item options" aria-label="Item options"><i class="fas fa-ellipsis-v"></i></button><div class="row-dots-menu" id="row-menu-${item.id}"><button type="button" onclick="editInventoryRow(${item.id})"><i class="fas fa-pen"></i> Edit</button><button type="button" onclick="saveInventoryRow(${item.id})"><i class="fas fa-save"></i> Save</button><button type="button" class="danger" onclick="deleteInventoryRow(${item.id})"><i class="fas fa-trash"></i> Delete</button></div></div></div></td>`;
    tbody.appendChild(tr);
  });
  document.getElementById('inventory-empty').style.display = count ? 'none' : 'block';
}
function closeRowMenus() {
  document.querySelectorAll('.row-dots-menu.open').forEach(m => m.classList.remove('open'));
}
function toggleRowMenu(e, id) {
  e.stopPropagation();
  const menu = document.getElementById('row-menu-' + id);
  if (!menu) return;
  const wasOpen = menu.classList.contains('open');
  closeRowMenus();
  if (!wasOpen) {
    const rect = e.currentTarget.getBoundingClientRect();
    menu.style.top = (rect.bottom + 6) + 'px';
    menu.style.left = Math.max(12, rect.right - 148) + 'px';
    menu.classList.add('open');
  }
}
document.addEventListener('click', closeRowMenus);
function editInventoryRow(id) {
  closeRowMenus();
  const item = inventory.find(i => i.id === id);
  const tr = document.querySelector(`#inventory-table-body tr[data-item-id="${id}"]`);
  if (!item || !tr) return;
  if (tr.classList.contains('editing-row')) return;
  tr.classList.add('editing-row');
  tr.cells[0].innerHTML = `<input class="row-edit-input" data-field="stockNo" value="${esc(item.stockNo || '')}" placeholder="Stock No.">`;
  tr.cells[1].innerHTML = `<input class="row-edit-input" data-field="name" value="${esc(item.name)}" placeholder="Item name">`;
  tr.cells[2].innerHTML = `<input class="row-edit-input" data-field="specification" value="${esc(item.specification || '')}" placeholder="Specification">`;
  tr.cells[3].innerHTML = `<select class="row-edit-input" data-field="location">${LOCATIONS.concat(item.location && !LOCATIONS.includes(item.location) ? [item.location] : []).map(l => `<option value="${esc(l)}"${l === item.location ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select>`;
  tr.cells[4].innerHTML = `<select class="row-edit-input" data-field="category"><option value="Supplies"${item.category === 'Supplies' ? ' selected' : ''}>Supplies</option><option value="Equipment"${item.category === 'Equipment' ? ' selected' : ''}>Equipment</option></select>`;
  tr.cells[5].innerHTML = `<select class="row-edit-input" data-field="unit">${UNITS.concat(item.unit && !UNITS.includes(item.unit) ? [item.unit] : []).map(u => `<option value="${esc(u)}"${u === item.unit ? ' selected' : ''}>${esc(u)}</option>`).join('')}</select>`;
  tr.cells[6].innerHTML = `<input type="number" min="0" class="row-edit-input" data-field="stock" value="${item.stock}" style="width:76px;">`;
  tr.cells[1].querySelector('input')?.focus();
}
function saveInventoryRow(id) {
  closeRowMenus();
  const item = inventory.find(i => i.id === id);
  const tr = document.querySelector(`#inventory-table-body tr[data-item-id="${id}"]`);
  if (!item || !tr) return;
  if (tr.classList.contains('editing-row')) {
    const get = f => tr.querySelector(`[data-field="${f}"]`)?.value ?? '';
    const name = get('name').trim();
    const stock = parseInt(get('stock'), 10);
    if (!name) return toast('Item name cannot be empty.', 'error');
    if (isNaN(stock) || stock < 0) return toast('Please enter a valid stock count.', 'error');
    item.stockNo = get('stockNo').trim();
    item.name = name;
    item.specification = get('specification').trim();
    item.location = get('location');
    item.category = get('category');
    item.unit = get('unit');
    item.stock = stock;
    if (window.SupplyDB) window.SupplyDB.upsertInventory(item);
    renderInventory(); renderMasterList(); renderDashboard(); updateStats();
    if (currentUser?.role === 'employee') renderEmployeeCatalog();
    toast(`Saved "${item.name}".`, 'success');
  } else {
    toast(`"${item.name}" is up to date.`, 'info');
  }
}
function deleteInventoryRow(id) {
  closeRowMenus();
  const idx = inventory.findIndex(i => i.id === id);
  if (idx === -1) return;
  const item = inventory[idx];
  if (!confirm(`Delete "${item.name}" from inventory?`)) return;
  inventory.splice(idx, 1);
  if (window.SupplyDB) window.SupplyDB.deleteInventory(id);
  addNotification(`Deleted "${item.name}" from inventory.`, 'info');
  toast(`Deleted "${item.name}".`, 'success');
  renderInventory(); renderMasterList(); renderDashboard(); updateStats();
  if (currentUser?.role === 'employee') renderEmployeeCatalog();
}

/* ================= MASTER LIST ================= */
function renderMasterList() {
  const tbody = document.getElementById('master-table-body'); if (!tbody) return;
  const q = (document.getElementById('master-search')?.value || '').toLowerCase();
  const cat = document.getElementById('master-category-filter')?.value || 'all';
  const stat = document.getElementById('master-status-filter')?.value || 'all';
  const sort = document.getElementById('master-sort')?.value || 'name';
  let list = inventory.filter(item => {
    const status = item.stock <= 0 ? 'Out of Stock' : item.stock <= item.threshold ? 'Low Stock' : 'In Stock';
    const matchesQ = item.name.toLowerCase().includes(q) || (item.stockNo || '').toLowerCase().includes(q) || (item.specification || '').toLowerCase().includes(q);
    const matchesC = cat === 'all' || item.category === cat;
    const matchesS = stat === 'all' || stat === status;
    return matchesQ && matchesC && matchesS;
  });
  if (sort === 'name') list.sort((a,b) => a.name.localeCompare(b.name));
  else if (sort === 'stock-asc') list.sort((a,b) => a.stock - b.stock);
  else if (sort === 'stock-desc') list.sort((a,b) => b.stock - a.stock);
  tbody.innerHTML = '';
  if (!list.length) { document.getElementById('master-empty').style.display = 'block'; return; }
  document.getElementById('master-empty').style.display = 'none';
  list.forEach(item => {
    const status = item.stock <= 0 ? 'Out of Stock' : item.stock <= item.threshold ? 'Low Stock' : 'In Stock';
    const badge = status === 'In Stock' ? 'status-green' : status === 'Low Stock' ? 'status-yellow' : 'status-red';
    const catCls = item.category === 'Equipment' ? 'cat-equipment' : 'cat-supplies';
    const tr = document.createElement('tr');
    tr.innerHTML = `<td>${esc(item.stockNo || '-')}</td><td><strong>${esc(item.name)}</strong></td><td><span style="font-size:11px; color:var(--text-muted);">${esc(item.specification || '-')}</span></td><td>${esc(item.location || '-')}</td><td><span class="cat-badge ${catCls}">${item.category}</span></td><td>${esc(item.subCategory || '-')}</td><td>${esc(item.unit || 'pc')}</td><td><strong>${item.stock}</strong></td><td>${item.threshold}</td><td><span class="status-badge ${badge}">${status}</span></td>`;
    tbody.appendChild(tr);
  });
}

/* ================= ADD ITEM ================= */
function addNewItem() {
  const stockNo = document.getElementById('add-item-stock-no').value.trim();
  const name = document.getElementById('add-item-name').value.trim();
  const spec = document.getElementById('add-item-specification').value.trim();
  const location = document.getElementById('add-item-location').value;
  const unit = document.getElementById('add-item-unit').value;
  const category = document.getElementById('add-item-category').value;
  const subCategory = document.getElementById('add-item-subcategory').value;
  const stock = parseInt(document.getElementById('add-item-stock').value, 10);
  const threshold = parseInt(document.getElementById('add-item-threshold').value, 10);
  if (!name) return toast("Please enter the item name.", "error");
  if (isNaN(stock) || stock < 1) return toast("Please enter a valid stock.", "error");
  if (isNaN(threshold) || threshold < 1) return toast("Please enter a valid threshold.", "error");

  const newItem = { id: Date.now(), stockNo, name, specification: spec, location, unit, category, subCategory, stock, threshold };
  inventory.push(newItem);
  if (window.SupplyDB) window.SupplyDB.upsertInventory(newItem);
  toast(`Item "${name}" added.`, "success");
  addNotification(`New item added: "${name}" (${stock} ${unit}).`, 'info');
  closeModal('modal-add-item');
  ['add-item-stock-no','add-item-name','add-item-specification'].forEach(id => document.getElementById(id).value = '');
  document.getElementById('add-item-stock').value = 10;
  document.getElementById('add-item-threshold').value = 5;
  renderInventory(); renderMasterList(); renderDashboard(); updateStats();
  if (currentUser?.role === 'employee') renderEmployeeCatalog();
}

/* ================= REQUISITION FORM ================= */
function openRequestModal(itemName) {
  const item = inventory.find(i => i.name.toLowerCase() === String(itemName).toLowerCase());
  if (!item) return toast("Item not found.", "error");
  if (item.stock <= 0) return toast("This item is out of stock.", "error");

  document.getElementById('form-requisition').value = item.name;
  document.getElementById('form-stock-no').value = item.stockNo || '';
  document.getElementById('form-unit').value = item.unit || 'pc';
  document.getElementById('form-stock-yes').checked = item.stock > 0;
  document.getElementById('form-stock-no').checked = item.stock <= 0;
  document.getElementById('form-qty').value = 1;
  document.getElementById('form-qty').max = item.stock;
  document.getElementById('form-purpose').value = '';
  document.getElementById('form-issue-remarks').value = '';

  document.getElementById('form-office').textContent = currentUser.office;
  document.getElementById('form-requested-name').value = currentUser.name;
  document.getElementById('form-requested-designation').value = currentUser.dept;
  document.getElementById('form-requested-office').value = currentUser.office;
  document.getElementById('form-received-name').value = currentUser.name;
  document.getElementById('form-received-designation').value = currentUser.dept;

  const t = today();
  document.getElementById('form-requested-date').value = t;
  document.getElementById('form-approved-date').value = '';
  document.getElementById('form-issued-date').value = '';
  document.getElementById('form-received-date').value = '';
  document.getElementById('form-ris-received').value = '';
  document.getElementById('form-ris-returned').value = '';
  openModal('modal-employee-request');
}
function submitRequisitionForm() {
  const itemName = document.getElementById('form-requisition').value.trim();
  const unit = document.getElementById('form-unit').value;
  const qty = parseInt(document.getElementById('form-qty').value, 10);
  const purpose = document.getElementById('form-purpose').value.trim();
  const remarks = document.getElementById('form-issue-remarks').value.trim();
  const stockNo = document.getElementById('form-stock-no').value.trim();

  if (!itemName) return toast("Please enter the item name.", "error");
  if (isNaN(qty) || qty < 1) return toast("Please enter a valid quantity.", "error");

  const inv = inventory.find(i => i.name.toLowerCase() === itemName.toLowerCase());
  const category = inv ? inv.category : 'Supplies';

  const req = { id: requestCounter++, reqNo: `REQ-${String(requestCounter-1).padStart(4,'0')}`, item: itemName, category, unit, qty, stockNo: stockNo || (inv ? inv.stockNo : ''), purpose, remarks, requester: currentUser.name, requesterEmail: currentUser.email, office: currentUser.office, dept: currentUser.dept, date: today(), status: 'Pending' };
  requests.unshift(req);
  if (window.SupplyDB) window.SupplyDB.upsertRequest(req);
  addNotification(`${currentUser.name} requested ${qty} ${unit} of "${itemName}".`, 'request');
  toast("Request submitted successfully!", "success");
  closeModal('modal-employee-request');
  renderEmployeeRequests(); updateStats(); renderDashboard();
}

/* ================= ADMIN REQUISITIONS ================= */
function renderAdminRequisitions() {
  const tbody = document.getElementById('admin-requisition-body'); if (!tbody) return;
  const q = (document.getElementById('admin-req-search')?.value || '').toLowerCase();
  const office = document.getElementById('admin-req-office-filter')?.value || 'all';
  const status = document.getElementById('admin-req-status-filter')?.value || 'all';
  const month = document.getElementById('admin-req-month')?.value || '';

  const offices = [...new Set(requests.map(r => r.office))];
  const officeEl = document.getElementById('admin-req-office-filter');
  if (officeEl) {
    const prev = officeEl.value;
    officeEl.innerHTML = `<option value="all">All Offices</option>` + offices.map(o => `<option value="${o}">${o}</option>`).join('');
    officeEl.value = prev;
  }

  const list = requests.filter(r => {
    const matchesQ = r.requester.toLowerCase().includes(q) || r.item.toLowerCase().includes(q) || r.reqNo.toLowerCase().includes(q);
    const matchesO = office === 'all' || r.office === office;
    const matchesS = status === 'all' || r.status === status;
    const matchesM = !month || (r.date || '').startsWith(month) || (r.approvedDate || '').startsWith(month);
    return matchesQ && matchesO && matchesS && matchesM;
  });
  tbody.innerHTML = '';
  if (!list.length) { document.getElementById('admin-req-empty').style.display = 'block'; return; }
  document.getElementById('admin-req-empty').style.display = 'none';
  list.forEach(r => {
    const statusCls = r.status === 'Approved' ? 'status-green' : r.status === 'Rejected' ? 'status-red' : r.status === 'Return Pending' ? 'status-orange' : r.status === 'Returned' ? 'status-blue' : 'status-yellow';
    const catCls = r.category === 'Equipment' ? 'cat-equipment' : 'cat-supplies';
    const tr = document.createElement('tr');
    tr.innerHTML = `<td><strong>${esc(r.reqNo)}</strong></td><td>${esc(r.requester)}</td><td>${esc(r.office)}</td><td>${esc(r.dept)}</td><td>${esc(r.item)}</td><td><span class="cat-badge ${catCls}">${r.category}</span></td><td>${esc(r.unit || 'pc')}</td><td>${r.qty}</td><td>${r.date}</td><td>${r.approvedDate || '-'}</td><td><span class="status-badge ${statusCls}">${r.status}</span></td><td><div class="table-actions"><span onclick="viewRequisition(${r.id})">View</span></div></td>`;
    tbody.appendChild(tr);
  });
}
function viewRequisition(id) {
  const r = requests.find(x => x.id === id); if (!r) return;
  const area = document.getElementById('pdf-print-area');
  area.innerHTML = `<div style="text-align:right; font-style:italic; font-size:12px; font-weight:600; margin-bottom:4px;">Appendix 63</div><h2 style="text-align:center; font-size:18px; margin-bottom:4px;">REQUISITION AND ISSUE SLIP</h2><p style="text-align:center; font-size:11px; color:#555; margin-bottom:16px;">${esc(r.reqNo)}</p><table style="width:100%; border-collapse:collapse; margin-bottom:12px;"><tr><td style="padding:4px 8px; border:1px solid #000; font-weight:600; width:30%;">Requester</td><td style="padding:4px 8px; border:1px solid #000;">${esc(r.requester)}</td></tr><tr><td style="padding:4px 8px; border:1px solid #000; font-weight:600;">Office</td><td style="padding:4px 8px; border:1px solid #000;">${esc(r.office)}</td></tr><tr><td style="padding:4px 8px; border:1px solid #000; font-weight:600;">Department</td><td style="padding:4px 8px; border:1px solid #000;">${esc(r.dept)}</td></tr><tr><td style="padding:4px 8px; border:1px solid #000; font-weight:600;">Date</td><td style="padding:4px 8px; border:1px solid #000;">${r.date}</td></tr></table><table style="width:100%; border-collapse:collapse;"><thead><tr style="background:#eef2f7;"><th style="border:1px solid #000; padding:6px 8px;">Stock No.</th><th style="border:1px solid #000; padding:6px 8px;">Item</th><th style="border:1px solid #000; padding:6px 8px;">Unit</th><th style="border:1px solid #000; padding:6px 8px;">Qty</th><th style="border:1px solid #000; padding:6px 8px;">Status</th></tr></thead><tbody><tr><td style="border:1px solid #000; padding:6px 8px;">${esc(r.stockNo || '-')}</td><td style="border:1px solid #000; padding:6px 8px;">${esc(r.item)}</td><td style="border:1px solid #000; padding:6px 8px;">${esc(r.unit || 'pc')}</td><td style="border:1px solid #000; padding:6px 8px;">${r.qty}</td><td style="border:1px solid #000; padding:6px 8px;">${r.status}</td></tr></tbody></table><p style="margin-top:16px; font-size:12px;"><strong>Purpose:</strong> ${esc(r.purpose || '-')}</p>`;
  openModal('modal-print-pdf');
}

function printMonthlyReport() {
  const month = document.getElementById('admin-req-month')?.value || today().slice(0, 7);
  const rows = requests.filter(r => (r.approvedDate || '').startsWith(month));
  const label = new Date(month + '-01T00:00:00').toLocaleString('default', { month: 'long', year: 'numeric' });
  const totals = {};
  rows.forEach(r => { const k = r.item + ' (' + (r.unit || 'pc') + ')'; totals[k] = (totals[k] || 0) + r.qty; });
  const th = 'border:1px solid #000; padding:4px 8px; text-align:left;';
  const body = rows.length ? rows.map(r => `<tr>${[r.reqNo, r.requester, r.office, r.item, r.unit || 'pc', r.qty, r.date, r.approvedDate].map(v => `<td style="${th}">${esc(v)}</td>`).join('')}</tr>`).join('') : `<tr><td colspan="8" style="${th} text-align:center;">No approved requisitions for this month.</td></tr>`;
  const sum = Object.keys(totals).map(k => `<tr><td style="${th}">${esc(k)}</td><td style="${th}">${totals[k]}</td></tr>`).join('');
  document.getElementById('pdf-print-area').innerHTML = `<h2 style="text-align:center; font-size:18px;">MONTHLY APPROVED REQUISITIONS REPORT</h2><p style="text-align:center; font-size:11px; color:#555; margin-bottom:16px;">${label} \u2022 ${rows.length} approved</p><table style="width:100%; border-collapse:collapse; margin-bottom:16px;"><thead><tr style="background:#eef2f7;">${['REQ#', 'Requester', 'Office', 'Item', 'Unit', 'Qty', 'Requested', 'Approved'].map(h => `<th style="${th}">${h}</th>`).join('')}</tr></thead><tbody>${body}</tbody></table>${sum ? `<h3 style="font-size:13px; margin-bottom:6px;">Total Quantity per Item</h3><table style="width:60%; border-collapse:collapse;"><thead><tr style="background:#eef2f7;"><th style="${th}">Item</th><th style="${th}">Qty</th></tr></thead><tbody>${sum}</tbody></table>` : ''}`;
  openModal('modal-print-pdf');
}

/* ================= APPROVAL QUEUE ================= */
function renderApprovalQueue() {
  const wrap = document.getElementById('admin-approval-queue'); if (!wrap) return;
  const q = (document.getElementById('approval-search')?.value || '').toLowerCase();
  const cat = document.getElementById('approval-category-filter')?.value || 'all';
  const stat = document.getElementById('approval-status-filter')?.value || 'Pending';
  const list = requests.filter(r => {
    const matchesQ = r.requester.toLowerCase().includes(q) || r.item.toLowerCase().includes(q) || r.reqNo.toLowerCase().includes(q);
    const matchesC = cat === 'all' || r.category === cat;
    const matchesS = stat === 'all' || r.status === stat;
    return matchesQ && matchesC && matchesS;
  });
  if (!list.length) { wrap.innerHTML = '<div class="empty-state"><i class="fas fa-check-circle"></i> No requests match the current filters.</div>'; return; }
  
  wrap.innerHTML = list.map(r => {
    const catCls = r.category === 'Equipment' ? 'cat-equipment' : 'cat-supplies';
    const statusCls = r.status === 'Approved' ? 'status-green' : r.status === 'Rejected' ? 'status-red' : 'status-yellow';
    return `<div class="approval-card">
      <div class="approval-header">
        <div class="approval-title">
          <h3>${esc(r.item)}</h3>
          <span class="approval-id">${esc(r.reqNo)}</span>
          <span class="cat-badge ${catCls}">${r.category}</span>
          <span class="status-badge ${statusCls}">${r.status}</span>
        </div>
        <div class="approval-actions">
          ${r.status === 'Pending' ? `
            <button class="btn-sm btn-approve" onclick="handleApproval(${r.id}, 'approve')"><i class="fas fa-check"></i> Approve</button>
            <button class="btn-sm btn-reject" onclick="handleApproval(${r.id}, 'reject')"><i class="fas fa-times"></i> Reject</button>
          ` : ''}
          <button class="btn-sm btn-review" onclick="viewRequisition(${r.id})"><i class="fas fa-eye"></i> View</button>
        </div>
      </div>
      <div class="approval-details">
        <div><strong>Requester:</strong> ${esc(r.requester)} (${esc(r.office)} — ${esc(r.dept)})</div>
        <div style="margin-top:4px;"><strong>Requested:</strong> ${r.qty} ${esc(r.unit || 'pc')} on ${r.date}</div>
      </div>
      ${r.purpose ? `<div class="approval-note"><strong>Purpose:</strong> ${esc(r.purpose)}</div>` : ''}
    </div>`;
  }).join('');
}
function handleApproval(id, action) {
  const r = requests.find(x => x.id === id); if (!r || r.status !== 'Pending') return;
  if (action === 'approve') {
    const item = inventory.find(i => i.name.toLowerCase() === r.item.toLowerCase());
    if (item && item.stock < r.qty) return toast(`Not enough stock for "${r.item}". Only ${item.stock} ${item.unit} available.`, 'error');
    if (item) { item.stock -= r.qty; if (window.SupplyDB) window.SupplyDB.upsertInventory(item); }
    r.status = 'Approved'; r.approvedDate = today();
    if (window.SupplyDB) window.SupplyDB.upsertRequest(r);
    addNotification(`Request ${r.reqNo} approved: ${r.qty} ${r.unit} of "${r.item}".`, 'approval', r.requesterEmail);
    toast(`Request ${r.reqNo} approved.`, 'success');
  } else {
    r.status = 'Rejected';
    if (window.SupplyDB) window.SupplyDB.upsertRequest(r);
    addNotification(`Request ${r.reqNo} rejected: "${r.item}".`, 'approval', r.requesterEmail);
    toast(`Request ${r.reqNo} rejected.`, 'warning');
  }
  renderApprovalQueue(); renderAdminRequisitions(); updateStats(); renderDashboard(); renderInventory(); renderMasterList();
}

/* ================= RETURNS ================= */
function renderAdminReturns() {
  const pendingBody = document.getElementById('pending-inspection-body');
  const completedBody = document.getElementById('admin-return-body');
  const maintBody = document.getElementById('maintenance-queue-body');
  const q = (document.getElementById('return-search')?.value || '').toLowerCase();
  const filter = document.getElementById('return-status-filter')?.value || 'all';

  const pending = returns.filter(r => r.inspectionStatus === 'Pending Inspection' && (r.item.toLowerCase().includes(q) || r.returnedBy.toLowerCase().includes(q) || r.reqNo.toLowerCase().includes(q)));
  if (pendingBody) {
    pendingBody.innerHTML = '';
    if (!pending.length) { document.getElementById('pending-inspection-empty').style.display = 'block'; }
    else {
      document.getElementById('pending-inspection-empty').style.display = 'none';
      pending.forEach(r => {
        const tr = document.createElement('tr');
        tr.innerHTML = `<td><strong>${esc(r.reqNo)}</strong></td><td>${esc(r.item)}</td><td>${esc(r.returnedBy)}</td><td>${esc(r.office)}</td><td>${r.dateReturned}</td><td>${daysBetween(r.dateIssued)} days</td><td><button class="btn-sm btn-inspect" onclick="openInspectModal(${r.id})"><i class="fas fa-search"></i> Inspect</button></td>`;
        pendingBody.appendChild(tr);
      });
    }
  }

  const completed = returns.filter(r => r.inspectionStatus !== 'Pending Inspection' && filter !== 'Pending Inspection' && (filter === 'all' || r.inspectionStatus === filter));
  if (completedBody) {
    completedBody.innerHTML = '';
    if (!completed.length) { document.getElementById('admin-return-empty').style.display = 'block'; }
    else {
      document.getElementById('admin-return-empty').style.display = 'none';
      completed.forEach(r => {
        const cls = r.inspectionStatus === 'Restocked' ? 'status-green' : 'status-orange';
        const tr = document.createElement('tr');
        tr.innerHTML = `<td>${esc(r.item)}</td><td>${esc(r.returnedBy)}</td><td>${esc(r.office)}</td><td>${esc(r.condition || '-')}</td><td>${esc(r.remarks || '-')}</td><td><span class="status-badge ${cls}">${r.inspectionStatus}</span></td>`;
        completedBody.appendChild(tr);
      });
    }
  }

  const maint = returns.filter(r => r.inspectionStatus === 'Sent for Repair');
  if (maintBody) {
    maintBody.innerHTML = '';
    if (!maint.length) { document.getElementById('maintenance-empty').style.display = 'block'; }
    else {
      document.getElementById('maintenance-empty').style.display = 'none';
      maint.forEach(r => {
        const tr = document.createElement('tr');
        tr.innerHTML = `<td>${esc(r.item)}</td><td>${esc(r.remarks || 'Under repair')}</td><td><span class="status-badge status-orange">In Repair</span></td><td><button class="btn-sm btn-approve" onclick="markRepairDone(${r.id})"><i class="fas fa-check"></i> Mark Done</button></td>`;
        maintBody.appendChild(tr);
      });
    }
  }
}
function markRepairDone(id) {
  const r = returns.find(x => x.id === id); if (!r) return;
  r.inspectionStatus = 'Restocked'; r.disposition = 'Repaired & Restocked';
  if (window.SupplyDB) window.SupplyDB.upsertReturn(r);
  const item = inventory.find(i => i.name.toLowerCase() === r.item.toLowerCase());
  if (item) { item.stock += r.qty; if (window.SupplyDB) window.SupplyDB.upsertInventory(item); }
  addNotification(`"${r.item}" repaired and restocked.`, 'repair', reqEmailFor(r.requestId));
  toast(`"${r.item}" restocked after repair.`, 'success');
  renderAdminReturns(); updateStats(); renderInventory(); renderMasterList();
}
function openInspectModal(id) {
  const r = returns.find(x => x.id === id); if (!r) return;
  currentInspectId = id;
  document.getElementById('inspect-item-name').value = r.item;
  document.getElementById('inspect-returned-by').value = r.returnedBy;
  document.getElementById('inspect-office').value = r.office;
  document.getElementById('inspect-condition').value = 'Good';
  document.getElementById('inspect-remarks').value = '';
  openModal('modal-inspect-item');
}
function finalizeInspection(action) {
  const r = returns.find(x => x.id === currentInspectId); if (!r) return;
  const condition = document.getElementById('inspect-condition').value;
  const remarks = document.getElementById('inspect-remarks').value.trim();
  r.condition = condition; r.remarks = remarks;
  if (action === 'approve') {
    r.inspectionStatus = 'Restocked'; r.disposition = 'Restocked';
    const item = inventory.find(i => i.name.toLowerCase() === r.item.toLowerCase());
    if (item) { item.stock += r.qty; if (window.SupplyDB) window.SupplyDB.upsertInventory(item); }
    addNotification(`Return of "${r.item}" accepted and restocked.`, 'return', reqEmailFor(r.requestId));
    toast(`Item restocked successfully.`, 'success');
  } else {
    r.inspectionStatus = 'Sent for Repair'; r.disposition = 'Sent for Repair';
    addNotification(`Return of "${r.item}" rejected — flagged for repair.`, 'repair', reqEmailFor(r.requestId));
    toast(`Item flagged for repair.`, 'warning');
  }
  if (window.SupplyDB) window.SupplyDB.upsertReturn(r);
  const req = requests.find(x => x.id === r.requestId);
  if (req) { req.status = 'Returned'; if (window.SupplyDB) window.SupplyDB.upsertRequest(req); }
  closeModal('modal-inspect-item'); currentInspectId = null;
  renderAdminReturns(); renderDashboard(); updateStats(); renderInventory(); renderMasterList();
}

/* ================= BORROWER ANALYTICS & CALENDAR ================= */
function renderBorrowerAnalytics() {
  const tbody = document.getElementById('borrower-table-body'); if (!tbody) return;
  const q = (document.getElementById('borrower-search')?.value || '').toLowerCase();
  const from = document.getElementById('borrow-date-from')?.value;
  const to = document.getElementById('borrow-date-to')?.value;

  const filtered = requests.filter(r => {
    const matchesQ = r.requester.toLowerCase().includes(q) || r.office.toLowerCase().includes(q);
    const matchesFrom = !from || r.date >= from;
    const matchesTo = !to || r.date <= to;
    return matchesQ && matchesFrom && matchesTo;
  });

  const map = {};
  filtered.forEach(r => {
    if (!map[r.requester]) map[r.requester] = { name:r.requester, office:r.office, dept:r.dept, requests:0, items:0, last:r.date };
    map[r.requester].requests++;
    map[r.requester].items += r.qty;
    if (r.date > map[r.requester].last) map[r.requester].last = r.date;
  });
  const rows = Object.values(map).sort((a,b) => b.items - a.items);
  tbody.innerHTML = '';
  if (!rows.length) { document.getElementById('borrower-empty').style.display = 'block'; }
  else {
    document.getElementById('borrower-empty').style.display = 'none';
    rows.forEach(row => {
      const freq = row.requests >= 10 ? 'Very High' : row.requests >= 5 ? 'High' : row.requests >= 2 ? 'Medium' : 'Low';
      const cls = freq === 'Very High' ? 'status-red' : freq === 'High' ? 'status-orange' : freq === 'Medium' ? 'status-yellow' : 'status-green';
      const tr = document.createElement('tr');
      tr.innerHTML = `<td><strong>${esc(row.name)}</strong></td><td>${esc(row.office)}<br><span style="font-size:11px; color:var(--text-muted);">${esc(row.dept)}</span></td><td>${row.requests}</td><td>${row.items}</td><td>${row.last}</td><td><span class="status-badge ${cls}">${freq}</span></td>`;
      tbody.appendChild(tr);
    });
  }

  renderBorrowCalendar(filtered);
  renderActiveBorrowTracker();
}

function renderBorrowCalendar(filtered) {
  const container = document.getElementById('borrow-calendar'); if (!container) return;
  const now = new Date();
  const year = calendarMonth.getFullYear();
  const month = calendarMonth.getMonth();
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const borrowDates = new Set(filtered.flatMap(r => [r.date, r.approvedDate].filter(Boolean)));
  const monthName = calendarMonth.toLocaleString('default', { month:'long', year:'numeric' });

  const dayHeaders = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
  let html = `<div style="padding:16px 16px 8px; font-size:14px; font-weight:600; display:flex; align-items:center; justify-content:space-between;"><button class="btn btn-secondary" style="padding:4px 10px;" onclick="changeCalendarMonth(-1)"><i class="fas fa-chevron-left"></i></button><span>${monthName}</span><button class="btn btn-secondary" style="padding:4px 10px;" onclick="changeCalendarMonth(1)"><i class="fas fa-chevron-right"></i></button></div>`;
  html += `<div class="calendar-grid">`;
  dayHeaders.forEach(d => html += `<div class="calendar-day-header">${d}</div>`);
  for (let i = 0; i < firstDay; i++) html += `<div class="calendar-day empty"></div>`;
  for (let d = 1; d <= daysInMonth; d++) {
    const dateStr = `${year}-${String(month + 1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
    const has = borrowDates.has(dateStr);
    const isToday = d === now.getDate() && year === now.getFullYear() && month === now.getMonth();
    const isSelected = dateStr === selectedCalendarDate;
    html += `<div class="calendar-day ${has ? 'has-borrow' : ''} ${isToday ? 'today' : ''} ${isSelected ? 'selected' : ''}" onclick="selectCalendarDate('${dateStr}')">${d}</div>`;
  }
  html += `</div>`;
  html += `<div class="calendar-legend"><span class="leg-borrow">Has activity</span><span class="leg-today">Today</span></div>`;
  container.innerHTML = html;

  // Render details for the selected date (Now includes Qty & Status)
  const detailsBody = document.getElementById('calendar-details-body');
  if (detailsBody) {
    const dayBorrows = filtered.filter(r => r.date === selectedCalendarDate || r.approvedDate === selectedCalendarDate);
    if (!dayBorrows.length) {
      detailsBody.innerHTML = `<tr><td colspan="4" style="text-align:center; color:var(--text-muted); font-size:11px; padding:12px;">No activity on this date.</td></tr>`;
    } else {
      detailsBody.innerHTML = dayBorrows.map(r => {
        const statusCls = r.status === 'Approved' ? 'status-green' : r.status === 'Rejected' ? 'status-red' : 'status-yellow';
        return `<tr>
          <td>${esc(r.requester)}</td>
          <td>${esc(r.item)}</td>
          <td>${r.qty} ${esc(r.unit)}</td>
          <td><span class="status-badge ${statusCls}" style="font-size:9px; padding:2px 6px;">${r.status}${r.date !== selectedCalendarDate ? ' • approved' : ''}</span></td>
        </tr>`;
      }).join('');
    }
  }
}

function changeCalendarMonth(delta) {
  calendarMonth = new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() + delta, 1);
  renderBorrowerAnalytics();
}

function selectCalendarDate(dateStr) {
  selectedCalendarDate = dateStr;
  // Re-render only the calendar and details to update the selected state
  const q = (document.getElementById('borrower-search')?.value || '').toLowerCase();
  const from = document.getElementById('borrow-date-from')?.value;
  const to = document.getElementById('borrow-date-to')?.value;
  const filtered = requests.filter(r => {
    const matchesQ = r.requester.toLowerCase().includes(q) || r.office.toLowerCase().includes(q);
    const matchesFrom = !from || r.date >= from;
    const matchesTo = !to || r.date <= to;
    return matchesQ && matchesFrom && matchesTo;
  });
  renderBorrowCalendar(filtered);
}

function renderActiveBorrowTracker() {
  const tbody = document.getElementById('active-borrow-body'); if (!tbody) return;
  const active = requests.filter(r => r.status === 'Approved' && r.category === 'Equipment');
  tbody.innerHTML = '';
  if (!active.length) { document.getElementById('active-borrow-empty').style.display = 'block'; return; }
  document.getElementById('active-borrow-empty').style.display = 'none';
  active.forEach(r => {
    const days = daysBetween(r.approvedDate || r.date);
    const overdue = days > 7;
    const tr = document.createElement('tr');
    tr.innerHTML = `<td>${esc(r.item)}</td><td>${esc(r.requester)}</td><td>${r.approvedDate || r.date}</td><td><span class="status-badge ${overdue ? 'status-red' : 'status-green'}">${days} day${days === 1 ? '' : 's'}${overdue ? ' (overdue)' : ''}</span></td>`;
    tbody.appendChild(tr);
  });
}

/* ================= EMPLOYEE CATALOG ================= */
function renderEmployeeCatalog() {
  const grid = document.getElementById('employee-catalog-grid'); if (!grid) return;
  const q = (document.getElementById('employee-search')?.value || '').toLowerCase();
  const cat = document.getElementById('employee-category-filter')?.value || 'all';
  const sub = document.getElementById('employee-subcategory-filter')?.value || 'all';
  const list = inventory.filter(i => {
    const matchesQ = i.name.toLowerCase().includes(q) || (i.specification || '').toLowerCase().includes(q);
    const matchesC = cat === 'all' || i.category === cat;
    const matchesS = sub === 'all' || i.subCategory === sub;
    return matchesQ && matchesC && matchesS;
  });
  grid.innerHTML = '';
  if (!list.length) { document.getElementById('employee-catalog-empty').style.display = 'block'; return; }
  document.getElementById('employee-catalog-empty').style.display = 'none';
  list.forEach(item => {
    const catCls = item.category === 'Equipment' ? 'cat-equipment' : 'cat-supplies';
    const disabled = item.stock <= 0;
    const card = document.createElement('div'); card.className = 'catalog-card';
    card.innerHTML = `
      <div class="catalog-card-header"><span class="cat-badge ${catCls}">${item.category}</span><h3>${esc(item.name)}</h3><div class="catalog-specs">${esc(item.specification || '')}</div><div style="font-size:11px; color:var(--text-muted);"><i class="fas fa-map-marker-alt"></i> ${esc(item.location || '-')} • ${esc(item.subCategory || '')}</div></div>
      <div class="catalog-card-footer"><div class="catalog-stock">Unit: <span>${esc(item.unit || 'pc')}</span></div><span class="status-badge ${item.stock <= 0 ? 'status-red' : item.stock <= item.threshold ? 'status-yellow' : 'status-green'}">${item.stock <= 0 ? 'Out' : item.stock <= item.threshold ? 'Low' : 'Available'}</span></div>
      <button class="btn-request" ${disabled ? 'disabled' : ''} onclick="openRequestModal('${esc(item.name).replace(/'/g, "\\'")}')"><i class="fas fa-paper-plane"></i> ${disabled ? 'Out of Stock' : 'Request Item'}</button>
    `;
    grid.appendChild(card);
  });
}
function filterEmployeeCatalog() { renderEmployeeCatalog(); }

/* ================= EMPLOYEE REQUESTS ================= */
function renderEmployeeRequests() {
  const tbody = document.getElementById('employee-request-body'); if (!tbody || !currentUser) return;
  const q = (document.getElementById('emp-req-search')?.value || '').toLowerCase();
  const status = document.getElementById('emp-req-status-filter')?.value || 'all';
  const from = document.getElementById('emp-req-from')?.value; const to = document.getElementById('emp-req-to')?.value;
  const sortOrder = document.getElementById('emp-req-sort')?.value || '';
  const list = requests.filter(r => {
    const mine = r.requesterEmail === currentUser.email || r.requester === currentUser.name;
    if (!mine) return false;
    const matchesQ = r.item.toLowerCase().includes(q) || r.reqNo.toLowerCase().includes(q);
    const matchesS = status === 'all' || r.status === status;
    return matchesQ && matchesS && (!from || r.date >= from) && (!to || r.date <= to);
  });
  if (sortOrder === 'newest') list.sort((a, b) => b.date.localeCompare(a.date));
  else if (sortOrder === 'oldest') list.sort((a, b) => a.date.localeCompare(b.date));
  tbody.innerHTML = '';
  if (!list.length) { document.getElementById('employee-request-empty').style.display = 'block'; return; }
  document.getElementById('employee-request-empty').style.display = 'none';
  list.forEach(r => {
    const cls = r.status === 'Approved' ? 'status-green' : r.status === 'Rejected' ? 'status-red' : r.status === 'Return Pending' ? 'status-orange' : r.status === 'Returned' ? 'status-blue' : 'status-yellow';
    const catCls = r.category === 'Equipment' ? 'cat-equipment' : 'cat-supplies';
    const tr = document.createElement('tr');
    tr.innerHTML = `<td><strong>${esc(r.reqNo)}</strong></td><td>${esc(r.item)}</td><td><span class="cat-badge ${catCls}">${r.category}</span></td><td>${esc(r.unit || 'pc')}</td><td>${r.qty}</td><td>${r.date}</td><td>${r.approvedDate || '-'}</td><td>${esc(r.office)}</td><td><span class="status-badge ${cls}">${r.status}</span></td><td><div class="table-actions"><span onclick="viewRequisition(${r.id})">View</span></div></td>`;
    tbody.appendChild(tr);
  });
}

/* ================= EMPLOYEE RETURN ================= */
function renderEmployeeReturn() {
  const tbody = document.getElementById('employee-return-body'); if (!tbody || !currentUser) return;
  const q = (document.getElementById('emp-return-search')?.value || '').toLowerCase();
  const myApproved = requests.filter(r => {
    const mine = r.requesterEmail === currentUser.email || r.requester === currentUser.name;
    return mine && r.category === 'Equipment' && r.status === 'Approved' && r.item.toLowerCase().includes(q);
  });
  tbody.innerHTML = '';
  if (!myApproved.length) { document.getElementById('employee-return-empty').style.display = 'block'; return; }
  document.getElementById('employee-return-empty').style.display = 'none';
  myApproved.forEach(r => {
    const existing = returns.find(x => x.requestId === r.id);
    const status = existing ? existing.inspectionStatus : 'Not yet returned';
    const cls = existing ? (existing.inspectionStatus === 'Pending Inspection' ? 'status-orange' : 'status-green') : 'status-yellow';
    const days = daysBetween(r.approvedDate || r.date);
    const tr = document.createElement('tr');
    tr.innerHTML = `<td><strong>${esc(r.reqNo)}</strong></td><td>${esc(r.item)}</td><td>${r.approvedDate || r.date}</td><td>${days} day${days === 1 ? '' : 's'}</td><td><span class="status-badge ${cls}">${status}</span></td><td>${esc(existing?.remarks || '-')}</td><td>${!existing ? `<button class="btn-sm btn-inspect" onclick="initiateReturn(${r.id})"><i class="fas fa-undo"></i> Return</button>` : '<span style="font-size:11px; color:var(--text-muted);">Submitted</span>'}</td>`;
    tbody.appendChild(tr);
  });
}
function initiateReturn(requestId) {
  const r = requests.find(x => x.id === requestId); if (!r) return;
  if (returns.some(x => x.requestId === requestId)) return toast("Return already initiated.", "warning");
  const newRet = { id: Date.now(), requestId, reqNo: r.reqNo, item: r.item, unit: r.unit, qty: r.qty, returnedBy: currentUser.name, office: currentUser.office, dateReturned: today(), dateIssued: r.approvedDate || r.date, inspectionStatus: 'Pending Inspection', condition: '', remarks: '', disposition: '' };
  returns.unshift(newRet);
  r.status = 'Return Pending';
  if (window.SupplyDB) { window.SupplyDB.upsertReturn(newRet); window.SupplyDB.upsertRequest(r); }
  addNotification(`${currentUser.name} initiated return for "${r.item}".`, 'return');
  toast("Return initiated. Awaiting admin inspection.", "success");
  renderEmployeeReturn(); renderEmployeeRequests(); updateStats();
}

/* ================= EMPLOYEE PROFILE ================= */
function renderEmployeeProfile() {
  if (!currentUser) return;
  document.getElementById('prof-avatar').textContent = initials(currentUser.name);
  document.getElementById('prof-display-name').textContent = currentUser.name;
  document.getElementById('prof-display-office').textContent = `${currentUser.dept} • ${currentUser.office}`;
  document.getElementById('prof-name').value = currentUser.name;
  document.getElementById('prof-email').value = currentUser.email;
  document.getElementById('prof-office').value = currentUser.office;
  document.getElementById('prof-dept').value = currentUser.dept;
  document.getElementById('prof-new-password').value = '';
  document.getElementById('prof-confirm-password').value = '';
}
function saveProfile() {
  if (!currentUser) return;
  const name = document.getElementById('prof-name').value.trim();
  const email = document.getElementById('prof-email').value.trim();
  const office = document.getElementById('prof-office').value.trim();
  const dept = document.getElementById('prof-dept').value.trim();
  const pass = document.getElementById('prof-new-password').value;
  const confirm = document.getElementById('prof-confirm-password').value;

  if (!name || !email || !office || !dept) return toast("Please fill in all profile fields.", "error");
  if (users.some(u => u.email === email && u !== currentUser)) return toast("Email already in use by another account.", "error");
  if (pass || confirm) {
    if (pass !== confirm) return toast("Passwords do not match.", "error");
    if (pass.length < 6) return toast("Password must be at least 6 characters.", "error");
  }

  const prevEmail = currentUser.email;
  currentUser.name = name;
  currentUser.email = email;
  currentUser.office = office;
  currentUser.dept = dept;
  if (pass) currentUser.password = pass;
  if (window.SupplyDB) window.SupplyDB.updateUser(prevEmail, currentUser);

  updateEmployeeHeaders();
  renderEmployeeProfile();
  toast("Profile updated successfully!", "success");
}

/* ================= INIT ================= */
document.addEventListener('DOMContentLoaded', () => {
  const loc = document.getElementById('add-item-location');
  const unit = document.getElementById('add-item-unit');
  if (loc) populateLocationSelect(loc);
  if (unit) populateUnitSelect(unit);
  document.querySelectorAll('.top-header').forEach(h => {
    if (h.querySelector('.sidebar-toggle')) return;
    const t = h.querySelector('.header-title'); if (!t) return;
    const w = document.createElement('div'); w.style.cssText = 'display:flex; align-items:center;';
    const b = document.createElement('button'); b.className = 'sidebar-toggle'; b.onclick = toggleSidebar; b.innerHTML = '<i class="fas fa-bars"></i>';
    h.insertBefore(w, t); w.appendChild(b); w.appendChild(t);
  });
  updateAddItemSubCategories();
  renderNotifications();
  if (window.SupplyDB && window.SupplyDB.enabled) {
    window.SupplyDB.loadAll().then(data => {
      if (!data) return;
      if (data.users.length) users = data.users;
      if (data.inventory.length) inventory = data.inventory;
      requests = data.requests;
      returns = data.returns;
      notifications = data.notifications;
      const maxReqId = requests.reduce((m, r) => Math.max(m, Number(r.id) || 0), 1002);
      requestCounter = maxReqId + 1;
      renderNotifications();
      const active = document.querySelector('.page-container.active');
      if (active && active.id !== 'page-login') showPage(active.id);
    });
  }
});
