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
    $('#account-nav-name').textContent = name;
    const headerLink = $('.header-link--account');
    if (headerLink) {
      headerLink.querySelector('.account-text__action').textContent = name;
      headerLink.title = `Tài khoản của ${name}`;
      headerLink.setAttribute('aria-label', `Tài khoản của ${name}`);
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

  function setFieldError(name, message) {
    const input = profileForm.elements.namedItem(name);
    input.setCustomValidity(message);
    input.setAttribute('aria-invalid', String(Boolean(message)));
    $(`#account-${name}-error`).textContent = message;
  }

  function validateProfile() {
    ['name', 'email', 'dob'].forEach((name) => setFieldError(name, ''));
    const name = profileForm.elements.namedItem('name');
    const email = profileForm.elements.namedItem('email');
    if (!name.value.trim()) setFieldError('name', 'Vui lòng nhập họ và tên.');
    if (!email.value.trim()) setFieldError('email', 'Vui lòng nhập email.');
    else if (!email.checkValidity()) setFieldError('email', 'Email chưa đúng định dạng.');
    if (!dobInput.checkValidity()) setFieldError('dob', 'Ngày sinh phải hợp lệ và không ở tương lai.');
    const invalid = [name, email, dobInput].find((input) => !input.checkValidity());
    if (invalid) {
      setProfileMessage('Vui lòng kiểm tra các thông tin được đánh dấu.', 'error');
      invalid.focus();
      return false;
    }
    return true;
  }

  profileForm.addEventListener('input', (event) => {
    if (['name', 'email', 'dob'].includes(event.target.name)) setFieldError(event.target.name, '');
  });
  profileForm.addEventListener('reset', () => {
    window.setTimeout(() => {
      ['name', 'email', 'dob'].forEach((name) => setFieldError(name, ''));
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
    if (!validateProfile()) return;

    const changes = {
      name: profileForm.elements.namedItem('name').value.trim(),
      email: profileForm.elements.namedItem('email').value.trim(),
      dob: dobInput.value,
      address: profileForm.elements.namedItem('address').value.trim()
    };
    try {
      const result = AccountStorage.saveProfile(user.id, originalAccount, changes);
      if (result.status === 'session-changed') {
        setProfileMessage('Tài khoản đăng nhập đã thay đổi. Hãy tải lại trang trước khi lưu.', 'error');
      } else if (result.status === 'conflict') {
        setProfileMessage('Hồ sơ đã thay đổi ở nơi khác. Hãy tải lại trang trước khi lưu.', 'error');
      } else if (result.status === 'duplicate-email') {
        const input = profileForm.elements.namedItem('email');
        setFieldError('email', 'Email đã được dùng bởi tài khoản demo khác.');
        input.focus();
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
