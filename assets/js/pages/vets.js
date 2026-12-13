/* =========================================================
   DỊCH VỤ THÚ Y – TƯƠNG TÁC (dùng cho 3 trang)
   vets.html (danh sách + bản đồ) · vet-detail.html (chi tiết 1 cơ sở) · vet-booking.html (gửi yêu cầu đặt lịch)
   Nạp sau: data.js (CLINICS, FILTER_OPTIONS) → layout.js ($, esc, icon, showToast, SiteSearch)
            → clinic.js (thẻ cơ sở, giờ mở cửa, sắp xếp).
   Mỗi phần chỉ chạy khi trang có <main data-vets="...">.
   1. Dùng chung   2. Trang danh sách   3. Trang chi tiết   4. Form đặt lịch
   ========================================================= */

/* ---------- 1. DÙNG CHUNG ---------- */
const QS = new URLSearchParams(location.search);

// Lấy vị trí người dùng. CHỈ gọi khi người dùng bấm, không tự hỏi quyền lúc mở trang.
function askLocation(onDone) {
  if (!navigator.geolocation) { showToast('Trình duyệt không hỗ trợ lấy vị trí. Hãy chọn khu vực.'); onDone(false); return; }
  navigator.geolocation.getCurrentPosition(
    () => { onDone(true); showToast('Đã lấy vị trí. Tính khoảng cách cần tọa độ thật của từng cơ sở (backend).'); },
    () => { onDone(false); showToast('Không lấy được vị trí. Bạn vẫn có thể chọn khu vực.'); },
    { timeout: 10000, maximumAge: 600000 }
  );
}

