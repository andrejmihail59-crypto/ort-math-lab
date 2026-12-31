(() => {
  'use strict';

  const key = 'agartuu_language_v16';
  const normalize = value => value === 'ru' ? 'ru' : 'ky';
  let language;
  try { language = normalize(localStorage.getItem(key)); }
  catch { language = 'ky'; }
  document.documentElement.lang = language;
  document.documentElement.translate = false;
  document.documentElement.classList?.add('notranslate');

  const t = (ky, ru) => language === 'ru' ? ru : ky;
  const months = ['январь', 'февраль', 'март', 'апрель', 'май', 'июнь', 'июль', 'август', 'сентябрь', 'октябрь', 'ноябрь', 'декабрь'];
  const formatter = new Intl.DateTimeFormat('en', {
    timeZone:'Asia/Bishkek', year:'numeric', month:'numeric', day:'numeric', hour:'2-digit', minute:'2-digit', hourCycle:'h23'
  });
  function date(input, { time = false, year = true } = {}) {
    const value = new Date(input);
    if (!input || !Number.isFinite(value.getTime())) return '—';
    if (language === 'ru') return new Intl.DateTimeFormat('ru-RU', {
      timeZone:'Asia/Bishkek', day:'numeric', month:'long', ...(year && { year:'numeric' }),
      ...(time && { hour:'2-digit', minute:'2-digit' })
    }).format(value);
    const parts = Object.fromEntries(formatter.formatToParts(value).map(({type,value})=>[type,value]));
    return `${parts.day}-${months[Number(parts.month)-1]}${year ? ' ' + parts.year + '-жыл' : ''}${time ? ', ' + parts.hour + ':' + parts.minute : ''}`;
  }
  function staticCopy(root = document) {
    for (const element of root.querySelectorAll('[data-ky][data-ru]')) {
      element.textContent = element.dataset[language];
    }
    for (const attribute of ['aria-label', 'placeholder', 'alt', 'title']) {
      for (const element of root.querySelectorAll(`[data-${attribute}-ky][data-${attribute}-ru]`)) {
        element.setAttribute(attribute, element.getAttribute(`data-${attribute}-${language}`));
      }
    }
  }
  function activate(value, { persist = true } = {}) {
    const next = normalize(value), changed = language !== next;
    language = next;
    document.documentElement.lang = next;
    if (persist) try { localStorage.setItem(key, next); } catch {}
    if (changed) {
      staticCopy();
      window.dispatchEvent(new CustomEvent('ag:language', { detail:next }));
    }
    return changed;
  }
  const errors = {
    'Аккаунтка кайра кир.':'Войдите в аккаунт снова.',
    'Аккаунт өзгөргөн.':'Аккаунт сменился. Откройте страницу заново.',
    'Аккаунт убактылуу бөгөттөлгөн.':'Аккаунт временно заблокирован.',
    'Администратор укугу керек.':'Требуются права администратора.',
    'Мугалим укугу керек.':'Требуются права учителя.',
    'Сервер катасы':'Ошибка сервера',
    'Сервер жеткиликсиз.':'Сервер недоступен.',
    'Көп аракет. 15 мүнөттөн кийин кайра сына.':'Слишком много попыток. Повторите через 15 минут.',
    'Email жараксыз.':'Укажите корректный email.',
    'Токендин мөөнөтү өттү.':'Срок действия токена истёк.',
    'Тарифтин чегине жеттиңиз.':'Лимит тарифа исчерпан.',
    'Тил жараксыз.':'Неподдерживаемый язык.',
    'Кайрылуунун түрү жараксыз.':'Неизвестный тип обращения.',
    'Сунушту же катаны түшүндүрүп жаз.':'Опишите ошибку или предложение.',
    'Кайрылуулардын чегине жетти.':'Достигнут лимит обращений.',
    'Билдирүү табылган жок.':'Обращение не найдено.',
    'Firebase токени жараксыз, email ырасталган эмес же кызмат жеткиликсиз. Кайра кир.':'Не удалось подтвердить сеанс. Проверьте email и войдите снова.',
    'Мурдагы аккаунт бар. Аны бириктирүү үчүн эски паролду жаз.':'Чтобы объединить прежний аккаунт, введите его пароль.',
    'Мурдагы пароль туура эмес.':'Неверный пароль прежнего аккаунта.',
    'Серверге сактоо ишке ашкан жок. Жергиликтүү көчүрмөнү сакта.':'Сохранение на сервере недоступно. Сохраните локальную копию.'
  };
  function error(value, fallback = t('Аракет аткарылган жок. Кайра аракет кылыңыз.','Не удалось выполнить действие. Попробуйте снова.')) {
    if (!value) return fallback;
    return t(value, errors[value] || window.AGARTUU_UI_RU?.[value] || fallback);
  }
  function copy(ky) { return t(ky, window.AGARTUU_UI_RU?.[ky] || ky); }

  window.AGARTUU_I18N = { t, copy, error, date, activate, staticCopy, get language() { return language; } };
  document.addEventListener('DOMContentLoaded', () => staticCopy(), { once:true });
})();
