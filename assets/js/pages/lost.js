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
    window.scrollTo({ top: 0, behavior: 'smooth' });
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
    const name = isMilo ? 'Milo' : (form.petName.value.trim() || '[Tên bé]');
    $('#pv-name').textContent = name;
    $('#pv-place').textContent = form.place.value.trim() || '[Nơi thấy bé lần cuối]';
    const date = form.lostDate.value ? form.lostDate.value.split('-').reverse().join('/') : '';   // 2026-12-06 → 06/12/2026
    $('#pv-time').textContent = [form.lostTime.value, date].filter(Boolean).join(', ') || '[Thời gian]';
    $('#pv-desc').textContent = form.desc.value.trim() || (isMilo ? MY_PETS[0].traits.join(' · ') : '[Đặc điểm nhận dạng]');
    const hide = form.hideContact.checked;
    const phone = form.phone.value.trim();
    $('#pv-contact').textContent = hide
      ? 'Liên hệ qua MyPet (số điện thoại và email đã ẩn)'
      : [phone && `SĐT ${phone}`, form.email.value.trim()].filter(Boolean).join(' · ') || '[Liên hệ]';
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
  const id = Number(new URLSearchParams(location.search).get('id')) || 1;
  const post = LOST_POSTS.find((p) => p.id === id) || LOST_POSTS[0];
  $('#d-status').innerHTML = statusBadge(post.status);
  $('#d-desc').textContent = post.desc;
  $('#d-area').textContent = post.area;
  $('#d-time').textContent = post.time;
  $('#d-main').style.background = post.bg;
  if (post.petid) $('#d-petid').hidden = false;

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
    window.scrollTo({ top: 0, behavior: 'smooth' });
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
  $('#tag-code').addEventListener('input', () => {
    const code = $('#tag-code').value.trim();
    $('#tag-search').href = `petid-lookup.html${code ? `?code=${encodeURIComponent(code)}` : ''}`;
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
    $('#pv-place').textContent = form.place.value.trim() || '[Phường, Quận]';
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
    // BACKEND: POST /api/found-posts → đối chiếu tin báo mất, gửi cho chủ nuôi
    form.hidden = true;
    $('#report-aside').hidden = true;
    $('#report-done').hidden = false;
    $('#report-done h1').focus();
  });
  showStep(0);
  paint();
}
