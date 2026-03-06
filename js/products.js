// ZOM Products Module
const Products = (() => {

  async function load(filters = {}) {
    let q = db.collection('products').where('status', '==', 'active');
    if (filters.category) q = q.where('category', '==', filters.category);
    if (filters.province) q = q.where('province', '==', filters.province);
    if (filters.sellerId) q = q.where('sellerId', '==', filters.sellerId);
    q = q.orderBy('createdAt', 'desc').limit(filters.limit || 48);
    const snap = await q.get();
    return snap.docs.map(d => ({ id: d.id, ...d.data() }));
  }

  async function search(term) {
    const snap = await db.collection('products')
      .where('status', '==', 'active')
      .orderBy('name')
      .startAt(term)
      .endAt(term + '\uf8ff')
      .limit(30)
      .get();
    return snap.docs.map(d => ({ id: d.id, ...d.data() }));
  }

  async function getById(id) {
    const snap = await db.collection('products').doc(id).get();
    return snap.exists ? { id: snap.id, ...snap.data() } : null;
  }

  async function getFeatured() {
    const snap = await db.collection('products')
      .where('status', '==', 'active')
      .where('featured', '==', true)
      .orderBy('createdAt', 'desc')
      .limit(12)
      .get();
    return snap.docs.map(d => ({ id: d.id, ...d.data() }));
  }

  async function getDeals() {
    const snap = await db.collection('products')
      .where('status', '==', 'active')
      .where('onSale', '==', true)
      .orderBy('createdAt', 'desc')
      .limit(8)
      .get();
    return snap.docs.map(d => ({ id: d.id, ...d.data() }));
  }

  function renderCard(p, size='normal') {
    const hasDiscount = p.originalPrice && p.originalPrice > p.price;
    const discount = hasDiscount ? Math.round((1 - p.price/p.originalPrice)*100) : 0;
    const stars = renderStars(p.rating || 0);
    const img = p.imageURL || p.image || 'https://via.placeholder.com/280x200/1a6b3c/fff?text=ZOM';
    return `
    <div class="product-card ${size==='small'?'small':''}" data-id="${p.id}" onclick="viewProduct('${p.id}')">
      <div class="product-img-wrap">
        ${hasDiscount ? `<span class="badge-sale">-${discount}%</span>` : ''}
        ${p.featured ? `<span class="badge-hot">🔥 Hot</span>` : ''}
        <img src="${img}" alt="${p.name}" loading="lazy" onerror="this.src='https://via.placeholder.com/280x200/1a6b3c/fff?text=ZOM'">
        <button class="quick-add" onclick="event.stopPropagation();quickAdd('${p.id}')">🛒 Add</button>
      </div>
      <div class="product-info">
        <p class="product-name">${p.name}</p>
        <div class="product-price-row">
          <span class="product-price">${ZOM.formatPrice(p.price)}</span>
          ${hasDiscount ? `<span class="product-original">${ZOM.formatPrice(p.originalPrice)}</span>` : ''}
        </div>
        <div class="product-meta">
          <span class="stars">${stars}</span>
          <span class="sold-count">${p.sold||0} sold</span>
        </div>
        <div class="product-location">📍 ${p.city||''}, ${p.province||'Zambia'}</div>
      </div>
    </div>`;
  }

  function renderStars(rating) {
    const full = Math.floor(rating);
    const half = rating % 1 >= 0.5;
    let s = '';
    for(let i=0;i<5;i++){
      if(i<full) s+='★';
      else if(i===full && half) s+='½';
      else s+='☆';
    }
    return `<span style="color:#f5a623">${s}</span> <small style="color:#666">(${rating||0})</small>`;
  }

  async function incrementView(id) {
    await db.collection('products').doc(id).update({
      views: firebase.firestore.FieldValue.increment(1)
    }).catch(()=>{});
  }

  return { load, search, getById, getFeatured, getDeals, renderCard, renderStars, incrementView };
})();

// Global quick add function
async function quickAdd(id) {
  const p = await Products.getById(id);
  if (p) Cart.add(p);
}

async function viewProduct(id) {
  window.location.href = `/product.html?id=${id}`;
}
