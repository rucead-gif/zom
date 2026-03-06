// ZOM Offers & Messages Module
const Offers = (() => {

  async function makeOffer(productId, productName, sellerId, offerPrice, message) {
    const user = Auth.getUser();
    if (!user) { showLoginModal('Login to make an offer'); return; }

    const chatId = [user.uid, sellerId, productId].sort().join('_');
    const batch = db.batch();

    // Create offer
    const offerRef = db.collection('offers').doc();
    batch.set(offerRef, {
      productId, productName, sellerId,
      sellerName: '',
      buyerId: user.uid,
      buyerEmail: user.email,
      buyerName: Auth.getProfile()?.displayName || user.email,
      offerPrice: parseFloat(offerPrice),
      message: message || '',
      status: 'pending',
      chatId,
      createdAt: firebase.firestore.FieldValue.serverTimestamp()
    });

    // Create/update chat
    const chatRef = db.collection('chats').doc(chatId);
    batch.set(chatRef, {
      participants: [user.uid, sellerId],
      productId, productName,
      lastMessage: `Offer: ${ZOM.formatPrice(offerPrice)}`,
      lastMessageAt: firebase.firestore.FieldValue.serverTimestamp(),
      offerId: offerRef.id
    }, { merge: true });

    // Initial message
    const msgRef = chatRef.collection('messages').doc();
    batch.set(msgRef, {
      senderId: user.uid,
      senderName: Auth.getProfile()?.displayName || user.email,
      text: `I'd like to offer ${ZOM.formatPrice(offerPrice)} for "${productName}". ${message}`,
      type: 'offer',
      offerPrice: parseFloat(offerPrice),
      createdAt: firebase.firestore.FieldValue.serverTimestamp()
    });

    await batch.commit();
    Cart.showToast('✅ Offer sent! Waiting for seller response.');
    return offerRef.id;
  }

  async function respondOffer(offerId, response, counterPrice) {
    const user = Auth.getUser();
    const offerSnap = await db.collection('offers').doc(offerId).get();
    const offer = offerSnap.data();

    const batch = db.batch();
    const updates = { status: response };
    if (response === 'counter' && counterPrice) updates.counterPrice = parseFloat(counterPrice);
    batch.update(db.collection('offers').doc(offerId), updates);

    const chatRef = db.collection('chats').doc(offer.chatId);
    const msgRef = chatRef.collection('messages').doc();
    let text = '';
    if (response === 'accepted') text = `✅ Offer accepted at ${ZOM.formatPrice(offer.offerPrice)}!`;
    else if (response === 'rejected') text = `❌ Offer declined.`;
    else if (response === 'counter') text = `🔄 Counter offer: ${ZOM.formatPrice(counterPrice)}`;
    
    batch.set(msgRef, {
      senderId: user.uid,
      senderName: Auth.getProfile()?.displayName || user.email,
      text, type: 'offer_response',
      createdAt: firebase.firestore.FieldValue.serverTimestamp()
    });
    batch.update(chatRef, {
      lastMessage: text,
      lastMessageAt: firebase.firestore.FieldValue.serverTimestamp()
    });

    await batch.commit();
  }

  function listenChat(chatId, callback) {
    return db.collection('chats').doc(chatId)
      .collection('messages')
      .orderBy('createdAt', 'asc')
      .onSnapshot(snap => {
        const messages = snap.docs.map(d => ({ id: d.id, ...d.data() }));
        callback(messages);
      });
  }

  async function sendMessage(chatId, text) {
    const user = Auth.getUser();
    if (!user || !text.trim()) return;
    const chatRef = db.collection('chats').doc(chatId);
    const batch = db.batch();
    const msgRef = chatRef.collection('messages').doc();
    batch.set(msgRef, {
      senderId: user.uid,
      senderName: Auth.getProfile()?.displayName || user.email,
      text: text.trim(),
      type: 'text',
      createdAt: firebase.firestore.FieldValue.serverTimestamp()
    });
    batch.update(chatRef, {
      lastMessage: text.trim(),
      lastMessageAt: firebase.firestore.FieldValue.serverTimestamp()
    });
    await batch.commit();
  }

  function renderMessages(messages, currentUid) {
    if (!messages.length) return '<p style="text-align:center;color:#999;padding:20px">No messages yet. Start the conversation!</p>';
    return messages.map(m => {
      const isMe = m.senderId === currentUid;
      const time = m.createdAt ? ZOM.timeAgo(m.createdAt) : '';
      return `
        <div class="message ${isMe ? 'me' : 'them'}">
          ${!isMe ? `<span class="msg-sender">${m.senderName}</span>` : ''}
          <div class="msg-bubble ${m.type === 'offer' ? 'offer-bubble' : ''}">${m.text}</div>
          <span class="msg-time">${time}</span>
        </div>`;
    }).join('');
  }

  async function getUserChats() {
    const user = Auth.getUser();
    if (!user) return [];
    const snap = await db.collection('chats')
      .where('participants', 'array-contains', user.uid)
      .orderBy('lastMessageAt', 'desc')
      .limit(20)
      .get();
    return snap.docs.map(d => ({ id: d.id, ...d.data() }));
  }

  return { makeOffer, respondOffer, listenChat, sendMessage, renderMessages, getUserChats };
})();