/* ---------- 2. TRANG DANH SÁCH (vets.html) ---------- */
if ($('[data-vets="list"]')) {
  const OPT = FILTER_OPTIONS;
  const FLAGS = ['open', 'emergency', 'stay', 'rating4'];          // các ô tích bật / tắt
  const LISTS = { types: 'type', services: 'service', species: 'species' };   // nhóm nhiều lựa chọn → tên trên link
  const HAS_RATINGS = CLINICS.some((c) => c.rating !== null);       // chưa có đánh giá thật → ẩn lọc theo đánh giá
  const idsFromUrl = (key, list) => (QS.get(key) || '').split(',').filter((id) => list.some((o) => o.id === id));

  // Trạng thái bộ lọc. Đọc từ link để menu / banner mở sẵn đúng mục, VD vets.html?emergency=1
  const state = {
    q: QS.get('q') || '',
    province: OPT.provinces.includes(QS.get('province')) ? QS.get('province') : OPT.provinces[0],
    district: QS.get('district') || '',
    km: OPT.distances.includes(Number(QS.get('km'))) ? QS.get('km') : '',
    types: idsFromUrl('type', OPT.types),
    services: idsFromUrl('service', OPT.services),
    species: idsFromUrl('species', OPT.species),
    open: QS.get('open') === '1',
    emergency: QS.get('emergency') === '1',
    stay: QS.get('stay') === '1',
    rating4: HAS_RATINGS && QS.get('rating4') === '1',
    view: QS.get('view') === 'map' ? 'map' : 'list'
  };
  let clinics = [];        // dữ liệu đã tải xong
  let loaded = false;
  let result = [];         // kết quả sau khi lọc
  let selectedId = null;   // cơ sở đang chọn trên bản đồ
  let located = false;     // đã lấy được vị trí người dùng chưa

  /* 2a. Lọc */
  const labelsOf = (list, ids) => ids.map((id) => optionLabel(list, id));
  function matches(c) {
    if (state.q) {
      const text = plainText([c.name, c.address, c.district, typeLabel(c), ...c.services].join(' '));
      if (!plainText(state.q).split(/\s+/).every((word) => text.includes(word))) return false;
    }
    if (c.province !== state.province) return false;
    if (state.district && c.district !== state.district) return false;
    // Trường null = chưa có dữ liệu → không coi là phù hợp
    if (state.km && !(c.distanceKm !== null && c.distanceKm <= Number(state.km))) return false;
    if (state.types.length && !state.types.includes(c.type)) return false;
    if (labelsOf(OPT.services, state.services).some((s) => !c.services.includes(s))) return false;
    if (state.species.length && !(c.species && labelsOf(OPT.species, state.species).every((s) => c.species.includes(s)))) return false;
    if (state.open && isOpenNow(c) !== true) return false;
    if (state.emergency && c.emergency247 !== true) return false;
    if (state.stay && c.inpatient !== true) return false;
    if (state.rating4 && !(c.rating !== null && c.rating >= 4)) return false;
    return true;
  }
  const filterCount = () => (state.district ? 1 : 0) + (state.km ? 1 : 0)
    + state.types.length + state.services.length + state.species.length + FLAGS.filter((k) => state[k]).length;

  // Tiêu đề theo mục đang xem (link từ menu, footer, banner)
  const TITLES = { 'phong-kham': 'Phòng khám thú y', 'benh-vien': 'Bệnh viện thú y', 'tiem-phong': 'Dịch vụ tiêm phòng', 'xet-nghiem': 'Xét nghiệm và chẩn đoán' };
  function pageTitle() {
    if (state.emergency) return 'Cấp cứu thú y 24/7';
    if (state.stay) return 'Khách sạn thú cưng';
    if (state.types.length === 1) return TITLES[state.types[0]];
    if (state.services.length === 1 && TITLES[state.services[0]]) return TITLES[state.services[0]];
    return 'Cơ sở thú y';
  }

  // Ghi bộ lọc lên link: tải lại trang hoặc bấm "Quay lại danh sách" vẫn giữ nguyên bộ lọc
  function saveToUrl() {
    const p = new URLSearchParams();
    if (state.q) p.set('q', state.q);
    if (state.province !== OPT.provinces[0]) p.set('province', state.province);
    if (state.district) p.set('district', state.district);
    if (state.km) p.set('km', state.km);
    Object.entries(LISTS).forEach(([k, param]) => { if (state[k].length) p.set(param, state[k].join(',')); });
    FLAGS.forEach((k) => { if (state[k]) p.set(k, '1'); });
    if (state.view === 'map') p.set('view', 'map');
    const qs = p.toString();
    try { history.replaceState(null, '', qs ? `?${qs}` : location.pathname); } catch (e) { /* mở bằng file:// có trình duyệt chặn: bỏ qua */ }
  }

  /* 2b. Vẽ kết quả */
  const grid = $('#vgrid');
  const EMPTY_HTML = `
    <div class="empty-state">
      <strong>Không tìm thấy phòng khám phù hợp</strong>
      <p class="muted">Thử bỏ bớt bộ lọc hoặc đổi khu vực. Nhiều cơ sở chưa có dữ liệu giờ mở cửa, dịch vụ, cấp cứu nên chưa lọc được theo các mục này.</p>
      <button type="button" class="btn btn--outline btn--sm" data-action="clear">Xóa bộ lọc</button>
    </div>`;
  const ERROR_HTML = `
    <div class="empty-state empty-state--error" role="alert">
      <strong>Không tải được danh sách cơ sở</strong>
      <p class="muted">Kiểm tra kết nối mạng rồi thử lại.</p>
      <button type="button" class="btn btn--primary btn--sm" data-action="retry">Thử lại</button>
    </div>`;
  const SKELETON_HTML = Array.from({ length: 6 }, () => `
    <div class="skel" aria-hidden="true"><div class="skel__img"></div><div class="skel__line"></div><div class="skel__line skel__line--short"></div><div class="skel__line"></div></div>`).join('');

  const summaryHtml = (c) => `
    <div class="vsum__info">
      <span class="card__type">${esc(typeLabel(c))}</span>
      <strong class="vsum__name">${esc(c.name)}</strong>
      <span class="muted">${esc(c.address)}</span>
      <span class="card__meta">${openBadge(c)}${c.emergency247 === true ? ' · <span class="tag tag--sos">Cấp cứu 24/7</span>' : ''}</span>
    </div>
    <div class="vsum__actions">
      <a class="btn btn--primary btn--sm" href="${esc(directionsUrl(c))}" target="_blank" rel="noopener">${icon('i-pin', 'icon icon--sm')}Chỉ đường</a>
      <a class="btn btn--outline btn--sm" href="vet-detail.html?id=${c.id}">Xem chi tiết</a>
    </div>`;

  function renderMap() {
    if (!result.some((c) => c.id === selectedId)) selectedId = result.length ? result[0].id : null;
    $('#vmap-pins').innerHTML = result.filter((c) => c.x !== null && c.y !== null).map((c) => `
      <button type="button" class="vpin ${c.emergency247 === true ? 'vpin--sos' : ''}" style="left:${c.x}%;top:${c.y}%"
        data-id="${c.id}" aria-pressed="${c.id === selectedId}" aria-label="${esc(c.name)}">${icon('i-paw', 'icon icon--xs')}</button>`).join('');
    $('#vmap-list').innerHTML = result.length
      ? result.map((c) => `
        <li><button type="button" class="vmap-item" data-id="${c.id}" aria-pressed="${c.id === selectedId}">
          <strong>${esc(c.name)}</strong><span>${esc(typeLabel(c))} · ${esc(c.district || '')}</span>
        </button></li>`).join('')
      : '<li class="muted vmap-list__empty">Không có cơ sở phù hợp.</li>';
    const c = findClinic(selectedId);
    $('#vsum').innerHTML = c ? summaryHtml(c) : EMPTY_HTML;
  }

  function render() {
    result = sortClinics(clinics.filter(matches), 'near');   // có vị trí thật → gần nhất lên đầu
    const title = pageTitle();
    $('#page-title').textContent = title;
    $('#crumb-title').textContent = title;
    document.title = `${title} – MyPet`;

    $('#vres-count').textContent = `${result.length} cơ sở tại ${state.province}`;
    $('#vf-done-count').textContent = result.length;
    const n = filterCount();
    $('#vres-filter-count').hidden = n === 0;
    $('#vres-filter-count').textContent = n;
    $('#vres-q').innerHTML = state.q
      ? `<button type="button" class="vres-q" data-action="clear-q" aria-label="Xóa từ khóa ${esc(state.q)}">Từ khóa: “${esc(state.q)}” ${icon('i-x', 'icon')}</button>`
      : '';
    $$('#vres-view .seg__btn').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.view === state.view)));

    grid.hidden = state.view !== 'list';
    $('#vmapview').hidden = state.view !== 'map';
    if (state.view === 'list') grid.innerHTML = result.length ? result.map(clinicCard).join('') : EMPTY_HTML;
    else renderMap();
    saveToUrl();
  }

  /* 2c. Bộ lọc */
  const form = $('#vf-form');
  const checkboxes = (name, list) => list.map((o) =>
    `<label class="check"><input type="checkbox" name="${name}" value="${o.id}"> ${esc(o.label)}</label>`).join('');
  $('#vf-types').innerHTML = checkboxes('types', OPT.types);
  $('#vf-services').innerHTML = checkboxes('services', OPT.services);
  $('#vf-species').innerHTML = checkboxes('species', OPT.species);
  $('#vf-km').innerHTML = [['', 'Mọi khoảng cách']].concat(OPT.distances.map((d) => [String(d), `${d} km`]))
    .map(([value, label]) => `<label class="pick"><input type="radio" name="km" value="${value}"><span>${label}</span></label>`).join('');
  $('#vf-rating').hidden = !HAS_RATINGS;

  // Khu vực: lấy từ dữ liệu cơ sở của tỉnh / thành đang chọn
  function fillDistricts() {
    const list = [...new Set(CLINICS.filter((c) => c.province === state.province).map((c) => c.district).filter(Boolean))]
      .sort((a, b) => a.localeCompare(b, 'vi'));
    if (!list.includes(state.district)) state.district = '';
    form.elements.district.innerHTML = '<option value="">Tất cả khu vực</option>' + list.map((d) => `<option>${esc(d)}</option>`).join('');
  }
  // Đưa trạng thái vào các ô của bộ lọc
  function fillForm() {
    const f = form.elements;
    f.district.value = state.district;
    $$('input[name="km"]', form).forEach((r) => { r.checked = r.value === state.km; });
    Object.keys(LISTS).forEach((k) => $$(`input[name="${k}"]`, form).forEach((i) => { i.checked = state[k].includes(i.value); }));
    FLAGS.forEach((k) => { f[k].checked = state[k]; });
  }
  // Đổi ô nào cũng lọc ngay (không cần bấm Áp dụng)
  form.addEventListener('change', (e) => {
    const f = form.elements;
    state.district = f.district.value;
    state.km = f.km.value;
    Object.keys(LISTS).forEach((k) => { state[k] = $$(`input[name="${k}"]:checked`, form).map((i) => i.value); });
    FLAGS.forEach((k) => { state[k] = f[k].checked; });
    if (e.target.name === 'km' && state.km && !located) askLocation((ok) => { located = ok; });
    if (loaded) render();
  });
  form.addEventListener('submit', (e) => e.preventDefault());

  function clearFilters() {
    Object.assign(state, { q: '', district: '', km: '', types: [], services: [], species: [], open: false, emergency: false, stay: false, rating4: false });
    $('#search-input').value = '';
    fillForm();
    render();
  }
  $('#vf-clear').addEventListener('click', clearFilters);
  document.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-action]');
    if (!btn) return;
    if (btn.dataset.action === 'clear') clearFilters();
    if (btn.dataset.action === 'retry') start();
    if (btn.dataset.action === 'clear-q') { state.q = ''; $('#search-input').value = ''; render(); }
  });

  /* 2d. Danh sách / Bản đồ */
  $('#vres-view').addEventListener('click', (e) => {
    const b = e.target.closest('.seg__btn');
    if (!b || !loaded) return;
    state.view = b.dataset.view;
    render();
  });
  // Bấm ghim hoặc tên cơ sở → hiện thẻ tóm tắt bên dưới bản đồ
  $('#vmapview').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-id]');
    if (!b) return;
    const kind = b.classList.contains('vpin') ? 'vpin' : 'vmap-item';
    selectedId = Number(b.dataset.id);
    renderMap();
    const again = $(`#vmapview .${kind}[data-id="${selectedId}"]`);   // giữ chỗ đang chọn bằng bàn phím
    if (again) again.focus();
  });

  /* 2e. Ô tìm kiếm + nút khu vực trên header (xem SiteSearch trong layout.js) */
  const searchInput = $('#search-input');
  searchInput.placeholder = 'Tìm cơ sở thú y theo tên, dịch vụ, khu vực…';
  searchInput.value = state.q;
  let typing;
  searchInput.addEventListener('input', () => {
    clearTimeout(typing);
    typing = setTimeout(() => { state.q = searchInput.value.trim(); if (loaded) render(); }, 250);
  });
  SiteSearch.onSearch = (q) => {
    state.q = q;
    if (loaded) render();
    $('#vresults').scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const dialog = $('#area-dialog');
  const areaForm = $('#area-form');
  $('#location-label').textContent = state.province;
  $('#area-list').innerHTML = OPT.provinces.map((p) =>
    `<label class="pick"><input type="radio" name="province" value="${esc(p)}"><span>${esc(p)}</span></label>`).join('');
  SiteSearch.onLocation = () => {
    if (!dialog.showModal) { showToast('Trình duyệt chưa hỗ trợ hộp chọn khu vực.'); return; }
    areaForm.elements.province.value = state.province;
    dialog.returnValue = '';
    dialog.showModal();
  };
  dialog.addEventListener('close', () => {
    if (dialog.returnValue !== 'ok') return;
    state.province = areaForm.elements.province.value;
    $('#location-label').textContent = state.province;
    fillDistricts();
    fillForm();
    if (loaded) render();
  });
  $('#area-locate').addEventListener('click', () => askLocation((ok) => { located = ok; if (ok) dialog.close(); }));

  /* 2f. Bảng lọc trượt từ dưới lên (máy tính bảng, điện thoại) */
  const sheet = $('#vfilter');
  const sheetBtn = $('#vres-filter');
  const sheetBg = $('#vsheet-backdrop');
  const isSheet = window.matchMedia('(max-width: 1023px)');
  function openSheet() {
    sheet.classList.add('is-open');
    sheet.setAttribute('role', 'dialog');
    sheet.setAttribute('aria-modal', 'true');
    sheetBg.hidden = false;
    sheetBtn.setAttribute('aria-expanded', 'true');
    document.body.classList.add('no-scroll');
    $('#vfilter-title').focus();
  }
  function closeSheet(returnFocus = true) {
    if (!sheet.classList.contains('is-open')) return;
    sheet.classList.remove('is-open');
    sheet.removeAttribute('role');
    sheet.removeAttribute('aria-modal');
    sheetBg.hidden = true;
    sheetBtn.setAttribute('aria-expanded', 'false');
    document.body.classList.remove('no-scroll');
    if (returnFocus) sheetBtn.focus();
  }
  sheetBtn.addEventListener('click', openSheet);
  $('#vf-close').addEventListener('click', () => closeSheet());
  $('#vf-done').addEventListener('click', () => closeSheet());
  sheetBg.addEventListener('click', () => closeSheet());
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeSheet(); });
  isSheet.addEventListener('change', () => { if (!isSheet.matches) closeSheet(false); });

  /* 2g. Tải dữ liệu
     BACKEND: thay bằng fetch('/api/clinics?province=…'). Bản demo chờ 0,5 giây để thấy khung xám khi tải.
     Thêm ?demo=loi vào link để xem trạng thái lỗi (bấm Thử lại sẽ tải được). */
  let failOnce = QS.get('demo') === 'loi';
  const loadClinics = () => new Promise((resolve, reject) => {
    setTimeout(() => {
      if (failOnce) { failOnce = false; reject(new Error('demo')); } else resolve(CLINICS);
    }, 500);
  });
  function start() {
    $('#vresults').setAttribute('aria-busy', 'true');
    $('#vres-count').textContent = 'Đang tải danh sách cơ sở…';
    grid.hidden = false;
    $('#vmapview').hidden = true;
    grid.innerHTML = SKELETON_HTML;
    loadClinics()
      .then((data) => { clinics = data; loaded = true; render(); })
      .catch(() => { grid.innerHTML = ERROR_HTML; $('#vres-count').textContent = ''; })
      .finally(() => $('#vresults').removeAttribute('aria-busy'));
  }

  fillDistricts();
  fillForm();
  start();
}

