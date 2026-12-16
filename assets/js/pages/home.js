/* =========================================================
   MYPET – TƯƠNG TÁC RIÊNG CỦA TRANG CHỦ (index.html)
   Header, footer, giỏ hàng, tìm kiếm… nằm ở assets/js/core/layout.js (dùng chung).
   4. Banner tự chạy   5. Cơ sở thú y + bộ lọc   6. Thất lạc, bài viết, hồ sơ mẫu
   ========================================================= */

/* ---------- 4. BANNER TỰ CHẠY ---------- */
const SLIDE_MS = 5000;              // mỗi slide hiện 5 giây
const hero = $('#hero');
const slides = $$('.hero__slide', hero);
const dots = $$('.hero__dot', hero);
let current = 0;
let elapsed = 0;
let lastTime = null;
let pausedByHover = false;
let pausedByFocus = false;

function goTo(index) {
  current = (index + slides.length) % slides.length;
  elapsed = 0;
  slides.forEach((s, i) => {
    s.classList.toggle('is-active', i === current);
    s.setAttribute('aria-hidden', String(i !== current));
    // Không cho nhấn Tab vào nút của slide đang ẩn
    $$('a, button', s).forEach((el) => { el.tabIndex = i === current ? 0 : -1; });
  });
  dots.forEach((d, i) => d.setAttribute('aria-current', String(i === current)));
  paintBars();
}

function paintBars() {
  const progress = Math.min(elapsed / SLIDE_MS, 1);
  dots.forEach((d, i) => {
    const fill = i < current ? 1 : i === current ? progress : 0;
    $('.hero__fill', d).style.width = (fill * 100) + '%';
  });
}

function tick(time) {
  if (lastTime === null) lastTime = time;
  const delta = time - lastTime;
  lastTime = time;
  const paused = UserSettings.prefersReducedMotion() || pausedByHover || pausedByFocus || document.hidden;
  if (!paused) {
    elapsed += delta;
    if (elapsed >= SLIDE_MS) goTo(current + 1);
    else paintBars();
  }
  requestAnimationFrame(tick);
}

dots.forEach((d) => d.addEventListener('click', () => goTo(Number(d.dataset.go))));
hero.addEventListener('mouseenter', () => { pausedByHover = true; });
hero.addEventListener('mouseleave', () => { pausedByHover = false; });
hero.addEventListener('focusin', (e) => { pausedByFocus = e.target.matches(':focus-visible'); });   // chỉ dừng khi dùng bàn phím
hero.addEventListener('focusout', () => { pausedByFocus = false; });

goTo(0);
requestAnimationFrame(tick);

