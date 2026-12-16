/* =========================================================
   TÀI KHOẢN – đăng nhập, đăng ký (người nuôi / đối tác), quên mật khẩu
   Một file dùng cho 4 trang; mỗi phần chỉ chạy khi trang có <body data-auth="...">.
   Bản demo: chưa gửi gì lên máy chủ. Chỗ cần backend có ghi chú "BACKEND".
   1. Tiện ích chung     4. Đăng ký người nuôi
   2. Đăng nhập          5. Đăng ký đối tác
   3. Ô mã OTP           6. Quên mật khẩu
   ========================================================= */

/* ---------- 1. TIỆN ÍCH CHUNG ---------- */
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const PAGE = document.body.dataset.auth;

let toastTimer;
function showToast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { t.hidden = true; }, 3200);
}

// Kiểm tra định dạng
const onlyDigits = (v) => v.replace(/[\s.-]/g, '');
const isPhone = (v) => /^0\d{9}$/.test(onlyDigits(v));
const isEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim());
const prettyPhone = (v) => onlyDigits(v).replace(/^(\d{4})(\d{3})(\d+)$/, '$1 $2 $3');

// Báo lỗi ngay dưới ô nhập (đọc được bằng trình đọc màn hình)
function setError(input, errorEl, msg) {
  errorEl.textContent = msg || '';
  input.setAttribute('aria-invalid', msg ? 'true' : 'false');
  if (msg) input.focus();
  return !msg;
}

/* ---------- 0. TÀI KHOẢN MẪU + PHIÊN ĐĂNG NHẬP ---------- */
const SESSION_KEY = 'mypet_session';
const USERS_KEY = 'mypet_users';

const STUB_USERS = [
  {
    id: 'u1', phone: '0912345678', name: 'Nguyễn Văn An',
    email: 'nguyenvan.an@example.com', role: 'owner', joined: '01/2026',
    address: '12, ngõ 34 Trần Thái Tông, Cầu Giấy, Hà Nội',
    dob: '1990-03-15', idCard: '001234567890', avatar: null,
    petCount: 10, petIds: ['milo', 'mochi', 'bong', 'nala', 'luna', 'leo', 'coco', 'tieu', 'dau', 'su'], demoPassword: 'MyPet2026!'
  },
  {
    id: 'u2', phone: '0987654321', name: 'Trần Thị Bình',
    email: 'tranthi.binh@example.com', role: 'owner', joined: '03/2026',
    address: '45 Lê Duẩn, Hai Bà Trưng, Hà Nội',
    dob: '1988-07-22', idCard: '002345678901', avatar: null,
    petCount: 3, petIds: ['milo', 'mochi', 'bong'], demoPassword: 'PetDemo2026!'
  }
];

function initUsers() {
  try {
    const raw = localStorage.getItem(USERS_KEY);
    const storedUsers = raw === null ? [] : JSON.parse(raw);
    if (!Array.isArray(storedUsers) || storedUsers.some((user) => !user || typeof user !== 'object'
      || Array.isArray(user) || typeof user.id !== 'string' || !user.id)
      || new Set(storedUsers.map((user) => user.id)).size !== storedUsers.length) {
      throw new TypeError('Danh sách tài khoản không hợp lệ.');
    }
    const storedById = new Map(storedUsers.map((user) => [user.id, user]));
    const seededUsers = STUB_USERS.map((user) => ({ ...user, ...storedById.get(user.id) }));
    const additionalUsers = storedUsers.filter((user) => !STUB_USERS.some((stub) => stub.id === user.id));
    localStorage.setItem(USERS_KEY, JSON.stringify([...seededUsers, ...additionalUsers]));
  } catch (error) {
    console.warn('[MyPet] Không thể khởi tạo tài khoản demo.', error);
  }
}
function getUsers() {
  try {
    const users = JSON.parse(localStorage.getItem(USERS_KEY) || '[]');
    return Array.isArray(users) ? users : [];
  } catch (error) {
    console.warn('[MyPet] Không thể đọc danh sách tài khoản.', error);
    return [];
  }
}
function findUserByPhone(phone) {
  return getUsers().find((u) => u.phone === onlyDigits(phone));
}
function findUserByEmail(email) {
  const normalizedEmail = email.trim().toLowerCase();
  return getUsers().find((user) => user.email && user.email.toLowerCase() === normalizedEmail);
}
function isLoggedIn() {
  try { return !!localStorage.getItem(SESSION_KEY); } catch (e) { return false; }
}
function getCurrentUser() {
  try { return JSON.parse(localStorage.getItem(SESSION_KEY)); } catch (e) { return null; }
}
function setSession(user) {
  try {
    localStorage.setItem(SESSION_KEY, JSON.stringify(user));
    return true;
  } catch (error) {
    console.error('[MyPet] Không thể lưu phiên đăng nhập.', error);
    return false;
  }
}
function clearSession() {
  try { localStorage.removeItem(SESSION_KEY); } catch (e) {}
}
function requireLogin(returnUrl) {
  if (!isLoggedIn()) {
    localStorage.setItem('mypet_return_url', returnUrl || location.pathname);
    location.href = 'login.html';
  }
}

