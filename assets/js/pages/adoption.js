function getCurrentUser() {
  try { return JSON.parse(localStorage.getItem(SESSION_KEY)); } catch (e) { return null; }
}
function requireLogin(returnUrl) {
  if (!getCurrentUser()) {
    localStorage.setItem('mypet_return_url', returnUrl || location.pathname);
    location.href = 'login.html';
  }
}

function loadAdoptionPosts() {
  try {
    return AdoptionStorage.loadPosts();
  } catch (error) {
    console.error('[MyPet] Không thể tải tin nhận nuôi.', error);
    showToast('Không thể tải tin nhận nuôi. Hãy kiểm tra dữ liệu và quyền lưu trữ.');
    return null;
  }
}
function saveAdoptionPosts(posts) {
  try {
    AdoptionStorage.savePosts(posts);
    return true;
  } catch (error) {
    console.error('[MyPet] Không thể lưu tin nhận nuôi.', error);
    showToast('Không thể lưu tin nhận nuôi. Hãy kiểm tra quyền lưu trữ.');
    return false;
  }
}
function loadAdoptionApplications() {
  try {
    return AdoptionStorage.loadApplications();
  } catch (error) {
    console.error('[MyPet] Không thể tải đơn nhận nuôi.', error);
    showToast('Không thể tải đơn nhận nuôi. Hãy kiểm tra dữ liệu và quyền lưu trữ.');
    return null;
  }
}
function saveAdoptionApplications(apps) {
  try {
    AdoptionStorage.saveApplications(apps);
    return true;
  } catch (error) {
    console.error('[MyPet] Không thể lưu đơn nhận nuôi.', error);
    showToast('Không thể lưu đơn nhận nuôi. Hãy kiểm tra quyền lưu trữ.');
    return false;
  }
}
let ADOPTION_POSTS = loadAdoptionPosts();
if (!ADOPTION_POSTS) {
  $('#main').innerHTML = '<div class="container empty-state" role="alert"><strong>Không thể tải tin nhận nuôi</strong><p>Hãy kiểm tra dữ liệu và quyền lưu trữ của trình duyệt, sau đó tải lại trang.</p></div>';
}

/* =========================================================
   TRANG DANH SÁCH BÉ CHỜ NHẬN NUÔI (adoption.html)
   ========================================================= */
if (ADOPTION_POSTS && $('#adoption-page')) {
  const species = $('#adoption-species');
  const area = $('#adoption-area');
  const grid = $('#adoption-grid');

  function render() {
    const items = ADOPTION_POSTS.filter((pet) =>
      (species.value === 'all' || pet.species === species.value)
      && (area.value === 'all' || pet.area === area.value));
    $('#adoption-count').textContent = `${items.length} bé đang cần chủ`;
    grid.innerHTML = items.length
      ? items.map((pet) => `
        <article class="adoption-card">
          <a class="adoption-card__image ph" href="adoption-detail.html?id=${esc(pet.id)}" style="background:${pet.bg}">${pet.icon}</a>
          <div class="adoption-card__body">
            <span class="tag tag--mint">${esc(pet.status)}</span>
            <h2><a href="adoption-detail.html?id=${esc(pet.id)}">${esc(pet.name)}</a></h2>
            <p class="muted">${esc(pet.speciesLabel)} · ${esc(pet.breed)} · ${esc(pet.age)}</p>
            <p class="adoption-card__area">${icon('i-pin', 'icon icon--xs')} ${esc(pet.location)}</p>
            <p class="adoption-card__desc">${esc(pet.personality)}</p>
          </div>
        </article>`).join('')
      : '<div class="empty-state"><strong>Chưa có bé phù hợp</strong><p class="muted">Thử bỏ bớt bộ lọc.</p></div>';
  }
  species.addEventListener('change', render);
  area.addEventListener('change', render);
  render();

  // Nút hành động cho chủ nuôi (chỉ hiện khi đăng nhập)
  const user = getCurrentUser();
  const btnCreate = $('#btn-create-post');
  const btnRequests = $('#btn-view-requests');
  if (user) {
    if (btnCreate) btnCreate.hidden = false;
    if (btnRequests) btnRequests.hidden = false;
    btnCreate.href = 'adoption-post.html';
    btnRequests.href = 'adoption-requests.html';
  } else {
    if (btnCreate) {
      btnCreate.hidden = false;
      btnCreate.textContent = 'Đăng nhập để đăng tin';
      btnCreate.onclick = (e) => { e.preventDefault(); location.href = 'login.html'; };
    }
    if (btnRequests) {
      btnRequests.hidden = false;
      btnRequests.onclick = (e) => { e.preventDefault(); location.href = 'login.html'; };
    }
  }
}

