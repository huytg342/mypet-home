const ACCOUNT_PETS_KEY_PREFIX = 'mypet_pets_';
const profileForm = $('#account-profile-form');
const profileMessage = $('#account-profile-message');

function setProfileMessage(message, state = 'success') {
  profileMessage.textContent = message;
  profileMessage.dataset.state = state;
}

function disableProfileForm() {
  [...profileForm.elements].forEach((element) => { element.disabled = true; });
}

let profileSession;
try {
  profileSession = AccountStorage.readSession();
} catch (error) {
  console.error('[MyPet] Không thể đọc phiên đăng nhập.', error);
  disableProfileForm();
  setProfileMessage('Không thể đọc phiên đăng nhập. Hãy kiểm tra dữ liệu trình duyệt.', 'error');
}

if (profileSession === null) {
  $('#main').hidden = true;
  try {
    localStorage.setItem('mypet_return_url', `account-profile.html${location.search}${location.hash}`);
  } catch (error) {
    console.warn('[MyPet] Không thể lưu trang quay lại sau khi đăng nhập.', error);
  }
  location.replace('login.html');
} else if (profileSession) {
  let originalAccount;
  let user = profileSession;
  try {
    originalAccount = AccountStorage.readUsers().find((item) => item.id === user.id) || null;
    if (originalAccount) user = { ...user, ...originalAccount };
  } catch (error) {
    console.error('[MyPet] Không thể đọc danh sách tài khoản.', error);
    disableProfileForm();
    setProfileMessage('Không thể tải dữ liệu tài khoản đã lưu. Không thể chỉnh sửa hồ sơ.', 'error');
  }

  function toDateInput(value) {
    if (/^\d{4}-\d{2}-\d{2}$/.test(value || '')) return value;
    const match = String(value || '').match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
    return match ? `${match[3]}-${match[2]}-${match[1]}` : '';
  }

  function getPetCount() {
    try {
      const saved = localStorage.getItem(`${ACCOUNT_PETS_KEY_PREFIX}${user.id}`);
      if (saved === null) return 'Chưa có dữ liệu';
      const pets = JSON.parse(saved);
      if (Array.isArray(pets)) return String(pets.length);
      throw new TypeError('Danh sách thú cưng không hợp lệ.');
    } catch (error) {
      console.error('[MyPet] Không thể đọc danh sách thú cưng.', error);
      setProfileMessage('Không thể đọc danh sách thú cưng đã lưu.', 'error');
      return 'Không khả dụng';
    }
  }

  function formValues() {
    return ['name', 'email', 'dob', 'address'].map((name) => profileForm.elements.namedItem(name).value);
  }

  let initialValues;
  function renderProfile() {
    const name = user.name || 'Chưa cập nhật';
    const initials = name.trim().split(/\s+/).slice(-2).map((part) => Array.from(part)[0] || '').join('').toLocaleUpperCase('vi');
    $('#account-avatar').textContent = initials;
    $('#account-summary-title').textContent = name;
    const headerLink = $('.header-link--account');
    if (headerLink) {
      headerLink.querySelector('.account-text__action').textContent = name;
      headerLink.title = `Hồ sơ của ${name}`;
      headerLink.setAttribute('aria-label', `Hồ sơ của ${name}`);
    }
    $('#account-email-summary').textContent = user.email || 'Chưa cập nhật email';
    $('#account-phone-summary').textContent = user.phone || 'Chưa cập nhật';
    $('#account-joined').textContent = user.joined || 'Chưa cập nhật';
    $('#account-pet-count').textContent = getPetCount();
    $('#account-id-card').textContent = user.idCard ? `•••• •••• ${String(user.idCard).slice(-4)}` : 'Chưa cập nhật';

    profileForm.elements.namedItem('name').value = user.name || '';
    profileForm.elements.namedItem('email').value = user.email || '';
    profileForm.elements.namedItem('phone').value = user.phone || '';
    profileForm.elements.namedItem('dob').value = toDateInput(user.dob);
    profileForm.elements.namedItem('address').value = user.address || '';
    initialValues = JSON.stringify(formValues());
  }

  const dobInput = profileForm.elements.namedItem('dob');
  const today = new Date();
  dobInput.max = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;

  profileForm.addEventListener('input', (event) => {
    event.target.setCustomValidity('');
  });
  profileForm.addEventListener('reset', () => {
    window.setTimeout(() => {
      [...profileForm.elements].forEach((element) => element.setCustomValidity(''));
      renderProfile();
      profileMessage.textContent = '';
    });
  });
  window.addEventListener('beforeunload', (event) => {
    if (JSON.stringify(formValues()) !== initialValues) {
      event.preventDefault();
      event.returnValue = '';
    }
  });
  window.addEventListener('storage', (event) => {
    if (event.key === AccountStorage.sessionKey || event.key === AccountStorage.usersKey || event.key === null) {
      setProfileMessage('Tài khoản có thể đã thay đổi ở tab khác. Hãy tải lại trang trước khi lưu.', 'error');
    }
  });

  profileForm.addEventListener('submit', (event) => {
    event.preventDefault();
    if (!profileForm.reportValidity()) return;

    const changes = {
      name: profileForm.elements.namedItem('name').value.trim(),
      email: profileForm.elements.namedItem('email').value.trim(),
      dob: dobInput.value,
      address: profileForm.elements.namedItem('address').value.trim()
    };
    if (!changes.name) {
      const input = profileForm.elements.namedItem('name');
      input.setCustomValidity('Vui lòng nhập họ và tên.');
      input.reportValidity();
      setProfileMessage('Vui lòng nhập họ và tên.', 'error');
      return;
    }

    try {
      const result = AccountStorage.saveProfile(user.id, originalAccount, changes);
      if (result.status === 'session-changed') {
        setProfileMessage('Tài khoản đăng nhập đã thay đổi. Hãy tải lại trang trước khi lưu.', 'error');
      } else if (result.status === 'conflict') {
        setProfileMessage('Hồ sơ đã thay đổi ở nơi khác. Hãy tải lại trang trước khi lưu.', 'error');
      } else if (result.status === 'duplicate-email') {
        const input = profileForm.elements.namedItem('email');
        input.setCustomValidity('Email đã được dùng bởi tài khoản demo khác.');
        input.reportValidity();
        setProfileMessage('Email đã được dùng bởi tài khoản demo khác.', 'error');
      } else {
        originalAccount = result.account;
        user = { ...user, ...result.account };
        renderProfile();
        if (result.status === 'partial') {
          setProfileMessage('Đã lưu hồ sơ nhưng chưa cập nhật được phiên. Hãy kiểm tra bộ nhớ và nhấn Lưu lại.', 'error');
        } else {
          setProfileMessage('Đã lưu thông tin hồ sơ trên thiết bị này.');
        }
      }
    } catch (error) {
      console.error('[MyPet] Không thể lưu hồ sơ chủ nuôi.', error);
      setProfileMessage('Không thể lưu hồ sơ. Hãy kiểm tra dữ liệu và quyền lưu trữ của trình duyệt.', 'error');
    }
  });

  renderProfile();
}
