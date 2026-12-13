/* =========================================================
   HỒ SƠ THÚ CƯNG – TƯƠNG TÁC (dùng cho 3 trang)
   my-pets.html (danh sách) · pet-profile.html (hồ sơ 1 bé) · add-pet.html (tạo hồ sơ 5 bước)
   Header/footer, $, esc, showToast… lấy từ assets/js/core/layout.js.
   Dữ liệu dưới đây là mẫu: [placeholder] là chỗ chờ dữ liệu thật từ backend.
   1. Dữ liệu mẫu       3. Trang danh sách     5. Trang tạo hồ sơ
   2. Việc sắp tới      4. Trang hồ sơ 1 bé
   ========================================================= */

/* ---------- 1. DỮ LIỆU MẪU ---------- */
const PETS = [
  { id: 'milo', name: 'Milo', species: 'Chó', breed: 'Golden Retriever', age: '2 tuổi 3 tháng', weight: '28 kg', code: '[Mã PetID]',
    bg: '#F4E3C8', hasId: true, cta: 'Đặt lịch khám', ctaHref: 'vet-booking.html?pet=milo' },
  { id: 'mochi', name: 'Mochi', species: 'Mèo', breed: 'Anh lông ngắn', age: '1 tuổi', weight: '4,2 kg', code: 'Chưa có',
    bg: '#E6EEF8', hasId: false, cta: 'Đăng ký PetID', ctaHref: 'add-pet.html' },
  { id: 'bong', name: 'Bông', species: 'Thỏ', breed: 'Hà Lan', age: '8 tháng', weight: '1,6 kg', code: 'Chưa có',
    bg: '#FBE7E1', hasId: false, cta: 'Đăng ký PetID', ctaHref: 'add-pet.html' }
];

// kind: màu nhãn bên trái · due: mức gấp (màu nhãn hạn)
const KIND = { TIÊM: ['#FFF1EC', '#B33A16'], GIUN: ['#FFF4E5', '#7A3E00'], MUA: ['#ECFAF4', '#05603C'], KHÁM: ['#E8EEF5', '#0E2E5C'] };
const DUE = { urgent: ['#FFF1EC', '#B33A16'], soon: ['#FFF4E5', '#7A3E00'], ok: ['#ECFAF4', '#05603C'], later: ['#F2F6F9', '#3D4F68'] };
const TODOS = [
  { id: 1, pet: 'milo', kind: 'TIÊM', title: 'Tiêm nhắc lại vắc xin dại', when: 'Hạn [ngày]', due: 'Còn 6 ngày', level: 'urgent', action: 'Đặt lịch', href: 'vet-booking.html?pet=milo' },
  { id: 2, pet: 'mochi', kind: 'GIUN', title: 'Tẩy giun định kỳ', when: 'Hạn [ngày]', due: 'Còn 12 ngày', level: 'soon', action: 'Ghi lại', href: 'pet-profile.html' },
  { id: 3, pet: 'milo', kind: 'MUA', title: 'Hạt khô sắp hết (túi 8 kg)', when: 'Mua lần trước [ngày]', due: 'Khoảng 1 tuần', level: 'ok', action: 'Mua lại', href: 'product.html?id=22', done: true },
  { id: 4, pet: 'mochi', kind: 'KHÁM', title: 'Khám sức khỏe định kỳ', when: 'Gợi ý theo hồ sơ', due: 'Tháng sau', level: 'later', action: 'Đặt lịch', href: 'vet-booking.html?pet=mochi' },
  { id: 5, pet: 'milo', kind: 'GIUN', title: 'Tẩy giun định kỳ', when: 'Hạn [ngày]', due: 'Còn 20 ngày', level: 'soon', action: 'Ghi lại', href: '#p-vac' },
  { id: 6, pet: 'milo', kind: 'KHÁM', title: 'Khám sức khỏe định kỳ', when: 'Gợi ý theo hồ sơ', due: 'Tháng sau', level: 'later', action: 'Đặt lịch', href: 'vet-booking.html?pet=milo' }
];

