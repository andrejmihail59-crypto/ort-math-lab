const $ = id => document.getElementById(id);
const status = message => { $('authStatus').textContent = message; };
const requestedRole = sessionStorage.getItem('ort14_requested_role') === 'teacher' ? 'teacher' : 'student';
const actionSettings = { url: location.origin + '/login14.html' };
const config = {
  apiKey: 'AIzaSyCUy1G7TNGrzsmd_8u2hUQHzqTuH-8HX7o',
  authDomain: 'ort-math-lab-kg.firebaseapp.com',
  projectId: 'ort-math-lab-kg',
  appId: '1:981238718148:web:ff0b0a05c6a898df0bf391'
};

let auth, sdk, pendingUser, busy = false, mode = 'login';
let destination = 'index.html';
try {
  const next = new URL(new URLSearchParams(location.search).get('next') || '/', location.origin);
  if (next.origin === location.origin && ['/classroom13.html', '/online-test.html', '/cup.html', '/scan.html'].includes(next.pathname)) destination = next.pathname + next.search;
} catch {}
const resetMode = new URLSearchParams(location.search).get('mode') === 'reset';
const controls = ['submitAuth', 'google', 'register', 'reset', 'verifyCheck', 'resend', 'linkOld', 'cancelAuth'];

function modeOf(next) {
  mode = next;
  $('roleTitle').textContent = next === 'register'
    ? (requestedRole === 'teacher' ? 'Мугалим катары катталуу' : 'Окуучу катары катталуу')
    : next === 'reset' ? 'Паролду жаңыртуу' : 'Аккаунтка кирүү';
  $('submitAuth').textContent = next === 'register' ? 'Катталуу' : next === 'reset' ? 'Шилтеме жөнөтүү' : 'Кирүү';
  $('register').textContent = next === 'login' ? 'Жаңы аккаунт каттоо' : 'Кирүүгө кайтуу';
  $('reset').hidden = next !== 'login';
  $('passwordFields').hidden = next === 'reset';
  $('password').required = next !== 'reset';
  $('password').autocomplete = next === 'register' ? 'new-password' : 'current-password';
  $('confirmFields').hidden = next !== 'register';
  $('confirmPassword').required = next === 'register';
  $('password').setCustomValidity('');
}

const eye = '<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M2 12s4-6 10-6 10 6 10 6-4 6-10 6S2 12 2 12Z"/><circle cx="12" cy="12" r="2.5"/>';
$('togglePassword').innerHTML = eye + '</svg>';
$('togglePassword').addEventListener('click', () => {
  const show = $('password').type === 'password';
  $('password').type = show ? 'text' : 'password';
  $('togglePassword').setAttribute('aria-pressed', String(show));
  $('togglePassword').setAttribute('aria-label', show ? 'Паролду жашыруу' : 'Паролду көрсөтүү');
  $('togglePassword').innerHTML = eye + (show ? '<path d="m4 4 16 16"/>' : '') + '</svg>';
});
$('password').addEventListener('input', () => {
  const value = $('password').value;
  const strength = value.length < 10 ? (value ? 1 : 0) : Math.min(4, 2 + Number(value.length >= 14) + Number(/\d/.test(value) && /[^\p{L}\d]/u.test(value)));
  $('strength').value = strength;
  $('strengthText').textContent = ['', 'алсыз', 'жетиштүү', 'жакшы', 'күчтүү'][strength];
});

function readable(error) {
  return ({
    'auth/invalid-credential': 'Email же пароль туура эмес.',
    'auth/email-already-in-use': 'Бул email катталган. Аккаунтка кирип көр.',
    'auth/weak-password': 'Паролду узунураак кыл.',
    'auth/invalid-email': 'Email дарегин туура жаз.',
    'auth/too-many-requests': 'Аракеттер көп болду. Кийин кайра сына.',
    'auth/popup-blocked': 'Google терезесин ачууга браузерден уруксат бер.',
    'auth/popup-closed-by-user': 'Google терезеси жабылды.',
    'auth/unauthorized-domain': 'Бул домен Firebase жөндөөлөрүнө кошула элек.',
    'auth/network-request-failed': 'Интернет байланышын текшер.'
  })[error.code] || (error.code ? 'Кирүү ишке ашкан жок. Кийин кайра сына.' : error.message);
}