/* ---------- 3. TRANG CHI TIẾT (vet-detail.html?id=…) ---------- */
if ($('[data-vets="detail"]')) {
  const c = findClinic(QS.get('id'));
  if (!c) {
    $('#vd-content').hidden = true;
    $('#vd-missing').hidden = false;
    $('#vd-crumb').textContent = 'Không tìm thấy';
  } else {
    document.title = `${c.name} – MyPet`;
    $('#vd-crumb').textContent = c.name;
    $('#vd-name').textContent = c.name;
    $('#vd-address').textContent = c.address;

    // Nhãn: loại hình, xác minh, cấp cứu 24/7, dữ liệu mẫu
    const badges = [`<span class="tag">${esc(typeLabel(c))}</span>`];
    if (c.verified === true) badges.push(`<span class="tag tag--ok">✓ Đã xác minh</span>`);
    else if (c.verified === null) badges.push('<span class="tag tag--todo">[Nhãn xác minh]</span>');
    if (c.emergency247 === true) badges.push('<span class="tag tag--sos">Cấp cứu 24/7</span>');
    if (c.sample) badges.push('<span class="tag tag--sample">Dữ liệu mẫu</span>');
    $('#vd-badges').innerHTML = badges.join('');

    const today = hoursOn(c);
    $('#vd-today').innerHTML = `${icon('i-clock', 'icon icon--sm')}<span>Hôm nay (${WEEKDAYS[weekdayIndex()]}): `
      + (today ? `${esc(formatHours(today))} · ${openStatus(c)}` : '<span class="tag tag--todo">[Giờ mở cửa hôm nay]</span>') + '</span>';

    // Quay lại danh sách: đến từ vets.html thì quay về đúng bộ lọc đang chọn
    let back = 'vets.html';
    try { const ref = new URL(document.referrer); if (ref.pathname.endsWith('/vets.html')) back = ref.href; } catch (e) { /* không có trang trước */ }
    $('#vd-actions').innerHTML = `
      <a class="btn btn--primary" href="vet-booking.html?id=${c.id}">${icon('i-calendar', 'icon icon--sm')}Gửi yêu cầu đặt lịch</a>
      ${c.phone
        ? `<a class="btn btn--outline" href="tel:${esc(c.phone)}">${icon('i-phone', 'icon icon--sm')}Gọi điện</a>`
        : `<button type="button" class="btn btn--outline" disabled title="Cơ sở chưa cập nhật số điện thoại">${icon('i-phone', 'icon icon--sm')}Gọi điện</button>`}
      <a class="btn btn--outline" href="${esc(directionsUrl(c))}" target="_blank" rel="noopener">${icon('i-pin', 'icon icon--sm')}Chỉ đường</a>
      <a class="btn btn--outline" href="${esc(back)}">← Quay lại danh sách</a>`;

    // Giới thiệu, bác sĩ, thiết bị
    $('#vd-intro').textContent = orTodo(c.intro, '[Giới thiệu cơ sở do đối tác cung cấp: năm thành lập, thế mạnh, cam kết.]');
    const listHtml = (arr, todo) => (arr && arr.length ? arr.map((x) => `<li>${esc(x)}</li>`).join('') : `<li class="muted">${todo}</li>`);
    $('#vd-doctors').innerHTML = listHtml(c.doctors, '[Đang cập nhật đội ngũ bác sĩ]');
    $('#vd-equipment').innerHTML = listHtml(c.equipment, '[Đang cập nhật trang thiết bị]');

    // Bảng dịch vụ theo nhóm (chưa có thì hiện danh sách dịch vụ đã biết)
    const groups = c.serviceGroups || [{ group: 'Dịch vụ', items: c.services.length ? c.services : ['[Dịch vụ]'] }];
    $('#vd-services').innerHTML = groups.map((g) => `
      <tr><th scope="row">${esc(g.group)}</th><td><ul class="vsvc">${g.items.map((s) => `<li>${esc(s)}</li>`).join('')}</ul></td></tr>`).join('');
    $('#vd-services-note').hidden = !!c.serviceGroups;

    // Lịch hoạt động Thứ Hai → Chủ Nhật, tô đậm hôm nay
    const todayIdx = weekdayIndex();
    $('#vd-hours').innerHTML = WEEKDAYS.map((day, i) => `
      <tr class="${i === todayIdx ? 'is-today' : ''}"${i === todayIdx ? ' aria-current="date"' : ''}>
        <th scope="row">${day}${i === todayIdx ? ' (hôm nay)' : ''}</th>
        <td>${c.hours ? esc(formatHours(c.hours[i])) : '<span class="tag tag--todo">[Giờ mở cửa]</span>'}</td>
      </tr>`).join('');
    $('#vd-emergency').textContent = orTodo(c.emergencyNote, '[Quy định cấp cứu ngoài giờ do cơ sở cung cấp]');

    // Bản đồ & liên hệ
    $('#vd-map-link').href = directionsUrl(c);
    $('#vd-contact').innerHTML = `
      <dt>Địa chỉ</dt><dd>${esc(c.address)}</dd>
      <dt>Điện thoại</dt><dd>${c.phone ? `<a href="tel:${esc(c.phone)}">${esc(formatPhone(c.phone))}</a>` : '[Số điện thoại]'}</dd>
      <dt>Website</dt><dd>${c.website ? `<a href="${esc(c.website)}" target="_blank" rel="noopener">${esc(c.website)}</a>` : '[Website]'}</dd>
      <dt>Mạng xã hội</dt><dd>${c.social ? esc(c.social) : '[Facebook / Zalo]'}</dd>`;

    // Đánh giá: chỉ hiện khi có đánh giá thật (bản demo chưa có)
    if (c.rating !== null) {
      $('#vd-reviews').hidden = false;
      $('#vd-rating').textContent = `★ ${c.rating.toFixed(1)}${c.reviewCount ? ` · ${c.reviewCount} đánh giá đã kiểm duyệt` : ''}`;
    }
  }
}

