/* =========================================================
   THẤT LẠC & TÌM THẤY – TƯƠNG TÁC (dùng cho 3 trang)
   lost.html (danh sách) · lost-report.html (báo mất 4 bước) · lost-detail.html (chi tiết tin)
   1. Thẻ tin dùng chung   3. Form báo mất          5. Form người nhặt được (found-report.html)
   2. Trang danh sách      4. Trang chi tiết
   ========================================================= */

/* ---------- 1. THẺ TIN DÙNG CHUNG ---------- */
const statusBadge = (s) => `<span class="st ${LOST_STATUS[s].cls}">${LOST_STATUS[s].label}</span>`;
function lostCard(p) {
  return `
    <a class="lcard" href="lost-detail.html?id=${p.id}">
      <span class="lcard__img ph" style="background:${p.bg}">Ảnh bé ${statusBadge(p.status)}</span>
      <span class="lcard__body">
        <span class="lcard__name">${esc(p.name)} ${p.petid ? '<span class="ptag ptag--mint">Có PetID</span>' : ''}</span>
        <span class="lcard__desc">${esc(p.desc)}</span>
        <span class="lcard__meta">${icon('i-pin', 'icon icon--xs')} ${esc(p.area)} · ${esc(p.time)}</span>
      </span>
    </a>`;
}

/* ---------- 1.1 TRANG TRA CỨU PETID ---------- */
function renderPublicPetName(match, visibility) {
  const name = visibility.name ? esc(match.name) : 'Thú cưng chưa công khai tên';
  const breed = visibility.breed ? `${esc(match.species)} · ${esc(match.breed)}` : esc(match.species);
  return `<h2>${name}</h2><p>${breed}</p>`;
}

function renderPublicPetDetails(match, visibility) {
  return `
    ${visibility.color ? `<dt>Màu lông</dt><dd>${esc(match.color)}</dd>` : ''}
    ${visibility.marks ? `<dt>Đặc điểm nhận dạng</dt><dd>${esc(match.marks)}</dd>` : ''}
    ${visibility.chip ? `<dt>Số microchip</dt><dd>Chủ nuôi đã cho hiển thị</dd>` : ''}`;
}