/* ---------- TỔNG QUAN TÀI KHOẢN ---------- */
(() => {
  const section = $('#home-personal');
  const content = $('#home-personal-content');
  const sessionError = $('#home-personal-session-error');
  const petsMessage = $('#home-personal-pets');
  const preferredMessage = $('#home-personal-preferred');
  const preferredLink = $('#home-personal-preferred-link');
  let userId;
  try {
    userId = AccountStorage.readSession()?.id;
  } catch (error) {
    console.error('[MyPet] Không thể đọc phiên để tải tổng quan.', error);
    section.hidden = false;
    content.hidden = true;
    sessionError.hidden = false;
    sessionError.textContent = 'Không thể đọc phiên đăng nhập. Hãy kiểm tra dữ liệu trình duyệt.';
    return;
  }
  if (!userId) return;
  section.hidden = false;

  function render() {
    try {
      if (AccountStorage.readSession()?.id !== userId) {
        content.hidden = true;
        sessionError.hidden = false;
        sessionError.textContent = 'Tài khoản đã thay đổi. Hãy tải lại trang để xem tổng quan.';
        return;
      }
    } catch (error) {
      console.error('[MyPet] Không thể kiểm tra phiên để tải tổng quan.', error);
      content.hidden = true;
      sessionError.hidden = false;
      sessionError.textContent = 'Không thể kiểm tra phiên đăng nhập. Hãy tải lại trang.';
      return;
    }
    content.hidden = false;
    sessionError.hidden = true;
    let pets;
    try {
      pets = UserSettings.readPets(userId);
      petsMessage.removeAttribute('role');
      petsMessage.textContent = pets.length ? `${pets.length} hồ sơ thú cưng.` : 'Bạn chưa có hồ sơ thú cưng.';
    } catch (error) {
      console.error('[MyPet] Không thể tải thú cưng trong tổng quan.', error);
      petsMessage.setAttribute('role', 'alert');
      petsMessage.textContent = 'Không thể tải hồ sơ thú cưng. Hãy kiểm tra dữ liệu trình duyệt.';
    }
    preferredLink.hidden = true;
    preferredMessage.removeAttribute('role');
    try {
      const preferredPet = UserSettings.read(userId).settings.preferredPet;
      if (!preferredPet) {
        preferredMessage.textContent = 'Bạn chưa chọn thú cưng ưu tiên.';
        preferredLink.href = 'account-settings.html';
        preferredLink.textContent = 'Chọn thú cưng ưu tiên';
        preferredLink.hidden = false;
      } else if (pets) {
        const pet = pets.find((item) => item.id === preferredPet);
        preferredMessage.textContent = pet ? pet.name : 'Thú cưng ưu tiên không còn trong danh sách.';
        preferredLink.href = pet ? `pet-profile.html?pet=${encodeURIComponent(pet.id)}` : 'account-settings.html';
        preferredLink.textContent = pet ? 'Xem hồ sơ →' : 'Chọn lại trong cài đặt →';
        preferredLink.hidden = false;
      } else {
        preferredMessage.setAttribute('role', 'alert');
        preferredMessage.textContent = 'Không thể xác định thú cưng ưu tiên khi danh sách không khả dụng.';
      }
    } catch (error) {
      console.error('[MyPet] Không thể tải thú cưng ưu tiên trong tổng quan.', error);
      preferredMessage.setAttribute('role', 'alert');
      preferredMessage.textContent = 'Không thể tải cài đặt thú cưng ưu tiên. Hãy kiểm tra dữ liệu trình duyệt.';
    }
  }

  render();
  window.addEventListener('storage', (event) => {
    if (event.key === null || [AccountStorage.sessionKey, UserSettings.key(userId), `mypet_pets_${userId}`].includes(event.key)) render();
  });
})();

(() => {
  const sections = $$('[data-home-section]');
  const sectionContainer = $('#home-custom-sections');
  const notice = $('#home-preferences-error');

  function applyHomeSections() {
    try {
      const userId = UserSettings.sessionId();
      const settings = userId ? UserSettings.read(userId).settings : UserSettings.defaults;
      const anchor = document.getElementById(location.hash.slice(1));
      const focused = document.activeElement;
      let moved = false;
      settings.homeSectionOrder.forEach((name, index) => {
        const section = sections.find((item) => item.dataset.homeSection === name);
        if (sectionContainer.children[index] !== section) {
          sectionContainer.insertBefore(section, sectionContainer.children[index] || null);
          moved = true;
        }
      });
      sections.forEach((section) => {
        section.hidden = !settings[section.dataset.homeSection] && !(anchor && section.contains(anchor));
      });
      if (moved && focused && sectionContainer.contains(focused) && document.activeElement !== focused) {
        focused.focus({ preventScroll: true });
      }
      if (moved && anchor && sectionContainer.contains(anchor)) {
        requestAnimationFrame(() => {
          if (document.getElementById(location.hash.slice(1)) === anchor && !anchor.closest('[hidden]')) anchor.scrollIntoView();
        });
      }
      notice.hidden = true;
      notice.textContent = '';
    } catch (error) {
      console.error('[MyPet] Không thể tải tùy chọn trang chủ.', error);
      notice.textContent = 'Không thể áp dụng tùy chọn trang chủ. Hãy kiểm tra dữ liệu trình duyệt.';
      notice.hidden = false;
    }
  }

  applyHomeSections();
  window.addEventListener('storage', (event) => {
    if (event.key === null || event.key === 'mypet_session' || event.key.startsWith('mypet_settings_')) applyHomeSections();
  });
  window.addEventListener('hashchange', () => {
    const anchor = document.getElementById(location.hash.slice(1));
    const wasHidden = anchor && sections.some((section) => section.hidden && section.contains(anchor));
    applyHomeSections();
    if (wasHidden && !anchor.closest('[hidden]')) anchor.scrollIntoView();
  });
})();