/* =========================================================
   TRANG CHI TIẾT BÉ (adoption-detail.html)
   ========================================================= */
if (ADOPTION_POSTS && $('[data-adoption-detail]')) {
  const id = new URLSearchParams(location.search).get('id');
  const pet = ADOPTION_POSTS.find((item) => item.id === id);
  if (!pet) {
    $('#adoption-detail').hidden = true;
    $('#adoption-missing').hidden = false;
  } else {
    const infoValue = (value) => esc(String(value ?? '').trim() || 'Chưa cập nhật');
    document.title = `${pet.name} – Nhận nuôi – MyPet`;
    $('#adoption-crumb').textContent = pet.name;
    $('#adoption-detail').innerHTML = `
      <div class="adoption-detail__image ph" style="background:${pet.bg}">${pet.icon}</div>
      <section class="panel adoption-detail__body">
        <span class="tag tag--mint">${esc(pet.status)}</span>
        <h1>${esc(pet.name)}</h1>
        <p class="adoption-detail__desc">${esc(pet.story)}</p>
        <h2 class="adoption-detail__info-title">Thông tin về ${esc(pet.name)}</h2>
        <dl class="adoption-detail__info adoption-detail__info--facts">
          <div class="info-row">
            <dt>Loài</dt><dd>${infoValue(pet.speciesLabel)}</dd>
          </div>
          <div class="info-row">
            <dt>Giống</dt><dd>${infoValue(pet.breed)}</dd>
          </div>
          <div class="info-row">
            <dt>Tuổi</dt><dd>${infoValue(pet.age)}</dd>
          </div>
          <div class="info-row">
            <dt>Giới tính</dt><dd>${infoValue(pet.sex)}</dd>
          </div>
          <div class="info-row">
            <dt>Màu lông</dt><dd>${infoValue(pet.color)}</dd>
          </div>
          <div class="info-row">
            <dt>Tình trạng sức khỏe</dt><dd>${infoValue(pet.health)}</dd>
          </div>
          <div class="info-row">
            <dt>Tiêm phòng</dt><dd>${infoValue(pet.vaccinated)}</dd>
          </div>
          <div class="info-row">
            <dt>Vị trí</dt><dd>${infoValue(pet.location)}</dd>
          </div>
          <div class="info-row">
            <dt>Tính cách</dt><dd>${infoValue(pet.personality)}</dd>
          </div>
        </dl>

        <h2 class="adoption-detail__info-title">Chi phí &amp; chăm sóc định kỳ</h2>
        <dl class="adoption-detail__info adoption-detail__info--details">
          <div class="info-row">
            <dt>Chi phí chăm sóc/tháng</dt><dd>${infoValue(pet.careCost)}</dd>
          </div>
          <div class="info-row">
            <dt>Chi phí y tế đã có</dt><dd>${infoValue(pet.medicalCost)}</dd>
          </div>
          <div class="info-row">
            <dt>Vệ sinh &amp; sinh hoạt</dt><dd>${infoValue(pet.hygiene)}</dd>
          </div>
          <div class="info-row">
            <dt>Nhu cầu vận động</dt><dd>${infoValue(pet.activity)}</dd>
          </div>
        </dl>

        <h2 class="adoption-detail__info-title">Lưu ý sức khỏe &amp; tính cách</h2>
        <dl class="adoption-detail__info adoption-detail__info--details">
          <div class="info-row">
            <dt>Lưu ý sức khỏe</dt><dd>${infoValue(pet.healthNotes)}</dd>
          </div>
          <div class="info-row">
            <dt>Lưu ý tính cách</dt><dd>${infoValue(pet.personalityNotes)}</dd>
          </div>
          <div class="info-row">
            <dt>Điều kiện bắt buộc</dt><dd>${infoValue(pet.mandatoryConditions)}</dd>
          </div>
        </dl>

        <div class="readiness-badge">
          <span class="tag ${pet.readiness === 'ready' ? 'tag--mint' : 'tag--orange'}">
            ${pet.readiness === 'ready' ? 'Sẵn sàng nhận nuôi' : 'Chưa sẵn sàng (đang điều trị)'}
          </span>
        </div>

        <form class="adoption-interest" id="adoption-interest">
          <h2>Đăng ký nhận nuôi ${esc(pet.name)}</h2>
          <p class="muted">Bạn sẽ được chuyển đến trang điền đơn đăng ký chi tiết sau khi nhấn gửi.</p>
          <button type="button" class="btn btn--primary btn-block" id="btn-apply-pet">Đăng ký nhận nuôi bé này</button>
          <p class="f-msg" id="adoption-interest-status" role="status"></p>
        </form>
      </section>`;

    $('#btn-apply-pet').addEventListener('click', () => {
      const user = getCurrentUser();
      if (!user) {
        localStorage.setItem('mypet_return_url', `adoption-apply.html?pet=${encodeURIComponent(id)}`);
        location.href = 'login.html';
        return;
      }
      location.href = `adoption-apply.html?pet=${encodeURIComponent(id)}`;
    });
  }
}

