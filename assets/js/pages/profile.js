/* =========================================================
   HỒ SƠ THÚ CƯNG – TƯƠNG TÁC (dùng cho 3 trang)
   account-profile.html (danh sách) · pet-profile.html (hồ sơ 1 bé) · add-pet.html (tạo hồ sơ 5 bước)
   Header/footer, $, esc, showToast… lấy từ assets/js/core/layout.js.
   Dữ liệu dưới đây là dữ liệu minh họa có chủ đích cho prototype.
   1. Dữ liệu mẫu       3. Trang danh sách     5. Trang tạo hồ sơ
   2. Việc sắp tới      4. Trang hồ sơ 1 bé
   ========================================================= */

/* ---------- 1. DỮ LIỆU MẪU ---------- */
const PROFILE_SESSION_KEY = 'mypet_session';
const PETS_KEY_PREFIX = 'mypet_pets_';

const DEFAULT_PETS = [
  { id: 'milo', name: 'Milo', species: 'Chó', breed: 'Golden Retriever', age: '2 tuổi 3 tháng', weight: '28 kg', code: 'MP25000123', sex: 'Đực', birth: '15/09/2024', color: 'Vàng kem', chip: 'Chưa cập nhật', marks: 'Đốm trắng ở ngực, tai chảy xệ',
    bg: '#F4E3C8', hasId: true, cta: 'Đặt lịch khám', ctaHref: 'vet-booking.html?pet=milo' },
  { id: 'mochi', name: 'Mochi', species: 'Mèo', breed: 'Anh lông ngắn', age: '1 tuổi', weight: '4,2 kg', code: 'Chưa kích hoạt', sex: 'Cái', birth: '10/10/2025', color: 'Xám xanh', chip: 'Chưa cập nhật', marks: 'Đuôi tròn, mắt xanh lá',
    bg: '#E6EEF8', hasId: false, cta: 'Đăng ký PetID', ctaHref: 'add-pet.html' },
  { id: 'bong', name: 'Bông', species: 'Thỏ', breed: 'Hà Lan', age: '8 tháng', weight: '1,6 kg', code: 'Chưa kích hoạt', sex: 'Cái', birth: '10/04/2026', color: 'Trắng xám', chip: 'Chưa cập nhật', marks: 'Tai đen, vệt nâu ở mũi',
    bg: '#FBE7E1', hasId: false, cta: 'Đăng ký PetID', ctaHref: 'add-pet.html' }
];
const OWNER_DEMO_PETS = [
  { id: 'nala', name: 'Nala', species: 'Chó', breed: 'Corgi', age: '3 tuổi', weight: '11 kg', code: 'Chưa kích hoạt', sex: 'Cái', birth: '05/05/2023', color: 'Vàng trắng', chip: 'Chưa cập nhật', marks: 'Chân ngắn, ngực trắng',
    bg: '#F7E8D5', hasId: false, cta: 'Đăng ký PetID', ctaHref: 'add-pet.html' },
  { id: 'luna', name: 'Luna', species: 'Mèo', breed: 'Mèo ta', age: '2 tuổi', weight: '3,8 kg', code: 'Chưa kích hoạt', sex: 'Cái', birth: '12/04/2024', color: 'Tam thể', chip: 'Chưa cập nhật', marks: 'Vệt trắng trên mũi',
    bg: '#F5E9E5', hasId: false, cta: 'Đăng ký PetID', ctaHref: 'add-pet.html' },
  { id: 'leo', name: 'Leo', species: 'Chó', breed: 'Poodle', age: '4 tuổi', weight: '5 kg', code: 'Chưa kích hoạt', sex: 'Đực', birth: '18/02/2022', color: 'Nâu đỏ', chip: 'Chưa cập nhật', marks: 'Lông xoăn, tai dài',
    bg: '#EDE1D6', hasId: false, cta: 'Đăng ký PetID', ctaHref: 'add-pet.html' },
  { id: 'coco', name: 'Coco', species: 'Mèo', breed: 'Mướp', age: '1 tuổi', weight: '3,5 kg', code: 'Chưa kích hoạt', sex: 'Đực', birth: '20/06/2025', color: 'Xám vằn', chip: 'Chưa cập nhật', marks: 'Đuôi dài có vằn',
    bg: '#E8EDF1', hasId: false, cta: 'Đăng ký PetID', ctaHref: 'add-pet.html' },
  { id: 'tieu', name: 'Tiêu', species: 'Chó', breed: 'Phốc sóc', age: '2 tuổi', weight: '3 kg', code: 'Chưa kích hoạt', sex: 'Đực', birth: '14/08/2024', color: 'Trắng', chip: 'Chưa cập nhật', marks: 'Lông bông, tai nhỏ',
    bg: '#EDF2E9', hasId: false, cta: 'Đăng ký PetID', ctaHref: 'add-pet.html' },
  { id: 'dau', name: 'Đậu', species: 'Thỏ', breed: 'Tai cụp', age: '1 tuổi', weight: '1,8 kg', code: 'Chưa kích hoạt', sex: 'Cái', birth: '02/03/2025', color: 'Nâu trắng', chip: 'Chưa cập nhật', marks: 'Tai cụp, đốm trắng ở trán',
    bg: '#F1E8DE', hasId: false, cta: 'Đăng ký PetID', ctaHref: 'add-pet.html' },
  { id: 'su', name: 'Su', species: 'Mèo', breed: 'Anh lông dài', age: '3 tuổi', weight: '4,5 kg', code: 'Chưa kích hoạt', sex: 'Cái', birth: '09/09/2023', color: 'Kem', chip: 'Chưa cập nhật', marks: 'Lông dài, mắt vàng',
    bg: '#F4EEE0', hasId: false, cta: 'Đăng ký PetID', ctaHref: 'add-pet.html' }
];

