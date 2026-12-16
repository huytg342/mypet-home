const UserSettings = (() => {
  const defaults = Object.freeze({ version: 1, loginDestination: 'profile', knowledgeSort: 'newest' });
  const destinations = Object.freeze({
    profile: 'account-profile.html',
    pets: 'account-profile.html#pets',
    knowledge: 'knowledge.html',
    home: 'index.html'
  });
  const key = (userId) => `mypet_settings_${userId}`;

  function sessionId() {
    const raw = localStorage.getItem('mypet_session');
    if (raw === null) return null;
    const session = JSON.parse(raw);
    if (!session || typeof session !== 'object' || Array.isArray(session)
      || typeof session.id !== 'string' || !session.id) {
      throw new TypeError('Phiên đăng nhập không hợp lệ.');
    }
    return session.id;
  }

  function read(userId) {
    const raw = localStorage.getItem(key(userId));
    if (raw === null) return { raw, settings: { ...defaults } };
    const settings = JSON.parse(raw);
    if (!settings || typeof settings !== 'object' || Array.isArray(settings) || settings.version !== 1
      || !Object.hasOwn(destinations, settings.loginDestination)
      || !['newest', 'oldest'].includes(settings.knowledgeSort)) {
      throw new TypeError('Cài đặt tài khoản không hợp lệ.');
    }
    return { raw, settings };
  }

  function save(userId, originalRaw, settings) {
    if (sessionId() !== userId) return 'session-changed';
    const current = read(userId);
    if (current.raw !== originalRaw) return 'conflict';
    if (!Object.hasOwn(destinations, settings.loginDestination)
      || !['newest', 'oldest'].includes(settings.knowledgeSort)) {
      throw new TypeError('Cài đặt tài khoản không hợp lệ.');
    }
    localStorage.setItem(key(userId), JSON.stringify({ ...current.settings, ...settings, version: 1 }));
    return 'saved';
  }

  return { defaults, destinations, key, sessionId, read, save };
})();
