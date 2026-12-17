/* =========================================================
   HỒ SƠ THÚ CƯNG – TƯƠNG TÁC (dùng cho 3 trang)
   account-profile.html (danh sách) · pet-profile.html (hồ sơ 1 bé) · add-pet.html (tạo hồ sơ 5 bước)
   Header/footer, $, esc, showToast… lấy từ assets/js/core/layout.js.
   Dữ liệu minh họa và lưu trữ nằm trong assets/js/features/profile/.
   1. Dữ liệu mẫu       3. Trang danh sách     5. Trang tạo hồ sơ
   2. Việc sắp tới      4. Trang hồ sơ 1 bé
   ========================================================= */

/* ---------- 1. PHIÊN VÀ LƯU TRỮ ---------- */
const PROFILE_SESSION_KEY = 'mypet_session';
let PETS = [];
let petsLoadFailed = false;
let petsUserId = null;

function getCurrentUser() {
  try {
    const user = JSON.parse(localStorage.getItem(PROFILE_SESSION_KEY));
    return user && typeof user.id === 'string' && user.id ? user : null;
  } catch (error) {
    console.warn('[MyPet] Không thể đọc phiên đăng nhập.', error);
    return null;
  }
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
if ($('[data-profile="detail"], [data-profile="add"], [data-profile="transfer"]') && !getCurrentUser()) {
  $('#main').hidden = true;
  requireProfileLogin();
}
function loadPets() {
  const user = getCurrentUser();
  if (!user) { PETS = []; return; }
  petsUserId = user.id;
  let saved;
  try {
    const data = ProfileStorage.readPets(user);
    saved = data.pets;
    ProfileStorage.initializePets(user, data);
  } catch (error) {
    console.error('[MyPet] Không thể tải hoặc cập nhật danh sách thú cưng.', error);
    showToast('Không thể tải hoặc lưu danh sách thú cưng. Hãy kiểm tra dữ liệu và quyền lưu trữ của trình duyệt.');
    petsLoadFailed = true;
    PETS = Array.isArray(saved) ? saved : [];
    return;
  }
  PETS = saved;
}
function savePets(pets) {
  const user = getCurrentUser();
  if (!user || user.id !== petsUserId || petsLoadFailed) {
    showToast('Không thể lưu hồ sơ. Hãy đăng nhập lại hoặc kiểm tra dữ liệu đã lưu.');
    return false;
  }
  try {
    ProfileStorage.savePets(user, pets);
    PETS = pets;
    return true;
  } catch (error) {
    console.error('[MyPet] Không thể lưu danh sách thú cưng.', error);
    showToast('Không thể lưu hồ sơ thú cưng. Hãy kiểm tra quyền lưu trữ của trình duyệt.');
    return false;
  }
}

// Load pets for current user (seeded from defaults on first access)
loadPets();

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
  $('#pet-grid').insertAdjacentHTML('beforeend', PETS.map((p) => {
    const photo = PetDemoImages.get(p);
    return `
    <article class="petc">
      <div class="petc__img ph" style="background:${p.bg}">Ảnh ${esc(p.name)}
        ${PetDemoImages.image(photo)}
        <span class="tag ${p.hasId ? 'tag--mint' : 'tag--orange'}">${p.hasId ? '✓ PetID đã kích hoạt' : 'Chưa có PetID'}</span>
      </div>
      <div class="petc__body">
        ${PetDemoImages.credit(photo)}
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
    </article>`;
  }).join(''));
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
    const photo = PetDemoImages.get(activePet);
    $('#pet-detail-photo').insertAdjacentHTML('beforeend', PetDemoImages.image(photo));
    $('#pet-detail-photo-credit').innerHTML = PetDemoImages.credit(photo);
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
    $('#pet-edit-link').href = `add-pet.html?edit=${encodeURIComponent(activePet.id)}`;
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

    const auditKey = `mypet_public_audit_${activePet.id}`;
    let visibility;
    let privacyLoadFailed = false;
    let audit = newDemoPet ? [] : [
      { when: '10/11/2026 · 09:40', action: 'Chủ nuôi mở quyền hiển thị công khai' },
      { when: '15/01/2026 · 14:20', action: 'PetID được kích hoạt' }
    ];
    try {
      visibility = LostStorage.readPetVisibility(activePet.id);
    } catch (error) {
      console.error('[MyPet] Không thể tải quyền hiển thị PetID.', error);
      visibility = { name: false, breed: false, color: false, marks: false, chip: false };
      privacyLoadFailed = true;
    }
    try {
      const savedAudit = JSON.parse(localStorage.getItem(auditKey));
      if (Array.isArray(savedAudit)) audit = savedAudit;
      else if (savedAudit !== null) throw new TypeError('Nhật ký quyền hiển thị không hợp lệ.');
    } catch (error) {
      console.error('[MyPet] Không thể tải nhật ký quyền hiển thị.', error);
      privacyLoadFailed = true;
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
    if (privacyLoadFailed) {
      ['name', 'breed', 'color', 'marks', 'chip'].forEach((field) => {
        $(`[name="public-${field}"]`).disabled = true;
      });
      $('#privacy-save').disabled = true;
      $('#privacy-status').textContent = 'Không thể tải quyền hiển thị hoặc nhật ký. Hãy kiểm tra dữ liệu và tải lại trang.';
    }

    $('#privacy-save').addEventListener('click', () => {
      const updatedVisibility = {
        name: $('[name="public-name"]').checked,
        breed: $('[name="public-breed"]').checked,
        color: $('[name="public-color"]').checked,
        marks: $('[name="public-marks"]').checked,
        chip: $('[name="public-chip"]').checked
      };
      const now = new Date();
      const stamp = `${String(now.getDate()).padStart(2, '0')}/${String(now.getMonth() + 1).padStart(2, '0')}/${now.getFullYear()} · ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
      try {
        LostStorage.savePetVisibility(activePet.id, updatedVisibility);
      } catch (error) {
        console.error('[MyPet] Không thể lưu quyền hiển thị PetID.', error);
        $('#privacy-status').textContent = 'Không thể lưu quyền hiển thị. Hãy kiểm tra quyền lưu trữ.';
        return;
      }
      visibility = updatedVisibility;
      const updatedAudit = [{ when: stamp, action: 'Chủ nuôi cập nhật quyền hiển thị công khai' }, ...audit];
      try {
        localStorage.setItem(auditKey, JSON.stringify(updatedAudit));
      } catch (error) {
        console.error('[MyPet] Không thể lưu nhật ký quyền hiển thị.', error);
        $('#privacy-status').textContent = 'Đã lưu quyền hiển thị nhưng không thể lưu nhật ký.';
        return;
      }
      audit = updatedAudit;
      paintAudit();
      $('#privacy-status').textContent = 'Đã lưu quyền hiển thị.';
    });

    if (activePet.hasId && /^MP\d{8,12}$/.test(activePet.code)) {
      const card = $('#found-request-card');
      const list = $('#found-request-list');
      let requests = null;
      try {
        const saved = LostStorage.loadRequests();
        requests = saved.filter((request) =>
          request.petid === activePet.code || (!request.petid && activePet.id === 'milo'));
      } catch (error) {
        console.error('[MyPet] Không thể tải báo tìm thấy.', error);
        showToast('Không thể tải báo tìm thấy. Hãy kiểm tra dữ liệu và quyền lưu trữ.');
      }

      function paintFoundRequests() {
        if (!requests) {
          card.hidden = false;
          list.innerHTML = '<p role="alert">Không thể tải báo tìm thấy. Hãy kiểm tra dữ liệu và tải lại trang.</p>';
          return;
        }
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
        try {
          const all = LostStorage.loadRequests();
          if (!all.some((request) => request.id === button.dataset.requestId)) {
            requests = all.filter((request) => request.petid === activePet.code || (!request.petid && activePet.id === 'milo'));
            paintFoundRequests();
            $('#privacy-status').textContent = 'Không tìm thấy yêu cầu. Danh sách đã được cập nhật.';
            return;
          }
          const updated = all.map((request) =>
            request.id === button.dataset.requestId
              ? { ...request, status: button.dataset.foundAction }
              : request);
          LostStorage.saveRequests(updated);
          requests = updated.filter((request) => request.petid === activePet.code || (!request.petid && activePet.id === 'milo'));
        } catch (error) {
          console.error('[MyPet] Không thể cập nhật báo tìm thấy.', error);
          showToast('Không thể cập nhật báo tìm thấy. Hãy kiểm tra dữ liệu và quyền lưu trữ.');
          $('#privacy-status').textContent = 'Không thể cập nhật yêu cầu người nhặt.';
          return;
        }
        paintFoundRequests();
        $('#privacy-status').textContent = 'Đã cập nhật yêu cầu người nhặt.';
      });

      const transferCard = $('#transfer-request-card');
      const transferList = $('#transfer-request-list');
      let transfers = null;
      try {
        const stored = localStorage.getItem('mypet_transfers');
        const saved = stored === null ? [] : JSON.parse(stored);
        if (!Array.isArray(saved)) throw new TypeError('Danh sách chuyển chủ không hợp lệ.');
        transfers = saved.filter((item) =>
          item.petid === activePet.code
          && ['pending-owner-confirmation', 'confirmed', 'cancelled'].includes(item.status));
      } catch (error) {
        console.error('[MyPet] Không thể tải yêu cầu chuyển chủ.', error);
      }

      function paintTransfers() {
        if (!transfers) {
          transferCard.hidden = false;
          transferList.textContent = 'Không thể tải yêu cầu chuyển chủ. Hãy kiểm tra dữ liệu và tải lại trang.';
          return;
        }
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
        const user = getCurrentUser();
        if (!user || user.id !== petsUserId || petsLoadFailed) {
          $('#privacy-status').textContent = 'Không thể cập nhật yêu cầu. Hãy đăng nhập lại và tải lại trang.';
          return;
        }
        try {
          const stored = localStorage.getItem('mypet_transfers');
          const all = stored === null ? [] : JSON.parse(stored);
          if (!Array.isArray(all)) throw new TypeError('Danh sách chuyển chủ không hợp lệ.');
          if (!all.some((item) => item.id === button.dataset.transferId && item.petid === activePet.code && item.status === 'pending-owner-confirmation')) {
            $('#privacy-status').textContent = 'Yêu cầu không còn chờ xác nhận. Hãy tải lại trang.';
            return;
          }
          const updated = all.map((item) =>
            item.id === button.dataset.transferId && item.petid === activePet.code
              ? { ...item, status: button.dataset.transferAction }
              : item);
          localStorage.setItem('mypet_transfers', JSON.stringify(updated));
          transfers = updated.filter((item) => item.petid === activePet.code
            && ['pending-owner-confirmation', 'confirmed', 'cancelled'].includes(item.status));
        } catch (error) {
          console.error('[MyPet] Không thể cập nhật yêu cầu chuyển chủ.', error);
          $('#privacy-status').textContent = 'Không thể cập nhật yêu cầu chuyển chủ. Hãy kiểm tra dữ liệu và thử lại.';
          return;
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
    $('#pet-tabs').scrollIntoView({ behavior: UserSettings.scrollBehavior(), block: 'start' });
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
  const select = $('#transfer-petid');
  const error = $('#transfer-error');
  const petParam = new URLSearchParams(location.search).get('pet');
  const eligible = (pets) => pets.filter((pet) => pet && pet.hasId === true
    && typeof pet.code === 'string' && /^MP\d{8,12}$/.test(pet.code)
    && typeof pet.name === 'string' && pets.filter((item) => item && item.code === pet.code).length === 1);
  const transferablePets = eligible(PETS);
  const placeholder = document.createElement('option');
  placeholder.value = '';
  placeholder.textContent = 'Chọn thú cưng có PetID';
  select.appendChild(placeholder);
  transferablePets.forEach((pet) => {
    const option = document.createElement('option');
    option.value = pet.code;
    option.textContent = `${pet.name} · ${pet.code}`;
    select.appendChild(option);
  });
  if (petParam) {
    const selectedPet = transferablePets.find((pet) => pet.id === petParam);
    if (selectedPet) select.value = selectedPet.code;
    else error.textContent = 'Thú cưng được chọn chưa có PetID hợp lệ. Hãy chọn thú cưng khác.';
  } else if (transferablePets.length) {
    select.value = transferablePets[0].code;
  }
  if (petsLoadFailed || !transferablePets.length) {
    select.disabled = true;
    $('#transfer-submit').disabled = true;
    error.textContent = petsLoadFailed ? 'Không thể tải danh sách thú cưng. Hãy kiểm tra dữ liệu và tải lại trang.' : 'Chưa có thú cưng nào có PetID hợp lệ để chuyển chủ.';
  }
  select.addEventListener('change', () => { error.textContent = ''; });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = form.name.value.trim();
    const phone = form.phone.value.trim().replace(/[\s.-]/g, '');
    const consent = form.consent.checked;
    let message = '';
    if (!select.value) message = 'Vui lòng chọn thú cưng có PetID hợp lệ.';
    else if (!name) message = 'Vui lòng nhập họ tên chủ mới.';
    else if (!/^0\d{9}$/.test(phone)) message = 'Số điện thoại chủ mới cần 10 chữ số, bắt đầu bằng 0.';
    else if (!consent) message = 'Vui lòng xác nhận đã bàn giao thông tin thú cưng.';
    if (message) {
      error.textContent = message;
      (!select.value ? select : !name ? form.name : !/^0\d{9}$/.test(phone) ? form.phone : form.consent).focus();
      return;
    }
    const user = getCurrentUser();
    if (!user || user.id !== petsUserId || petsLoadFailed) {
      error.textContent = 'Không thể gửi yêu cầu. Hãy đăng nhập lại và tải lại trang.';
      return;
    }
    try {
      const selectedPet = transferablePets.find((pet) => pet.code === select.value);
      const current = ProfileStorage.readPets(user);
      if (!selectedPet || current.isNew || !eligible(current.pets).some((pet) => pet.id === selectedPet.id && pet.code === select.value)) {
        error.textContent = 'PetID không còn hợp lệ trong hồ sơ. Hãy tải lại trang.';
        return;
      }
    } catch (storageError) {
      console.error('[MyPet] Không thể kiểm tra PetID để chuyển chủ.', storageError);
      error.textContent = 'Không thể kiểm tra PetID. Hãy kiểm tra dữ liệu và thử lại.';
      return;
    }
    error.textContent = '';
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
      const stored = localStorage.getItem('mypet_transfers');
      const saved = stored === null ? [] : JSON.parse(stored);
      if (!Array.isArray(saved)) throw new TypeError('Danh sách chuyển chủ không hợp lệ.');
      localStorage.setItem('mypet_transfers', JSON.stringify([transfer, ...saved].slice(0, 20)));
    } catch (storageError) {
      console.error('[MyPet] Không thể lưu yêu cầu chuyển chủ.', storageError);
      error.textContent = 'Không thể lưu yêu cầu chuyển chủ. Hãy kiểm tra dữ liệu và thử lại.';
      return;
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
    const params = new URLSearchParams(location.search);
    const isEdit = params.has('edit');
    const editId = params.get('edit');
    function validPetList(pets) {
      return pets.every((pet) => pet && typeof pet === 'object' && !Array.isArray(pet)
        && typeof pet.id === 'string' && pet.id)
        && new Set(pets.map((pet) => pet.id)).size === pets.length;
    }
    const invalidPets = isEdit && !validPetList(PETS);
    const matches = isEdit && !invalidPets ? PETS.filter((pet) => pet.id === editId) : [];
    if (isEdit && (petsLoadFailed || invalidPets || matches.length !== 1)) {
      $('.report-layout').hidden = true;
      $('#pet-edit-missing').hidden = false;
      $('#pet-edit-error').textContent = petsLoadFailed || invalidPets
        ? 'Không thể tải dữ liệu thú cưng. Hãy kiểm tra dữ liệu và tải lại trang.'
        : 'Không tìm thấy thú cưng trong hồ sơ của bạn.';
      return;
    }
    const originalPet = isEdit ? { ...matches[0] } : null;
    const steps = $$('.rstep', form).slice(0, isEdit ? 2 : undefined);
    if (!steps.length) return;
    let current = 0;
    let initialEditValues;

    function speciesLabel(input) {
      const label = input.closest('label');
      return label.textContent.replace(label.querySelector('.sp-card__dot').textContent, '').trim();
    }

    function editValues() {
      return {
        species: $('input[name="species"]:checked', form).value,
        wildName: form.wildName.value.trim(),
        breed: form.breed.value.trim(),
        name: form.petName.value.trim(),
        sex: form.gender.value,
        birth: form.birth.value,
        weight: form.weight.value.trim(),
        color: form.color.value.trim(),
        chip: form.chip.value.trim(),
        marks: form.marks.value.trim()
      };
    }

    if (isEdit) {
      document.title = `Sửa hồ sơ ${originalPet.name} – MyPet`;
      $('.breadcrumb [aria-current="page"]').textContent = 'Sửa hồ sơ thú cưng';
      $('.report__title', form).textContent = `Sửa hồ sơ ${originalPet.name}`;
      $('#stepper').classList.add('stepper--edit');
      $$('#stepper li').slice(2).forEach((item) => { item.hidden = true; });
      $('#avatar-up').hidden = true;
      $('#btn-submit').textContent = 'Lưu thay đổi';
      const speciesInputs = $$('input[name="species"]', form);
      const matchingSpecies = speciesInputs.find((input) => speciesLabel(input) === originalPet.species);
      const chosenSpecies = matchingSpecies || speciesInputs.find((input) => input.value === 'khac');
      chosenSpecies.checked = true;
      if (!matchingSpecies) form.wildName.value = originalPet.species || '';
      form.breed.value = originalPet.breed === 'Lai / không rõ' ? '' : originalPet.breed || '';
      form.petName.value = originalPet.name || '';
      form.gender.value = originalPet.sex || '';
      const birth = String(originalPet.birth || '');
      const dateParts = birth.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
      form.birth.value = dateParts ? `${dateParts[3]}-${dateParts[2]}-${dateParts[1]}` : birth;
      const today = new Date();
      form.birth.max = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
      const weight = String(originalPet.weight || '').replace(/\s*kg\s*$/i, '').trim();
      form.weight.value = /^\d+(?:[.,]\d+)?$/.test(weight) ? weight : '';
      form.color.value = originalPet.color === 'Chưa ghi' ? '' : originalPet.color || '';
      form.chip.value = originalPet.chip === 'Chưa cập nhật' ? '' : originalPet.chip || '';
      form.marks.value = originalPet.marks === 'Chưa ghi' ? '' : originalPet.marks || '';
      initialEditValues = editValues();
    }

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
    window.scrollTo({ top: 0, behavior: UserSettings.scrollBehavior() });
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
    $('#btn-submit').disabled = !isEdit && !form.agree.checked;

    const name = form.petName.value.trim();
    const label = speciesLabel(sp);
    $('#pv-name').textContent = name || 'Chưa nhập tên bé';
    $('#pv-info').textContent = `${label} · ${form.gender.value || 'Chưa chọn giới tính'}`;
    $('#pv-img').style.backgroundColor = sp.dataset.bg;
    $('#pv-img').style.backgroundImage = avatarUrl ? `url("${avatarUrl}")` : '';
    $('#pv-img').textContent = avatarUrl ? '' : 'Ảnh';
    $('#pv-id').textContent = isEdit ? (originalPet.code || 'Chưa đăng ký') : now ? 'Mã được cấp khi hoàn tất' : 'Chưa đăng ký';
    const filled = isEdit ? current + 1 : [true, !!name, $$('[data-vac]:checked').length > 0 || !!form.allergy.value.trim(), current === steps.length - 1 && now].filter(Boolean).length;
    const pct = Math.round((filled / steps.length) * 100);
    $('#pv-progress').textContent = `${pct}%`;
    $('#pv-bar').style.width = `${pct}%`;
  }
  form.addEventListener('input', paint);
  form.addEventListener('change', paint);

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (isEdit && current !== steps.length - 1) return;
    if (!stepValid()) return;
    if (isEdit) {
      const values = editValues();
      if (!values.name) { showToast('Vui lòng nhập tên thú cưng.'); form.petName.focus(); return; }
      if (values.weight && !/^\d+(?:[.,]\d+)?$/.test(values.weight)) {
        showToast('Vui lòng nhập cân nặng hợp lệ.');
        form.weight.focus();
        return;
      }
      if (!getCurrentUser() || getCurrentUser().id !== user.id || petsLoadFailed) {
        showToast('Không thể lưu hồ sơ. Hãy đăng nhập lại hoặc kiểm tra dữ liệu đã lưu.');
        return;
      }
      let latestPets;
      try {
        latestPets = ProfileStorage.readPets(user).pets;
        if (!validPetList(latestPets)) throw new TypeError('Danh sách thú cưng không hợp lệ.');
      } catch (error) {
        console.error('[MyPet] Không thể tải thú cưng để cập nhật.', error);
        showToast('Không thể tải thú cưng đã lưu. Hãy kiểm tra dữ liệu và thử lại.');
        return;
      }
      const currentMatches = latestPets.filter((pet) => pet.id === editId);
      if (currentMatches.length !== 1 || JSON.stringify(currentMatches[0]) !== JSON.stringify(originalPet)) {
        showToast('Hồ sơ thú cưng đã thay đổi hoặc không còn tồn tại. Hãy tải lại trang.');
        return;
      }
      const updatedPet = { ...originalPet };
      if (values.species !== initialEditValues.species || values.wildName !== initialEditValues.wildName) {
        const selected = $('input[name="species"]:checked', form);
        updatedPet.species = ['bosat', 'khac'].includes(selected.value) && values.wildName
          ? values.wildName : speciesLabel(selected);
        updatedPet.bg = selected.dataset.bg || originalPet.bg;
      }
      if (values.breed !== initialEditValues.breed) updatedPet.breed = values.breed || 'Lai / không rõ';
      if (values.name !== initialEditValues.name) updatedPet.name = values.name;
      if (values.sex !== initialEditValues.sex) updatedPet.sex = values.sex;
      if (values.birth !== initialEditValues.birth) {
        updatedPet.birth = values.birth || 'Chưa ghi';
        updatedPet.age = values.birth ? (() => {
          const date = new Date(`${values.birth}T00:00:00`);
          const today = new Date();
          let months = (today.getFullYear() - date.getFullYear()) * 12 + today.getMonth() - date.getMonth();
          if (today.getDate() < date.getDate()) months--;
          return months >= 12 ? `${Math.floor(months / 12)} tuổi` : months > 0 ? `${months} tháng` : 'Vừa sinh';
        })() : 'Chưa ghi';
      }
      if (values.weight !== initialEditValues.weight) updatedPet.weight = values.weight ? `${values.weight} kg` : 'Chưa cập nhật';
      if (values.color !== initialEditValues.color) updatedPet.color = values.color || 'Chưa ghi';
      if (values.chip !== initialEditValues.chip) updatedPet.chip = values.chip || 'Chưa cập nhật';
      if (values.marks !== initialEditValues.marks) updatedPet.marks = values.marks || 'Chưa ghi';
      if (!savePets(latestPets.map((pet) => pet.id === editId ? updatedPet : pet))) return;
      $('#done-name').textContent = updatedPet.name;
      $('#report-done h1').firstChild.textContent = 'Đã lưu hồ sơ cho ';
      $('#done-text').textContent = 'Thông tin đã được lưu trên trình duyệt này.';
      $('#report-done a[href="pet-profile.html"]').href = `pet-profile.html?pet=${encodeURIComponent(editId)}`;
      form.hidden = true;
      $('#report-aside').hidden = true;
      $('#report-done').hidden = false;
      $('#report-done h1').focus();
      return;
    }
    const now = form.petid.value === 'now';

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
    if (!savePets([...PETS, newPet])) return;
    if (now && form.tag.checked) Cart.add(1);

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