/* ---------- 4. FORM ĐẶT LỊCH (vet-booking.html) ---------- */
if ($('[data-vets="booking"]')) {
  const form = $('#booking-form');
  const f = form.elements;
  const steps = $$('.rstep', form);
  let current = 0;
  let clinic = findClinic(QS.get('id'));
  const clinicFixed = !!clinic;   // đến từ trang chi tiết → cơ sở đã chọn sẵn

  // Thú cưng của tôi – mẫu, trùng với hồ sơ ở my-pets.html. BACKEND: GET /api/me/pets
  const MY_PETS_SAMPLE = [
    { id: 'milo', name: 'Milo', info: 'Chó · Golden Retriever · 2 tuổi 3 tháng', bg: '#F4E3C8' },
    { id: 'mochi', name: 'Mochi', info: 'Mèo · Anh lông ngắn · 1 tuổi', bg: '#E6EEF8' }
  ];
  const SLOTS = [['Buổi sáng', ['08:00', '09:00', '10:00', '11:00']], ['Buổi chiều', ['14:00', '15:00', '16:00', '17:00']], ['Buổi tối', ['18:00', '19:00', '20:00']]];
  const pad = (n) => String(n).padStart(2, '0');
  const isoDate = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const viDate = (iso) => iso.split('-').reverse().join('/');   // 2026-12-09 → 09/12/2026
  const dayOf = (iso) => new Date(`${iso}T00:00`);
  const TODAY = isoDate(new Date());

  /* 4a. Bước 1: cơ sở + dịch vụ */
  if (clinicFixed) {
    $('#vb-crumb').innerHTML = `<a href="vet-detail.html?id=${clinic.id}">${esc(clinic.name)}</a> › `;
    $('#vb-clinic').innerHTML = `
      <div class="vb-clinic">
        <span class="vb-clinic__img ph">Ảnh</span>
        <span class="vb-clinic__text"><strong>${esc(clinic.name)}</strong><span class="muted">${esc(clinic.address)}</span></span>
        <a class="link-strong" href="vets.html">Đổi cơ sở</a>
      </div>`;
  } else {
    $('#vb-clinic').innerHTML = `
      <label class="field">Cơ sở thú y
        <select name="clinic" aria-describedby="err-clinic">
          <option value="">Chọn cơ sở thú y</option>
          ${CLINICS.map((c) => `<option value="${c.id}">${esc(c.name)} · ${esc(c.district || '')}</option>`).join('')}
        </select>
        <span class="f-err" id="err-clinic" aria-live="polite"></span>
      </label>
      <a class="link-strong" href="vets.html?view=map">Chưa biết chọn cơ sở nào? Xem bản đồ →</a>`;
  }
  $('#vb-services').innerHTML = FILTER_OPTIONS.services.map((s) =>
    `<label class="svc"><input type="checkbox" name="services" value="${esc(s.label)}">${esc(s.label)}</label>`).join('');

  /* 4b. Bước 2: thú cưng (chọn từ hồ sơ hoặc nhập nhanh) */
  $('#vb-pets').innerHTML = MY_PETS_SAMPLE.map((p) => `
    <label class="choice"><input type="radio" name="pet" value="${p.id}"><span class="choice__img ph" style="background:${p.bg}">Ảnh</span>
      <span><strong>${esc(p.name)}</strong><em>${esc(p.info)}</em></span></label>`).join('') + `
    <label class="choice"><input type="radio" name="pet" value="new"><span class="choice__img ph">+</span>
      <span><strong>Bé chưa có hồ sơ</strong><em>Nhập nhanh tên và loài</em></span></label>`;
  if (MY_PETS_SAMPLE.some((p) => p.id === QS.get('pet'))) f.pet.value = QS.get('pet');

  /* 4c. Bước 3: ngày + khung giờ */
  $('#vb-slots').innerHTML = SLOTS.map(([label, times]) => `
    <div class="slot-group"><span class="slot-group__label">${label}</span>
      <div class="pick-row">${times.map((t) => `<label class="pick"><input type="radio" name="slot" value="${t}" disabled><span>${t}</span></label>`).join('')}</div>
    </div>`).join('');
  f.date.min = TODAY;

  // Chỉ bật khung giờ nằm trong giờ mở cửa của ngày đã chọn; hôm nay thì bỏ các giờ đã qua
  function paintSlots() {
    const iso = f.date.value;
    const day = iso ? dayOf(iso) : null;
    const hours = clinic && day ? hoursOn(clinic, day) : null;
    const now = new Date();
    const nowMin = now.getHours() * 60 + now.getMinutes();
    let free = 0;
    $$('input[name="slot"]', form).forEach((r) => {
      const m = toMinutes(r.value);
      let ok = !!day && iso >= TODAY && hours !== 'Nghỉ';
      if (ok && hours) { const [from, to] = hours.split('-').map(toMinutes); ok = m >= from && m + 30 <= to; }   // cần ≥ 30 phút trước giờ đóng
      if (ok && iso === TODAY) ok = m >= nowMin + 30;                                                            // hôm nay: cách bây giờ ≥ 30 phút
      r.disabled = !ok;
      if (!ok && r.checked) r.checked = false;
      if (ok) free += 1;
    });
    let note;
    if (!day) note = 'Chọn ngày để xem khung giờ.';
    else if (hours === 'Nghỉ') note = `${WEEKDAYS[weekdayIndex(day)]} cơ sở nghỉ. Hãy chọn ngày khác.`;
    else if (hours) note = `Giờ mở cửa ${WEEKDAYS[weekdayIndex(day)]}: ${formatHours(hours)}.`;
    else note = 'Cơ sở chưa cập nhật giờ mở cửa. Bạn cứ chọn giờ mong muốn, cơ sở sẽ gọi lại để chốt.';
    if (day && hours !== 'Nghỉ' && !free) note += ' Ngày này đã hết khung giờ trống, hãy chọn ngày khác.';
    $('#vb-hours-text').textContent = note;
  }

  /* 4d. Bước 4: điền sẵn họ tên, SĐT từ hồ sơ người nuôi (lưu khi tạo hồ sơ ở add-pet.html) */
  try {
    const owner = JSON.parse(localStorage.getItem('mypet_owner')) || {};
    if (owner.ownerName) f.fullName.value = owner.ownerName;
    if (owner.ownerPhone) f.phone.value = owner.ownerPhone;
    $('#vb-prefill').hidden = !(owner.ownerName || owner.ownerPhone);
  } catch (e) { /* không đọc được: để trống */ }

  /* 4e. Kiểm tra từng bước – báo lỗi đỏ ngay dưới ô, ô đúng giữ nguyên */
  const ERR = { clinic: 'err-clinic', services: 'err-services', pet: 'err-pet', petName: 'err-petName', date: 'err-date', slot: 'err-slot', fullName: 'err-fullName', phone: 'err-phone' };
  const STEP_FIELDS = [['clinic', 'services'], ['pet', 'petName'], ['date', 'slot'], ['fullName', 'phone']];
  function setError(name, msg) {
    const box = document.getElementById(ERR[name]);
    if (box) box.textContent = msg || '';
    const el = f[name];
    if (el && el.tagName && el.type !== 'checkbox' && el.type !== 'radio') el.setAttribute('aria-invalid', msg ? 'true' : 'false');
  }
  function stepErrors(i) {
    const errs = {};
    if (i === 0) {
      if (!clinic) errs.clinic = 'Chọn cơ sở thú y bạn muốn đặt lịch.';
      if (!$$('input[name="services"]:checked', form).length) errs.services = 'Chọn ít nhất 1 dịch vụ.';
    }
    if (i === 1) {
      if (!f.pet.value) errs.pet = 'Chọn thú cưng cần khám.';
      else if (f.pet.value === 'new' && !f.petName.value.trim()) errs.petName = 'Nhập tên bé.';
    }
    if (i === 2) {
      if (!f.date.value) errs.date = 'Chọn ngày khám.';
      else if (f.date.value < TODAY) errs.date = 'Chọn ngày từ hôm nay trở đi.';
      else if (!f.slot.value) errs.slot = 'Chọn một khung giờ còn trống.';
    }
    if (i === 3) {
      const phone = f.phone.value.replace(/[\s.-]/g, '');
      if (!f.fullName.value.trim()) errs.fullName = 'Nhập họ và tên.';
      if (!phone) errs.phone = 'Nhập số điện thoại.';
      else if (!/^0\d{9}$/.test(phone)) errs.phone = 'Số điện thoại cần 10 chữ số, bắt đầu bằng 0.';
    }
    return errs;
  }
  function validate(i) {
    const errs = stepErrors(i);
    STEP_FIELDS[i].forEach((name) => setError(name, errs[name]));
    const first = STEP_FIELDS[i].find((name) => errs[name]);
    if (first) {
      const el = f[first];
      const target = el && el.tagName ? el : $(`input[name="${first}"]:not(:disabled)`, form) || f.date;
      target.focus();
    }
    return !first;
  }

  /* 4f. Chuyển bước */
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
  }
  function goTo(i) {
    showStep(i);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    const first = $('input:not(:disabled), select, textarea', steps[i]);
    if (first) first.focus({ preventScroll: true });
  }
  $('#btn-next').addEventListener('click', () => { if (validate(current)) goTo(current + 1); });
  $('#btn-back').addEventListener('click', () => goTo(current - 1));

  /* 4g. Xem trước (cột phải) */
  function summary() {
    const pet = MY_PETS_SAMPLE.find((p) => p.id === f.pet.value);
    const newName = f.petName.value.trim();
    const iso = f.date.value;
    return {
      clinic,
      services: $$('input[name="services"]:checked', form).map((i) => i.value),
      pet: pet ? `${pet.name} · ${pet.info}` : (f.pet.value === 'new' && newName ? `${newName} · ${f.petSpecies.value} (chưa có hồ sơ)` : ''),
      time: [f.slot.value, iso ? `${WEEKDAYS[weekdayIndex(dayOf(iso))]} ${viDate(iso)}` : ''].filter(Boolean).join(', '),
      contact: [f.fullName.value.trim(), f.phone.value.trim()].filter(Boolean).join(' · '),
      note: f.note.value.trim()
    };
  }
  function preview() {
    const s = summary();
    $('#pv-clinic').textContent = s.clinic ? s.clinic.name : '[Chưa chọn cơ sở]';
    $('#pv-address').textContent = s.clinic ? s.clinic.address : '';
    $('#pv-services').textContent = s.services.join(', ') || '[Dịch vụ]';
    $('#pv-pet').textContent = s.pet || '[Thú cưng]';
    $('#pv-time').textContent = s.time || '[Ngày, giờ]';
    $('#pv-contact').textContent = s.contact || '[Họ tên, số điện thoại]';
    $('#vb-note-count').textContent = `${f.note.value.length} / 500`;
  }

  // Sửa ô nào thì xóa lỗi của ô đó + cập nhật xem trước
  form.addEventListener('input', (e) => { if (ERR[e.target.name]) setError(e.target.name, ''); preview(); });
  form.addEventListener('change', (e) => {
    const name = e.target.name;
    if (ERR[name]) setError(name, '');
    if (name === 'clinic') { clinic = findClinic(e.target.value); paintSlots(); }
    if (name === 'pet') { $('#vb-new-pet').hidden = f.pet.value !== 'new'; setError('petName', ''); }
    if (name === 'date') { setError('slot', ''); paintSlots(); }
    preview();
  });

  /* 4h. Gửi → màn hình xác nhận */
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (current !== steps.length - 1 || !validate(current)) return;
    const btn = $('#btn-submit');
    btn.disabled = true;               // khóa nút khi đang gửi: tránh gửi 2 lần
    btn.textContent = 'Đang gửi…';
    // BACKEND: POST /api/appointments → trả về mã yêu cầu, trạng thái "Chờ xác nhận"
    setTimeout(() => showDone(summary()), 700);
  });
  function showDone(s) {
    const now = new Date();
    $('#done-code').textContent = `LK${String(now.getFullYear()).slice(2)}${pad(now.getMonth() + 1)}${pad(now.getDate())}-${Math.floor(1000 + Math.random() * 9000)}`;
    $('#done-summary').innerHTML = [['Cơ sở', s.clinic.name], ['Dịch vụ', s.services.join(', ')], ['Thú cưng', s.pet], ['Thời gian', s.time], ['Liên hệ', s.contact], ['Ghi chú', s.note || 'Không có']]
      .map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`).join('');
    $('#done-phone').textContent = f.phone.value.trim();
    $('#done-clinic').href = `vet-detail.html?id=${s.clinic.id}`;
    form.hidden = true;
    $('#booking-aside').hidden = true;
    $('#booking-layout').classList.add('is-done');
    $('#booking-done').hidden = false;
    window.scrollTo({ top: 0, behavior: 'smooth' });
    $('#booking-done h1').focus({ preventScroll: true });
  }

  showStep(0);
  paintSlots();
  preview();
}
