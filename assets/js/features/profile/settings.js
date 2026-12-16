const UserSettings = (() => {
  const homeSectionKeys = Object.freeze(['homeProfilePromo', 'homeCommunity', 'homeKnowledge']);
  const defaults = Object.freeze({ version: 1, loginDestination: 'profile', knowledgeSort: 'newest', preferredPet: '', rememberKnowledgeFilters: false, motion: 'system',
    settingsTheme: 'light', settingsTextSize: 'normal', settingsDensity: 'comfortable',
    homeProfilePromo: true, homeCommunity: true, homeKnowledge: true, homeSectionOrder: homeSectionKeys });
  const validHomeOrder = (order) => Array.isArray(order) && order.length === homeSectionKeys.length
    && new Set(order).size === homeSectionKeys.length && order.every((name) => homeSectionKeys.includes(name));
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
      || !['newest', 'oldest'].includes(settings.knowledgeSort)
      || (settings.preferredPet !== undefined && typeof settings.preferredPet !== 'string')
      || (settings.rememberKnowledgeFilters !== undefined && typeof settings.rememberKnowledgeFilters !== 'boolean')
      || homeSectionKeys.some((name) => settings[name] !== undefined && typeof settings[name] !== 'boolean')
      || (settings.homeSectionOrder !== undefined && !validHomeOrder(settings.homeSectionOrder))
      || (settings.settingsTheme !== undefined && !['light', 'dark'].includes(settings.settingsTheme))
      || (settings.settingsTextSize !== undefined && !['normal', 'large'].includes(settings.settingsTextSize))
      || (settings.settingsDensity !== undefined && !['comfortable', 'compact'].includes(settings.settingsDensity))
      || (settings.motion !== undefined && !['system', 'reduce'].includes(settings.motion))) {
      throw new TypeError('Cài đặt tài khoản không hợp lệ.');
    }
    return { raw, settings: { ...defaults, ...settings } };
  }

  function readPets(userId) {
    const pets = ProfileStorage.readPets({ id: userId }).pets;
    if (pets.some((pet) => !pet || typeof pet !== 'object' || Array.isArray(pet)
      || typeof pet.id !== 'string' || !pet.id || pet.id === 'new'
      || typeof pet.name !== 'string' || !pet.name.trim())
      || new Set(pets.map((pet) => pet.id)).size !== pets.length) {
      throw new TypeError('Danh sách thú cưng không hợp lệ.');
    }
    return pets;
  }

  function save(userId, originalRaw, settings) {
    if (sessionId() !== userId) return 'session-changed';
    const current = read(userId);
    if (current.raw !== originalRaw) return 'conflict';
    if (!Object.hasOwn(destinations, settings.loginDestination)
      || !['newest', 'oldest'].includes(settings.knowledgeSort)
      || typeof settings.preferredPet !== 'string' || typeof settings.rememberKnowledgeFilters !== 'boolean'
      || homeSectionKeys.some((name) => typeof settings[name] !== 'boolean')
      || !validHomeOrder(settings.homeSectionOrder)
      || !['light', 'dark'].includes(settings.settingsTheme)
      || !['normal', 'large'].includes(settings.settingsTextSize)
      || !['comfortable', 'compact'].includes(settings.settingsDensity)
      || !['system', 'reduce'].includes(settings.motion)) {
      throw new TypeError('Cài đặt tài khoản không hợp lệ.');
    }
    localStorage.setItem(key(userId), JSON.stringify({ ...current.settings, ...settings, version: 1 }));
    return 'saved';
  }

  const systemMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let reducedMotion = systemMotion.matches;

  function applySettingsDisplay() {
    if (!location.pathname.endsWith('/account-settings.html')) return;
    try {
      const userId = sessionId();
      const settings = userId ? read(userId).settings : defaults;
      document.documentElement.dataset.settingsTheme = settings.settingsTheme;
      document.documentElement.dataset.settingsTextSize = settings.settingsTextSize;
      document.documentElement.dataset.settingsDensity = settings.settingsDensity;
    } catch (error) {
      console.error('[MyPet] Không thể tải giao diện cài đặt.', error);
    }
  }

  function applyMotion() {
    let accountReduce = false;
    try {
      const userId = sessionId();
      accountReduce = !!userId && read(userId).settings.motion === 'reduce';
    } catch (error) {
      console.error('[MyPet] Không thể tải cài đặt chuyển động.', error);
    }
    document.documentElement.toggleAttribute('data-reduce-motion', accountReduce);
    const next = accountReduce || systemMotion.matches;
    if (reducedMotion !== next) {
      reducedMotion = next;
      window.dispatchEvent(new Event('mypet-motion-change'));
    }
  }

  window.addEventListener('storage', (event) => {
    if (event.key === null || event.key === 'mypet_session' || event.key.startsWith('mypet_settings_')) {
      applyMotion();
      applySettingsDisplay();
    }
  });
  systemMotion.addEventListener('change', applyMotion);
  applyMotion();
  applySettingsDisplay();

  return { defaults, destinations, homeSectionKeys, key, sessionId, read, readPets, save, applyMotion, applySettingsDisplay,
    prefersReducedMotion: () => reducedMotion,
    scrollBehavior: () => reducedMotion ? 'instant' : 'smooth' };
})();