/* =========================================================
   TRANG TẠO HỒ SƠ CHỜ NHẬN NUÔI (adoption-post.html)
   Bên cho nuôi tạo tin đăng thú cưng cần cho nhận
   ========================================================= */
(function() {
if (ADOPTION_POSTS && $('[data-adoption-post]')) {
  const user = getCurrentUser();
  if (!user) { requireLogin('adoption-post.html'); return; }

  const form = $('#adoption-post-form');
  const steps = $$('.rstep', form);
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
    $('#btn-submit').disabled = i !== steps.length - 1;
    window.scrollTo({ top: 0, behavior: UserSettings.scrollBehavior() });
  }

  function stepValid() {
    const bad = $$('input, select, textarea', steps[current]).find((f) => !f.checkValidity());
    if (bad) { bad.reportValidity(); return false; }
    return true;
  }

  $('#btn-next').addEventListener('click', () => { if (!stepValid()) return; showStep(current + 1); });
  $('#btn-back').addEventListener('click', () => showStep(current - 1));

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!stepValid()) return;
    const newPost = {
      id: 'post-' + Date.now(),
      name: form.petName.value.trim(),
      species: form.species.value,
      speciesLabel: form.species.options[form.species.selectedIndex].text,
      breed: form.breed.value || 'Lai / không rõ',
      age: form.age.value || 'Chưa ghi',
      sex: form.sex.value,
      area: form.area.value,
      location: form.location.value.trim(),
      bg: form.elements.namedItem('bg')?.value || '#EDE6F5',
      status: 'Sẵn sàng tìm chủ',
      icon: '🐾',
      color: form.color.value || 'Chưa ghi',
      health: form.health.value || 'Chưa ghi',
      vaccinated: form.vaccinated.value || 'Chưa ghi',
      personality: form.personality.value || 'Chưa ghi',
      story: form.story.value.trim(),
      careCost: form.careCost.value.trim(),
      medicalCost: form.medicalCost.value.trim(),
      hygiene: form.hygiene.value.trim(),
      activity: form.activity.value.trim(),
      healthNotes: form.healthNotes.value.trim(),
      personalityNotes: form.personalityNotes.value.trim(),
      mandatoryConditions: form.mandatoryConditions.value.trim(),
      readiness: form.readiness.value,
      ownerId: user.id,
      ownerName: user.name,
      ownerPhone: user.phone
    };
    const posts = [...ADOPTION_POSTS, newPost];
    if (!saveAdoptionPosts(posts)) return;
    ADOPTION_POSTS = posts;

    $('#done-name').textContent = newPost.name;
    $('#done-text').textContent = `Tin đăng cho nhận nuôi "${newPost.name}" đã được công khai. Người quan tâm sẽ đăng ký nhận nuôi và bạn sẽ xem đơn ở trang "Yêu cầu nhận nuôi".`;
    form.hidden = true;
    $('#report-aside').hidden = true;
    $('#report-done').hidden = false;
    $('#report-done h1').focus();
  });

  showStep(0);
}
})();