if ($('#petid-page')) {
  const params = new URLSearchParams(location.search);
  const initialCode = (params.get('code') || '').trim().toUpperCase().replace(/\s+/g, '');
  const input = $('#petid-search-code');
  const form = $('#petid-search-form');
  const submit = $('#petid-search-submit');
  const error = $('#petid-search-error');
  const result = $('#petid-search-result');

  function renderLookup(code) {
    const normalized = code.trim().toUpperCase().replace(/\s+/g, '');
    input.value = normalized;
    error.textContent = '';
    input.setAttribute('aria-invalid', 'false');

    if (!normalized) {
      result.hidden = true;
      return;
    }

    if (!/^MP\d{8,12}$/.test(normalized)) {
      result.hidden = false;
      result.className = 'container petid-result-section petid-result-card petid-result-card--invalid';
      result.innerHTML = '<span class="eyebrow eyebrow--orange">MÃ KHÔNG ĐÚNG ĐỊNH DẠNG</span><h2>Không thể tra cứu mã này</h2><p>Mã PetID demo có định dạng MP cộng 8 chữ số.</p><a class="btn btn--outline" href="found-report.html">Tôi nhặt được thú cưng</a>';
      input.setAttribute('aria-invalid', 'true');
      error.textContent = 'Mã PetID chưa đúng định dạng.';
      input.focus();
      return;
    }

    submit.disabled = true;
    submit.setAttribute('aria-busy', 'true');
    submit.textContent = 'Đang tra cứu…';
    result.hidden = false;
    result.className = 'container petid-result-section petid-result-card';
    result.innerHTML = '<span class="petid-loading">Đang tra cứu thông tin công khai…</span>';

    window.setTimeout(() => {
      submit.disabled = false;
      submit.removeAttribute('aria-busy');
      submit.textContent = 'Tra cứu PetID';
      const match = PETID_LOOKUP.find((pet) => pet.code === normalized && pet.status === 'active');

      if (!match) {
        result.className = 'container petid-result-section petid-result-card petid-result-card--invalid';
        result.innerHTML = '<span class="eyebrow eyebrow--orange">KHÔNG TÌM THẤY</span><h2>PetID không tồn tại trong dữ liệu minh họa</h2><p>Kiểm tra lại mã trên thẻ. Nếu bé không có thẻ hoặc mã không hoạt động, bạn vẫn có thể tạo báo cáo tìm chủ.</p><a class="btn btn--outline" href="found-report.html">Tôi nhặt được thú cưng</a>';
        return;
      }

      let visibility;
      try {
        visibility = LostStorage.readVisibility(match.code);
      } catch (storageError) {
        console.error('[MyPet] Không thể đọc quyền hiển thị PetID.', storageError);
        result.className = 'container petid-result-section petid-result-card petid-result-card--invalid';
        result.innerHTML = '<h2>Không thể tải thông tin công khai</h2><p>Hãy kiểm tra dữ liệu và quyền lưu trữ của trình duyệt, sau đó thử lại.</p>';
        return;
      }
      const sample = [...DEFAULT_PETS, ...OWNER_DEMO_PETS].find((pet) =>
        pet.id === (match.ownerPetId || match.sampleImagePetId)
        && (!match.ownerPetId || (pet.code === match.code && pet.name === match.name))
        && pet.species === match.species && pet.breed === match.breed && pet.color === match.color);
      const showPhoto = visibility.name && visibility.breed && visibility.color && visibility.marks;
      const photo = showPhoto && sample ? PetDemoImages.get(sample) : null;
      result.innerHTML = `
        <div class="petid-public-profile">
          <div class="petid-public-profile__visual">
            <div class="petid-public-profile__image ph" style="background:${esc(match.bg)}">${!visibility.name ? 'Ảnh thú cưng' : `Ảnh ${esc(match.name)}`}${PetDemoImages.image(photo)}</div>
            ${photo ? `<span class="petid-public-profile__photo-note">Ảnh mẫu</span>${PetDemoImages.credit(photo)}` : ''}
          </div>
          <div class="petid-public-profile__body">
            <span class="badge badge--green">✓ PetID đang hoạt động</span>
            ${renderPublicPetName(match, visibility)}
            <dl class="petid-public-details">
              ${renderPublicPetDetails(match, visibility)}
              <dt>Liên hệ</dt><dd>Thông báo được gửi qua MyPet, không công khai số điện thoại.</dd>
            </dl>
          </div>
        </div>
        <div class="petid-owner-contact">
          <h3>Đã thấy bé này?</h3>
          <p>Gửi vị trí gần đúng và ảnh để chủ nuôi xác nhận. Bạn không cần cung cấp địa chỉ nhà của mình.</p>
          <a class="btn btn--primary" href="found-report.html?petid=${encodeURIComponent(normalized)}">Gửi thông báo cho chủ nuôi</a>
        </div>`;
    }, 600);
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    renderLookup(input.value);
  });

  if (initialCode) renderLookup(initialCode);
  else input.focus();
}