/* ---------- 5. CƠ SỞ THÚ Y + BỘ LỌC ---------- */
const filters = {
  sort: null,               // 'rating' | null
  area: '',
  distance: '',
  services: [],
  species: [],
  openNow: false,
  emergency247: false,
  inpatient: false,
  rating4: false
};

const panel = $('#filter-panel');
const filterBtn = $('#btn-filter');

// Tạo các ô tích + danh sách khu vực từ dữ liệu
$('#f-services').insertAdjacentHTML('beforeend', FILTER_OPTIONS.services
  .map((s) => `<label class="check"><input type="checkbox" name="services" value="${esc(s.label)}"> ${esc(s.label)}</label>`).join(''));
$('#f-species').insertAdjacentHTML('beforeend', FILTER_OPTIONS.species
  .map((s) => `<label class="check"><input type="checkbox" name="species" value="${esc(s.label)}"> ${esc(s.label)}</label>`).join(''));
$('#f-area').insertAdjacentHTML('beforeend', [...new Set(CLINICS.map((c) => c.district).filter(Boolean))]
  .sort((a, b) => a.localeCompare(b, 'vi')).map((d) => `<option>${esc(d)}</option>`).join(''));

function matches(clinic) {
  // Trường có giá trị null = chưa có dữ liệu → không khẳng định là phù hợp
  if (filters.area && clinic.district !== filters.area) return false;
  if (filters.distance && !(clinic.distanceKm !== null && clinic.distanceKm <= Number(filters.distance))) return false;
  if (filters.services.some((s) => !clinic.services.includes(s))) return false;
  if (filters.species.length && !(clinic.species && filters.species.every((s) => clinic.species.includes(s)))) return false;
  if (filters.openNow && isOpenNow(clinic) !== true) return false;
  if (filters.emergency247 && clinic.emergency247 !== true) return false;
  if (filters.inpatient && clinic.inpatient !== true) return false;
  if (filters.rating4 && !(clinic.rating !== null && clinic.rating >= 4)) return false;
  return true;
}

// Thẻ cơ sở (clinicCard), sắp xếp (sortClinics), giờ mở cửa (isOpenNow): assets/js/core/clinic.js
const HOME_LIMIT = 5;   // trang chủ chỉ hiện 5 cơ sở (1 hàng 5 cột); xem hết ở vets.html

function activeFilterCount() {
  return (filters.area ? 1 : 0) + (filters.distance ? 1 : 0) + filters.services.length + filters.species.length
    + ['openNow', 'emergency247', 'inpatient', 'rating4'].filter((k) => filters[k]).length;
}

function renderClinics() {
  const result = sortClinics(CLINICS.filter(matches), filters.sort).slice(0, HOME_LIMIT);
  const list = $('#vet-list');
  if (result.length) {
    list.innerHTML = result.map(clinicCard).join('');
  } else {
    list.innerHTML = `
      <div class="empty-state">
        <strong>Chưa có cơ sở phù hợp</strong>
        <p class="muted">Dữ liệu về năng lực, giờ mở cửa và đánh giá của các cơ sở đang chờ MyPet cập nhật.</p>
        <button type="button" class="btn btn--outline btn--sm" data-action="reset-filters">Xóa bộ lọc</button>
      </div>`;
  }
  $('#vet-result').textContent = `Đang hiện ${result.length} / ${CLINICS.length} cơ sở`;

  const count = activeFilterCount();
  const badge = $('#filter-count');
  badge.hidden = count === 0;
  badge.textContent = count;

  // Đồng bộ trạng thái chip lọc nhanh
  $$('.chip[data-chip]').forEach((chip) => {
    const key = chip.dataset.chip;
    const on = key === 'default' ? filters.sort === null : key === 'rating' ? filters.sort === key : filters[key];
    chip.setAttribute('aria-pressed', String(on));
  });
}

// Chip lọc nhanh
$$('.chip[data-chip]').forEach((chip) => {
  chip.addEventListener('click', () => {
    const key = chip.dataset.chip;
    if (key === 'default') filters.sort = null;
    else if (key === 'rating') filters.sort = filters.sort === key ? null : key;
    else filters[key] = !filters[key];
    renderClinics();
  });
});

