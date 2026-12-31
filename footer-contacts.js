(() => {
  'use strict';

  const channels = ['instagram', 'whatsapp', 'telegram', 'email'];
  const profiles = {
    instagram: { hosts:['instagram.com','www.instagram.com'], host:'www.instagram.com', pattern:/^[a-z\d_](?:[a-z\d_.]{0,28}[a-z\d_])?$/i },
    telegram: { hosts:['t.me','www.t.me','telegram.me'], host:'t.me', pattern:/^[a-z][a-z\d_]{4,31}$/i }
  };

  function normalize(channel, input) {
    if (typeof input !== 'string' || input.length > 254 || /[\x00-\x1f\x7f]/.test(input)) return null;
    const value = input.trim();
    if (!value) return '';
    if (channel === 'email') {
      const email = value.replace(/^mailto:/i, '');
      return /^[a-z\d.!#$%&'*+/=^_`{|}~-]+@[a-z\d-]+(?:\.[a-z\d-]+)+$/i.test(email) ? email : null;
    }
    let name = value;
    if (value.includes('://')) {
      const match = /^https:\/\/([a-z.]+)\/([^/?#]+)\/?$/i.exec(value);
      if (!match || !(profiles[channel]?.hosts || ['wa.me']).includes(match[1].toLowerCase())) return null;
      name = match[2];
    }
    if (channel === 'whatsapp') {
      const number = name.replace(/[ ().-]/g, '').replace(/^\+/, '');
      return /^[1-9]\d{6,14}$/.test(number) ? number : null;
    }
    const profile = profiles[channel];
    name = name.replace(/^@/, '');
    const reserved = channel === 'instagram' ? /^(?:p|reel|reels|stories|accounts|explore|direct)$/i : /^(?:share|login|proxy|socks|addstickers|joinchat)$/i;
    return profile && profile.pattern.test(name) && !reserved.test(name) ? name : null;
  }

  function href(channel, value) {
    const normalized = normalize(channel, value);
    if (!normalized) return '';
    if (channel === 'email') {
      const [user, domain] = normalized.split('@');
      return 'mailto:' + encodeURIComponent(user) + '@' + domain;
    }
    return 'https://' + (channel === 'whatsapp' ? 'wa.me' : profiles[channel].host) + '/' + normalized;
  }

  const api = { channels, normalize, href };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else window.AGARTUU_CONTACTS = api;
})();
