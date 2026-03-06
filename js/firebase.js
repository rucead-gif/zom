// ZOM - Zambia Online Market
// Firebase Configuration - Founded by Lawrence Adam
// IMPORTANT: Replace firebaseConfig values with your own from Firebase Console

const firebaseConfig = {
  apiKey: "AIzaSyAhgvBuQjLTGUvXJkseG6JB4QcHlFylhkY",
  authDomain: "zom-marketplace.firebaseapp.com",
  projectId: "zom-marketplace",
  storageBucket: "zom-marketplace.appspot.com",
  messagingSenderId: "862594406964",
  appId: "1:862594406964:web:6a0ca34457c09be6040861"
};

// Initialize Firebase
firebase.initializeApp(firebaseConfig);

const db = firebase.firestore();
const auth = firebase.auth();

// ZOM Global Config
const ZOM = {
  founderEmail: 'rucead@gmail.com',
  founderName: 'Lawrence Adam',
  commissionRate: 0.05, // 5% platform commission
  currency: 'ZMW',
  currencySymbol: 'K',
  appName: 'Zambia Online Market',
  appShortName: 'ZOM',
  provinces: [
    'Central','Copperbelt','Eastern','Luapula',
    'Lusaka','Muchinga','Northern','North-Western',
    'Southern','Western'
  ],
  cities: {
    'Central': ['Kabwe','Kapiri Mposhi','Mkushi','Serenje','Mumbwa'],
    'Copperbelt': ['Kitwe','Ndola','Chingola','Mufulira','Luanshya','Chililabombwe','Kalulushi','Bancroft'],
    'Eastern': ['Chipata','Petauke','Lundazi','Katete','Chadiza'],
    'Luapula': ['Mansa','Kawambwa','Nchelenge','Samfya','Mwense'],
    'Lusaka': ['Lusaka','Kafue','Chongwe','Luangwa','Chilanga'],
    'Muchinga': ['Chinsali','Mpika','Isoka','Nakonde','Shiwangandu'],
    'Northern': ['Kasama','Mbala','Mpulungu','Mungwi','Luwingu'],
    'North-Western': ['Solwezi','Kasempa','Mwinilunga','Chavuma','Zambezi'],
    'Southern': ['Livingstone','Mazabuka','Monze','Choma','Kalomo','Siavonga','Gwembe'],
    'Western': ['Mongu','Senanga','Sesheke','Kaoma','Lukulu']
  },
  momoNetworks: ['MTN Mobile Money','Airtel Money','Zamtel Kwacha'],
  categories: [
    { id: 'electronics', name: 'Electronics & Gadgets', icon: '📱' },
    { id: 'fashion', name: 'Fashion & Clothing', icon: '👗' },
    { id: 'home', name: 'Home & Living', icon: '🏠' },
    { id: 'food', name: 'Food & Groceries', icon: '🛒' },
    { id: 'farming', name: 'Agriculture & Farming', icon: '🌾' },
    { id: 'health', name: 'Health & Beauty', icon: '💊' },
    { id: 'vehicles', name: 'Vehicles & Parts', icon: '🚗' },
    { id: 'property', name: 'Property & Real Estate', icon: '🏘️' },
    { id: 'services', name: 'Services & Jobs', icon: '💼' },
    { id: 'sports', name: 'Sports & Outdoors', icon: '⚽' },
    { id: 'baby', name: 'Baby & Kids', icon: '👶' },
    { id: 'crafts', name: 'Arts & Crafts', icon: '🎨' }
  ]
};

// Helpers
ZOM.isFounder = () => {
  const u = auth.currentUser;
  return u && u.email === ZOM.founderEmail;
};

ZOM.formatPrice = (amount) => `${ZOM.currencySymbol}${parseFloat(amount).toLocaleString('en-ZM', {minimumFractionDigits:2, maximumFractionDigits:2})}`;

ZOM.timeAgo = (ts) => {
  if (!ts) return '';
  const now = Date.now();
  const d = typeof ts === 'object' ? ts.toMillis() : ts;
  const diff = Math.floor((now - d) / 1000);
  if (diff < 60) return `${diff}s ago`;
  if (diff < 3600) return `${Math.floor(diff/60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff/3600)}h ago`;
  return `${Math.floor(diff/86400)}d ago`;
};
