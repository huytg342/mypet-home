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
$$('[data-social]').forEach((b) => b.addEventListener('click', () =>
  showToast(`Đăng nhập bằng ${b.dataset.social} cần đăng ký ứng dụng với ${b.dataset.social} và backend xử lý.`)));

// Link chưa có trang
$$('a[href="#"]').forEach((a) => a.addEventListener('click', (e) => {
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

/* ---------- 2. ĐĂNG NHẬP ---------- */
if (PAGE === 'login') {
  const state = { partner: new URLSearchParams(location.search).get('role') === 'partner', email: false, otp: false };
  const idInput = $('#login-id');
  const pwInput = $('#login-pw');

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
    if (state.partner || state.email) state.otp = false;
    $('#otp-toggle').hidden = state.partner || state.email;
    $('#otp-toggle').textContent = state.otp ? 'Đăng nhập bằng mật khẩu' : 'Đăng nhập bằng mã OTP';
    $('#pw-part').hidden = state.otp;
    $('#otp-note').hidden = !state.otp;
    $('#login-submit').textContent = state.otp ? 'Gửi mã OTP' : 'Đăng nhập';
    $('#login-socials').hidden = state.partner;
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
  $('#otp-toggle').addEventListener('click', () => { state.otp = !state.otp; paint(); });

  $('#login-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const v = idInput.value.trim();
    let msg = '';
    if (!v) msg = state.email ? 'Vui lòng nhập email.' : 'Vui lòng nhập số điện thoại.';
    else if (state.email && !isEmail(v)) msg = 'Email chưa đúng định dạng.';
    else if (!state.email && !isPhone(v)) msg = 'Số điện thoại cần 10 chữ số, bắt đầu bằng 0.';
    if (!setError(idInput, $('#login-id-error'), msg)) return;
    if (!state.otp && !setError(pwInput, $('#login-pw-error'), pwInput.value ? '' : 'Vui lòng nhập mật khẩu.')) return;
    // BACKEND: POST /api/login (hoặc /api/otp/send) → nhận phiên đăng nhập
    if (state.otp || state.partner) {
      showToast(state.otp ? `Đã gửi mã OTP tới ${prettyPhone(v)} (demo).` : 'Đăng nhập đối tác cần backend kiểm tra tài khoản (demo).');
      return;
    }
    // DEMO người nuôi: mật khẩu nào cũng được → ghi "đã đăng nhập" (key giống Account trong layout.js),
    // hồ sơ chưa có SĐT / email thì điền số / email vừa nhập, rồi chuyển sang trang Tài khoản.
    try {
      localStorage.setItem('mypet_session', '1');
      const owner = JSON.parse(localStorage.getItem('mypet_owner')) || {};
      const key = state.email ? 'ownerEmail' : 'ownerPhone';
      if (!owner[key]) {
        owner[key] = state.email ? v : prettyPhone(v);
        localStorage.setItem('mypet_owner', JSON.stringify(owner));
      }
    } catch (err) { /* trình duyệt chặn lưu: bỏ qua */ }
    location.href = 'account.html';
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
    // BACKEND: POST /api/otp/send { phone }
    $('#phone-shown').textContent = prettyPhone(v);
    showStep(1);
    otp.start();
    otp.focus();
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
    // BACKEND: POST /api/register { phone, name, email, password, city, consent }
    $('#reg-form-wrap').hidden = true;
    $('#reg-done').hidden = false;
    $('#reg-done h1').focus();
  });
  showStep(0);
  phone.blur();
}

/* ---------- 5. ĐĂNG KÝ ĐỐI TÁC ---------- */
if (PAGE === 'partner') {
  // Tỉnh → phường/xã. BACKEND: thay bằng dữ liệu địa giới dùng chung (IOC).
  const AREAS = {
    'Hà Nội': ['[Phường / xã 1]', '[Phường / xã 2]', '[Phường / xã 3]'],
    'TP. Hồ Chí Minh': ['[Phường / xã 1]', '[Phường / xã 2]'],
    'Đà Nẵng': ['[Phường / xã 1]', '[Phường / xã 2]']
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
    // BACKEND: POST /api/partners (multipart: ảnh + thông tin) → chờ MyPet duyệt
    $('#partner-form').hidden = true;
    $('#partner-done').hidden = false;
    $('#partner-done h1').focus();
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
    // BACKEND: POST /api/password/forgot { id }
    $('#fp-shown').textContent = isPhone(v) ? prettyPhone(v) : v;
    showStep(1);
    otp.start();
    otp.focus();
  });
  $('#verify-otp').addEventListener('click', () => { if (checkOtp(otp)) { otp.stop(); showStep(2); } });
  $('#fp-save').addEventListener('click', () => {
    const pw = $('#fp-pw');
    const pw2 = $('#fp-pw2');
    if (!pwStrong(pw.value)) { showToast('Mật khẩu chưa đủ mạnh.'); pw.focus(); return; }
    if (!setError(pw2, $('#fp-pw2-error'), pw.value === pw2.value ? '' : 'Mật khẩu nhập lại chưa khớp.')) return;
    // BACKEND: POST /api/password/reset { id, code, password }
    showStep(3);
    $('#back-login').hidden = true;
  });
  showStep(0);
  id.blur();
}
