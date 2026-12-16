/* =========================================================
   TÀI KHOẢN – account.html (mục "Thông tin cá nhân")
   Nạp sau: data.js → layout.js (Account, avatarHTML, paintAccountHeader, $, $$, esc, icon, showToast).
   Dữ liệu đọc / ghi bằng Account.get() / Account.save() trong layout.js: DÙNG CHUNG với
   bước 1 tạo hồ sơ thú cưng, form Đại sứ, form Đặt lịch (sửa ở đây thì các form kia điền theo).
   Bản demo lưu trong trình duyệt. Chỗ cần máy chủ có ghi chú "BACKEND".
   1. Tiện ích          4. Các ô có nút Sửa
   2. Chưa đăng nhập    5. Đổi số điện thoại (mã OTP)
   3. Ảnh đại diện      6. Quét QR PetID
   ========================================================= */

/* ---------- 1. TIỆN ÍCH ---------- */
const phoneDigits = (v) => String(v || '').replace(/[\s.-]/g, '').replace(/^\+84/, '0');
const isPhone = (v) => /^0\d{9}$/.test(phoneDigits(v));
const prettyPhone = (v) => phoneDigits(v).replace(/^(\d{4})(\d{3})(\d{3})$/, '$1 $2 $3');   // 0912345678 → 0912 345 678
const isEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
const vnDate = (iso) => (iso ? iso.split('-').reverse().join('/') : '');                    // 1995-08-20 → 20/08/1995
const todayISO = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); };
const GENDERS = { nam: 'Nam', nu: 'Nữ', khac: 'Khác', 'khong-noi': 'Không muốn nói' };
const EMPTY = '<span class="acc-empty">Chưa cập nhật</span>';
const show = (v) => (v ? esc(v) : EMPTY);

// Báo lỗi ngay dưới ô: viền đỏ + chữ đỏ (ô chữ lỗi được nối với ô nhập bằng aria-describedby → trình đọc màn hình đọc được)
function setErr(input, msg) {
  const box = document.getElementById(input.getAttribute('aria-describedby'));
  if (box) box.textContent = msg || '';
  input.setAttribute('aria-invalid', msg ? 'true' : 'false');
}