/* ---------- 2. TRANG DANH SÁCH ---------- */
if ($('#lost-page')) {
  const state = { status: 'all', species: 'all', view: 'list' };

  function paint() {
    const list = LOST_POSTS.filter((p) =>
      (state.status === 'all' || p.status === state.status) && (state.species === 'all' || p.species === state.species));
    $('#lost-grid').innerHTML = list.length
      ? list.map(lostCard).join('')
      : '<div class="empty-state"><strong>Chưa có tin phù hợp</strong><p class="muted">Thử đổi bộ lọc hoặc mở rộng bán kính.</p></div>';
    // Bản đồ: ghim theo vị trí gần đúng (bản thật dùng Google Maps / Leaflet)
    $('#lost-pins').innerHTML = list.map((p) =>
      `<a class="pin pin--${p.status}" href="lost-detail.html?id=${p.id}" style="left:${p.x}%;top:${p.y}%" aria-label="${esc(LOST_STATUS[p.status].label)}: ${esc(p.desc)}">${icon('i-paw', 'icon icon--xs')}</a>`).join('');
  }

  // (Đã bỏ các tab Tất cả / Bé bị mất / Được tìm thấy / Đã đoàn tụ: danh sách luôn hiện tất cả tin)
  $('#f-species').addEventListener('change', (e) => { state.species = e.target.value; paint(); });
  $$('#f-area, #f-radius, #f-time').forEach((s) => s.addEventListener('change', () =>
    showToast('Lọc theo khu vực, bán kính, thời gian cần vị trí thật từ backend.')));

  $('#view-toggle').addEventListener('click', (e) => {
    const b = e.target.closest('.seg__btn');
    if (!b) return;
    state.view = b.dataset.view;
    $$('#view-toggle .seg__btn').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    $('#lost-grid').hidden = state.view !== 'list';
    $('#lost-map').hidden = state.view !== 'map';
  });

  // Tra cứu PetID (người nhặt được bé nhập mã trên thẻ)
  $('#petid-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const input = $('#petid-code');
    const code = input.value.trim().toUpperCase().replace(/\s+/g, '');
    const error = $('#petid-error');

    if (!code) {
      error.textContent = 'Vui lòng nhập mã PetID.';
      input.setAttribute('aria-invalid', 'true');
      input.focus();
      return;
    }

    if (!/^MP\d{8,12}$/.test(code)) {
      error.textContent = 'Mã PetID demo có định dạng MP + 8 chữ số.';
      input.setAttribute('aria-invalid', 'true');
      input.focus();
      return;
    }

    window.location.href = `petid-lookup.html?code=${encodeURIComponent(code)}`;
  });
  paint();
}

/* ---------- 3. FORM BÁO MẤT (4 bước) ---------- */
if ($('#report-form')) {
  const form = $('#report-form');
  const steps = $$('.rstep', form);
  let current = 0;

  // Bước 1: chọn bé (từ hồ sơ hoặc nhập mới)
  $('#pet-choices').addEventListener('change', () => {
    const v = form.pet.value;
    $('#new-pet').hidden = v === 'milo';
    $('#traits').innerHTML = v === 'milo'
      ? MY_PETS[0].traits.map((t) => `<span class="fchip">${esc(t)}</span>`).join('') + '<span class="muted">Lấy từ hồ sơ của Milo</span>'
      : '<span class="muted">Nhập đặc điểm ở ô bên dưới.</span>';
    preview();
  });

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
    const firstField = $('input, select, textarea', steps[i]);
    window.scrollTo({ top: 0, behavior: UserSettings.scrollBehavior() });
    if (firstField) firstField.focus({ preventScroll: true });
  }

  // Kiểm tra các ô bắt buộc của bước hiện tại
  function stepValid() {
    const bad = $$('[required]', steps[current]).find((f) => !f.checkValidity());
    if (bad) { bad.reportValidity(); return false; }
    if (current === 3 && !$$('input[name="channel"]:checked').length) {
      showToast('Chọn ít nhất 1 cách để người khác liên hệ bạn.');
      return false;
    }
    return true;
  }
  $('#btn-next').addEventListener('click', () => { if (stepValid()) showStep(current + 1); });
  $('#btn-back').addEventListener('click', () => showStep(current - 1));

  // Hiện/ẩn ô tiền thưởng
  $('#reward-on').addEventListener('change', (e) => { $('#reward-box').hidden = !e.target.checked; });

  // Bán kính thông báo
  $('#radius').addEventListener('click', (e) => {
    const b = e.target.closest('.seg__btn');
    if (!b) return;
    $$('#radius .seg__btn').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    form.radius.value = b.dataset.km;
    preview();
  });

  // Ảnh: bản demo chỉ đếm số ảnh đã chọn
  $('#photos').addEventListener('change', (e) => {
    $('#photo-note').textContent = e.target.files.length ? `Đã chọn ${e.target.files.length} ảnh` : 'Chưa chọn ảnh';
  });

  // Bản xem trước tin (cột phải) cập nhật khi gõ
  function preview() {
    const isMilo = form.pet.value === 'milo';
    const name = isMilo ? 'Milo' : (form.petName.value.trim() || 'Chưa nhập tên bé');
    $('#pv-name').textContent = name;
    $('#pv-place').textContent = form.place.value.trim() || 'Chưa nhập nơi mất';
    const date = form.lostDate.value ? form.lostDate.value.split('-').reverse().join('/') : '';   // 2026-12-06 → 06/12/2026
    $('#pv-time').textContent = [form.lostTime.value, date].filter(Boolean).join(', ') || 'Chưa nhập thời gian';
    $('#pv-desc').textContent = form.desc.value.trim() || (isMilo ? MY_PETS[0].traits.join(' · ') : 'Chưa nhập đặc điểm nhận dạng');
    const hide = form.hideContact.checked;
    const phone = form.phone.value.trim();
    $('#pv-contact').textContent = hide
      ? 'Liên hệ qua MyPet (số điện thoại và email đã ẩn)'
      : [phone && `SĐT ${phone}`, form.email.value.trim()].filter(Boolean).join(' · ') || 'Chưa nhập thông tin liên hệ';
    $('#pv-radius').textContent = `Gửi thông báo trong bán kính ${form.radius.value} km`;
    $('#pv-reward').hidden = !form.reward.checked;
  }
  form.addEventListener('input', preview);
  form.addEventListener('change', preview);

  // Gửi tin → màn hình thành công
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!stepValid()) return;
    form.hidden = true;
    $('#report-aside').hidden = true;
    $('#report-done').hidden = false;
    $('#report-done h1').focus();
  });

  $('#traits').innerHTML = MY_PETS[0].traits.map((t) => `<span class="fchip">${esc(t)}</span>`).join('') + '<span class="muted">Lấy từ hồ sơ của Milo</span>';
  showStep(0);
  preview();
}