function finishDemoLogin(user, onError) {
  const sessionUser = { ...user };
  delete sessionUser.demoPassword;
  if (!setSession(sessionUser)) {
    onError('Không thể lưu phiên đăng nhập. Hãy kiểm tra quyền lưu trữ của trình duyệt.');
    return;
  }
  let returnUrl = localStorage.getItem('mypet_return_url');
  if (!returnUrl) {
    try {
      returnUrl = UserSettings.destinations[UserSettings.read(user.id).settings.loginDestination];
    } catch (error) {
      console.error('[MyPet] Không thể tải trang đăng nhập mặc định; mở hồ sơ.', error);
      returnUrl = 'account-profile.html';
    }
  }
  localStorage.removeItem('mypet_return_url');
  location.href = returnUrl;
}
initUsers();

/* ---------- 0b. GIẢ LẬP ĐĂNG NHẬP (chỉ dùng trong bản demo) ---------- */
// Mở Console (F12) và gõ: window.simulateLogin('u1') hoặc window.simulateLogin('u2')
// Để thoát: localStorage.removeItem('mypet_session'); location.reload();
window.simulateLogin = function (userId) {
  const users = getUsers();
  const user = users.find((u) => u.id === userId);
  if (!user) {
    console.warn('[MyPet] Không tìm thấy user:', userId, '. Các user có sẵn:', users.map((u) => u.id));
    return false;
  }
  const sessionUser = { ...user };
  delete sessionUser.demoPassword;
  if (!setSession(sessionUser)) return false;
  console.log('[MyPet] Đã đăng nhập giả lập như:', user.name, '(SĐT:', user.phone, ')');
  console.log('[MyPet] Hãy reload trang để áp dụng.');
  return true;
};

// Nút Hiện/Ẩn mật khẩu
$$('.pw-toggle').forEach((btn) => {
  btn.addEventListener('click', () => {
    const input = document.getElementById(btn.getAttribute('aria-controls'));
    const show = input.type === 'password';
    input.type = show ? 'text' : 'password';
    btn.textContent = show ? 'Ẩn' : 'Hiện';
    btn.setAttribute('aria-pressed', String(show));
  });
});

// Mật khẩu đủ mạnh: ≥ 8 ký tự, chữ hoa, chữ số, ký tự đặc biệt
const PW_RULES = {
  len: (p) => p.length >= 8,
  upper: (p) => /[A-ZÀ-Ỹ]/.test(p),
  digit: (p) => /\d/.test(p),
  special: (p) => /[^A-Za-z0-9À-ỹ\s]/.test(p)
};
const pwStrong = (p) => Object.values(PW_RULES).every((rule) => rule(p));

// Đăng nhập / đăng ký bằng mạng xã hội
$$('[data-social]').forEach((b) => b.addEventListener('click', () => {
  location.href = `social-auth.html?provider=${encodeURIComponent(b.dataset.social)}&mode=login`;
}));

// Action chưa có trang trong proposal
$$('[data-demo]').forEach((a) => a.addEventListener('click', (e) => {
  e.preventDefault();
  showToast(a.dataset.demo || `"${a.textContent.trim()}" chưa có trang trong bản demo.`);
}));

// Chuyển bước (các khối .step có data-step)
function showStep(n) {
  $$('.step').forEach((s) => { s.hidden = Number(s.dataset.step) !== n; });
  $$('#steps li').forEach((li, i) => {
    li.classList.toggle('is-done', i < n);
    if (i === n) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current');
  });
  const first = $(`.step[data-step="${n}"] input, .step[data-step="${n}"] h1`);
  if (first) first.focus();
}

