// ZOM Checkout & Commission Module
const Checkout = (() => {

  function renderCart() {
    const items = Cart.get();
    const wrap = document.getElementById('cart-items');
    const summary = document.getElementById('cart-summary');
    if (!wrap) return;

    if (items.length === 0) {
      wrap.innerHTML = `<div class="empty-cart">
        <div style="font-size:4rem">🛒</div>
        <h3>Your cart is empty</h3>
        <p>Discover great products from Zambian sellers</p>
        <a href="/" class="btn-primary">Start Shopping</a>
      </div>`;
      if (summary) summary.style.display = 'none';
      return;
    }

    wrap.innerHTML = items.map(item => `
      <div class="cart-item" data-id="${item.id}">
        <img src="${item.image||'https://via.placeholder.com/80x80/1a6b3c/fff?text=ZOM'}" alt="${item.name}" onerror="this.src='https://via.placeholder.com/80x80/1a6b3c/fff?text=ZOM'">
        <div class="cart-item-info">
          <p class="cart-item-name">${item.name}</p>
          <p class="cart-item-seller">Sold by: ${item.sellerName||'ZOM Seller'}</p>
          <p class="cart-item-price">${ZOM.formatPrice(item.price)}</p>
        </div>
        <div class="cart-item-qty">
          <button onclick="Cart.updateQty('${item.id}',${item.qty-1});Checkout.renderCart()">−</button>
          <span>${item.qty}</span>
          <button onclick="Cart.updateQty('${item.id}',${item.qty+1});Checkout.renderCart()">+</button>
        </div>
        <div class="cart-item-total">${ZOM.formatPrice(item.price * item.qty)}</div>
        <button class="cart-item-remove" onclick="Cart.remove('${item.id}');Checkout.renderCart()">✕</button>
      </div>
    `).join('');

    const subtotal = Cart.total();
    const commission = subtotal * ZOM.commissionRate;
    const total = subtotal + commission;

    if (summary) {
      summary.style.display = 'block';
      summary.innerHTML = `
        <div class="order-summary">
          <h3>Order Summary</h3>
          <div class="summary-row"><span>Subtotal (${Cart.count()} items)</span><span>${ZOM.formatPrice(subtotal)}</span></div>
          <div class="summary-row"><span>Platform Fee (5%)</span><span>${ZOM.formatPrice(commission)}</span></div>
          <div class="summary-row"><span>Delivery</span><span style="color:#1a6b3c">Negotiable</span></div>
          <div class="summary-row total"><span>Total</span><span>${ZOM.formatPrice(total)}</span></div>
          <button class="btn-checkout" onclick="Checkout.showPayment()">Proceed to Payment</button>
          <div class="payment-logos">
            <span>Pay with:</span>
            <img src="https://upload.wikimedia.org/wikipedia/commons/thumb/3/3d/MTN_Logo.svg/200px-MTN_Logo.svg.png" alt="MTN" height="20" onerror="this.style.display='none'">
            <span class="momo-tag">MTN Money</span>
            <span class="momo-tag">Airtel Money</span>
            <span class="momo-tag">Zamtel</span>
          </div>
        </div>`;
    }
  }

  function showPayment() {
    if (!Auth.getUser()) {
      showLoginModal('Please log in to proceed to payment');
      return;
    }
    const items = Cart.get();
    if (items.length === 0) return;
    const total = Cart.total() * (1 + ZOM.commissionRate);
    
    const modal = document.createElement('div');
    modal.className = 'modal-overlay';
    modal.innerHTML = `
      <div class="modal-box">
        <div class="modal-header">
          <h3>💳 Mobile Money Payment</h3>
          <button onclick="this.closest('.modal-overlay').remove()">✕</button>
        </div>
        <div class="modal-body">
          <div class="payment-amount">
            <span>Total Amount:</span>
            <strong>${ZOM.formatPrice(total)}</strong>
          </div>
          <div class="form-group">
            <label>Select Network</label>
            <select id="momo-network" class="form-input">
              ${ZOM.momoNetworks.map(n=>`<option value="${n}">${n}</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label>Mobile Money Number</label>
            <input type="tel" id="momo-number" class="form-input" placeholder="e.g. 0971234567" maxlength="10">
          </div>
          <div class="form-group">
            <label>Delivery Address</label>
            <input type="text" id="delivery-address" class="form-input" placeholder="Your full delivery address">
          </div>
          <div class="form-group">
            <label>Special Notes (optional)</label>
            <textarea id="order-notes" class="form-input" rows="2" placeholder="Any special instructions..."></textarea>
          </div>
          <div class="demo-notice">
            <strong>📌 Demo Mode:</strong> Payment is simulated. For live payments, configure MTN/Airtel/Zamtel API.
          </div>
          <button class="btn-checkout" onclick="Checkout.processPayment()">✅ Confirm Order</button>
        </div>
      </div>`;
    document.body.appendChild(modal);
  }

  async function processPayment() {
    const network = document.getElementById('momo-network')?.value;
    const number = document.getElementById('momo-number')?.value;
    const address = document.getElementById('delivery-address')?.value;
    const notes = document.getElementById('order-notes')?.value || '';

    if (!network || !number || !address) {
      Cart.showToast('⚠️ Please fill all required fields');
      return;
    }
    if (!/^0[79]\d{8}$/.test(number)) {
      Cart.showToast('⚠️ Enter a valid Zambian mobile number (e.g. 0971234567)');
      return;
    }

    const user = Auth.getUser();
    const items = Cart.get();
    const subtotal = Cart.total();
    const commission = subtotal * ZOM.commissionRate;
    const total = subtotal + commission;
    const ref = 'ZOM-' + Date.now();

    // Group items by seller
    const bySeller = {};
    items.forEach(item => {
      if (!bySeller[item.sellerId]) bySeller[item.sellerId] = [];
      bySeller[item.sellerId].push(item);
    });

    try {
      const batch = db.batch();

      for (const [sellerId, sellerItems] of Object.entries(bySeller)) {
        const sellerTotal = sellerItems.reduce((s,i)=>s+i.price*i.qty,0);
        const orderRef = db.collection('orders').doc();
        batch.set(orderRef, {
          buyerId: user.uid,
          buyerEmail: user.email,
          sellerId,
          items: sellerItems,
          subtotal: sellerTotal,
          commission: sellerTotal * ZOM.commissionRate,
          total: sellerTotal * (1 + ZOM.commissionRate),
          momoNetwork: network,
          momoNumber: number,
          paymentRef: ref,
          deliveryAddress: address,
          notes,
          status: 'pending',
          createdAt: firebase.firestore.FieldValue.serverTimestamp()
        });
        // Update sold count
        sellerItems.forEach(item => {
          const pRef = db.collection('products').doc(item.id);
          batch.update(pRef, { sold: firebase.firestore.FieldValue.increment(item.qty) });
        });
      }

      // Analytics
      const today = new Date().toISOString().split('T')[0];
      const analyticsRef = db.collection('analytics').doc(today);
      batch.set(analyticsRef, {
        totalOrders: firebase.firestore.FieldValue.increment(1),
        totalRevenue: firebase.firestore.FieldValue.increment(total),
        totalCommission: firebase.firestore.FieldValue.increment(commission),
        date: today
      }, { merge: true });

      await batch.commit();
      Cart.clear();
      document.querySelector('.modal-overlay')?.remove();
      showOrderSuccess(ref, total);
    } catch(e) {
      Cart.showToast('❌ Order failed: ' + e.message);
    }
  }

  function showOrderSuccess(ref, total) {
    const modal = document.createElement('div');
    modal.className = 'modal-overlay';
    modal.innerHTML = `
      <div class="modal-box success-box">
        <div style="text-align:center;padding:30px">
          <div style="font-size:4rem">🎉</div>
          <h2 style="color:#1a6b3c">Order Placed!</h2>
          <p>Thank you for shopping on <strong>Zambia Online Market</strong></p>
          <div class="order-ref">Order Ref: <strong>${ref}</strong></div>
          <p>Total Paid: <strong>${ZOM.formatPrice(total)}</strong></p>
          <p style="color:#666;font-size:0.9rem">The seller will contact you soon. Check your orders for updates.</p>
          <div style="margin-top:20px;display:flex;gap:10px;justify-content:center">
            <a href="/orders.html" class="btn-primary">My Orders</a>
            <a href="/" class="btn-outline">Continue Shopping</a>
          </div>
        </div>
      </div>`;
    document.body.appendChild(modal);
    renderCart();
  }

  return { renderCart, showPayment, processPayment };
})();