const VACCINES = [
  { name: 'Vắc xin dại', date: '[ngày]', next: '[ngày] · còn 6 ngày', place: '[Cơ sở thú y]', status: 'soon', verified: true },
  { name: 'Vắc xin phòng nhiều bệnh (mũi nhắc lại)', date: '[ngày]', next: '[ngày]', place: '[Cơ sở thú y]', status: 'ok', verified: true },
  { name: 'Tẩy giun', date: '[ngày]', next: '[ngày]', place: 'Tự làm tại nhà', status: 'ok' },
  { name: 'Phòng ve, rận', date: '[ngày]', next: '—', place: 'Tự làm tại nhà', status: 'done' }
];
const VAC_STATUS = { soon: ['Sắp đến hạn', 'tag--orange'], ok: ['Còn hiệu lực', 'tag--mint'], done: ['Đã xong', 'tag--grey'] };
const VISITS = [
  { date: '[ngày]', title: 'Khám tổng quát', place: '[Cơ sở thú y] · BS [Tên]', note: '[Kết luận của bác sĩ]', file: 'Xem phiếu khám' },
  { date: '[ngày]', title: 'Tiêm vắc xin dại', place: '[Cơ sở thú y]', note: 'Hẹn tiêm nhắc lại sau 12 tháng', file: 'Xem sổ tiêm' },
  { date: '[ngày]', title: 'Khám da', place: '[Cơ sở thú y] · BS [Tên]', note: '[Chẩn đoán, đơn thuốc]', file: 'Xem đơn thuốc' }
];
const WEIGHTS = [['T7', 24.5], ['T8', 25.6], ['T9', 26.4], ['T10', 27.1], ['T11', 27.6], ['T12', 28.0]];   // số liệu mẫu
const DOCS = [
  { name: 'Sổ tiêm phòng', meta: 'Ảnh · cập nhật [ngày]', type: 'ẢNH', bg: '#F6EFD9' },
  { name: 'Giấy chứng nhận PetID', meta: 'PDF · cấp [ngày]', type: 'PDF', bg: '#ECFAF4' },
  { name: 'Giấy tờ nguồn gốc', meta: '[Hóa đơn / giấy nhận nuôi]', type: 'ẢNH', bg: '#E6EEF8' }
];
const vn = (n) => String(n).replace('.', ',');

/* ---------- 2. VIỆC SẮP TỚI (dùng chung 2 trang) ---------- */
function setupTodos(petFilter) {
  const list = $('#todo-list');
  if (!list) return;
  let filter = petFilter || 'all';

  function paint() {
    const items = TODOS.filter((t) => filter === 'all' || t.pet === filter);
    list.innerHTML = items.map((t) => {
      const [kBg, kColor] = KIND[t.kind];
      const [dBg, dColor] = DUE[t.level];
      const petName = PETS.find((p) => p.id === t.pet).name;
      const sub = petFilter ? t.when : `${petName} · ${t.when}`;   // trang 1 bé thì không ghi tên bé
      return `
        <li class="todo-item ${t.done ? 'is-done' : ''}">
          <input type="checkbox" data-id="${t.id}" ${t.done ? 'checked' : ''} aria-label="Đánh dấu xong: ${esc(t.title)}">
          <span class="todo-item__kind" style="background:${kBg};color:${kColor}">${t.kind}</span>
          <span class="todo-item__text"><strong>${esc(t.title)}</strong>${esc(sub)}</span>
          <span class="todo-item__due" style="background:${dBg};color:${dColor}">${esc(t.due)}</span>
          <a class="todo-item__act" href="${t.href}">${t.action}</a>
        </li>`;
    }).join('');
    $('#todo-left').textContent = items.filter((t) => !t.done).length;
  }
  list.addEventListener('change', (e) => {
    const t = TODOS.find((x) => x.id === Number(e.target.dataset.id));
    if (!t) return;
    t.done = e.target.checked;   // BACKEND: PATCH /api/todos/{id}
    paint();
  });

  // Nút lọc theo bé (chỉ có ở trang danh sách)
  const bar = $('#todo-filter');
  if (bar) {
    const opts = [['all', 'Tất cả']].concat(PETS.map((p) => [p.id, p.name]));
    bar.innerHTML = opts.map(([k, l]) => `<button type="button" class="seg__btn" data-k="${k}" aria-pressed="${k === filter}">${l}</button>`).join('');
    bar.addEventListener('click', (e) => {
      const b = e.target.closest('.seg__btn');
      if (!b) return;
      filter = b.dataset.k;
      $$('.seg__btn', bar).forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      paint();
    });
  }
  paint();
}