/* ---------- 3. Ô MÃ OTP (6 ô, tự nhảy ô, dán cả mã) ---------- */
function setupOtp(onResend) {
  const wrap = $('.otp');
  if (!wrap) return null;
  wrap.innerHTML = Array.from({ length: 6 }, (_, i) =>
    `<input inputmode="numeric" maxlength="1" autocomplete="${i === 0 ? 'one-time-code' : 'off'}" aria-label="Số thứ ${i + 1}">`).join('');
  const boxes = $$('input', wrap);
  boxes.forEach((box, i) => {
    box.addEventListener('input', () => {
      box.value = box.value.replace(/\D/g, '').slice(-1);
      if (box.value && boxes[i + 1]) boxes[i + 1].focus();
    });
    box.addEventListener('keydown', (e) => {
      if (e.key === 'Backspace' && !box.value && boxes[i - 1]) boxes[i - 1].focus();
      if (e.key === 'ArrowLeft' && boxes[i - 1]) boxes[i - 1].focus();
      if (e.key === 'ArrowRight' && boxes[i + 1]) boxes[i + 1].focus();
    });
    box.addEventListener('paste', (e) => {
      const digits = (e.clipboardData.getData('text') || '').replace(/\D/g, '').slice(0, 6);
      if (!digits) return;
      e.preventDefault();
      digits.split('').forEach((d, k) => { if (boxes[k]) boxes[k].value = d; });
      (boxes[digits.length] || boxes[5]).focus();
    });
  });

  // Đếm ngược "Gửi lại mã"
  const resend = $('#resend');
  let timer;
  function countdown() {
    let left = 60;
    resend.disabled = true;
    clearInterval(timer);
    const tick = () => {
      resend.textContent = left > 0 ? `Gửi lại sau ${left} giây` : 'Gửi lại mã';
      if (left <= 0) { resend.disabled = false; clearInterval(timer); }
      left -= 1;
    };
    tick();
    timer = setInterval(tick, 1000);
  }
  resend.addEventListener('click', () => { countdown(); if (onResend) onResend(); });

  return {
    start() { boxes.forEach((b) => { b.value = ''; }); $('#otp-error').textContent = ''; countdown(); },
    stop() { clearInterval(timer); },
    value: () => boxes.map((b) => b.value).join(''),
    focus: () => boxes[0].focus()
  };
}
function checkOtp(otp) {
  if (otp.value().length === 6) return true;
  $('#otp-error').textContent = 'Vui lòng nhập đủ 6 số.';
  otp.focus();
  return false;
}

function runDemoAction(button, busyText, callback, delay = 500) {
  if (!button || button.disabled) return;
  const original = button.textContent;
  button.disabled = true;
  button.textContent = busyText;
  button.setAttribute('aria-busy', 'true');
  window.setTimeout(() => {
    button.disabled = false;
    button.textContent = original;
    button.removeAttribute('aria-busy');
    callback();
  }, delay);
}

/* ---------- 2. XÁC NHẬN MẠNG XÃ HỘI (MINH HỌA) ---------- */
if (PAGE === 'social') {
  const provider = new URLSearchParams(location.search).get('provider') || 'Mạng xã hội';
  const allowed = ['Zalo', 'Google', 'Facebook'].includes(provider) ? provider : 'Mạng xã hội';
  $('#social-title').textContent = `Tiếp tục với ${allowed}`;
  $('#social-desc').textContent = `MyPet đang mô phỏng bước xác nhận từ ${allowed}. Không thu thập mật khẩu hoặc mã OAuth trong trang này.`;
  window.setTimeout(() => {
    $('#social-confirm').hidden = false;
    $('#social-confirm-title').textContent = `Xác nhận với ${allowed}`;
    $('#social-confirm-text').textContent = 'Đây là mô phỏng: tiếp tục sẽ đăng nhập vào tài khoản demo Nguyễn Văn An, không kết nối tài khoản mạng xã hội thật.';
  }, 450);
  $('#social-continue').addEventListener('click', () => {
    const user = getUsers().find((item) => item.id === STUB_USERS[0].id);
    if (!user) {
      $('#social-error').textContent = 'Không thể tải tài khoản demo. Hãy kiểm tra quyền lưu trữ của trình duyệt.';
      return;
    }
    finishDemoLogin(user, (message) => { $('#social-error').textContent = message; });
  });
}

