// ZOM Admin / Founder Dashboard Module
const Admin = (() => {

  function init() {
    auth.onAuthStateChanged(async user => {
      if (!user || user.email !== ZOM.founderEmail) {
        alert('Access denied. Founder only.');
        window.location.href = '/';
        return;
      }
      loadStats();
      loadUsers();
      loadAllOrders();
      loadAnalytics();
      loadConfig();
    });
  }

  async function loadStats() {
    const [usersSnap, productsSnap, ordersSnap] = await Promise.all([
      db.collection('users').get(),
      db.collection('products').where('status','==','active').get(),
      db.collection('orders').get()
    ]);
    const orders = ordersSnap.docs.map(d=>d.data());
    const totalRevenue = orders.filter(o=>o.status==='completed').reduce((s,o)=>s+(o.total||0),0);
    const totalCommission = orders.filter(o=>o.status==='completed').reduce((s,o)=>s+(o.commission||0),0);

    setEl('stat-users', usersSnap.size);
    setEl('stat-products', productsSnap.size);
    setEl('stat-orders', ordersSnap.size);
    setEl('stat-revenue', ZOM.formatPrice(totalRevenue));
    setEl('stat-commission', ZOM.formatPrice(totalCommission));

    const sellers = usersSnap.docs.filter(d=>d.data().role==='seller').length;
    const buyers = usersSnap.docs.filter(d=>d.data().role==='buyer').length;
    setEl('stat-sellers', sellers);
    setEl('stat-buyers', buyers);
  }

  async function loadUsers() {
    const snap = await db.collection('users').orderBy('createdAt','desc').limit(50).get();
    const tbody = document.getElementById('users-tbody');
    if (!tbody) return;
    tbody.innerHTML = snap.docs.map(doc => {
      const u = doc.data();
      const date = u.createdAt ? new Date(u.createdAt.toMillis()).toLocaleDateString() : '-';
      return `
      <tr>
        <td><img src="${u.photoURL||''}" width="32" height="32" style="border-radius:50%;vertical-align:middle" onerror="this.style.display='none'"> ${u.displayName||'-'}</td>
        <td>${u.email}</td>
        <td><span class="role-badge ${u.role}">${u.role||'buyer'}</span></td>
        <td>${u.province||'-'}, ${u.city||'-'}</td>
        <td>${date}</td>
        <td>
          <select onchange="Admin.changeRole('${doc.id}',this.value)" class="status-select">
            <option value="buyer" ${u.role==='buyer'?'selected':''}>Buyer</option>
            <option value="seller" ${u.role==='seller'?'selected':''}>Seller</option>
          </select>
        </td>
      </tr>`;
    }).join('');
  }

  async function loadAllOrders() {
    const snap = await db.collection('orders').orderBy('createdAt','desc').limit(50).get();
    const tbody = document.getElementById('all-orders-tbody');
    if (!tbody) return;
    tbody.innerHTML = snap.docs.map(doc => {
      const o = { id: doc.id, ...doc.data() };
      const date = o.createdAt ? new Date(o.createdAt.toMillis()).toLocaleDateString() : '-';
      return `
      <tr>
        <td><code>${o.paymentRef||o.id.slice(0,10)}</code></td>
        <td>${o.buyerEmail||'-'}</td>
        <td>${ZOM.formatPrice(o.total||0)}</td>
        <td>${ZOM.formatPrice(o.commission||0)}</td>
        <td>${date}</td>
        <td><span class="status-badge ${o.status}">${o.status}</span></td>
        <td>${o.momoNetwork||'-'}</td>
      </tr>`;
    }).join('');
  }

  async function loadAnalytics() {
    const snap = await db.collection('analytics').orderBy('date','desc').limit(30).get();
    const tbody = document.getElementById('analytics-tbody');
    if (!tbody) return;
    if (snap.empty) { tbody.innerHTML='<tr><td colspan="5" style="text-align:center">No analytics yet</td></tr>'; return; }
    tbody.innerHTML = snap.docs.map(doc => {
      const a = doc.data();
      return `
      <tr>
        <td>${a.date||doc.id}</td>
        <td>${a.totalOrders||0}</td>
        <td>${ZOM.formatPrice(a.totalRevenue||0)}</td>
        <td>${ZOM.formatPrice(a.totalCommission||0)}</td>
        <td>${a.completedOrders||0}</td>
      </tr>`;
    }).join('');
  }

  async function loadConfig() {
    const snap = await db.collection('config').doc('platform').get();
    if (!snap.exists) return;
    const cfg = snap.data();
    const el = document.getElementById('config-commission');
    if (el) el.value = (cfg.commissionRate||0.05)*100;
  }

  async function saveConfig() {
    const rate = parseFloat(document.getElementById('config-commission')?.value||5)/100;
    await db.collection('config').doc('platform').set({ commissionRate: rate }, { merge: true });
    ZOM.commissionRate = rate;
    Cart.showToast('✅ Platform config saved');
  }

  async function changeRole(uid, role) {
    await db.collection('users').doc(uid).update({ role });
    Cart.showToast(`✅ Role updated to ${role}`);
  }

  async function deleteProduct(id) {
    if (!confirm('Delete this product?')) return;
    await db.collection('products').doc(id).update({ status:'deleted' });
    Cart.showToast('🗑️ Product removed');
  }

  function setEl(id, val) {
    const el = document.getElementById(id);
    if (el) el.textContent = val;
  }

  return { init, loadStats, loadUsers, loadAllOrders, loadAnalytics, saveConfig, changeRole, deleteProduct };
})();