async function run(action) {
  if (busy || !auth) return;
  busy = true;
  controls.forEach(id => { $(id).disabled = true; });
  try { await action(); }
  catch (error) { status(readable(error)); }
  finally {
    busy = false;
    controls.forEach(id => { $(id).disabled = false; });
  }
}

async function finish(user, legacyPassword) {
  pendingUser = user;
  $('cancelAuth').hidden = false;
  await user.reload();
  $('verifyBox').hidden = user.emailVerified;
  if (!user.emailVerified) {
    status('Email дарегиңди ырастап, анан «Ырастоону текшер» бас.');
    return;
  }
  const response = await fetch('/api/account/firebase', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ idToken: await user.getIdToken(true), legacyPassword, requestedRole, remember: $('rememberMe').checked })
  });
  const data = await response.json();
  $('legacyBox').hidden = data.code !== 'LEGACY';
  if (!response.ok) {
    status(data.error || 'Серверге кирүү ишке ашкан жок.');
    return;
  }
  await sdk.signOut(auth).catch(() => {});
  window.ORT_PROFILE12.activate(data.profileId);
  sessionStorage.removeItem('ort14_requested_role');
  location.replace(destination);
}

modeOf(resetMode ? 'reset' : 'login');
$('register').onclick = () => modeOf(mode === 'login' ? 'register' : 'login');
$('reset').onclick = () => modeOf('reset');
$('loginForm').onsubmit = event => {
  event.preventDefault();
  run(async () => {
    const email = $('email').value.trim();
    const password = $('password').value;
    if (mode === 'reset') {
      await sdk.sendPasswordResetEmail(auth, email, actionSettings);
      status('Эгер email катталган болсо, пароль жаңыртуу шилтемеси жөнөтүлдү.');
      return;
    }
    if (mode === 'register') {
      if (password.length < 10) throw Error('Пароль кеминде 10 белгиден турсун.');
      if (password !== $('confirmPassword').value) throw Error('Паролдор дал келген жок.');
      pendingUser = (await sdk.createUserWithEmailAndPassword(auth, email, password)).user;
      $('verifyBox').hidden = $('cancelAuth').hidden = false;
      await sdk.sendEmailVerification(pendingUser, actionSettings);
    } else pendingUser = (await sdk.signInWithEmailAndPassword(auth, email, password)).user;
    $('password').value = $('confirmPassword').value = '';
    await finish(pendingUser);
  });
};
$('google').onclick = () => run(async () => {
  const { user } = await sdk.signInWithPopup(auth, new sdk.GoogleAuthProvider());
  await finish(user);
});
$('resend').onclick = () => run(async () => {
  await sdk.sendEmailVerification(pendingUser, actionSettings);
  status('Ырастоо каты жөнөтүлдү.');
});
$('verifyCheck').onclick = () => run(() => finish(pendingUser));
$('linkOld').onclick = () => run(() => {
  const password = $('legacyPassword').value;
  $('legacyPassword').value = '';
  return finish(pendingUser, password);
});
$('cancelAuth').onclick = () => run(async () => {
  await sdk.signOut(auth);
  pendingUser = null;
  $('verifyBox').hidden = $('legacyBox').hidden = $('cancelAuth').hidden = true;
  status('Башка аккаунт менен кирсең болот.');
});

try {
  const response = await fetch('/api/account/me', { cache: 'no-store' }).catch(() => null);
  const me = response?.ok ? await response.json() : null;
  if (me?.email && !resetMode) {
    window.ORT_PROFILE12.activate(me.profileId);
    location.replace(destination);
  } else {
    if (me?.email) $('email').value = me.email;
    const [{ initializeApp }, firebaseAuth] = await Promise.all([
      import('https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js'),
      import('https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js')
    ]);
    sdk = firebaseAuth;
    auth = sdk.initializeAuth(initializeApp(config), {
      persistence: sdk.inMemoryPersistence,
      popupRedirectResolver: sdk.browserPopupRedirectResolver
    });
    $('submitAuth').disabled = $('google').disabled = false;
    status('');
  }
} catch {
  status('Кирүү кызматы жүктөлгөн жок. Интернетти текшерип, баракты кайра ач.');
}
