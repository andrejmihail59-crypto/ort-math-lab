const $ = id => document.getElementById(id);
const status = (message,state='') => {
  $('authStatus').textContent=message;
  $('authStatus').dataset.state=state;
};
const parameters = new URLSearchParams(location.search);
const roleChoice = parameters.get('role') || sessionStorage.getItem('ort14_requested_role');
const requestedRole = roleChoice === 'teacher' ? 'teacher' : 'student';
const { t, activate, error:localError } = window.AGARTUU_I18N;
function translateAuth(){
document.title = 'AGARTUU 25.0 · ' + t('Кирүү', 'Вход');
for (const [id, ky, ru] of [
  ['authBack', '← Кирүү жолун тандоо', '← Выбрать способ входа'],
  ['authArtTitle', 'Билимден башталган келечек', 'Будущее начинается со знаний'],
  ['authArtText', 'Сынамык ОРТ, сабактар жана окуу планы бир аккаунтта.', 'Баллы за пробный ОРТ, группы и план подготовки в одном аккаунте.'],
  ['passwordLabel', 'Пароль', 'Пароль'], ['confirmLabel', 'Паролду кайтала', 'Повторите пароль'],
  ['rememberLabel', 'Мени эстеп кал', 'Запомнить меня'], ['googleLabel21', 'Google аркылуу кирүү', 'Войти через Google'],
  ['verifyCheck', 'Ырастоону текшер', 'Проверить подтверждение'], ['resend', 'Ырастоо катын кайра жөнөтүү', 'Отправить письмо повторно'],
  ['linkOld', 'Мурдагы маалыматтарды бириктирүү', 'Объединить прежние данные'],
  ['cancelAuth', 'Башка аккаунт тандоо', 'Выбрать другой аккаунт']
]) $(id).textContent = t(ky, ru);
 $('authLanguage21').value=window.AGARTUU_I18N.language;
}
translateAuth();
status(t('Кирүү кызматы жүктөлүүдө…', 'Загружается служба входа…'));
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
  const next = new URL(parameters.get('next') || '/', location.origin);
  if (next.origin === location.origin && ['/challenge23.html', '/journey23.html', '/classroom13.html', '/online-test.html', '/cup.html', '/scan.html', '/smart-study.html', '/assessment17.html', '/account.html', '/teacher14.html', '/formula.html', '/question-bank17.html', '/test-builder.html', '/multiplayer.html', '/admin16.html', '/support181.html', '/plans.html', '/school22.html', '/olympiad22.html'].includes(next.pathname)) destination = next.pathname + next.search + next.hash;
} catch {}
const resetMode = parameters.get('mode') === 'reset';
const permittedDestination = account => {
  const selected = new URL(destination, location.origin).pathname;
  if (selected === '/admin16.html' && account.role !== 'admin') return 'index.html';
  if (['/teacher14.html', '/formula.html', '/question-bank17.html', '/test-builder.html', '/multiplayer.html', '/scan.html'].includes(selected) &&
      !['admin', 'teacher'].includes(account.role)) return 'index.html';
  return destination;
};
function selectCabinet(account) {
  activate(account.language);
  sessionStorage.removeItem('agartuu16_guest_practice');
  if (roleChoice === 'teacher' && account.role === 'student') sessionStorage.setItem('agartuu16_teacher_intent', 'yes');
  else sessionStorage.removeItem('agartuu16_teacher_intent');
  sessionStorage.removeItem('ort14_requested_role');
  location.replace(permittedDestination(account));
}
const controls = ['submitAuth', 'google', 'register', 'reset', 'verifyCheck', 'resend', 'linkOld', 'cancelAuth'];

function modeOf(next) {
  mode = next;
  $('authLayout21').dataset.mode=next;
  $('roleTitle').textContent = next === 'register'
    ? (requestedRole === 'teacher' ? t('Мугалим катары катталуу', 'Регистрация учителя') : t('Окуучу катары катталуу', 'Регистрация ученика'))
    : next === 'reset' ? t('Паролду жаңыртуу', 'Восстановить пароль')
      : roleChoice === 'teacher' ? t('Мугалимдин аккаунтуна кирүү', 'Войти как учитель')
      : roleChoice === 'student' ? t('Окуучунун аккаунтуна кирүү', 'Войти как ученик') : t('Аккаунтка кирүү', 'Вход в аккаунт');
  $('submitAuth').textContent = next === 'register' ? t('Катталуу', 'Зарегистрироваться') : next === 'reset' ? t('Шилтеме жөнөтүү', 'Отправить ссылку') : t('Кирүү', 'Войти');
  $('register').textContent = next === 'login' ? t('Жаңы аккаунт каттоо', 'Создать аккаунт') : t('Кирүүгө кайтуу', 'Вернуться ко входу');
  $('reset').textContent = t('Паролду унуттум', 'Забыли пароль?');
  $('reset').hidden = next !== 'login';
  $('passwordFields').hidden = next === 'reset';
  $('password').required = next !== 'reset';
  $('password').autocomplete = next === 'register' ? 'new-password' : 'current-password';
  $('confirmFields').hidden = next !== 'register';
  $('confirmPassword').required = next === 'register';
  $('password').setCustomValidity('');
}