let PETS = [];

function getCurrentUser() {
  try { return JSON.parse(localStorage.getItem(PROFILE_SESSION_KEY)); } catch (e) { return null; }
}
function requireProfileLogin() {
  const returnUrl = location.pathname.split('/').pop() + location.search + location.hash;
  try {
    localStorage.setItem('mypet_return_url', returnUrl);
  } catch (error) {
    console.warn('[MyPet] Không thể lưu trang quay lại sau khi đăng nhập.', error);
  }
  location.replace('login.html');
}
if ($('[data-profile="detail"], [data-profile="add"]') && !getCurrentUser()) {
  $('#main').hidden = true;
  requireProfileLogin();
}
function getPetsKey(userId) {
  return PETS_KEY_PREFIX + userId;
}
function loadPets() {
  const user = getCurrentUser();
  if (!user) { PETS = []; return; }
  const key = getPetsKey(user.id);
  const migrationKey = 'mypet_demo_pets_v2_u1';
  let saved;
  try {
    const stored = localStorage.getItem(key);
    saved = stored === null
      ? [...DEFAULT_PETS, ...(user.id === 'u1' ? OWNER_DEMO_PETS : [])].map((pet) => ({ ...pet }))
      : JSON.parse(stored);
    if (!Array.isArray(saved)) throw new TypeError('Danh sách thú cưng không hợp lệ.');
    const migrate = user.id === 'u1' && localStorage.getItem(migrationKey) !== '1';
    if (migrate && stored !== null) {
      const existingIds = new Set(saved.map((pet) => pet.id));
      saved.push(...OWNER_DEMO_PETS.filter((pet) => !existingIds.has(pet.id)).map((pet) => ({ ...pet })));
    }
    if (stored === null || migrate) localStorage.setItem(key, JSON.stringify(saved));
    if (migrate) localStorage.setItem(migrationKey, '1');
  } catch (error) {
    console.error('[MyPet] Không thể tải hoặc cập nhật danh sách thú cưng.', error);
    showToast('Không thể tải hoặc lưu danh sách thú cưng. Hãy kiểm tra dữ liệu và quyền lưu trữ của trình duyệt.');
    PETS = Array.isArray(saved) ? saved : [];
    return;
  }
  PETS = saved;
}
function savePets() {
  const user = getCurrentUser();
  if (!user) return;
  try { localStorage.setItem(getPetsKey(user.id), JSON.stringify(PETS)); } catch (e) {}
}

// Load pets for current user (seeded from defaults on first access)
loadPets();

// kind: màu nhãn bên trái · due: mức gấp (màu nhãn hạn)
const KIND = { TIÊM: ['#FFF1EC', '#B33A16'], GIUN: ['#FFF4E5', '#7A3E00'], MUA: ['#ECFAF4', '#05603C'], KHÁM: ['#E8EEF5', '#0E2E5C'] };
const DUE = { urgent: ['#FFF1EC', '#B33A16'], soon: ['#FFF4E5', '#7A3E00'], ok: ['#ECFAF4', '#05603C'], later: ['#F2F6F9', '#3D4F68'] };
const TODOS = [
  { id: 1, pet: 'milo', kind: 'TIÊM', title: 'Tiêm nhắc lại vắc xin dại', when: 'Hạn 21/12/2026', due: 'Còn 6 ngày', level: 'urgent', action: 'Đặt lịch', href: 'vet-booking.html?pet=milo' },
  { id: 2, pet: 'mochi', kind: 'GIUN', title: 'Tẩy giun định kỳ', when: 'Hạn 27/12/2026', due: 'Còn 12 ngày', level: 'soon', action: 'Ghi lại', href: 'pet-profile.html?pet=mochi' },
  { id: 3, pet: 'milo', kind: 'MUA', title: 'Hạt khô sắp hết (túi 8 kg)', when: 'Mua lần trước 25/11/2026', due: 'Khoảng 1 tuần', level: 'ok', action: 'Mua lại', href: 'petshop.html', done: true },
  { id: 4, pet: 'mochi', kind: 'KHÁM', title: 'Khám sức khỏe định kỳ', when: 'Gợi ý theo hồ sơ', due: 'Tháng sau', level: 'later', action: 'Đặt lịch', href: 'vet-booking.html?pet=mochi' },
  { id: 5, pet: 'milo', kind: 'GIUN', title: 'Tẩy giun định kỳ', when: 'Hạn 04/01/2027', due: 'Còn 20 ngày', level: 'soon', action: 'Ghi lại', href: 'pet-profile.html?pet=milo#p-vac' },
  { id: 6, pet: 'milo', kind: 'KHÁM', title: 'Khám sức khỏe định kỳ', when: 'Gợi ý theo hồ sơ', due: 'Tháng sau', level: 'later', action: 'Đặt lịch', href: 'vet-booking.html?pet=milo' }
];