/* ---------- 4. TRANG CHI TIẾT ---------- */
if ($('#lost-detail')) {
  const idParam = new URLSearchParams(location.search).get('id');
  const id = Number(idParam);
  const invalidPost = !(Number.isInteger(id) && LOST_POSTS.some((p) => p.id === id));
  const post = invalidPost
    ? { status: 'lost', name: 'Không tìm thấy tin', desc: 'Tin này không tồn tại hoặc liên kết đã hết hiệu lực.', area: 'Chưa xác định', time: 'Chưa xác định', bg: '#F2F6F9', petid: false }
    : LOST_POSTS.find((p) => p.id === id);
  if (invalidPost) {
    $('#d-name').textContent = 'Không tìm thấy tin';
    $('#d-status').innerHTML = '<span class="st st--lost">Mã tin không hợp lệ</span>';
    $('#d-desc').textContent = 'Tin này không tồn tại hoặc liên kết đã hết hiệu lực.';
    $('#d-area').textContent = 'Chưa xác định';
    $('#d-time').textContent = 'Chưa xác định';
    $('#d-breed').textContent = 'Chưa xác định';
    $('#d-identity').textContent = 'Chưa xác định';
    $('#d-wear').textContent = 'Chưa xác định';
    $('#d-thumbs').innerHTML = '';
    $('#d-map-area').textContent = 'Bản đồ khu vực chưa có';
    $('#d-main').style.background = '#F2F6F9';
    $$('.detail-side').forEach((side) => { side.hidden = true; });
  } else {
    $('#d-name').textContent = post.name;
  $('#d-status').innerHTML = statusBadge(post.status);
  $('#d-desc').textContent = post.desc;
  $('#d-area').textContent = post.area;
  $('#d-time').textContent = post.time;
  $('#d-map-area').textContent = `Bản đồ khu vực gần đúng · ${post.area}`;
  $('#d-breed').textContent = post.breed || 'Chưa cập nhật';
  $('#d-identity').textContent = post.identity || 'Chưa cập nhật';
  $('#d-wear').textContent = post.wear || 'Chưa cập nhật';
  $('#d-main').style.background = post.bg;
  if (post.petid) $('#d-petid').hidden = false;
  }

  // Ảnh nhỏ
  const SHADES = [post.bg, '#E6EEF8', '#EEF3E6', '#FBE7E1'];
  $('#d-thumbs').innerHTML = SHADES.map((bg, i) =>
    `<button type="button" class="thumb" style="background:${bg}" data-i="${i}" aria-label="Ảnh ${i + 1}" aria-pressed="${i === 0}"></button>`).join('');
  $('#d-thumbs').addEventListener('click', (e) => {
    const t = e.target.closest('.thumb');
    if (!t) return;
    $('#d-main').style.background = SHADES[Number(t.dataset.i)];
    $$('#d-thumbs .thumb').forEach((x) => x.setAttribute('aria-pressed', String(x === t)));
  });

  // Dòng thời gian "đã có người thấy"
  function paintSightings() {
    $('#sightings').innerHTML = SIGHTINGS.map((s) => `
      <li><span class="sdot"></span><div><strong>${esc(s.when)}</strong> · ${esc(s.where)}<p>${esc(s.note)}</p></div></li>`).join('');
    $('#sight-count').textContent = `${SIGHTINGS.length} lần`;
  }
  paintSightings();

  // Báo "Tôi đã thấy bé này"
  $('#sight-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const f = e.target;
    if (!f.checkValidity()) { f.reportValidity(); return; }
    SIGHTINGS.unshift({ when: 'Vừa xong', where: f.where.value.trim(), note: f.note.value.trim() || 'Không có ghi chú.' });
    paintSightings();
    f.reset();
    $('#sight-status').textContent = 'Đã gửi. MyPet sẽ báo cho chủ nuôi (bản thật cần backend).';
  });

  // Chia sẻ
  $('#share').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-share]');
    if (!b) return;
    if (b.dataset.share === 'copy') {
      (navigator.clipboard ? navigator.clipboard.writeText(location.href) : Promise.reject())
        .then(() => showToast('Đã sao chép link tin.'))
        .catch(() => showToast('Không sao chép được, hãy copy link trên thanh địa chỉ.'));
    } else if (b.dataset.share === 'print') {
      window.print();
    } else {
      showToast(`Chia sẻ lên ${b.textContent.trim()} cần gắn link chia sẻ khi web có tên miền thật.`);
    }
  });

  $('#btn-message').addEventListener('click', () => showToast('Nhắn cho chủ qua MyPet (ẩn số) cần backend.'));
  $('#btn-found').addEventListener('click', () => {
    $('#d-status').innerHTML = statusBadge('home');
    $('#btn-found').disabled = true;
    $('#btn-found').textContent = 'Đã đánh dấu đoàn tụ';
    showToast('Chúc mừng bé đã về nhà! Tin chuyển sang "Đã đoàn tụ".');
  });
}

