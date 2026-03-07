const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function loadAuthModule(overrides = {}) {
  const source = fs.readFileSync(path.join(__dirname, '..', 'js', 'auth.js'), 'utf8');
  let authStateHandler = null;
  let receivedLogin = null;

  const context = {
    console: {
      warn: () => {},
      log: () => {},
      error: () => {},
    },
    localStorage: {
      getItem: () => '[]',
      setItem: () => {},
    },
    document: {
      getElementById: () => null,
    },
    window: {
      location: {
        href: '/',
      },
    },
    ZOM: {
      isFounder: () => false,
    },
    db: {
      collection: () => ({
        doc: () => ({
          get: async () => ({ exists: false, data: () => null }),
        }),
      }),
      ...(overrides.db || {}),
    },
    auth: {
      onAuthStateChanged: (cb) => {
        authStateHandler = cb;
      },
      signInWithEmailAndPassword: async (email, password) => {
        receivedLogin = { email, password };
        return { user: { email } };
      },
      signOut: async () => {},
      ...(overrides.auth || {}),
    },
    ...overrides.context,
  };

  vm.createContext(context);
  vm.runInContext(source, context, { filename: 'auth.js' });
  return {
    Auth: vm.runInContext('Auth', context),
    triggerAuthState: async (user) => authStateHandler(user),
    getReceivedLogin: () => receivedLogin,
  };
}

test('does not crash when profile lookup fails during auth state bootstrap', async () => {
  const moduleApi = loadAuthModule({
    db: {
      collection: () => ({
        doc: () => ({
          get: async () => {
            throw new Error('permission-denied');
          },
        }),
      }),
    },
  });

  await assert.doesNotReject(() =>
    moduleApi.triggerAuthState({ uid: 'u-123', email: 'user@example.com' }),
  );
});

test('trims login email before calling Firebase auth', async () => {
  const moduleApi = loadAuthModule();

  await moduleApi.Auth.login('  user@example.com  ', 'secret');
  assert.deepEqual(moduleApi.getReceivedLogin(), {
    email: 'user@example.com',
    password: 'secret',
  });
});

test('rejects login when email or password is missing', async () => {
  const moduleApi = loadAuthModule();

  await assert.rejects(() => moduleApi.Auth.login('', 'pw'), /required/i);
  await assert.rejects(() => moduleApi.Auth.login('user@example.com', ''), /required/i);
});
