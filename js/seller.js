// ZOM Seller Module
const Seller = (() => {

  let editingId = null;

  function init() {
    auth.onAuthStateChanged(async user => {
      if (!user) { window.location.href = '/'; return; }
      const profile = (await db.collection('users').doc(user.uid).get()).data();
      if (profile?.role !== 'seller' && user.email !== ZOM.founderEmail) {
        Cart.showToast('⚠️ You need a seller account');
        setTimeout(() => window.location.href = '/', 1500);
        return;
      }
      document.getElementById('seller-name').textContent = profile?.displayName || user.email;
      loadDashboard();
      loadProducts();
      loadOrders();
    });
  }

  async function loadDashboard() {
    const user = auth.currentUser;
    const ordersSnap = await db.collection('orders').where('sellerId', '==', user.uid).get();
    const orders = ordersSnap.docs.map(d => d.data());
    const totalRevenue = orders.filter(o=>o.status==='completed').reduce((s,o)=>s+o.subtotal,0);
    const pending = orders.filter(o=>o.status==='pending').length;
    const productsSnap = await db.collection('products').where('sellerId', '==', user.uid).get();

    document.getElementById('dash-revenue').textContent = ZOM.formatPrice(totalRevenue);
    document.getElementById('dash-orders').textContent = ordersSnap.size;
    document.getElementById('dash-pending').textContent = pending;
    document.getElementById('dash-products').textContent = productsSnap.size;
  }

  async function loadProducts() {
    const user = auth.currentUser;
    const snap = await db.collection('products').where('sellerId', '==', user.uid).orderBy('createdAt','desc').get();
    const grid = document.getElementById('seller-products-grid');
    if (!grid) return;
    if (snap.empty) {
      grid.innerHTML = '<div class="empty-state"><p>No products yet. Add your first product!</p></div>';
      return;
    }
    grid.innerHTML = snap.docs.map(doc => {
      const p = { id: doc.id, ...doc.data() };
      const img = p.imageURL || p.image || 'https://via.placeholder.com/120x90/1a6b3c/fff?text=ZOM';
      return `
      <div class="seller-product-row">
        <img src="${img}" alt="${p.name}" onerror="this.src='https://via.placeholder.com/120x90/1a6b3c/fff?text=ZOM'">
        <div class="spr-info">
          <strong>${p.name}</strong>
          <span>${ZOM.formatPrice(p.price)} | Stock: ${p.stock||0} | Sold: ${p.sold||0}</span>
          <span class="spr-status ${p.status}">${p.status||'active'}</span>
        </div>
        <div class="spr-actions">
          <button class="btn-sm btn-edit" onclick="Seller.editProduct('${p.id}')">✏️ Edit</button>
          <button class="btn-sm btn-del" onclick="Seller.deleteProduct('${p.id}')">🗑️</button>
        </div>
      </div>`;
    }).join('');
  }

  async function loadOrders() {
    const user = auth.currentUser;
    const snap = await db.collection('orders').where('sellerId', '==', user.uid).orderBy('createdAt','desc').limit(20).get();
    const tbody = document.getElementById('orders-tbody');
    if (!tbody) return;
    if (snap.empty) { tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;padding:20px">No orders yet</td></tr>'; return; }
    tbody.innerHTML = snap.docs.map(doc => {
      const o = { id: doc.id, ...doc.data() };
      const date = o.createdAt ? new Date(o.createdAt.toMillis()).toLocaleDateString() : '-';
      return `
      <tr>
        <td><code>${o.paymentRef||o.id.slice(0,8)}</code></td>
        <td>${o.buyerEmail||'-'}</td>
        <td>${ZOM.formatPrice(o.total)}</td>
        <td>${date}</td>
        <td><span class="status-badge ${o.status}">${o.status}</span></td>
        <td>
          <select onchange="Seller.updateOrderStatus('${doc.id}',this.value)" class="status-select">
            ${['pending','processing','shipped','completed','cancelled'].map(s=>`<option value="${s}" ${s===o.status?'selected':''}>${s}</option>`).join('')}
          </select>
        </td>
      </tr>`;
    }).join('');
  }

  async function saveProduct(e) {
    e.preventDefault();
    const user = auth.currentUser;
    const profile = (await db.collection('users').doc(user.uid).get()).data();

    const data = {
      name: document.getElementById('p-name').value.trim(),
      description: document.getElementById('p-desc').value.trim(),
      price: parseFloat(document.getElementById('p-price').value),
      originalPrice: parseFloat(document.getElementById('p-orig-price').value)||0,
      category: document.getElementById('p-category').value,
      province: document.getElementById('p-province').value,
      city: document.getElementById('p-city').value,
      stock: parseInt(document.getElementById('p-stock').value)||1,
      imageURL: document.getElementById('p-image').value.trim(),
      status: 'active',
      sellerId: user.uid,
      sellerEmail: user.email,
      sellerName: profile?.displayName || user.email,
      featured: document.getElementById('p-featured')?.checked || false,
      onSale: parseFloat(document.getElementById('p-orig-price').value) > parseFloat(document.getElementById('p-price').value),
      sold: 0,
      rating: 0,
      views: 0,
      updatedAt: firebase.firestore.FieldValue.serverTimestamp()
    };

    if (!data.name || !data.price || !data.category) {
      Cart.showToast('⚠️ Please fill all required fields'); return;
    }

    try {
      if (editingId) {
        await db.collection('products').doc(editingId).update(data);
        Cart.showToast('✅ Product updated!');
      } else {
        data.createdAt = firebase.firestore.FieldValue.serverTimestamp();
        await db.collection('products').add(data);
        Cart.showToast('✅ Product added!');
      }
      editingId = null;
      document.getElementById('product-form').reset();
      document.getElementById('form-title').textContent = 'Add New Product';
      loadProducts();
      loadDashboard();
    } catch(err) {
      Cart.showToast('❌ Error: ' + err.message);
    }
  }

  async function editProduct(id) {
    const p = await Products.getById(id);
    if (!p) return;
    editingId = id;
    document.getElementById('form-title').textContent = 'Edit Product';
    document.getElementById('p-name').value = p.name||'';
    document.getElementById('p-desc').value = p.description||'';
    document.getElementById('p-price').value = p.price||'';
    document.getElementById('p-orig-price').value = p.originalPrice||'';
    document.getElementById('p-category').value = p.category||'';
    document.getElementById('p-province').value = p.province||'';
    // Trigger city update
    updateCities(p.province);
    setTimeout(()=>{ document.getElementById('p-city').value = p.city||''; },200);
    document.getElementById('p-stock').value = p.stock||1;
    document.getElementById('p-image').value = p.imageURL||p.image||'';
    if(document.getElementById('p-featured')) document.getElementById('p-featured').checked = p.featured||false;
    document.getElementById('product-form').scrollIntoView({ behavior:'smooth' });
  }

  async function deleteProduct(id) {
    if (!confirm('Delete this product?')) return;
    await db.collection('products').doc(id).update({ status: 'deleted' });
    Cart.showToast('🗑️ Product removed');
    loadProducts();
  }

  async function updateOrderStatus(orderId, status) {
    const batch = db.batch();
    const orderRef = db.collection('orders').doc(orderId);
    batch.update(orderRef, { status, updatedAt: firebase.firestore.FieldValue.serverTimestamp() });

    if (status === 'completed') {
      const snap = await orderRef.get();
      const order = snap.data();
      const today = new Date().toISOString().split('T')[0];
      const analyticsRef = db.collection('analytics').doc(today);
      batch.set(analyticsRef, {
        completedOrders: firebase.firestore.FieldValue.increment(1),
        completedRevenue: firebase.firestore.FieldValue.increment(order.subtotal||0),
        completedCommission: firebase.firestore.FieldValue.increment((order.subtotal||0)*ZOM.commissionRate)
      }, { merge: true });
    }
    await batch.commit();
    Cart.showToast(`✅ Order status updated to ${status}`);
    loadOrders();
  }

  function updateCities(province) {
    const citySelect = document.getElementById('p-city');
    if (!citySelect) return;
    const cities = ZOM.cities[province] || [];
    citySelect.innerHTML = `<option value="">Select City</option>` + cities.map(c=>`<option value="${c}">${c}</option>`).join('');
  }

  return { init, saveProduct, editProduct, deleteProduct, updateOrderStatus, updateCities, loadProducts, loadOrders, loadDashboard };
})();
