const REQUIRED_KEYS = [
  'apiKey',
  'authDomain',
  'projectId',
  'storageBucket',
  'messagingSenderId',
  'appId',
];

function clean(value) {
  return typeof value === 'string' ? value.trim() : '';
}

exports.handler = async () => {
  const config = {
    apiKey: clean(process.env.FIREBASE_API_KEY),
    authDomain: clean(process.env.FIREBASE_AUTH_DOMAIN),
    projectId: clean(process.env.FIREBASE_PROJECT_ID),
    storageBucket: clean(process.env.FIREBASE_STORAGE_BUCKET),
    messagingSenderId: clean(process.env.FIREBASE_MESSAGING_SENDER_ID),
    appId: clean(process.env.FIREBASE_APP_ID),
  };

  const isConfigured = REQUIRED_KEYS.every((key) => Boolean(config[key]));

  return {
    statusCode: 200,
    headers: {
      'content-type': 'application/javascript; charset=utf-8',
      'cache-control': 'no-store, max-age=0',
      'x-content-type-options': 'nosniff',
    },
    body: `window.__FIREBASE_CONFIG__ = ${JSON.stringify(config)};\nwindow.__FIREBASE_CONFIGURED__ = ${isConfigured};`,
  };
};