/* ---------- 3. TRANG DANH SÁCH ---------- */
if ($('[data-profile="list"]')) {
  $('#pet-grid').insertAdjacentHTML('beforeend', PETS.map((p) => `
    <article class="petc">
      <div class="petc__img ph" style="background:${p.bg}">Ảnh ${esc(p.name)}
        <span class="tag ${p.hasId ? 'tag--mint' : 'tag--orange'}">${p.hasId ? '✓ PetID đã kích hoạt' : 'Chưa có PetID'}</span>
      </div>
      <div class="petc__body">
        <h2>${esc(p.name)}</h2>
        <dl>
          <dt>Loài</dt><dd>${esc(p.species)}</dd>
          <dt>Giống</dt><dd>${esc(p.breed)}</dd>
          <dt>Tuổi</dt><dd>${esc(p.age)}</dd>
          <dt>Cân nặng</dt><dd>${esc(p.weight)}</dd>
          <dt>Mã PetID</dt><dd><strong>${esc(p.code)}</strong></dd>
        </dl>
        <div class="petc__btns"><a href="pet-profile.html?pet=${p.id}">Xem hồ sơ</a><a href="${p.ctaHref}">${p.cta}</a></div>
      </div>
    </article>`).join(''));
  setupTodos();
}

/* ---------- 4. TRANG HỒ SƠ 1 BÉ ---------- */
if ($('[data-profile="detail"]')) {
  // Tab (dùng được phím mũi tên)
  const tabs = $$('#pet-tabs [role="tab"]');
  function selectTab(tab, focus = true) {
    tabs.forEach((t) => {
      const on = t === tab;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      $('#' + t.getAttribute('aria-controls')).hidden = !on;
    });
    if (focus) tab.focus();
  }
  tabs.forEach((tab, i) => {
    tab.addEventListener('click', () => selectTab(tab));
    tab.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight') selectTab(tabs[(i + 1) % tabs.length]);
      if (e.key === 'ArrowLeft') selectTab(tabs[(i - 1 + tabs.length) % tabs.length]);
    });
  });

  // Nội dung các tab
  $('#vac-body').innerHTML = VACCINES.map((v) => `
    <tr><td>${esc(v.name)} ${v.verified ? '<span class="ok-mark" title="Cơ sở thú y xác nhận">✓</span>' : ''}</td>
    <td>${v.date}</td><td>${v.next}</td><td>${esc(v.place)}</td>
    <td><span class="tag ${VAC_STATUS[v.status][1]}">${VAC_STATUS[v.status][0]}</span></td></tr>`).join('');
  $('#visit-list').innerHTML = VISITS.map((v) => `
    <li><time>${v.date}</time><div><strong>${esc(v.title)}</strong><span>${esc(v.place)}</span><span>${esc(v.note)}</span></div>
    <a href="#" data-demo="Tệp đính kèm cần backend lưu trữ.">${v.file}</a></li>`).join('');

  function paintWeights() {
    const max = Math.max(30, ...WEIGHTS.map((w) => w[1]));
    $('#weight-bars').innerHTML = WEIGHTS.map(([m, kg], i) => `
      <div class="bar ${i === WEIGHTS.length - 1 ? 'is-last' : ''}" title="${m}: ${vn(kg)} kg">
        <b>${vn(kg)}</b><i style="height:${Math.round((kg / max) * 85)}%"></i></div>`).join('');
    $('#weight-labels').innerHTML = WEIGHTS.map(([m]) => `<span>${m}</span>`).join('');
  }
  $('#weight-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const kg = parseFloat($('#weight-input').value.replace(',', '.'));
    const msg = $('#weight-msg');
    if (!(kg > 0 && kg < 200)) { msg.textContent = 'Nhập cân nặng hợp lệ (kg), VD: 28,2'; msg.classList.add('is-error'); $('#weight-input').focus(); return; }
    WEIGHTS.push(['Hôm nay', kg]);   // BACKEND: POST /api/pets/{id}/weights
    if (WEIGHTS.length > 6) WEIGHTS.shift();
    paintWeights();
    msg.classList.remove('is-error');
    msg.textContent = `Đã lưu ${vn(kg)} kg.`;
    e.target.reset();
  });
  paintWeights();

  $('#doc-grid').insertAdjacentHTML('afterbegin', DOCS.map((d) => `
    <a class="doc" href="#" data-demo="Xem giấy tờ cần backend lưu trữ."><span class="doc__thumb" style="background:${d.bg}">${d.type}</span>
    <span class="doc__body"><strong>${esc(d.name)}</strong><span>${esc(d.meta)}</span></span></a>`).join(''));
  $('#doc-input').addEventListener('change', (e) => {
    const f = e.target.files[0];
    if (!f) return;
    const isPdf = f.type === 'application/pdf';
    $('.doc-add').insertAdjacentHTML('beforebegin', `
      <div class="doc"><span class="doc__thumb" style="background:#F2F6F9">${isPdf ? 'PDF' : 'ẢNH'}</span>
      <span class="doc__body"><strong>${esc(f.name)}</strong><span>Vừa tải lên (demo)</span></span></div>`);
    e.target.value = '';
  });

  // Chia sẻ hồ sơ với bác sĩ
  $('#share-toggle').addEventListener('click', () => {
    const box = $('#share-box');
    box.hidden = !box.hidden;
    $('#share-toggle').setAttribute('aria-expanded', String(!box.hidden));
  });
  $('#share-copy').addEventListener('click', () => {
    // BACKEND: POST /api/pets/{id}/share → link có hạn 24 giờ
    const link = `${location.origin}${location.pathname}?share=[mã-chia-sẻ]`;
    const done = () => { $('#share-copy').textContent = 'Đã sao chép link'; setTimeout(() => { $('#share-copy').textContent = 'Tạo và sao chép link'; }, 2000); };
    (navigator.clipboard ? navigator.clipboard.writeText(link) : Promise.reject()).then(done).catch(() => showToast('Không sao chép được (demo).'));
  });

  // Link "#p-vac" trong Việc sắp tới → mở tab Tiêm phòng
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href="#p-vac"]');
    if (!a) return;
    e.preventDefault();
    selectTab($('#t-vac'));
    $('#pet-tabs').scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  setupTodos('milo');
}