/* ---------- 2. ĐĂNG NHẬP ---------- */
if (PAGE === 'login') {
  const state = { partner: new URLSearchParams(location.search).get('role') === 'partner', email: false, otp: false, otpSent: false };
  const idInput = $('#login-id');
  const pwInput = $('#login-pw');
  const otp = setupOtp(() => showToast('Mã OTP demo: 123456'));

  function paint() {
    $('#role-owner').setAttribute('aria-selected', String(!state.partner));
    $('#role-partner').setAttribute('aria-selected', String(state.partner));
    $('#by-phone').setAttribute('aria-selected', String(!state.email));
    $('#by-email').setAttribute('aria-selected', String(state.email));
    $('#login-id-label').textContent = state.email ? 'Email' : 'Số điện thoại';
    Object.assign(idInput, state.email
      ? { type: 'email', inputMode: 'email', autocomplete: 'email', placeholder: 'VD: ten@email.com' }
      : { type: 'tel', inputMode: 'tel', autocomplete: 'tel', placeholder: 'VD: 0912 345 678' });
    // Đối tác: không có OTP, không có mạng xã hội
    if (state.partner || state.email) {
      state.otp = false;
      state.otpSent = false;
      otp.stop();
    }
    $('#otp-toggle').hidden = state.partner || state.email;
    $('#otp-toggle').textContent = state.otp ? 'Đăng nhập bằng mật khẩu' : 'Đăng nhập bằng mã OTP';
    $('#pw-part').hidden = state.otp;
    $('#otp-note').hidden = !state.otp || !state.otpSent;
    $('#login-otp').hidden = !state.otp || !state.otpSent;
    $('#login-submit').textContent = state.otp ? (state.otpSent ? 'Xác nhận OTP' : 'Gửi mã OTP') : 'Đăng nhập';
    $('#login-socials').hidden = state.partner;
    $('#auth-demo').hidden = state.partner;
    $('#no-account').textContent = state.partner ? 'Cơ sở chưa là đối tác?' : 'Chưa có tài khoản?';
    $('#register-link').textContent = state.partner ? 'Đăng ký đối tác' : 'Đăng ký';
    $('#register-link').href = state.partner ? 'register-partner.html' : 'register.html';
    setError(idInput, $('#login-id-error'), '');
    setError(pwInput, $('#login-pw-error'), '');
    idInput.blur();
  }
  $('#role-owner').addEventListener('click', () => { state.partner = false; paint(); });
  $('#role-partner').addEventListener('click', () => { state.partner = true; paint(); });
  $('#by-phone').addEventListener('click', () => { state.email = false; paint(); });
  $('#by-email').addEventListener('click', () => { state.email = true; paint(); });
  $('#otp-toggle').addEventListener('click', () => {
    state.otp = !state.otp;
    state.otpSent = false;
    otp.stop();
    $('#otp-error').textContent = '';
    paint();
  });
  $('#use-demo-account').addEventListener('click', () => {
    const demoUser = STUB_USERS[0];
    state.partner = false;
    state.email = false;
    state.otp = false;
    paint();
    idInput.value = demoUser.phone;
    pwInput.value = demoUser.demoPassword;
    pwInput.focus();
  });

  $('#login-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const v = idInput.value.trim();
    let msg = '';
    if (!v) msg = state.email ? 'Vui lòng nhập email.' : 'Vui lòng nhập số điện thoại.';
    else if (state.email && !isEmail(v)) msg = 'Email chưa đúng định dạng.';
    else if (!state.email && !isPhone(v)) msg = 'Số điện thoại cần 10 chữ số, bắt đầu bằng 0.';
    if (!setError(idInput, $('#login-id-error'), msg)) return;
    if (!state.otp && !setError(pwInput, $('#login-pw-error'), pwInput.value ? '' : 'Vui lòng nhập mật khẩu.')) return;
    const submit = $('#login-submit');
    if (state.otp) {
      const user = findUserByPhone(v);
      if (!user || user.role !== 'owner') {
        setError(idInput, $('#login-id-error'), 'Số điện thoại chưa có tài khoản demo.');
        return;
      }
      if (!state.otpSent) {
        runDemoAction(submit, 'Đang gửi mã…', () => {
          state.otpSent = true;
          otp.start();
          paint();
          showToast('Mã OTP demo: 123456');
        });
        return;
      }
      if (!checkOtp(otp)) return;
      if (otp.value() !== '123456') {
        $('#otp-error').textContent = 'Mã OTP chưa đúng. Hãy nhập 123456 trong bản demo.';
        otp.focus();
        return;
      }
      finishDemoLogin(user, showToast);
      return;
    }

    runDemoAction(submit, 'Đang xử lý…', () => {
      const user = state.email ? findUserByEmail(v) : findUserByPhone(v);
      if (!user || user.role !== (state.partner ? 'partner' : 'owner') || user.demoPassword !== pwInput.value) {
        setError(pwInput, $('#login-pw-error'), 'Tài khoản hoặc mật khẩu không đúng.');
        return;
      }
      finishDemoLogin(user, showToast);
    });
  });
  paint();
}