/* ---------- 2. CHƯA ĐĂNG NHẬP → chỉ hiện khối "Bạn chưa đăng nhập" ---------- */
// BACKEND: bản thật chuyển thẳng sang login.html rồi quay lại trang này sau khi đăng nhập.
if (!Account.loggedIn()) {
  $('#acc-gate').hidden = false;
} else {
  $('#acc').hidden = false;

  /* ---------- 3. ẢNH ĐẠI DIỆN + TÊN (menu trái, ô Thông tin cơ bản, header) ---------- */
  const paintMe = () => {
    const me = Account.get();
    $('#acc-me').innerHTML = `${avatarHTML(me, 'avatar-me avatar-me--xl')}
      <span class="acc-me__text"><strong>${esc(me.ownerName || 'Chưa có tên')}</strong>
      <span>${esc(me.ownerPhone || 'Chưa có số điện thoại')}</span></span>`;
    $('#acc-photo').innerHTML = avatarHTML(me, 'avatar-me avatar-me--photo');
    $('#photo-remove').hidden = !me.ownerAvatar;
    paintAccountHeader();
  };

  // Cắt giữa cho vuông, thu về 192×192 rồi lưu dạng chữ (data URL, khoảng 15 KB) để tải lại trang vẫn còn ảnh.
  // BACKEND: tải ảnh gốc lên máy chủ (POST /api/me/avatar), chỉ lưu link ảnh.
  function squareImage(file, size = 192) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        try {
          const s = Math.min(img.naturalWidth, img.naturalHeight);
          const canvas = document.createElement('canvas');
          canvas.width = canvas.height = size;
          canvas.getContext('2d').drawImage(img, (img.naturalWidth - s) / 2, (img.naturalHeight - s) / 2, s, s, 0, 0, size, size);
          resolve(canvas.toDataURL('image/jpeg', 0.85));
        } catch (e) { reject(e); }
        URL.revokeObjectURL(url);
      };
      img.onerror = () => { URL.revokeObjectURL(url); reject(); };
      img.src = url;
    });
  }
  $('#photo-input').addEventListener('change', (e) => {
    const file = e.target.files[0];
    e.target.value = '';   // chọn lại đúng ảnh cũ vẫn chạy
    if (!file) return;
    if (!/^image\/(png|jpeg|webp)$/.test(file.type)) { showToast('Chỉ nhận ảnh PNG, JPG hoặc WebP.'); return; }
    squareImage(file)
      .then((src) => { Account.save({ ownerAvatar: src }); paintMe(); showToast('Đã đổi ảnh đại diện.'); })
      .catch(() => showToast('Không đọc được ảnh này, bạn thử ảnh khác.'));
  });
  $('#photo-remove').addEventListener('click', () => {
    Account.save({ ownerAvatar: '' });
    paintMe();
    $('#photo-input').focus();   // nút Xóa vừa ẩn → đưa con trỏ về nút Đổi ảnh
    showToast('Đã xóa ảnh đại diện.');
  });

  /* ---------- 4. CÁC Ô CÓ NÚT SỬA ----------
     Mỗi ô (data-card) có: fields = tên các ô nhập (cũng là tên trường dữ liệu),
     view = các dòng hiện khi xem, check = báo lỗi từng ô ('' = hợp lệ), clean = chuẩn hóa trước khi lưu. */
  const CARDS = {
    basic: {
      fields: ['ownerName', 'ownerBirthday', 'ownerGender'],
      view: (d) => [
        ['Họ và tên', show(d.ownerName)],
        ['Ngày sinh', show(vnDate(d.ownerBirthday))],
        ['Giới tính', show(GENDERS[d.ownerGender])]
      ],
      check: (v) => ({
        ownerName: !v.ownerName ? 'Vui lòng nhập họ và tên.' : v.ownerName.length < 2 ? 'Họ tên quá ngắn.' : '',
        ownerBirthday: v.ownerBirthday && (v.ownerBirthday > todayISO() || v.ownerBirthday < '1900-01-01') ? 'Ngày sinh chưa hợp lệ.' : ''
      })
    },
    contact: {
      fields: ['ownerEmail'],
      view: (d) => [
        ['Số điện thoại', d.ownerPhone
          ? `${esc(d.ownerPhone)} <span class="acc-ok">${icon('i-check', 'icon icon--xs')}Đã xác minh</span> <button type="button" class="acc-link" data-phone-open>Đổi số</button>`
          : `${EMPTY} <button type="button" class="acc-link" data-phone-open>Thêm số</button>`],
        ['Email', d.ownerEmail
          ? `${esc(d.ownerEmail)} <span class="acc-tag">Chưa xác minh</span> <button type="button" class="acc-link" data-verify-email>Gửi link xác minh</button>`
          : EMPTY]
      ],
      check: (v) => ({ ownerEmail: v.ownerEmail && !isEmail(v.ownerEmail) ? 'Email chưa đúng định dạng, VD: ten@gmail.com' : '' })
    },
    address: {
      fields: ['ownerProvince', 'ownerWard', 'ownerStreet'],
      view: (d) => [['Địa chỉ', show([d.ownerStreet, d.ownerWard, d.ownerProvince].filter(Boolean).join(', '))]],
      check: (v) => ({
        ownerProvince: v.ownerProvince ? '' : 'Vui lòng nhập tỉnh / thành phố.',
        ownerWard: v.ownerWard ? '' : 'Vui lòng nhập phường / xã.'
      })
    },
    emergency: {
      fields: ['emergencyName', 'emergencyPhone', 'emergencyRelation'],
      view: (d) => (d.emergencyName
        ? [['Họ và tên', esc(d.emergencyName)], ['Số điện thoại', esc(d.emergencyPhone)], ['Quan hệ', show(d.emergencyRelation)]]
        : [['Người liên hệ', '<span class="acc-empty">Chưa có. Nên thêm 1 người phòng khi bé thất lạc.</span>']]),
      // Không bắt buộc; nhưng đã điền thì cần đủ họ tên + SĐT, và SĐT phải là của người khác
      check: (v) => {
        const any = v.emergencyName || v.emergencyPhone || v.emergencyRelation;
        const mine = phoneDigits(Account.get().ownerPhone);
        return {
          emergencyName: any && !v.emergencyName ? 'Vui lòng nhập họ tên người liên hệ.' : '',
          emergencyPhone: !any ? ''
            : !v.emergencyPhone ? 'Vui lòng nhập số điện thoại.'
            : !isPhone(v.emergencyPhone) ? 'Số điện thoại cần 10 chữ số, bắt đầu bằng 0.'
            : mine && phoneDigits(v.emergencyPhone) === mine ? 'Nên là số của người khác, không phải số của bạn.' : ''
        };
      },
      clean: (v) => ({ ...v, emergencyPhone: v.emergencyPhone ? prettyPhone(v.emergencyPhone) : '' })
    }
  };

  const repaint = {};   // repaint.contact() … vẽ lại phần xem của từng ô
  $$('[data-card]').forEach((card) => {
    const name = card.dataset.card;
    const cfg = CARDS[name];
    const form = $('[data-form]', card);
    const view = $('[data-view]', card);
    const editBtn = $('[data-edit]', card);
    const title = $('h2', card).textContent.toLowerCase();

    const paint = () => {
      view.innerHTML = cfg.view(Account.get()).map(([dt, dd]) => `<dt>${dt}</dt><dd>${dd}</dd>`).join('');
    };
    repaint[name] = paint;

    // Đổ dữ liệu đang lưu vào form, xóa báo lỗi cũ
    function fill() {
      const d = Account.get();
      cfg.fields.forEach((k) => {
        const el = form.elements[k];
        if (el instanceof RadioNodeList) { [...el].forEach((r) => { r.checked = r.value === d[k]; }); return; }
        el.value = d[k] || '';
        setErr(el, '');
      });
    }
    function setEditing(on) {
      form.hidden = !on;
      view.hidden = on;
      editBtn.hidden = on;
      if (on) { fill(); $('input, select', form).focus(); } else editBtn.focus();
    }
    editBtn.addEventListener('click', () => setEditing(true));
    $('[data-cancel]', form).addEventListener('click', () => setEditing(false));
    form.addEventListener('keydown', (e) => { if (e.key === 'Escape') setEditing(false); });

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const v = {};
      cfg.fields.forEach((k) => { v[k] = (form.elements[k].value || '').trim(); });
      const errors = cfg.check(v);
      let first = null;
      Object.entries(errors).forEach(([k, msg]) => {
        setErr(form.elements[k], msg);
        if (msg && !first) first = form.elements[k];
      });
      if (first) { first.focus(); return; }
      Account.save(cfg.clean ? cfg.clean(v) : v);   // BACKEND: PATCH /api/me
      paint();
      paintMe();
      paintQr();
      setEditing(false);
      showToast(`Đã lưu ${title}.`);
    });
    paint();
  });
  $('#f-birthday').max = todayISO();

  /* ---------- 5. ĐỔI SỐ ĐIỆN THOẠI (mã OTP) ----------
     SĐT là tài khoản đăng nhập nên phải xác minh số mới: nhập số → gửi mã 6 số → nhập mã → đổi. */
  const contactCard = $('[data-card="contact"]');
  const flow = $('#phone-flow');
  const step1 = $('#phone-step1');
  const step2 = $('#phone-step2');
  const newPhone = $('#f-newphone');
  const otpInput = $('#f-otp');
  const resend = $('#otp-resend');
  let timer;
  let pending = '';

  function setPhoneFlow(on) {
    flow.hidden = !on;
    clearInterval(timer);
    if (on) {
      step1.hidden = false;
      step2.hidden = true;
      newPhone.value = '';
      setErr(newPhone, '');
      newPhone.focus();
    } else {
      $('[data-phone-open]', contactCard).focus();
    }
  }
  // Đếm ngược 60 giây rồi mới cho "Gửi lại mã"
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

  // Nút trong phần xem được vẽ lại mỗi lần lưu → bắt sự kiện ở cả ô Liên hệ
  contactCard.addEventListener('click', (e) => {
    if (e.target.closest('[data-phone-open]')) setPhoneFlow(true);
    if (e.target.closest('[data-phone-cancel]')) setPhoneFlow(false);
    if (e.target.closest('[data-verify-email]')) showToast('Bản thật: MyPet gửi link xác minh tới email này (cần backend).');
  });
  flow.addEventListener('keydown', (e) => { if (e.key === 'Escape') setPhoneFlow(false); });

  step1.addEventListener('submit', (e) => {
    e.preventDefault();
    const v = newPhone.value.trim();
    const mine = phoneDigits(Account.get().ownerPhone);
    const msg = !v ? 'Vui lòng nhập số điện thoại mới.'
      : !isPhone(v) ? 'Số điện thoại cần 10 chữ số, bắt đầu bằng 0.'
      : phoneDigits(v) === mine ? 'Đây đang là số của bạn.' : '';
    setErr(newPhone, msg);
    if (msg) { newPhone.focus(); return; }
    pending = prettyPhone(v);
    // BACKEND: POST /api/otp/send { phone }
    $('#otp-to').textContent = pending;
    step1.hidden = true;
    step2.hidden = false;
    otpInput.value = '';
    setErr(otpInput, '');
    otpInput.focus();
    countdown();
  });
  otpInput.addEventListener('input', () => { otpInput.value = otpInput.value.replace(/\D/g, '').slice(0, 6); });
  resend.addEventListener('click', () => { countdown(); showToast(`Đã gửi lại mã tới ${pending} (demo).`); });
  step2.addEventListener('submit', (e) => {
    e.preventDefault();
    if (otpInput.value.length !== 6) { setErr(otpInput, 'Vui lòng nhập đủ 6 số.'); otpInput.focus(); return; }
    // BACKEND: POST /api/me/phone { phone, code } → máy chủ kiểm tra mã đúng rồi mới đổi
    Account.save({ ownerPhone: pending });
    repaint.contact();
    paintMe();
    paintQr();
    setPhoneFlow(false);
    showToast(`Đã đổi số điện thoại thành ${pending}.`);
  });

  /* ---------- 6. QUÉT QR PETID: chọn thông tin được hiện, bật / tắt là lưu ngay ----------
     Mặc định giống ghi chú ở trang tạo hồ sơ thú cưng: ẩn số điện thoại. */
  const QR_DEFAULT = { qrShowPhone: false, qrShowArea: true, qrShowFullName: false };
  const qrSettings = () => {
    const d = Account.get();
    return Object.fromEntries(Object.entries(QR_DEFAULT).map(([k, def]) => [k, typeof d[k] === 'boolean' ? d[k] : def]));
  };
  function paintQr() {
    const d = Account.get();
    const s = qrSettings();
    const name = s.qrShowFullName ? d.ownerName : Account.firstName(d.ownerName);
    const area = [d.ownerWard, d.ownerProvince].filter(Boolean).join(', ');
    $('#qr-preview').innerHTML = [
      'Tên, ảnh và ghi chú của bé',
      `Chủ nuôi: <strong>${name ? esc(name) : '[tên của bạn]'}</strong>`,
      s.qrShowArea ? `Khu vực: <strong>${area ? esc(area) : '[chưa có địa chỉ]'}</strong>` : '',
      s.qrShowPhone
        ? `Điện thoại: <strong>${d.ownerPhone ? esc(d.ownerPhone) : '[chưa có số]'}</strong>`
        : 'Nút <strong>Báo cho chủ nuôi</strong> (số điện thoại của bạn được ẩn)'
    ].filter(Boolean).join('<br>');
  }
  $$('#qr-opts input').forEach((box) => {
    box.checked = qrSettings()[box.name];
    box.addEventListener('change', () => {
      Account.save({ [box.name]: box.checked });   // BACKEND: PATCH /api/me/qr-privacy
      paintQr();
      showToast('Đã lưu cài đặt quét QR.');
    });
  });

  paintMe();
  paintQr();
}