/* ---------- 5. TRANG TẠO HỒ SƠ (5 bước) ---------- */
if ($('[data-profile="add"]')) {
  const form = $('#pet-form');
  const steps = $$('.rstep', form);
  let current = 0;

  // Thông tin người nuôi (bước 1): nhớ trên trình duyệt để lần sau tự điền sẵn.
  // Bản thật: lấy từ tài khoản (GET /api/me) và lưu lại bằng PUT /api/me.
  const OWNER_KEY = 'mypet_owner';
  const OWNER_FIELDS = ['ownerName', 'ownerPhone', 'ownerEmail', 'ownerProvince', 'ownerWard', 'ownerStreet'];
  function loadOwner() {
    let saved = {};
    try { saved = JSON.parse(localStorage.getItem(OWNER_KEY)) || {}; } catch (e) { /* không đọc được: để trống */ }
    OWNER_FIELDS.forEach((k) => { if (saved[k]) form[k].value = saved[k]; });
  }
  function saveOwner() {
    const data = {};
    OWNER_FIELDS.forEach((k) => { data[k] = form[k].value.trim(); });
    try { localStorage.setItem(OWNER_KEY, JSON.stringify(data)); } catch (e) { /* trình duyệt chặn lưu: bỏ qua */ }
  }
  loadOwner();

  function showStep(i) {
    current = i;
    steps.forEach((s, n) => { s.hidden = n !== i; });
    $$('#stepper li').forEach((li, n) => {
      li.classList.toggle('is-done', n < i);
      if (n === i) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current');
    });
    $('#btn-back').hidden = i === 0;
    $('#btn-next').hidden = i === steps.length - 1;
    $('#btn-submit').hidden = i !== steps.length - 1;
    $('#btn-skip').hidden = !steps[i].hasAttribute('data-skippable');   // bước có data-skippable (Sức khỏe) bỏ qua được
    window.scrollTo({ top: 0, behavior: 'smooth' });
    paint();
  }
  function stepValid() {
    // Kiểm tra mọi ô trong bước: ô bắt buộc chưa điền, SĐT/email sai định dạng
    const bad = $$('input, select, textarea', steps[current]).find((f) => !f.checkValidity());
    if (bad) { bad.reportValidity(); return false; }
    return true;
  }
  $('#btn-next').addEventListener('click', () => {
    if (!stepValid()) return;
    if (steps[current].id === 'owner-step') saveOwner();
    showStep(current + 1);
  });
  $('#btn-skip').addEventListener('click', () => showStep(current + 1));
  $('#btn-back').addEventListener('click', () => showStep(current - 1));

  // Ảnh đại diện: xem trước trong vòng tròn + ô xem trước bên phải
  let avatarUrl = '';
  $('#avatar-input').addEventListener('change', (e) => {
    const f = e.target.files[0];
    if (avatarUrl) URL.revokeObjectURL(avatarUrl);
    avatarUrl = f ? URL.createObjectURL(f) : '';
    $('#avatar-up').style.backgroundImage = avatarUrl ? `url("${avatarUrl}")` : '';
    $('#avatar-up').classList.toggle('has-img', !!avatarUrl);
    paint();
  });

  // Nhật ký tiêm: tick mục thì hiện ô ngày
  $$('[data-vac]').forEach((cb) => cb.addEventListener('change', () => {
    const date = cb.closest('.vac-row').querySelector('input[type="date"]');
    date.hidden = !cb.checked;
    if (cb.checked) date.focus();
  }));

  // Cập nhật giao diện theo lựa chọn + ô xem trước
  function paint() {
    const sp = $('input[name="species"]:checked');
    const wild = ['bosat', 'khac'].includes(sp.value);
    $('#wild-box').hidden = !wild;
    $('#breed-field').hidden = wild;
    $('#breed-input').placeholder = sp.dataset.hint || '';
    const now = form.petid.value === 'now';
    $('#tag-box').hidden = !now;
    $('#btn-submit').disabled = !form.agree.checked;

    const name = form.petName.value.trim();
    const label = sp.closest('label').textContent.replace(sp.closest('label').querySelector('.sp-card__dot').textContent, '').trim();
    $('#pv-name').textContent = name || '[Tên bé]';
    $('#pv-info').textContent = `${label} · ${form.gender.value || 'Chưa chọn giới tính'}`;
    $('#pv-img').style.backgroundColor = sp.dataset.bg;
    $('#pv-img').style.backgroundImage = avatarUrl ? `url("${avatarUrl}")` : '';
    $('#pv-img').textContent = avatarUrl ? '' : 'Ảnh';
    $('#pv-id').textContent = now ? 'Mã được cấp khi hoàn tất' : 'Chưa đăng ký';
    const filled = [true, !!name, $$('[data-vac]:checked').length > 0 || !!form.allergy.value.trim(), current === steps.length - 1 && now].filter(Boolean).length;
    const pct = Math.round((filled / 4) * 100);
    $('#pv-progress').textContent = `${pct}%`;
    $('#pv-bar').style.width = `${pct}%`;
  }
  form.addEventListener('input', paint);
  form.addEventListener('change', paint);

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!stepValid()) return;
    // BACKEND: POST /api/pets (multipart: ảnh + thông tin) → nhận mã PetID
    const now = form.petid.value === 'now';
    if (now && form.tag.checked) Cart.add(1);   // thẻ QR vào giỏ Petshop (demo)
    $('#done-name').textContent = form.petName.value.trim() || '[Tên bé]';
    $('#done-text').textContent = now
      ? `Mã PetID và thẻ QR đã sẵn sàng trong hồ sơ.${form.tag.checked ? ' Thẻ đeo QR đã được thêm vào giỏ hàng Petshop.' : ''} Bạn có thể bổ sung sổ tiêm và giấy tờ bất cứ lúc nào.`
      : 'Hồ sơ đã lưu. Khi cần, đăng ký PetID ngay trong trang hồ sơ của bé.';
    form.hidden = true;
    $('#report-aside').hidden = true;
    $('#report-done').hidden = false;
    $('#report-done h1').focus();
  });
  showStep(0);
}