/* =========================================================
   TRANG ĐĂNG KÝ NHẬN NUÔI (adoption-apply.html)
   Người nhận nuôi điền đơn đăng ký chi tiết
   ========================================================= */
(function() {
if (ADOPTION_POSTS && $('[data-adoption-apply]')) {
  const user = getCurrentUser();
  if (!user) { requireLogin('adoption-apply.html'); return; }

  const petId = new URLSearchParams(location.search).get('pet');
  const pet = petId ? ADOPTION_POSTS.find((p) => p.id === petId) : null;
  if (pet) {
    $('#pet-info-name').textContent = pet.name;
    $('#pet-info-species').textContent = `${pet.speciesLabel} · ${pet.breed}`;
  }

  const form = $('#adoption-apply-form');
  const steps = $$('.rstep', form);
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
    $('#btn-submit').disabled = i !== steps.length - 1;
    window.scrollTo({ top: 0, behavior: UserSettings.scrollBehavior() });
  }

  function stepValid() {
    const bad = $$('input, select, textarea', steps[current]).find((f) => !f.checkValidity());
    if (bad) { bad.reportValidity(); return false; }
    return true;
  }

  $('#btn-next').addEventListener('click', () => { if (!stepValid()) return; showStep(current + 1); });
  $('#btn-back').addEventListener('click', () => showStep(current - 1));

  // Tự điền thông tin người dùng đã đăng nhập
  form.ownerName.value = user.name;
  form.ownerPhone.value = user.phone;
  form.ownerEmail.value = user.email || '';

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!stepValid()) return;
    const app = {
      id: 'app-' + Date.now(),
      petId: petId || '',
      petName: pet ? pet.name : '',
      applicantId: user.id,
      applicantName: user.name,
      applicantPhone: user.phone,
      applicantEmail: form.ownerEmail.value.trim(),
      dob: form.dob.value,
      job: form.job.value,
      income: form.income.value,
      houseType: form.houseType.value,
      houseStatus: form.houseStatus.value,
      landlordConsent: form.landlordConsent.value,
      familyConsent: form.familyConsent.value,
      safetyMeasure: form.safetyMeasure.value,
      aloneTime: form.aloneTime.value,
      travelPlan: form.travelPlan.value.trim(),
      behaviorPlan: form.behaviorPlan.value.trim(),
      agreeCare: form.agreeCare.checked,
      agreeNeuter: form.agreeNeuter.checked,
      agreeUpdate: form.agreeUpdate.checked,
      photoUrl: form.photoUrl.value.trim(),
      petIdLink: form.petIdLink.value.trim(),
      socialLink: form.socialLink.value.trim(),
      message: form.message.value.trim(),
      status: 'pending',
      createdAt: new Date().toISOString()
    };
    const apps = loadAdoptionApplications();
    if (!apps) return;
    apps.push(app);
    if (!saveAdoptionApplications(apps)) return;

    $('#done-name').textContent = pet ? pet.name : 'thú cưng';
    $('#done-text').textContent = `Đơn đăng ký nhận nuôi "${pet ? pet.name : ''}" đã được gửi. Bên cho nuôi sẽ xem xét và liên hệ lại với bạn.`;
    form.hidden = true;
    $('#report-aside').hidden = true;
    $('#report-done').hidden = false;
    $('#report-done h1').focus();
  });

  showStep(0);
}
})();

/* =========================================================
   TRANG XEM YÊU CẦU NHẬN NUÔI (adoption-requests.html)
   Bên cho nuôi xem, duyệt và từ chối đơn
   ========================================================= */
