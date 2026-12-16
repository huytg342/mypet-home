const ACCOUNT_SESSION_KEY = 'mypet_session';
const ACCOUNT_USERS_KEY = 'mypet_users';
const ACCOUNT_PETS_KEY_PREFIX = 'mypet_pets_';
const profileForm = $('#account-profile-form');
const profileMessage = $('#account-profile-message');

function setProfileMessage(message, state = 'success') {
  profileMessage.textContent = message;
  profileMessage.dataset.state = state;
}

function readSession() {
  try {
    return JSON.parse(localStorage.getItem(ACCOUNT_SESSION_KEY) || 'null');
  } catch (error) {
    console.error('[MyPet] Không thể đọc phiên đăng nhập.', error);
    return null;
  }
}

function readUsers() {
  try {
    const users = JSON.parse(localStorage.getItem(ACCOUNT_USERS_KEY) || '[]');
    if (!Array.isArray(users)) throw new TypeError('Danh sách tài khoản không hợp lệ.');
    return users;
  } catch (error) {
    console.error('[MyPet] Không thể đọc danh sách tài khoản.', error);
    throw error;
  }
}

let user = readSession();
if (!user || !user.id) {
  $('#main').hidden = true;
  try {
    localStorage.setItem('mypet_return_url', `account-profile.html${location.search}${location.hash}`);
  } catch (error) {
    console.warn('[MyPet] Không thể lưu trang quay lại sau khi đăng nhập.', error);
  }
  location.replace('login.html');
} else {
  try {
    const storedUser = readUsers().find((item) => item.id === user.id);
    if (storedUser) user = { ...user, ...storedUser };
  } catch (error) {
    setProfileMessage('Không thể tải dữ liệu tài khoản đã lưu.', 'error');
  }

  function toDateInput(value) {
    if (/^\d{4}-\d{2}-\d{2}$/.test(value || '')) return value;
    const match = String(value || '').match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
    return match ? `${match[3]}-${match[2]}-${match[1]}` : '';
  }

  function getPetCount() {
    try {
      const saved = localStorage.getItem(`${ACCOUNT_PETS_KEY_PREFIX}${user.id}`);
      if (saved === null) return Number(user.petCount) || 0;
      const pets = JSON.parse(saved);
      if (Array.isArray(pets)) return pets.length;
      throw new TypeError('Danh sách thú cưng không hợp lệ.');
    } catch (error) {
      console.error('[MyPet] Không thể đọc danh sách thú cưng.', error);
      setProfileMessage('Không thể đọc danh sách thú cưng đã lưu.', 'error');
      return Number(user.petCount) || 0;
    }
  }

  function renderProfile() {
    const name = user.name || 'Chưa cập nhật';
    const initials = name.trim().split(/\s+/).slice(-2).map((part) => Array.from(part)[0] || '').join('').toLocaleUpperCase('vi');
    $('#account-avatar').textContent = initials;
    $('#account-summary-title').textContent = name;
    const headerAccountName = $('.header-link--account .account-text__action');
    if (headerAccountName) {
      headerAccountName.textContent = name;
      $('.header-link--account').title = `Hồ sơ của ${name}`;
    }
    $('#account-email-summary').textContent = user.email || 'Chưa cập nhật email';
    $('#account-phone-summary').textContent = user.phone || 'Chưa cập nhật';
    $('#account-joined').textContent = user.joined || 'Chưa cập nhật';
    $('#account-pet-count').textContent = String(getPetCount());
    $('#account-id-card').textContent = user.idCard ? `•••• •••• ${String(user.idCard).slice(-4)}` : 'Chưa cập nhật';

    profileForm.elements.namedItem('name').value = user.name || '';
    profileForm.elements.namedItem('email').value = user.email || '';
    profileForm.elements.namedItem('phone').value = user.phone || '';
    profileForm.elements.namedItem('dob').value = toDateInput(user.dob);
    profileForm.elements.namedItem('address').value = user.address || '';
  }

  profileForm.addEventListener('reset', () => {
    window.setTimeout(() => {
      renderProfile();
      profileMessage.textContent = '';
    });
  });

  profileForm.addEventListener('submit', (event) => {
    event.preventDefault();
    if (!profileForm.reportValidity()) return;

    const changes = {
      name: profileForm.elements.namedItem('name').value.trim(),
      email: profileForm.elements.namedItem('email').value.trim(),
      dob: profileForm.elements.namedItem('dob').value,
      address: profileForm.elements.namedItem('address').value.trim()
    };
    if (!changes.name) {
      setProfileMessage('Vui lòng nhập họ và tên.', 'error');
      profileForm.elements.namedItem('name').focus();
      return;
    }

    try {
      const users = readUsers();
      const savedIndex = users.findIndex((item) => item.id === user.id);
      if (savedIndex < 0) users.push({ ...user, ...changes });
      else users[savedIndex] = { ...users[savedIndex], ...changes };
      localStorage.setItem(ACCOUNT_USERS_KEY, JSON.stringify(users));

      const updatedSession = { ...user, ...changes };
      delete updatedSession.demoPassword;
      localStorage.setItem(ACCOUNT_SESSION_KEY, JSON.stringify(updatedSession));
      user = { ...user, ...changes };
      renderProfile();
      setProfileMessage('Đã lưu thông tin hồ sơ trên thiết bị này.');
    } catch (error) {
      console.error('[MyPet] Không thể lưu hồ sơ chủ nuôi.', error);
      setProfileMessage('Không thể lưu hồ sơ. Hãy kiểm tra dung lượng và quyền lưu trữ của trình duyệt.', 'error');
    }
  });

  renderProfile();
}