const VACCINES = [
  { name: 'Vắc xin dại', date: '21/12/2025', next: '21/12/2026 · còn 6 ngày', place: 'PetHealth Cầu Giấy', status: 'soon', verified: true },
  { name: 'Vắc xin phòng nhiều bệnh (mũi nhắc lại)', date: '02/08/2026', next: '02/08/2027', place: 'PetHealth Cầu Giấy', status: 'ok', verified: true },
  { name: 'Tẩy giun', date: '15/11/2026', next: '15/01/2027', place: 'Tự làm tại nhà', status: 'ok' },
  { name: 'Phòng ve, rận', date: '15/11/2026', next: '—', place: 'Tự làm tại nhà', status: 'done' }
];
const VAC_STATUS = { soon: ['Sắp đến hạn', 'tag--orange'], ok: ['Còn hiệu lực', 'tag--mint'], done: ['Đã xong', 'tag--grey'] };
const DEFAULT_VACCINES = VACCINES.map((item) => ({ ...item }));
const VISITS = [
  { id: 'visit-general', date: '10/11/2026', title: 'Khám tổng quát', place: 'PetHealth Cầu Giấy · BS Nguyễn Minh Anh', note: 'Thể trạng tốt, cân nặng phù hợp', file: 'Xem phiếu khám' },
  { id: 'visit-rabies', date: '02/08/2026', title: 'Tiêm vắc xin dại', place: 'PetHealth Cầu Giấy', note: 'Hẹn tiêm nhắc lại sau 12 tháng', file: 'Xem sổ tiêm' },
  { id: 'visit-skin', date: '19/05/2026', title: 'Khám da', place: 'PetHealth Cầu Giấy · BS Trần Quốc Bảo', note: 'Da ổn định, tiếp tục dưỡng ẩm', file: 'Xem đơn thuốc' }
];
const WEIGHTS = [['T7', 24.5], ['T8', 25.6], ['T9', 26.4], ['T10', 27.1], ['T11', 27.6], ['T12', 28.0]];   // số liệu mẫu
const DOCS = [
  { id: 'vaccination-book', name: 'Sổ tiêm phòng', meta: 'Ảnh · cập nhật 10/11/2026', type: 'ẢNH', bg: '#F6EFD9' },
  { id: 'petid-certificate', name: 'Giấy chứng nhận PetID', meta: 'PDF · cấp 15/01/2026', type: 'PDF', bg: '#ECFAF4' },
  { id: 'origin-document', name: 'Giấy tờ nguồn gốc', meta: 'Giấy nhận nuôi · 02/02/2025', type: 'ẢNH', bg: '#E6EEF8' }
];
const vn = (n) => String(n).replace('.', ',');

/* ---------- 2. VIỆC SẮP TỚI (dùng chung 2 trang) ---------- */
function setupTodos(petFilter) {
  const list = $('#todo-list');
  if (!list) return;
  let filter = petFilter || 'all';

  function paint() {
    const items = TODOS.filter((t) => PETS.some((p) => p.id === t.pet) && (filter === 'all' || t.pet === filter));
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
    }).join('') || '<li class="todo__empty">Không có việc sắp tới cho lựa chọn này.</li>';
    $('#todo-left').textContent = items.filter((t) => !t.done).length;
  }
  list.addEventListener('change', (e) => {
    const t = TODOS.find((x) => x.id === Number(e.target.dataset.id));
    if (!t) return;
    t.done = e.target.checked;   // BACKEND: PATCH /api/todos/{id}
    paint();
  });

  // Bộ lọc theo bé (chỉ có ở trang danh sách)
  const bar = $('#todo-filter');
  if (bar) {
    const opts = [['all', 'Tất cả']].concat(PETS.map((p) => [p.id, p.name]));
    opts.forEach(([value, label]) => {
      const option = document.createElement('option');
      option.value = value;
      option.textContent = label;
      bar.appendChild(option);
    });
    bar.value = filter;
    bar.addEventListener('change', () => {
      filter = bar.value;
      paint();
    });
  }
  paint();
}