(function() {
if (ADOPTION_POSTS && $('[data-adoption-requests]')) {
  const user = getCurrentUser();
  if (!user) { requireLogin('adoption-requests.html'); return; }

  const list = $('#requests-list');
  const statusFilter = $('#status-filter');

  function render() {
    const myPosts = ADOPTION_POSTS.filter((p) => p.ownerId === user.id);
    const myPostIds = new Set(myPosts.map((p) => p.id));
    const savedApps = loadAdoptionApplications();
    if (!savedApps) {
      list.innerHTML = '<li class="empty-state" role="alert"><strong>Không thể tải đơn nhận nuôi</strong><p>Hãy kiểm tra dữ liệu và quyền lưu trữ, sau đó tải lại trang.</p></li>';
      return;
    }
    const apps = savedApps.filter((a) => myPostIds.has(a.petId));

    const filterVal = statusFilter.value;
    const filtered = filterVal === 'all' ? apps : apps.filter((a) => a.status === filterVal);

    if (!filtered.length) {
      list.innerHTML = '<div class="empty-state"><strong>Chưa có đơn nào</strong><p class="muted">Khi có người đăng ký nhận nuôi, đơn sẽ xuất hiện ở đây.</p></div>';
      return;
    }

    list.innerHTML = filtered.map((app) => {
      const pet = ADOPTION_POSTS.find((p) => p.id === app.petId);
      const statusLabel = ADOPTION_STATUSES[app.status] || app.status;
      const statusClass = app.status === 'accepted' ? 'tag--mint' : app.status === 'rejected' ? 'tag--orange' : 'tag--grey';
      const actions = app.status === 'pending'
        ? `<div class="request-actions">
            <button type="button" class="btn btn--primary btn--sm" data-action="reviewing" data-id="${esc(app.id)}">Đang trao đổi</button>
            <button type="button" class="btn btn--outline btn--sm" data-action="accepted" data-id="${esc(app.id)}">Chấp nhận</button>
            <button type="button" class="btn btn--outline btn--sm" data-action="rejected" data-id="${esc(app.id)}">Từ chối</button>
          </div>`
        : app.status === 'reviewing'
          ? `<div class="request-actions">
            <button type="button" class="btn btn--primary btn--sm" data-action="accepted" data-id="${esc(app.id)}">Chấp nhận</button>
            <button type="button" class="btn btn--outline btn--sm" data-action="rejected" data-id="${esc(app.id)}">Từ chối</button>
          </div>`
          : `<span class="tag ${statusClass}">${statusLabel}</span>`;
      return `
        <article class="request-card panel">
          <div class="request-header">
            <strong>${esc(app.applicantName)}</strong>
            <span class="tag ${statusClass}">${statusLabel}</span>
          </div>
          <div class="request-body">
            <p><strong>Bé:</strong> ${esc(app.petName)} (${pet ? pet.speciesLabel : ''})</p>
            <p><strong>SĐT:</strong> ${esc(app.applicantPhone)} · <strong>Email:</strong> ${esc(app.applicantEmail)}</p>
            <p><strong>Công việc:</strong> ${esc(app.job)} · <strong>Thu nhập:</strong> ${esc(app.income)}</p>
            <p><strong>Nhà ở:</strong> ${esc(app.houseType)} · ${esc(app.houseStatus)} · ${esc(app.houseStatus === 'Thuê' ? app.landlordConsent : 'Chủ nhà')}</p>
            <p><strong>An toàn:</strong> ${esc(app.safetyMeasure)}</p>
            <p><strong>Đơn nó:</strong> ${esc(app.behaviorPlan)}</p>
            ${app.message ? `<p><strong>Lời nhắn:</strong> ${esc(app.message)}</p>` : ''}
          </div>
          ${actions}
        </article>`;
    }).join('');
  }

  list.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-action]');
    if (!btn) return;
    const id = btn.dataset.id;
    const action = btn.dataset.action;
    const apps = loadAdoptionApplications();
    if (!apps) return;
    const app = apps.find((a) => a.id === id);
    if (!app) return;
    const updatedApps = apps.map((item) => item.id === id ? { ...item, status: action } : item);
    const updatedPosts = action === 'accepted'
      ? ADOPTION_POSTS.map((post) => post.id === app.petId ? { ...post, status: 'Đã có chủ' } : post)
      : ADOPTION_POSTS;
    const postChanged = updatedPosts !== ADOPTION_POSTS && ADOPTION_POSTS.some((post) => post.id === app.petId);
    if (postChanged && !saveAdoptionPosts(updatedPosts)) return;
    if (!saveAdoptionApplications(updatedApps)) {
      if (postChanged && !saveAdoptionPosts(ADOPTION_POSTS)) {
        ADOPTION_POSTS = updatedPosts;
        showToast('Không thể lưu đơn hoặc khôi phục trạng thái tin. Hãy kiểm tra lại dữ liệu.');
      }
      return;
    }
    ADOPTION_POSTS = updatedPosts;

    render();
    showToast('Đã cập nhật trạng thái đơn.');
  });

  statusFilter.addEventListener('change', render);
  render();
}
})();