// Đưa trạng thái hiện tại vào bảng lọc khi mở
function fillPanel() {
  panel.area.value = filters.area;
  panel.distance.value = filters.distance;
  $$('input[name="services"]', panel).forEach((i) => { i.checked = filters.services.includes(i.value); });
  $$('input[name="species"]', panel).forEach((i) => { i.checked = filters.species.includes(i.value); });
  ['openNow', 'emergency247', 'inpatient', 'rating4'].forEach((k) => { panel[k].checked = filters[k]; });
}

function togglePanel(open) {
  panel.hidden = !open;
  filterBtn.setAttribute('aria-expanded', String(open));
  if (open) { fillPanel(); panel.area.focus(); }
}

filterBtn.addEventListener('click', () => togglePanel(panel.hidden));

panel.addEventListener('submit', (e) => {
  e.preventDefault();                     // không tải lại trang
  filters.area = panel.area.value;
  filters.distance = panel.distance.value;
  filters.services = $$('input[name="services"]:checked', panel).map((i) => i.value);
  filters.species = $$('input[name="species"]:checked', panel).map((i) => i.value);
  ['openNow', 'emergency247', 'inpatient', 'rating4'].forEach((k) => { filters[k] = panel[k].checked; });
  togglePanel(false);
  renderClinics();
  filterBtn.focus();
});

function resetFilters() {
  Object.assign(filters, { sort: null, area: '', distance: '', services: [], species: [], openNow: false, emergency247: false, inpatient: false, rating4: false });
  fillPanel();
  renderClinics();
}
$('#btn-filter-reset').addEventListener('click', resetFilters);
document.addEventListener('click', (e) => {
  if (e.target.closest('[data-action="reset-filters"]')) resetFilters();
});

renderClinics();

/* ---------- 6. THẤT LẠC, BÀI VIẾT, HỒ SƠ MẪU ---------- */
$('#lost-list').innerHTML = LOST_PETS.map((p) => `
  <article class="lost-card">
    <div class="lost-card__img">Ảnh bé</div>
    <div class="lost-card__body">
      <div class="lost-card__name">${esc(p.name)} · ${esc(p.kind)}</div>
      <div class="muted">Mất tại ${esc(p.place)} · ${esc(p.time)}</div>
      <a class="btn btn--sm" href="lost-detail.html?id=${p.id}">Tôi đã thấy bé</a>
    </div>
  </article>`).join('');

let homePosts;
try {
  homePosts = KnowledgeStorage.loadAll();
} catch (error) {
  console.error('[MyPet] Không thể tải bài viết đã lưu.', error);
  const notice = $('#knowledge-storage-error');
  notice.textContent = 'Không thể tải bài viết đã lưu. Trang chủ chỉ hiển thị bài mẫu; hãy kiểm tra dữ liệu và quyền lưu trữ.';
  notice.hidden = false;
  homePosts = [...POSTS];
}
$('#post-list').innerHTML = homePosts
  .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  .slice(0, 4)
  .map((p) => `
  <article class="card">
    <div class="card__img card__img--warm">Ảnh minh họa</div>
    <div class="card__body">
      <a class="post-tag" href="knowledge.html?tags=${encodeURIComponent(p.tag)}">${esc(p.tag)}</a>
      <h3 class="card__title"><a class="link-strong knowledge-title-link" href="knowledge-detail.html?id=${encodeURIComponent(p.id)}">${esc(p.title)}</a></h3>
      <p class="post-desc">${esc(p.desc)}</p>
      <div class="knowledge-card__meta">${esc(p.author)} · ${new Date(`${p.createdAt}T00:00:00`).toLocaleDateString('vi-VN')}</div>
      ${p.source === 'local' ? '<span class="knowledge-local-label">Bài viết demo · Chỉ trên trình duyệt này</span>' : ''}
    </div>
  </article>`).join('');

// Tab trong thẻ hồ sơ mẫu (dùng được cả bằng phím mũi tên)
const tabs = $$('.tab');
function selectTab(tab) {
  tabs.forEach((t) => {
    const on = t === tab;
    t.setAttribute('aria-selected', String(on));
    t.tabIndex = on ? 0 : -1;
    $('#' + t.getAttribute('aria-controls')).hidden = !on;
  });
  tab.focus();
}
tabs.forEach((tab, i) => {
  tab.addEventListener('click', () => selectTab(tab));
  tab.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') selectTab(tabs[(i + 1) % tabs.length]);
    if (e.key === 'ArrowLeft') selectTab(tabs[(i - 1 + tabs.length) % tabs.length]);
  });
});