/* ---------- 3. TRANG DANH SÁCH ---------- */
if ($('[data-profile="list"]') && getCurrentUser()) {
  $('#pet-grid').insertAdjacentHTML('beforeend', PETS.map((p) => `
    <article class="petc">
      <div class="petc__img ph" style="background:${p.bg}">Ảnh ${esc(p.name)}
        <span class="tag ${p.hasId ? 'tag--mint' : 'tag--orange'}">${p.hasId ? '✓ PetID đã kích hoạt' : 'Chưa có PetID'}</span>
      </div>
      <div class="petc__body">
        <h3>${esc(p.name)}</h3>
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
if ($('[data-profile="detail"]') && getCurrentUser()) {
  const detailId = new URLSearchParams(location.search).get('pet') || 'milo';
  const activePet = PETS.find((pet) => pet.id === detailId);
  const newDemoPet = activePet && OWNER_DEMO_PETS.some((pet) => pet.id === activePet.id);
  if (!activePet) {
    $('.pet-head').hidden = true;
    $('.layout-2col').hidden = true;
    $('#pet-missing').hidden = false;
  } else {
    document.title = `Hồ sơ ${activePet.name} – MyPet`;
    $('#pet-detail-name').textContent = activePet.name;
    $('#pet-detail-breadcrumb').textContent = activePet.name;
    $('#pet-detail-photo').textContent = `Ảnh ${activePet.name}`;
    $('#pet-detail-kind').textContent = `${activePet.species} · ${activePet.breed}`;
    $('#pet-detail-age').textContent = activePet.age;
    $$('[data-pet-detail-weight]').forEach((item) => { item.textContent = activePet.weight; });
    $('#pet-detail-species').textContent = activePet.species;
    $('#pet-detail-breed').textContent = activePet.breed;
    $$('[data-pet-detail-sex]').forEach((item) => { item.textContent = activePet.sex; });
    $('#pet-detail-birth').textContent = `${activePet.birth} · ${activePet.age}`;
    $('#pet-detail-color').textContent = activePet.color;
    $('#pet-detail-chip').textContent = activePet.chip;
    $('#pet-detail-marks').textContent = activePet.marks;
    $('#pet-id-badge').textContent = activePet.hasId ? '✓ PetID đã kích hoạt' : 'Chưa có PetID';
    $('#pet-id-badge').className = `tag ${activePet.hasId ? 'tag--mint' : 'tag--orange'}`;
    $('#pet-tabs').setAttribute('aria-label', `Hồ sơ ${activePet.name}`);
    $('#pet-report-lost').textContent = `Báo mất ${activePet.name}`;
    $('#pet-quick-lost strong').textContent = `Báo mất ${activePet.name}`;
    $('#pet-quick-shop strong').textContent = `Mua đồ hợp với ${activePet.name}`;
    $('#pet-quick-booking').href = `vet-booking.html?pet=${encodeURIComponent(activePet.id)}`;
    $('#pet-quick-transfer').href = `pet-transfer.html?pet=${encodeURIComponent(activePet.id)}`;

    VACCINES.splice(0, VACCINES.length, ...(newDemoPet ? [] : DEFAULT_VACCINES));
    if (newDemoPet) WEIGHTS.length = 0;
    try {
      const savedVaccines = JSON.parse(localStorage.getItem(`mypet_vaccines_${activePet.id}`));
      if (Array.isArray(savedVaccines)) VACCINES.splice(0, VACCINES.length, ...savedVaccines);
    } catch (event) {
      // Use the default mock vaccine list.
    }

    const visibilityKey = `mypet_public_visibility_${activePet.id}`;
    const auditKey = `mypet_public_audit_${activePet.id}`;
    const defaultVisibility = {
      name: true,
      breed: true,
      color: true,
      marks: true,
      chip: false
    };
    let visibility = { ...defaultVisibility };
    let audit = newDemoPet ? [] : [
      { when: '10/11/2026 · 09:40', action: 'Chủ nuôi mở quyền hiển thị công khai' },
      { when: '15/01/2026 · 14:20', action: 'PetID được kích hoạt' }
    ];
    try {
      visibility = { ...defaultVisibility, ...(JSON.parse(localStorage.getItem(visibilityKey)) || {}) };
      const savedAudit = JSON.parse(localStorage.getItem(auditKey));
      if (Array.isArray(savedAudit)) audit = savedAudit;
    } catch (e) {
      // Keep the safe default if browser storage is unavailable.
    }

    function paintVisibility() {
      $('[name="public-name"]').checked = visibility.name;
      $('[name="public-breed"]').checked = visibility.breed;
      $('[name="public-color"]').checked = visibility.color;
      $('[name="public-marks"]').checked = visibility.marks;
      $('[name="public-chip"]').checked = visibility.chip;
    }
    function paintAudit() {
      $('#privacy-audit-list').innerHTML = audit.slice(0, 5).map((item) =>
        `<li><span><strong>${esc(item.action)}</strong>${esc(item.when)}</span></li>`).join('')
        || '<li>Chưa có hoạt động nào.</li>';
    }
    paintVisibility();
    paintAudit();

    $('#privacy-save').addEventListener('click', () => {
      visibility = {
        name: $('[name="public-name"]').checked,
        breed: $('[name="public-breed"]').checked,
        color: $('[name="public-color"]').checked,
        marks: $('[name="public-marks"]').checked,
        chip: $('[name="public-chip"]').checked
      };
      const now = new Date();
      const stamp = `${String(now.getDate()).padStart(2, '0')}/${String(now.getMonth() + 1).padStart(2, '0')}/${now.getFullYear()} · ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
      audit.unshift({ when: stamp, action: 'Chủ nuôi cập nhật quyền hiển thị công khai' });
      try {
        localStorage.setItem(visibilityKey, JSON.stringify(visibility));
        localStorage.setItem(auditKey, JSON.stringify(audit));
      } catch (e) {
        // Browser storage may be unavailable in private or restricted mode.
      }
      paintAudit();
      $('#privacy-status').textContent = 'Đã lưu quyền hiển thị.';
    });

    if (activePet.id === 'milo') {
      const card = $('#found-request-card');
      const list = $('#found-request-list');
      let requests = [];
      try {
        const saved = JSON.parse(localStorage.getItem('mypet_found_requests')) || [];
        requests = saved.filter((request) =>
          !request.petid || request.petid === 'MP25000123');
      } catch (e) {
        requests = [];
      }

      function paintFoundRequests() {
        if (!requests.length) {
          card.hidden = true;
          return;
        }
        card.hidden = false;
        list.innerHTML = requests.map((request) => {
          const status = request.status === 'confirmed'
            ? '<span class="tag tag--mint found-request__status">Đã xác nhận</span>'
            : request.status === 'rejected'
              ? '<span class="tag tag--orange found-request__status">Đã từ chối</span>'
              : request.status === 'reunited'
                ? '<span class="tag tag--mint found-request__status">Đã đoàn tụ</span>'
                : '<span class="tag tag--orange found-request__status">Chờ xác nhận</span>';
          const actions = request.status === 'pending'
            ? `<div class="found-request__actions">
                <button type="button" class="btn btn--primary" data-found-action="confirmed" data-request-id="${esc(request.id)}">Xác nhận</button>
                <button type="button" class="btn btn--outline" data-found-action="rejected" data-request-id="${esc(request.id)}">Từ chối</button>
              </div>`
            : request.status === 'confirmed'
              ? `<div class="found-request__actions"><button type="button" class="btn btn--primary" data-found-action="reunited" data-request-id="${esc(request.id)}">Đánh dấu đoàn tụ</button></div>`
              : '';
          return `
            <article class="found-request">
              ${status}
              <strong>Yêu cầu #${esc(request.id)}</strong>
              <span class="found-request__meta">${esc(request.place || 'Chưa nhập vị trí')} · ${esc(request.foundDate || 'Chưa có ngày')} ${esc(request.foundTime || '')}<br>Bé đang: ${esc(request.keep || 'Chưa cập nhật')}</span>
              ${actions}
            </article>`;
        }).join('');
      }

      paintFoundRequests();
      list.addEventListener('click', (e) => {
        const button = e.target.closest('[data-found-action]');
        if (!button) return;
        requests = requests.map((request) =>
          request.id === button.dataset.requestId
            ? { ...request, status: button.dataset.foundAction }
            : request);
        try {
          const all = JSON.parse(localStorage.getItem('mypet_found_requests')) || [];
          const updated = all.map((request) =>
            request.id === button.dataset.requestId
              ? { ...request, status: button.dataset.foundAction }
              : request);
          localStorage.setItem('mypet_found_requests', JSON.stringify(updated));
        } catch (e) {
          // State remains usable for the current page.
        }
        paintFoundRequests();
        $('#privacy-status').textContent = 'Đã cập nhật yêu cầu người nhặt.';
      });

      const transferCard = $('#transfer-request-card');
      const transferList = $('#transfer-request-list');
      let transfers = [];
      try {
        const saved = JSON.parse(localStorage.getItem('mypet_transfers')) || [];
        transfers = saved.filter((item) =>
          item.petid === 'MP25000123'
          && ['pending-owner-confirmation', 'confirmed', 'cancelled'].includes(item.status));
      } catch (e) {
        transfers = [];
      }

      function paintTransfers() {
        if (!transfers.length) {
          transferCard.hidden = true;
          return;
        }
        transferCard.hidden = false;
        transferList.innerHTML = transfers.map((item) => {
          const status = item.status === 'confirmed'
            ? '<span class="tag tag--mint found-request__status">Đã chuyển chủ</span>'
            : item.status === 'cancelled'
              ? '<span class="tag tag--orange found-request__status">Đã hủy</span>'
              : '<span class="tag tag--orange found-request__status">Chờ xác nhận</span>';
          const actions = item.status === 'pending-owner-confirmation'
            ? `<div class="found-request__actions">
                <button type="button" class="btn btn--primary" data-transfer-action="confirmed" data-transfer-id="${esc(item.id)}">Xác nhận chuyển chủ</button>
                <button type="button" class="btn btn--outline" data-transfer-action="cancelled" data-transfer-id="${esc(item.id)}">Hủy</button>
              </div>`
            : '';
          return `
            <article class="found-request">
              ${status}
              <strong>Yêu cầu ${esc(item.id)}</strong>
              <span class="found-request__meta">Chủ mới: ${esc(item.name)} · ${esc(item.phone)}</span>
              ${actions}
            </article>`;
        }).join('');
      }

      paintTransfers();
      transferList.addEventListener('click', (e) => {
        const button = e.target.closest('[data-transfer-action]');
        if (!button) return;
        transfers = transfers.map((item) =>
          item.id === button.dataset.transferId
            ? { ...item, status: button.dataset.transferAction }
            : item);
        try {
          const all = JSON.parse(localStorage.getItem('mypet_transfers')) || [];
          const updated = all.map((item) =>
            item.id === button.dataset.transferId
              ? { ...item, status: button.dataset.transferAction }
              : item);
          localStorage.setItem('mypet_transfers', JSON.stringify(updated));
        } catch (e) {
          // State remains usable for the current page.
        }
        paintTransfers();
        $('#privacy-status').textContent = 'Đã cập nhật yêu cầu chuyển chủ.';
      });
    }
  }

  if (!activePet) {
    // Stop rendering detail-only content for an unknown pet.
  } else {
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
  function paintVaccines() {
    $('#vac-body').innerHTML = VACCINES.map((v) => `
      <tr><td>${esc(v.name)} ${v.verified ? '<span class="ok-mark" title="Cơ sở thú y xác nhận">✓</span>' : ''}</td>
      <td>${v.date}</td><td>${v.next}</td><td>${esc(v.place)}</td>
      <td><span class="tag ${VAC_STATUS[v.status][1]}">${VAC_STATUS[v.status][0]}</span></td></tr>`).join('')
      || '<tr><td colspan="5">Chưa có mũi tiêm nào.</td></tr>';
    const dueCount = VACCINES.filter((v) => v.status === 'soon').length;
    $('#pet-vaccine-summary').textContent = dueCount ? `${dueCount} sắp đến hạn` : 'Không có lịch sắp đến hạn';
  }
  paintVaccines();

  const vaccineForm = $('#add-vaccine-form');
  $('#add-vaccine-toggle').addEventListener('click', () => {
    vaccineForm.hidden = !vaccineForm.hidden;
    $('#add-vaccine-toggle').setAttribute('aria-expanded', String(!vaccineForm.hidden));
    if (!vaccineForm.hidden) vaccineForm.elements.name.focus();
  });
  $('#add-vaccine-cancel').addEventListener('click', () => {
    vaccineForm.reset();
    $('#add-vaccine-error').textContent = '';
    vaccineForm.hidden = true;
    $('#add-vaccine-toggle').setAttribute('aria-expanded', 'false');
  });
  vaccineForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = vaccineForm.elements.name.value;
    const dateInput = vaccineForm.elements.date.value;
    const place = vaccineForm.elements.place.value.trim();
    if (!name || !dateInput) {
      $('#add-vaccine-error').textContent = 'Vui lòng nhập loại vắc xin và ngày thực hiện.';
      (name ? vaccineForm.elements.date : vaccineForm.elements.name).focus();
      return;
    }
    const [year, month, day] = dateInput.split('-');
    const record = {
      name,
      date: `${day}/${month}/${year}`,
      next: 'Chưa đặt hạn nhắc lại',
      place: place || 'Chưa ghi nơi thực hiện',
      status: 'ok',
      verified: false
    };
    VACCINES.unshift(record);
    try {
      localStorage.setItem(`mypet_vaccines_${activePet.id}`, JSON.stringify(VACCINES));
    } catch (event) {
      // The page state remains usable for the current session.
    }
    paintVaccines();
    vaccineForm.reset();
    $('#add-vaccine-error').textContent = '';
    vaccineForm.hidden = true;
    $('#add-vaccine-toggle').setAttribute('aria-expanded', 'false');
    showToast('Đã thêm mũi tiêm vào hồ sơ demo.');
  });
  $('#visit-list').innerHTML = (newDemoPet ? [] : VISITS).map((v) => `
    <li><time>${v.date}</time><div><strong>${esc(v.title)}</strong><span>${esc(v.place)}</span><span>${esc(v.note)}</span></div>
    <a class="link-strong" href="pet-document.html?id=${esc(v.id)}&pet=${esc(activePet.id)}">${v.file}</a></li>`).join('')
    || '<li>Chưa có lịch sử khám.</li>';

  function paintWeights() {
    $('#weight-empty').hidden = WEIGHTS.length > 0;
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

  $('#doc-grid').insertAdjacentHTML('afterbegin', (newDemoPet ? [] : DOCS).map((d) => `
    <a class="doc" href="pet-document.html?id=${esc(d.id)}&pet=${esc(activePet.id)}"><span class="doc__thumb" style="background:${d.bg}">${d.type}</span>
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
    const link = `${location.origin}${location.pathname}?pet=${encodeURIComponent(activePet.id)}&share=24h`;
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

  setupTodos(activePet.id);
  if (location.hash === '#p-vac') selectTab($('#t-vac'));
  }
}

/* ---------- 5. TRANG XEM TÀI LIỆU ---------- */
if ($('[data-profile="document"]')) {
  const params = new URLSearchParams(location.search);
  const petId = params.get('pet') || 'milo';
  const documentId = params.get('id');
  const pet = PETS.find((item) => item.id === petId);
  const documentInfo = DOCS.find((item) => item.id === documentId)
    || VISITS.find((item) => item.id === documentId);

  if (!pet || !documentInfo) {
    $('.document-layout').hidden = true;
    $('#document-missing').hidden = false;
  } else {
    $('#document-pet-link').textContent = pet.name;
    $('#document-pet-link').href = `pet-profile.html?pet=${pet.id}`;
    $('#document-title').textContent = documentInfo.name || documentInfo.title;
    $('#document-meta').textContent = documentInfo.meta || `${documentInfo.date} · ${documentInfo.place}`;
    $('#document-type').textContent = documentInfo.type || 'HỒ SƠ THÚ CƯNG';
    $('#document-pet-info').innerHTML = [
      ['Thú cưng', pet.name],
      ['Loài', pet.species],
      ['Giống', pet.breed],
      ['PetID', pet.code],
      ['Cập nhật', documentInfo.meta ? documentInfo.meta : documentInfo.date]
    ].map(([label, value]) => `<dt>${esc(label)}</dt><dd>${esc(value)}</dd>`).join('');

    if (VISITS.some((item) => item.id === documentId)) {
      const visit = VISITS.find((item) => item.id === documentId);
      $('#document-paper').innerHTML = `
        <div class="document-paper__title">MyPet · Phiếu chăm sóc thú cưng</div>
        <dl class="document-paper__grid">
          <dt>Thú cưng</dt><dd>${esc(pet.name)}</dd>
          <dt>Ngày</dt><dd>${esc(visit.date)}</dd>
          <dt>Cơ sở</dt><dd>${esc(visit.place)}</dd>
          <dt>Nội dung</dt><dd>${esc(visit.title)}</dd>
          <dt>Kết luận</dt><dd>${esc(visit.note)}</dd>
        </dl>
        <div class="document-paper__footer">Tài liệu minh họa · Không thay thế hồ sơ y khoa thật</div>`;
    } else {
      $('#document-paper').innerHTML = `
        <div class="document-paper__title">${esc(documentInfo.name)}</div>
        <dl class="document-paper__grid">
          <dt>Thú cưng</dt><dd>${esc(pet.name)}</dd>
          <dt>Mã PetID</dt><dd>${esc(pet.code)}</dd>
          <dt>Loài / Giống</dt><dd>${esc(pet.species)} / ${esc(pet.breed)}</dd>
          <dt>Thông tin</dt><dd>${esc(documentInfo.meta)}</dd>
        </dl>
        <div class="document-paper__footer">Tài liệu minh họa · Bản demo không thay thế tài liệu gốc</div>`;
    }

    $('#document-print').addEventListener('click', () => window.print());
    $('#document-download').addEventListener('click', () => {
      const content = `${$('#document-title').textContent}\n${pet.name}\n${$('#document-meta').textContent}`;
      const url = URL.createObjectURL(new Blob([content], { type: 'text/plain;charset=utf-8' }));
      const link = document.createElement('a');
      link.href = url;
      link.download = `${documentId || 'mypet-document'}.txt`;
      link.click();
      URL.revokeObjectURL(url);
    });
  }
}

/* ---------- 6. TRANG CHUYỂN CHỦ PETID ---------- */
if ($('[data-profile="transfer"]')) {
  const form = $('#transfer-form');
  const petParam = new URLSearchParams(location.search).get('pet');
  if (petParam === 'milo') $('#transfer-petid').value = 'MP25000123';
  if (petParam === 'mochi') $('#transfer-petid').value = 'MP25000124';

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = form.name.value.trim();
    const phone = form.phone.value.trim().replace(/[\s.-]/g, '');
    const consent = form.consent.checked;
    let message = '';
    if (!name) message = 'Vui lòng nhập họ tên chủ mới.';
    else if (!/^0\d{9}$/.test(phone)) message = 'Số điện thoại chủ mới cần 10 chữ số, bắt đầu bằng 0.';
    else if (!consent) message = 'Vui lòng xác nhận đã bàn giao thông tin thú cưng.';
    if (message) {
      $('#transfer-error').textContent = message;
      (name ? form.phone : form.name).focus();
      return;
    }
    $('#transfer-error').textContent = '';
    const transfer = {
      id: `TF${String(Date.now()).slice(-8)}`,
      petid: form.petid.value,
      name,
      phone,
      note: form.note.value.trim(),
      status: 'pending-owner-confirmation',
      createdAt: new Date().toISOString()
    };
    try {
      const saved = JSON.parse(localStorage.getItem('mypet_transfers')) || [];
      localStorage.setItem('mypet_transfers', JSON.stringify([transfer, ...saved].slice(0, 20)));
    } catch (e) {
      // Keep the demo success state usable.
    }
    form.hidden = true;
    $('.transfer-info').hidden = true;
    $('.transfer-layout').hidden = true;
    $('#transfer-done').hidden = false;
    $('#transfer-done-text').textContent = `Yêu cầu ${transfer.id} đã được tạo. Chủ mới cần xác nhận qua số điện thoại trong quy trình demo.`;
    $('#transfer-done h2').focus();
  });
}

/* ---------- 7. TRANG TẠO HỒ SƠ (4 bước, yêu cầu đăng nhập) ---------- */
if ($('[data-profile="add"]')) {
  (function () {
    const user = getCurrentUser();
    if (!user) {
      return;
    }
    const form = $('#pet-form');
    if (!form) return;
    const steps = $$('.rstep', form);
    if (!steps.length) return;
    let current = 0;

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
    if (!sp) return;
    const wild = ['bosat', 'khac'].includes(sp.value);
    $('#wild-box').hidden = !wild;
    $('#breed-field').hidden = wild;
    $('#breed-input').placeholder = sp.dataset.hint || '';
    const now = form.petid.value === 'now';
    $('#tag-box').hidden = !now;
    $('#btn-submit').disabled = !form.agree.checked;

    const name = form.petName.value.trim();
    const label = sp.closest('label').textContent.replace(sp.closest('label').querySelector('.sp-card__dot').textContent, '').trim();
    $('#pv-name').textContent = name || 'Chưa nhập tên bé';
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
    const now = form.petid.value === 'now';
    if (now && form.tag.checked) Cart.add(1);   // thẻ QR vào giỏ Petshop (demo)

    // Tạo hồ sơ bé mới và lưu vào danh sách của người dùng hiện tại
    const sp = $('input[name="species"]:checked');
    if (!sp) { showToast('Vui lòng chọn loài thú cưng.'); return; }
    const newPet = {
      id: 'pet-' + Date.now(),
      name: form.petName.value.trim(),
      species: sp.closest('label').textContent.trim().replace(sp.closest('label').querySelector('.sp-card__dot').textContent, '').trim(),
      breed: form.breed.value || 'Lai / không rõ',
      age: form.birth ? (() => {
        const d = new Date(form.birth.value);
        const now2 = new Date();
        const y = now2.getFullYear() - d.getFullYear();
        const m = now2.getMonth() - d.getMonth();
        return y > 0 ? y + ' tuổi' : m > 0 ? m + ' tháng' : 'Vừa sinh';
      })() : 'Chưa ghi',
      weight: form.weight.value ? form.weight.value.trim() + ' kg' : 'Chưa cập nhật',
      code: now ? 'Đang cấp…' : 'Chưa đăng ký',
      sex: form.gender.value,
      birth: form.birth.value || 'Chưa ghi',
      color: form.color.value || 'Chưa ghi',
      chip: form.chip.value || 'Chưa cập nhật',
      marks: form.marks.value || 'Chưa ghi',
      bg: sp.dataset.bg || '#EDE6F5',
      hasId: now,
      cta: now ? 'Xem hồ sơ' : 'Đăng ký PetID',
      ctaHref: now ? 'pet-profile.html?pet=' + ('pet-' + Date.now()) : 'add-pet.html'
    };
    PETS.push(newPet);
    savePets();

    $('#done-name').textContent = newPet.name;
    $('#done-text').textContent = now
      ? `Mã PetID và thẻ QR đã sẵn sàng trong hồ sơ.${form.tag.checked ? ' Thẻ đeo QR đã được thêm vào giỏ hàng Petshop.' : ''} Bạn có thể bổ sung sổ tiêm và giấy tờ bất cứ lúc nào.`
      : 'Hồ sơ đã lưu. Khi cần, đăng ký PetID ngay trong trang hồ sơ của bé.';
    form.hidden = true;
    $('#report-aside').hidden = true;
    $('#report-done').hidden = false;
    $('#report-done h1').focus();
  });
  showStep(0);
  })();
}
