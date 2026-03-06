// ZOM Cart Module
const Cart = (() => {
  const KEY = 'zom_cart';

  function get() { return JSON.parse(localStorage.getItem(KEY) || '[]'); }
  function save(items) { localStorage.setItem(KEY, JSON.stringify(items)); updateBadge(); }

  function add(product) {
    const items = get();
    const existing = items.find(i => i.id === product.id);
    if (existing) {
      existing.qty = Math.min(existing.qty + 1, product.stock || 99);
    } else {
      items.push({
        id: product.id,
        name: product.name,
        price: product.price,
        image: product.imageURL || product.image || '',
        sellerId: product.sellerId,
        sellerName: product.sellerName || '',
        qty: 1,
        stock: product.stock || 99
      });
    }
    save(items);
    showToast(`✅ "${product.name}" added to cart`);
  }

  function remove(id) {
    save(get().filter(i => i.id !== id));
  }

  function updateQty(id, qty) {
    const items = get();
    const item = items.find(i => i.id === id);
    if (item) {
      item.qty = Math.max(1, Math.min(qty, item.stock));
      save(items);
    }
  }

  function clear() { save([]); }

  function total() {
    return get().reduce((s, i) => s + (i.price * i.qty), 0);
  }

  function count() {
    return get().reduce((s, i) => s + i.qty, 0);
  }

  function updateBadge() {
    const el = document.getElementById('cart-count');
    if (el) {
      const c = count();
      el.textContent = c > 0 ? c : '';
      el.style.display = c > 0 ? 'flex' : 'none';
    }
  }

  function showToast(msg) {
    let t = document.getElementById('zom-toast');
    if (!t) {
      t = document.createElement('div');
      t.id = 'zom-toast';
      t.style.cssText = 'position:fixed;bottom:80px;left:50%;transform:translateX(-50%);background:#1a6b3c;color:#fff;padding:10px 22px;border-radius:24px;font-weight:600;z-index:9999;box-shadow:0 4px 20px rgba(0,0,0,.25);transition:opacity .3s';
      document.body.appendChild(t);
    }
    t.textContent = msg;
    t.style.opacity = '1';
    clearTimeout(t._timer);
    t._timer = setTimeout(() => t.style.opacity = '0', 2500);
  }

  return { get, add, remove, updateQty, clear, total, count, updateBadge, showToast };
})();