/* ---------- 4. ĐĂNG KÝ NGƯỜI NUÔI ---------- */
if (PAGE === 'register') {
  const phone = $('#reg-phone');
  const otp = setupOtp(() => showToast('Đã gửi lại mã (demo).'));

  $('#send-otp').addEventListener('click', () => {
    const v = phone.value.trim();
    const msg = !v ? 'Vui lòng nhập số điện thoại.' : isPhone(v) ? '' : 'Số điện thoại cần 10 chữ số, bắt đầu bằng 0.';
    if (!setError(phone, $('#reg-phone-error'), msg)) return;
    runDemoAction($('#send-otp'), 'Đang gửi mã…', () => {
      $('#phone-shown').textContent = prettyPhone(v);
      showStep(1);
      otp.start();
      otp.focus();
    });
  });
  $('[data-go="0"]').addEventListener('click', () => { otp.stop(); showStep(0); });
  $('#verify-otp').addEventListener('click', () => {
    if (!checkOtp(otp)) return;
    // BACKEND: POST /api/otp/verify { phone, code }
    otp.stop();
    showStep(2);
  });

  // Mật khẩu: tick điều kiện khi gõ; nút Tạo tài khoản chỉ bật khi đủ điều kiện + đã đồng ý
  const pw = $('#reg-pw');
  const agree = $('#reg-agree');
  function paintRules() {
    $$('#pw-rules li').forEach((li) => li.classList.toggle('ok', PW_RULES[li.dataset.rule](pw.value)));
    $('#create-account').disabled = !(pwStrong(pw.value) && agree.checked);
  }
  pw.addEventListener('input', paintRules);
  agree.addEventListener('change', paintRules);
  $('#create-account').addEventListener('click', () => {
    if (!$('#reg-name').value.trim()) {
      $('#reg-name').focus();
      showToast('Vui lòng nhập họ và tên.');
      return;
    }
    const email = $('#reg-email');
    if (email.value.trim() && !isEmail(email.value)) {
      email.setAttribute('aria-invalid', 'true');
      showToast('Email chưa đúng định dạng.');
      email.focus();
      return;
    }
    runDemoAction($('#create-account'), 'Đang tạo tài khoản…', () => {
      $('#reg-form-wrap').hidden = true;
      $('#reg-done').hidden = false;
      $('#reg-done h1').focus();
    });
  });
  showStep(0);
  phone.blur();
}

