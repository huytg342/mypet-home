const settingsForm = $('#account-settings-form');
const settingsMessage = $('#account-settings-message');
const defaultsButton = $('#settings-defaults');
const settingsSearch = $('#settings-search');
const settingsSearchStatus = $('#settings-search-status');
const settingsGroups = $$('[data-settings-group]', settingsForm).map((group) => ({
  element: group,
  fields: $$('.account-settings__field', group).map((field) => ({
    element: field,
    searchText: KnowledgeFilters.normalizeTagSearch(`${group.querySelector('h3').textContent} ${field.textContent}`)
  }))
}));
let settingsUserId;
let settingsRaw;
let initialSettings;

function showSettingsMessage(message, state = 'success') {
  settingsMessage.textContent = message;
  settingsMessage.dataset.state = state;
}

function filterSettings() {
  const query = KnowledgeFilters.normalizeTagSearch(settingsSearch.value);
  const words = query ? query.split(' ') : [];
  let count = 0;
  settingsGroups.forEach(({ element, fields }) => {
    let visible = 0;
    fields.forEach((field) => {
      const matches = words.every((word) => field.searchText.includes(word));
      field.element.hidden = !matches;
      if (matches) visible++;
    });
    element.hidden = visible === 0;
    count += visible;
  });
  settingsSearchStatus.textContent = !query ? '' : count
    ? `Tìm thấy ${count} cài đặt.`
    : 'Không tìm thấy cài đặt. Các thay đổi chưa lưu vẫn được giữ.';
}

settingsSearch.addEventListener('input', filterSettings);

function formSettings() {
  return {
    loginDestination: settingsForm.elements.namedItem('loginDestination').value,
    knowledgeSort: settingsForm.elements.namedItem('knowledgeSort').value,
    preferredPet: settingsForm.elements.namedItem('preferredPet').value,
    rememberKnowledgeFilters: settingsForm.elements.namedItem('rememberKnowledgeFilters').checked,
    motion: settingsForm.elements.namedItem('motion').value,
    ...Object.fromEntries(UserSettings.homeSectionKeys.map((name) => [name, settingsForm.elements.namedItem(name).checked]))
  };
}

function applySettings(settings) {
  settingsForm.elements.namedItem('loginDestination').value = settings.loginDestination;
  settingsForm.elements.namedItem('knowledgeSort').value = settings.knowledgeSort;
  settingsForm.elements.namedItem('preferredPet').value = settings.preferredPet;
  settingsForm.elements.namedItem('rememberKnowledgeFilters').checked = settings.rememberKnowledgeFilters;
  settingsForm.elements.namedItem('motion').value = settings.motion;
  UserSettings.homeSectionKeys.forEach((name) => { settingsForm.elements.namedItem(name).checked = settings[name]; });
}

try {
  settingsUserId = UserSettings.sessionId();
  if (!settingsUserId) {
    localStorage.setItem('mypet_return_url', `account-settings.html${location.search}${location.hash}`);
    $('#main').hidden = true;
    location.replace('login.html');
  } else {
    const saved = UserSettings.read(settingsUserId);
    settingsRaw = saved.raw;
    const pets = UserSettings.readPets(settingsUserId);
    const petSelect = settingsForm.elements.namedItem('preferredPet');
    pets.forEach((pet) => petSelect.add(new Option(pet.name, pet.id)));
    if (saved.settings.preferredPet && !pets.some((pet) => pet.id === saved.settings.preferredPet)) {
      petSelect.add(new Option('Thú cưng đã chọn không còn trong danh sách — hãy chọn lại', saved.settings.preferredPet));
    }
    applySettings(saved.settings);
    initialSettings = JSON.stringify(formSettings());
  }
} catch (error) {
  console.error('[MyPet] Không thể tải cài đặt tài khoản.', error);
  [...settingsForm.elements].forEach((element) => { element.disabled = true; });
  showSettingsMessage('Không thể tải cài đặt. Hãy kiểm tra dữ liệu và quyền lưu trữ của trình duyệt.', 'error');
}

defaultsButton.addEventListener('click', () => {
  applySettings(UserSettings.defaults);
  showSettingsMessage('Đã chọn mặc định. Nhấn Lưu cài đặt để áp dụng.');
});

settingsForm.addEventListener('submit', (event) => {
  event.preventDefault();
  try {
    const preferredPet = formSettings().preferredPet;
    if (preferredPet && !UserSettings.readPets(settingsUserId).some((pet) => pet.id === preferredPet)) {
      if (settingsForm.elements.namedItem('preferredPet').closest('[hidden]')) {
        settingsSearch.value = '';
        filterSettings();
      }
      showSettingsMessage('Thú cưng ưu tiên không còn trong danh sách. Hãy chọn lại.', 'error');
      settingsForm.elements.namedItem('preferredPet').focus();
      return;
    }
    const result = UserSettings.save(settingsUserId, settingsRaw, formSettings());
    if (result === 'session-changed') {
      showSettingsMessage('Tài khoản đăng nhập đã thay đổi. Hãy tải lại trang trước khi lưu.', 'error');
    } else if (result === 'conflict') {
      showSettingsMessage('Cài đặt đã thay đổi ở nơi khác. Hãy tải lại trang trước khi lưu.', 'error');
    } else {
      settingsRaw = UserSettings.read(settingsUserId).raw;
      initialSettings = JSON.stringify(formSettings());
      UserSettings.applyMotion();
      showSettingsMessage('Đã lưu cài đặt trên thiết bị này.');
    }
  } catch (error) {
    console.error('[MyPet] Không thể lưu cài đặt tài khoản.', error);
    showSettingsMessage('Không thể lưu cài đặt. Hãy kiểm tra dữ liệu và quyền lưu trữ của trình duyệt.', 'error');
  }
});

window.addEventListener('beforeunload', (event) => {
  if (initialSettings && JSON.stringify(formSettings()) !== initialSettings) {
    event.preventDefault();
    event.returnValue = '';
  }
});
window.addEventListener('storage', (event) => {
  if (settingsUserId && (event.key === UserSettings.key(settingsUserId)
    || event.key === `mypet_pets_${settingsUserId}` || event.key === 'mypet_session' || event.key === null)) {
    showSettingsMessage('Tài khoản hoặc cài đặt có thể đã thay đổi ở tab khác. Hãy tải lại trang trước khi lưu.', 'error');
  }
});