/* ---------- 5. FORM NGƯỜI NHẶT ĐƯỢC (4 bước) ---------- */
if ($('#found-form')) {
  const form = $('#found-form');
  const steps = $$('.rstep', form);
  let current = 0;
  const SPECIES = { cho: 'Chó', meo: 'Mèo', khac: 'Thú cưng' };
  const petidParam = new URLSearchParams(location.search).get('petid');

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
    window.scrollTo({ top: 0, behavior: UserSettings.scrollBehavior() });
  }
  function stepValid() {
    const bad = $$('[required]', steps[current]).find((f) => !f.checkValidity());
    if (bad) { bad.reportValidity(); return false; }
    return true;
  }
  $('#btn-next').addEventListener('click', () => { if (stepValid()) showStep(current + 1); });
  $('#btn-back').addEventListener('click', () => showStep(current - 1));

  // Bước 1: có thẻ PetID → tra mã; không có → gợi ý quét microchip
  function paintTag() {
    const hasTag = form.tag.value === 'yes';
    $('#tag-lookup').hidden = !hasTag;
    $('#chip-hint').hidden = hasTag;
  }
  if (petidParam) {
    const petidRadio = $(`input[name="tag"][value="yes"]`, form);
    petidRadio.checked = true;
    $('#tag-code').value = petidParam.trim().toUpperCase();
  }
  $('#tag-search').addEventListener('click', () => {
    const code = $('#tag-code').value.trim().toUpperCase().replace(/\s+/g, '');
    const result = $('#tag-result');
    if (!code) { $('#tag-code').focus(); return; }
    const match = PETID_LOOKUP.find((pet) => pet.code === code);
    if (match) {
      let visibility;
      try {
        visibility = LostStorage.readVisibility(match.code);
      } catch (error) {
        console.error('[MyPet] Không thể đọc quyền hiển thị PetID.', error);
        result.innerHTML = '<span>Không thể tải thông tin công khai. Hãy kiểm tra dữ liệu và thử lại.</span>';
        result.hidden = false;
        return;
      }
      const name = visibility.name ? match.name : 'Thú cưng chưa công khai tên';
      const breed = visibility.breed ? ` ${match.breed}` : '';
      result.innerHTML = `<span class="lookup__img ph" style="background:${esc(match.bg)}">Ảnh</span><span><strong>${esc(name)} · ${esc(match.species)}${esc(breed)}</strong><br>MyPet đã gửi thông báo minh họa cho chủ nuôi. Chủ sẽ liên hệ bạn qua MyPet (ẩn số).</span>`;
      result.hidden = false;
    } else {
      result.innerHTML = '<span class="lookup__img ph">?</span><span><strong>Không tìm thấy mã trong dữ liệu minh họa</strong><br>Kiểm tra lại mã hoặc tiếp tục khai báo bé không có thẻ PetID.</span>';
      result.hidden = false;
    }
  });

  // Ảnh
  $('#photos').addEventListener('change', (e) => {
    $('#photo-note').textContent = e.target.files.length ? `Đã chọn ${e.target.files.length} ảnh` : 'Chưa chọn ảnh';
  });

  // Cập nhật theo lựa chọn + bản xem trước + tin khớp
  function paint() {
    paintTag();
    $('#hurt-note').hidden = form.health.value === 'ok';
    $('#clinic-field').hidden = form.keep.value !== 'clinic';
    const sp = form.species.value;
    $('#pv-title').textContent = `${SPECIES[sp]} chưa rõ tên`;
    $('#pv-place').textContent = form.place.value.trim() || 'Chưa nhập nơi nhặt';
    $('#pv-keep').textContent = $(`input[name="keep"]:checked`).closest('label').querySelector('strong').textContent;
    const ch = $$('input[name="channel"]:checked').map((c) => c.nextElementSibling.nextElementSibling.textContent.replace('Tin nhắn ', '').replace('Gọi điện thoại', 'Gọi điện'));
    $('#pv-contact').textContent = (ch.join(' · ') || 'chưa chọn') + (form.hideContact.checked ? ' (ẩn số, ẩn email)' : '');
    const kind = sp === 'khac' ? 'khac' : sp;
    const list = LOST_POSTS.filter((p) => p.status === 'lost' && p.species === kind);
    $('#matches').innerHTML = list.length
      ? list.map((p) => `<a class="match" href="lost-detail.html?id=${p.id}"><span class="match__img" style="background:${p.bg}"></span><span><strong>${esc(p.name)} · ${esc(p.desc)}</strong>Mất tại ${esc(p.area)} · ${esc(p.time)}</span></a>`).join('')
      : '<span class="muted">Chưa có tin báo mất phù hợp.</span>';
  }
  form.addEventListener('input', paint);
  form.addEventListener('change', paint);

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!stepValid()) return;
    const petidCode = petidParam || ($('#tag-code').value.trim().toUpperCase().replace(/\s+/g, '') || null);
    const contactChannels = $$('input[name="channel"]:checked').map((input) => input.value);
    const now = new Date();
    const request = {
      id: `F${String(now.getTime()).slice(-8)}`,
      petid: petidCode,
      place: form.place.value.trim() || '',
      foundDate: form.foundDate.value || '',
      foundTime: form.foundTime.value || '',
      species: form.species.value,
      color: form.color.value.trim(),
      breed: form.breed.value.trim(),
      health: form.health.value,
      keep: form.keep.value,
      phone: form.phone.value.trim(),
      hideContact: form.hideContact.checked,
      channels: contactChannels,
      status: 'pending',
      createdAt: now.toISOString()
    };
    try {
      LostStorage.addRequest(request);
    } catch (error) {
      console.error('[MyPet] Không thể lưu báo tìm thấy.', error);
      showToast('Không thể lưu báo tìm thấy. Hãy kiểm tra dữ liệu và quyền lưu trữ.');
      return;
    }
    if ($('#found-request-status')) {
      $('#found-request-status').textContent = `Yêu cầu #${request.id} đang chờ chủ nuôi xác nhận. Số điện thoại của bạn không công khai.`;
    }
    form.hidden = true;
    $('#report-aside').hidden = true;
    $('#report-done').hidden = false;
    $('#report-done h1').focus();
  });
  showStep(0);
  paint();
}