/* ---------- 5. ĐĂNG KÝ ĐỐI TÁC ---------- */
if (PAGE === 'partner') {
  // Tỉnh → phường/xã. BACKEND: thay bằng dữ liệu địa giới dùng chung (IOC).
  const AREAS = {
    'Hà Nội': ['Cầu Giấy', 'Yên Hòa', 'Long Biên', 'Ba Đình'],
    'TP. Hồ Chí Minh': ['Bến Thành', 'Võ Thị Sáu', 'An Phú', 'Thảo Điền'],
    'Đà Nẵng': ['Hải Châu', 'Thanh Khê', 'Sơn Trà', 'Ngũ Hành Sơn']
  };
  const province = $('#p-province');
  const ward = $('#p-ward');
  province.insertAdjacentHTML('beforeend', Object.keys(AREAS).map((p) => `<option>${p}</option>`).join(''));
  province.addEventListener('change', () => {
    ward.disabled = false;
    ward.innerHTML = '<option value="" selected disabled>Chọn phường / xã</option>' +
      AREAS[province.value].map((w) => `<option>${w}</option>`).join('');
  });

  // Xem trước ảnh ngay trong ô tải lên
  $$('[data-preview]').forEach((input) => {
    input.addEventListener('change', () => {
      const box = input.closest('.upload');
      const file = input.files[0];
      if (box.dataset.url) URL.revokeObjectURL(box.dataset.url);
      if (!file) { box.style.backgroundImage = ''; box.classList.remove('has-img'); return; }
      if (!/^image\/(png|jpeg|webp)$/.test(file.type)) { showToast('Chỉ nhận ảnh PNG, JPG hoặc WebP.'); input.value = ''; return; }
      box.dataset.url = URL.createObjectURL(file);
      box.style.backgroundImage = `url("${box.dataset.url}")`;
      box.classList.add('has-img');
    });
  });

  // Mật khẩu nhập lại phải khớp
  const pw = $('#p-pw');
  const pw2 = $('#p-pw2');
  const checkMatch = () => setError(pw2, $('#pw2-error'), pw2.value && pw.value !== pw2.value ? 'Mật khẩu nhập lại chưa khớp.' : '');
  pw2.addEventListener('input', () => { checkMatch(); pw2.focus(); });

  $('#partner-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const err = $('#partner-error');
    err.textContent = '';
    $('#type-error').textContent = $$('input[name="type"]:checked').length ? '' : 'Chọn ít nhất một loại hình đối tác.';
    if ($('#type-error').textContent) { $('input[name="type"]').focus(); return; }
    const bad = $$('#partner-form [required]').find((f) => !f.value.trim());
    if (bad) { err.textContent = 'Vui lòng điền đủ các ô có dấu *.'; bad.focus(); return; }
    if (!isPhone($('#p-phone').value)) { err.textContent = 'Số điện thoại cần 10 chữ số, bắt đầu bằng 0.'; $('#p-phone').focus(); return; }
    if (!isEmail($('#p-email').value)) { err.textContent = 'Email chưa đúng định dạng.'; $('#p-email').focus(); return; }
    const tax = onlyDigits($('#p-tax').value);
    if (tax && !/^(\d{10}|\d{13})$/.test(tax)) { err.textContent = 'Mã số thuế gồm 10 hoặc 13 chữ số.'; $('#p-tax').focus(); return; }
    if (!pwStrong(pw.value)) { err.textContent = 'Mật khẩu cần ít nhất 8 ký tự, có chữ hoa, chữ số và ký tự đặc biệt.'; pw.focus(); return; }
    if (!pw2.value || !checkMatch()) { setError(pw2, $('#pw2-error'), 'Mật khẩu nhập lại chưa khớp.'); return; }
    if (!$('#p-agree').checked) { err.textContent = 'Vui lòng đồng ý với Điều khoản sử dụng và Chính sách bảo mật.'; $('#p-agree').focus(); return; }
    const submit = $('#partner-form').querySelector('[type="submit"]');
    runDemoAction(submit, 'Đang gửi đăng ký…', () => {
      $('#partner-form').hidden = true;
      $('#partner-done').hidden = false;
      $('#partner-done h1').focus();
    });
  });
}

/* ---------- 6. QUÊN MẬT KHẨU ---------- */
if (PAGE === 'forgot') {
  const id = $('#fp-id');
  const otp = setupOtp(() => showToast('Đã gửi lại mã (demo).'));
  $('#fp-send').addEventListener('click', () => {
    const v = id.value.trim();
    const msg = !v ? 'Vui lòng nhập số điện thoại hoặc email.' : isPhone(v) || isEmail(v) ? '' : 'Số điện thoại hoặc email chưa đúng định dạng.';
    if (!setError(id, $('#fp-id-error'), msg)) return;
    runDemoAction($('#fp-send'), 'Đang gửi mã…', () => {
      $('#fp-shown').textContent = isPhone(v) ? prettyPhone(v) : v;
      showStep(1);
      otp.start();
      otp.focus();
    });
  });
  $('#verify-otp').addEventListener('click', () => { if (checkOtp(otp)) { otp.stop(); showStep(2); } });
  $('#fp-save').addEventListener('click', () => {
    const pw = $('#fp-pw');
    const pw2 = $('#fp-pw2');
    if (!pwStrong(pw.value)) { showToast('Mật khẩu chưa đủ mạnh.'); pw.focus(); return; }
    if (!setError(pw2, $('#fp-pw2-error'), pw.value === pw2.value ? '' : 'Mật khẩu nhập lại chưa khớp.')) return;
    runDemoAction($('#fp-save'), 'Đang lưu…', () => {
      showStep(3);
      $('#back-login').hidden = true;
    });
  });
  showStep(0);
  id.blur();
}
