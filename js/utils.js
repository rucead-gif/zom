// ZOM Utilities
function showLoginModal(message) {
  const existing = document.getElementById('login-modal');
  if (existing) existing.remove();
  const modal = document.createElement('div');
  modal.className = 'modal-overlay';
  modal.id = 'login-modal';
  modal.innerHTML = `
    <div class="modal-box">
      <div class="modal-header">
        <h3>🔐 Login Required</h3>
        <button onclick="document.getElementById('login-modal').remove()">✕</button>
      </div>
      <div class="modal-body">
        <p style="margin-bottom:16px;color:#555">${message||'Please log in to continue'}</p>
        <div class="form-group">
          <label>Email</label>
          <input type="email" id="modal-email" class="form-input" placeholder="your@email.com" autocomplete="username">
        </div>
        <div class="form-group">
          <label>Password</label>
          <input type="password" id="modal-pw" class="form-input" placeholder="Your password" autocomplete="current-password">
        </div>
        <button class="btn-checkout" onclick="loginFromModal()">Login</button>
        <p style="text-align:center;margin-top:12px">
          Don't have an account? <a href="/register.html" style="color:#1a6b3c;font-weight:600">Register here</a>
        </p>
      </div>
    </div>`;
  document.body.appendChild(modal);
  document.getElementById('modal-email')?.focus();
}

async function loginFromModal() {
  const email = document.getElementById('modal-email')?.value;
  const pw = document.getElementById('modal-pw')?.value;
  if (!email||!pw) { Cart.showToast('⚠️ Enter email and password'); return; }
  try {
    await Auth.login(email, pw);
    document.getElementById('login-modal')?.remove();
    Cart.showToast('✅ Logged in!');
    setTimeout(()=>location.reload(), 500);
  } catch(e) {
    Cart.showToast('❌ ' + e.message);
  }
}

// Province city updater for forms
function updateCities(selectEl, province) {
  const citySelect = document.getElementById('city-select') || document.getElementById('p-city');
  if (!citySelect) return;
  const cities = ZOM.cities[province] || [];
  citySelect.innerHTML = `<option value="">Select City</option>` + cities.map(c=>`<option>${c}</option>`).join('');
}

// Format price
function fmtPrice(v) { return ZOM.formatPrice(v); }

// Debounce
function debounce(fn, delay=300) {
  let timer;
  return (...args) => { clearTimeout(timer); timer = setTimeout(()=>fn(...args), delay); };
}

// Share product
function shareProduct(id, name) {
  const url = `${location.origin}/product.html?id=${id}`;
  if (navigator.share) {
    navigator.share({ title: name, text: `Check out ${name} on ZOM`, url });
  } else {
    navigator.clipboard.writeText(url).then(()=>Cart.showToast('🔗 Link copied!'));
  }
}

// Lazy image loader
function lazyLoadImages() {
  const imgs = document.querySelectorAll('img[data-src]');
  const io = new IntersectionObserver((entries) => {
    entries.forEach(e => {
      if (e.isIntersecting) {
        e.target.src = e.target.dataset.src;
        io.unobserve(e.target);
      }
    });
  });
  imgs.forEach(img => io.observe(img));
}

// Initialize on DOM ready
document.addEventListener('DOMContentLoaded', () => {
  Cart.updateBadge();
  lazyLoadImages();
});