$('togglePassword').setAttribute('aria-label', t('Паролду көрсөтүү', 'Показать пароль'));
const eye = '<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M2 12s4-6 10-6 10 6 10 6-4 6-10 6S2 12 2 12Z"/><circle cx="12" cy="12" r="2.5"/>';
$('togglePassword').innerHTML = eye + '</svg>';
$('togglePassword').addEventListener('click', () => {
  const show = $('password').type === 'password';
  $('password').type = show ? 'text' : 'password';
  $('togglePassword').setAttribute('aria-pressed', String(show));
  $('togglePassword').setAttribute('aria-label', show ? t('Паролду жашыруу', 'Скрыть пароль') : t('Паролду көрсөтүү', 'Показать пароль'));
  $('togglePassword').innerHTML = eye + (show ? '<path d="m4 4 16 16"/>' : '') + '</svg>';
});
$('password').addEventListener('input', () => {
  const value = $('password').value;
  const strength = value.length < 10 ? (value ? 1 : 0) : Math.min(4, 2 + Number(value.length >= 14) + Number(/\d/.test(value) && /[^\p{L}\d]/u.test(value)));
  $('strength').value = strength;
  $('strengthText').textContent = (t(false,true) ? ['', 'слабый', 'достаточный', 'хороший', 'надёжный'] : ['', 'алсыз', 'жетиштүү', 'жакшы', 'күчтүү'])[strength];
});

function readable(error) {
  const messages = {
    'auth/invalid-credential': ['Email же пароль туура эмес.','Неверный email или пароль.'],
    'auth/email-already-in-use': ['Бул email катталган. Аккаунтка кирип көр.','Этот email уже зарегистрирован. Войдите в аккаунт.'],
    'auth/weak-password': ['Паролду узунураак кыл.','Придумайте более длинный пароль.'],
    'auth/invalid-email': ['Email дарегин туура жаз.','Введите корректный email.'],
    'auth/too-many-requests': ['Аракеттер көп болду. Кийин кайра сына.','Слишком много попыток. Повторите позже.'],
    'auth/popup-blocked': ['Google терезесин ачууга браузерден уруксат бер.','Разрешите браузеру открыть окно Google.'],
    'auth/popup-closed-by-user': ['Google терезеси жабылды.','Окно Google было закрыто.'],
    'auth/unauthorized-domain': ['Бул домен Firebase жөндөөлөрүнө кошула элек.','Этот домен ещё не добавлен в настройки Firebase.'],
    'auth/network-request-failed': ['Интернет байланышын текшер.','Проверьте подключение к интернету.']
  };
  if (error.name === 'FormValidationError') return error.message;
  return t(...(messages[error.code] || ['Кирүү ишке ашкан жок. Кийин кайра сына.','Не удалось войти. Попробуйте позже.']));
}

function invalidForm(message) {
  const error = new Error(message);
  error.name = 'FormValidationError';
  return error;
}

async function run(action) {
  if (busy || !auth) return;
  busy = true;
  $('loginForm').setAttribute('aria-busy','true');
  $('authLanguage21').disabled=true;
  status(t('Иштелип жатат…','Выполняется…'));
  controls.forEach(id => { $(id).disabled = true; });
  try { await action(); }
  catch (error) { status(readable(error),'error'); }
  finally {
    busy = false;
    $('loginForm').setAttribute('aria-busy','false');
    $('authLanguage21').disabled=false;
    if ($('authStatus').textContent===t('Иштелип жатат…','Выполняется…')) status('');
    controls.forEach(id => { $(id).disabled = false; });
  }
}

async function finish(user, legacyPassword) {
  pendingUser = user;
  $('cancelAuth').hidden = false;
  await user.reload();
  $('verifyBox').hidden = user.emailVerified;
  if (!user.emailVerified) {
    status(t('Email дарегиңди ырастап, анан «Ырастоону текшер» бас.', 'Подтвердите email и нажмите «Проверить подтверждение».'));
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
    status(localError(data.error, t('Серверге кирүү ишке ашкан жок.','Не удалось войти на сервер.')));
    return;
  }
  await sdk.signOut(auth).catch(() => {});
  window.ORT_PROFILE12.activate(data.profileId);
  selectCabinet(data);
}

modeOf(resetMode ? 'reset' : 'login');
$('authLanguage21').onchange=()=>activate($('authLanguage21').value);
window.addEventListener('ag:language',()=>{translateAuth();modeOf(mode);});
$('register').onclick = () => modeOf(mode === 'login' ? 'register' : 'login');
$('reset').onclick = () => modeOf('reset');
$('loginForm').onsubmit = event => {
  event.preventDefault();
  run(async () => {
    const email = $('email').value.trim();
    const password = $('password').value;
    if (mode === 'reset') {
      await sdk.sendPasswordResetEmail(auth, email, actionSettings);
      status(t('Эгер email катталган болсо, пароль жаңыртуу шилтемеси жөнөтүлдү.', 'Если адрес зарегистрирован, отправлена ссылка для сброса пароля.'),'success');
      return;
    }
    if (mode === 'register') {
      if (password.length < 10) throw invalidForm(t('Пароль кеминде 10 белгиден турсун.', 'Пароль должен содержать не менее 10 символов.'));
      if (password !== $('confirmPassword').value) throw invalidForm(t('Паролдор дал келген жок.', 'Пароли не совпадают.'));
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
  status(t('Ырастоо каты жөнөтүлдү.', 'Письмо для подтверждения отправлено.'),'success');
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
  status(t('Башка аккаунт менен кирсең болот.', 'Можно войти в другой аккаунт.'));
});

try {
  const response = await fetch('/api/account/me', { cache: 'no-store' }).catch(() => null);
  const me = response?.ok ? await response.json() : null;
  if (me?.email && !resetMode) {
    window.ORT_PROFILE12.activate(me.profileId);
    selectCabinet(me);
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
  status(t('Кирүү кызматы жүктөлгөн жок. Интернетти текшерип, баракты кайра ач.', 'Служба входа не загрузилась. Проверьте соединение и обновите страницу.'));
}
