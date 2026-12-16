const settingsForm = $('#account-settings-form');
const settingsMessage = $('#account-settings-message');
const defaultsButton = $('#settings-defaults');
let settingsUserId;
let settingsRaw;
let initialSettings;

function showSettingsMessage(message, state = 'success') {
  settingsMessage.textContent = message;
  settingsMessage.dataset.state = state;
}

function formSettings() {
  return {
    loginDestination: settingsForm.elements.namedItem('loginDestination').value,
    knowledgeSort: settingsForm.elements.namedItem('knowledgeSort').value
  };
}

function applySettings(settings) {
  settingsForm.elements.namedItem('loginDestination').value = settings.loginDestination;
  settingsForm.elements.namedItem('knowledgeSort').value = settings.knowledgeSort;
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
    const result = UserSettings.save(settingsUserId, settingsRaw, formSettings());
    if (result === 'session-changed') {
      showSettingsMessage('Tài khoản đăng nhập đã thay đổi. Hãy tải lại trang trước khi lưu.', 'error');
    } else if (result === 'conflict') {
      showSettingsMessage('Cài đặt đã thay đổi ở nơi khác. Hãy tải lại trang trước khi lưu.', 'error');
    } else {
      settingsRaw = UserSettings.read(settingsUserId).raw;
      initialSettings = JSON.stringify(formSettings());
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
    || event.key === 'mypet_session' || event.key === null)) {
    showSettingsMessage('Tài khoản hoặc cài đặt có thể đã thay đổi ở tab khác. Hãy tải lại trang trước khi lưu.', 'error');
  }
});
