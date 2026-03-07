// ZOM Auth Module
const Auth = (() => {
  let _user = null;
  let _profile = null;
  const listeners = [];

  auth.onAuthStateChanged(async (user) => {
    _user = user;
    if (user) {
      try {
        const snap = await db.collection('users').doc(user.uid).get();
        _profile = snap.exists ? snap.data() : null;
      } catch (err) {
        // Do not break login/session bootstrap if profile loading fails.
        console.warn('Unable to load user profile from Firestore.', err);
        _profile = null;
      }
    } else {
      _profile = null;
    }
    listeners.forEach((fn) => {
      try {
        fn(_user, _profile);
      } catch (err) {
        console.warn('Auth listener failed.', err);
      }
    });
    updateAuthUI();
  });

  function updateAuthUI() {
    const navUser = document.getElementById('nav-user');
    const navLogin = document.getElementById('nav-login');
    const navRegister = document.getElementById('nav-register');
    const navSellerBtn = document.getElementById('nav-seller');
    const navAdminBtn = document.getElementById('nav-admin');
    const navCartCount = document.getElementById('cart-count');

    if (_user) {
      if (navUser) {
        navUser.style.display = 'flex';
        const nameEl = document.getElementById('nav-username');
        if (nameEl) nameEl.textContent = _profile?.displayName || _user.email.split('@')[0];
        const avatarEl = document.getElementById('nav-avatar');
        if (avatarEl) avatarEl.src = _profile?.photoURL || `https://ui-avatars.com/api/?name=${encodeURIComponent(_profile?.displayName || 'User')}&background=1a6b3c&color=fff`;
      }
      if (navLogin) navLogin.style.display = 'none';
      if (navRegister) navRegister.style.display = 'none';
      if (navSellerBtn && (_profile?.role === 'seller' || ZOM.isFounder())) navSellerBtn.style.display = 'flex';
      if (navAdminBtn && ZOM.isFounder()) navAdminBtn.style.display = 'flex';
    } else {
      if (navUser) navUser.style.display = 'none';
      if (navLogin) navLogin.style.display = 'flex';
      if (navRegister) navRegister.style.display = 'flex';
      if (navSellerBtn) navSellerBtn.style.display = 'none';
      if (navAdminBtn) navAdminBtn.style.display = 'none';
    }
    // Update cart count
    const cart = JSON.parse(localStorage.getItem('zom_cart') || '[]');
    if (navCartCount) navCartCount.textContent = cart.reduce((s,i)=>s+i.qty,0) || '';
  }

  function onAuth(fn) { listeners.push(fn); }

  async function register(email, password, displayName, role, province, city, phone) {
    const cred = await auth.createUserWithEmailAndPassword(email, password);
    await cred.user.updateProfile({ displayName });
    await db.collection('users').doc(cred.user.uid).set({
      displayName, email, role: role || 'buyer',
      province: province || '', city: city || '',
      phone: phone || '',
      createdAt: firebase.firestore.FieldValue.serverTimestamp(),
      photoURL: `https://ui-avatars.com/api/?name=${encodeURIComponent(displayName)}&background=1a6b3c&color=fff`
    });
    return cred.user;
  }

  async function login(email, password) {
    const safeEmail = (email || '').trim();
    if (!safeEmail || !password) {
      throw new Error('Email and password are required.');
    }
    return auth.signInWithEmailAndPassword(safeEmail, password);
  }

  async function logout() {
    await auth.signOut();
    window.location.href = '/';
  }

  function getUser() { return _user; }
  function getProfile() { return _profile; }
  function requireAuth(redirect='/') {
    if (!_user) { window.location.href = redirect; return false; }
    return true;
  }

  return { onAuth, register, login, logout, getUser, getProfile, requireAuth, updateAuthUI };
})();
