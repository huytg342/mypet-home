/* =========================================================
   MYPET – PHẦN DÙNG CHUNG CHO MỌI TRANG (layout.js)
   Header, footer, bộ icon và các tiện ích được viết MỘT lần ở đây.
   Mỗi trang chỉ cần:
     <body data-page="home|petshop|lost">
       <div id="site-header"></div> ... <div id="site-footer"></div>
     <script src="assets/js/data/data.js"></script>
     <script src="assets/js/core/layout.js"></script>
     <script src="assets/js/pages/<trang>.js"></script>
   1. Tiện ích chung, tài khoản   4. Menu thả xuống (Hỗ trợ 24/7, Tài khoản), phím Esc
   2. Chèn header/footer          5. Giỏ hàng (lưu trong trình duyệt)
   3. Menu + mega menu            6. Tìm kiếm, nhận tin, link demo
   ========================================================= */

/* ---------- 1. TIỆN ÍCH CHUNG ---------- */
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
// Chống chèn mã độc khi đưa chữ vào HTML (dữ liệu thật sau này lấy từ API)
const esc = (str) => String(str).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const icon = (id, cls = 'icon') => `<svg class="${cls}" aria-hidden="true"><use href="#${id}"/></svg>`;
const orTodo = (value, placeholder) => (value === null || value === undefined ? placeholder : value);
const PAGE = document.body.dataset.page || 'home';

let toastTimer;
function showToast(message) {
  const toast = $('#toast');
  toast.textContent = message;
  toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { toast.hidden = true; }, 3200);
}

// Thanh lối tắt có mũi tên mở rộng (trang loài ở Kiến thức, Petshop). CSS: .quick--expand trong style.css.
// Hàng đầu hiện sẵn `shown` mục; mũi tên tròn nhỏ ở giữa mép dưới → kéo ra (có hiệu ứng) các mục còn lại.
//   box:   khung <div class="quick quick--expand" id="…"> (cần có id)
//   items: mảng chuỗi HTML, mỗi chuỗi là 1 mục .quick__item (link hoặc nút)
//   label: tên gọi các mục, dùng cho chữ gợi ý ở mũi tên, VD "Xem thêm 3 chủ đề"
// Trả về hàm setOpen(true/false) để mở / đóng từ bên ngoài.
function quickExpand(box, items, { shown = 5, label = 'mục' } = {}) {
  const extra = items.slice(shown);
  box.innerHTML = `<div class="quick__row">${items.slice(0, shown).join('')}</div>${extra.length ? `
    <div class="quick__more" id="${box.id}-more"><div class="quick__clip"><div class="quick__row">${extra.join('')}</div></div></div>
    <button type="button" class="quick__toggle" aria-controls="${box.id}-more">${icon('i-chev')}</button>` : ''}`;
  const toggle = $('.quick__toggle', box);
  function setOpen(open) {
    if (!toggle) return;
    const text = open ? `Thu gọn ${label}` : `Xem thêm ${extra.length} ${label}`;
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', text);   // nút chỉ có mũi tên: trình đọc màn hình đọc chữ này
    toggle.title = text;                       // di chuột vào mũi tên thì hiện chữ gợi ý
    $('.quick__more', box).classList.toggle('is-open', open);   // hiệu ứng kéo ra do CSS lo
  }
  if (toggle) toggle.addEventListener('click', () => setOpen(toggle.getAttribute('aria-expanded') !== 'true'));
  setOpen(false);
  return setOpen;
}

// Hàng ô tròn ảnh to trượt ngang (Kiến thức "Khám phá theo loài", Petshop "Mua theo thú cưng"). CSS: .circles trong style.css.
//   box:        khung <div class="circles" id="…">
//   items:      [{ href, label, bg, img }] – img null → ô hiện nền màu bg + chữ "Ảnh …"
//   labelledby: id của tiêu đề phía trên (trình đọc màn hình đọc tên danh sách)
// Nút ‹ › chỉ hiện khi còn ô bị khuất ở phía đó; bấm → trượt gần 1 khung nhìn (CSS scroll-snap cho dừng đúng đầu 1 ô).
function circleRail(box, items, { labelledby = '' } = {}) {
  box.innerHTML = `
    <button type="button" class="circles__nav circles__nav--prev" aria-label="Xem phía trước" hidden>${icon('i-chev')}</button>
    <ul class="circles__track" role="list"${labelledby ? ` aria-labelledby="${labelledby}"` : ''}>${items.map((c) => `
      <li class="circles__item">
        <a class="circle-card" href="${c.href}">
          <span class="circle-card__img ph" style="background:${c.bg}">${c.img ? `<img src="${esc(c.img)}" alt="" loading="lazy">` : `Ảnh ${esc(c.label.toLowerCase())}`}</span>
          <span class="circle-card__name">${esc(c.label)}</span>
        </a>
      </li>`).join('')}
    </ul>
    <button type="button" class="circles__nav circles__nav--next" aria-label="Xem thêm" hidden>${icon('i-chev')}</button>`;
  const track = $('.circles__track', box);
  const prev = $('.circles__nav--prev', box);
  const next = $('.circles__nav--next', box);
  function update() {
    const max = track.scrollWidth - track.clientWidth;   // trượt được tối đa bao nhiêu px (0 = vừa đủ chỗ, không cần nút)
    const focused = document.activeElement;
    prev.hidden = track.scrollLeft <= 2;
    next.hidden = track.scrollLeft >= max - 2;
    // Nút đang được chọn bằng bàn phím mà vừa bị ẩn (trượt hết) → chuyển sang nút còn lại, không để mất con trỏ
    if (focused === next && next.hidden && !prev.hidden) prev.focus();
    if (focused === prev && prev.hidden && !next.hidden) next.focus();
  }
  const slide = (dir) => track.scrollBy({
    left: dir * Math.max(track.clientWidth * 0.8, 200),
    behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'   // người dùng tắt hiệu ứng: nhảy ngay
  });
  prev.addEventListener('click', () => slide(-1));
  next.addEventListener('click', () => slide(1));
  track.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', update);
  update();
}

// Tài khoản người nuôi – bản demo lưu trong trình duyệt (localStorage), chưa có máy chủ.
//   mypet_session = '1'  → đang đăng nhập. Vào bằng login.html (SĐT/email + mật khẩu bất kỳ)
//                          hoặc thêm ?dangnhap=1 vào link bất kỳ; ?dangnhap=0 để đăng xuất.
//   mypet_owner = {...}  → thông tin người nuôi, DÙNG CHUNG: hồ sơ (account.html) sửa ở đây,
//                          bước 1 tạo hồ sơ thú cưng, form Đại sứ, form Đặt lịch đọc lại để điền sẵn.
// BACKEND: loggedIn() → kiểm tra phiên đăng nhập; get() → GET /api/me; save() → PATCH /api/me.
const Account = {
  SESSION: 'mypet_session',
  OWNER: 'mypet_owner',
  loggedIn() {
    try { return localStorage.getItem(this.SESSION) === '1'; } catch (e) { return false; }
  },
  login() { try { localStorage.setItem(this.SESSION, '1'); } catch (e) { /* trình duyệt chặn lưu: bỏ qua */ } },
  logout() { try { localStorage.removeItem(this.SESSION); } catch (e) { /* bỏ qua */ } },
  get() {
    try { return JSON.parse(localStorage.getItem(this.OWNER)) || {}; } catch (e) { return {}; }
  },
  // Chỉ ghi đè các ô được truyền vào, các ô khác giữ nguyên
  save(patch) {
    const data = { ...this.get(), ...patch };
    try { localStorage.setItem(this.OWNER, JSON.stringify(data)); } catch (e) { /* trình duyệt chặn lưu: bỏ qua */ }
    return data;
  },
  // Tên gọi = chữ cuối của họ tên ("Nguyễn Văn An" → "An"); chữ cái đầu của tên gọi dùng làm ảnh đại diện tạm
  firstName: (name) => (name || '').trim().split(/\s+/).pop() || '',
  initial(name) { return (this.firstName(name)[0] || '').toUpperCase(); }
};
const LOGIN_QS = new URLSearchParams(location.search).get('dangnhap');
if (LOGIN_QS === '1') Account.login();
if (LOGIN_QS === '0') Account.logout();

// Ô tròn ảnh đại diện: có ảnh thì hiện ảnh, chưa có thì hiện chữ cái đầu của tên (chưa có tên: icon người)
function avatarHTML(owner, cls = 'avatar-me') {
  if (owner.ownerAvatar) return `<span class="${cls}"><img src="${esc(owner.ownerAvatar)}" alt=""></span>`;
  const letter = Account.initial(owner.ownerName);
  return `<span class="${cls}" aria-hidden="true">${letter ? esc(letter) : icon('i-user', 'icon icon--sm')}</span>`;
}

// Đầu menu tài khoản: ảnh + họ tên + SĐT
const accountWhoHTML = (me) => `${avatarHTML(me, 'avatar-me avatar-me--lg')}
  <span><strong>${esc(me.ownerName || 'Chưa có tên')}</strong><span>${esc(me.ownerPhone || 'Chưa có số điện thoại')}</span></span>`;

// Vẽ lại tên + ảnh trên header khi người dùng vừa đổi (trang Tài khoản gọi sau khi lưu)
function paintAccountHeader() {
  const btn = $('#btn-account');
  if (!btn) return;
  const me = Account.get();
  const short = Account.firstName(me.ownerName) || 'Tài khoản';
  $('.avatar-me', btn).outerHTML = avatarHTML(me);
  $('.account-text__action', btn).textContent = short;
  btn.setAttribute('aria-label', `Xin chào ${short} – menu tài khoản`);
  $('#account-menu .account-who').innerHTML = accountWhoHTML(me);
}

// Nút tài khoản trên header: chưa đăng nhập → link Đăng nhập; đã đăng nhập → nút mở menu tài khoản
function accountHeaderHTML() {
  if (!Account.loggedIn()) return `
      <a class="header-link header-link--account" href="login.html">
        <svg class="icon icon--lg" aria-hidden="true"><use href="#i-user"/></svg>
        <span class="account-text">
          <span class="account-text__hello">Xin chào</span>
          <span class="account-text__action">Đăng nhập</span>
        </span>
      </a>`;
  const me = Account.get();
  const shortName = Account.firstName(me.ownerName);
  return `
      <div class="dropdown">
        <button type="button" class="header-link header-link--account" id="btn-account" aria-expanded="false" aria-controls="account-menu" aria-label="Xin chào ${esc(shortName || 'Tài khoản')} – menu tài khoản">
          ${avatarHTML(me)}
          <span class="account-text">
            <span class="account-text__hello">Xin chào</span>
            <span class="account-text__action">${esc(shortName || 'Tài khoản')}</span>
          </span>
          <svg class="icon icon--xs" aria-hidden="true"><use href="#i-chev"/></svg>
        </button>
        <div class="dropdown__menu" id="account-menu" hidden>
          <div class="account-who">${accountWhoHTML(me)}</div>
          <hr>
          <a href="account.html">Hồ sơ của tôi</a>
          <a href="my-pets.html">Thú cưng của tôi</a>
          <a href="#" data-demo="Lịch hẹn thú y: mục này sẽ làm sau trong trang Tài khoản.">Lịch hẹn thú y</a>
          <a href="#" data-demo="Đơn hàng Petshop: mục này sẽ làm sau trong trang Tài khoản.">Đơn hàng Petshop</a>
          <hr>
          <button type="button" class="dropdown__item" data-logout>Đăng xuất</button>
        </div>
      </div>`;
}

/* ---------- 2. CHÈN HEADER, FOOTER ---------- */
const SPRITE_HTML = `
<svg width="0" height="0" style="position:absolute" aria-hidden="true">
  <symbol id="i-paw" viewBox="0 0 24 24"><g fill="currentColor"><circle cx="6" cy="9" r="2.1"/><circle cx="10" cy="5.5" r="2.1"/><circle cx="14" cy="5.5" r="2.1"/><circle cx="18" cy="9" r="2.1"/><path d="M12 10.5c-3 0-6 3.6-6 6.3 0 1.9 1.5 2.7 3 2.7 1.3 0 2-.7 3-.7s1.7.7 3 .7c1.5 0 3-.8 3-2.7 0-2.7-3-6.3-6-6.3z"/></g></symbol>
  <symbol id="i-search" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></g></symbol>
  <symbol id="i-pin" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M12 21s-7-6.1-7-11.5A7 7 0 0 1 19 9.5C19 14.9 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></g></symbol>
  <symbol id="i-chat" viewBox="0 0 24 24"><path d="M4 5h16v10H9l-5 4z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></symbol>
  <symbol id="i-chev" viewBox="0 0 24 24"><path d="m6 9 6 6 6-6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></symbol>
  <symbol id="i-user" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/></g></symbol>
  <symbol id="i-qr" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3M21 14v.01M14 21h7v-4"/></g></symbol>
  <symbol id="i-steth" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 3v6a4 4 0 0 0 8 0V3"/><path d="M10 13v3a5 5 0 0 0 10 0v-2"/><circle cx="20" cy="12" r="2"/></g></symbol>
  <symbol id="i-alert" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3 2 20h20z"/><path d="M12 10v4M12 17v.5"/></g></symbol>
  <symbol id="i-calendar" viewBox="0 0 24 24"><path d="M4 6h16v14H4zM4 10h16M8 3v4M16 3v4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></symbol>
  <symbol id="i-bag" viewBox="0 0 24 24"><path d="M5 8h14l-1 12H6zM9 8V6a3 3 0 0 1 6 0v2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></symbol>
  <symbol id="i-book" viewBox="0 0 24 24"><path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zM4 19V5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></symbol>
  <symbol id="i-filter" viewBox="0 0 24 24"><path d="M4 6h16M7 12h10M10 18h4" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></symbol>
  <symbol id="i-check" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/></g></symbol>
  <symbol id="i-clock" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></g></symbol>
  <symbol id="i-x" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></symbol>
  <symbol id="i-flag" viewBox="0 0 24 24"><path d="M5 21V4M5 4h11l-2 4 2 4H5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></symbol>
`;

const HEADER_HTML = `
<a class="skip-link" href="#main">Bỏ qua menu, đến nội dung chính</a>
<header class="site-header" id="site-header">
  <!-- Tầng 1: logo, tìm kiếm, tài khoản -->
  <div class="container header-top">
    <a class="logo" href="index.html" aria-label="MyPet – Trang chủ">
      <svg class="logo__icon" aria-hidden="true"><use href="#i-paw"/>  <symbol id="i-cart" viewBox="0 0 24 24"><path d="M3 4h2l2.2 10.2a1 1 0 0 0 1 .8h9.4a1 1 0 0 0 1-.8L20 8H6.2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="9" cy="19" r="1.5" fill="currentColor"/><circle cx="17" cy="19" r="1.5" fill="currentColor"/></symbol><symbol id="i-phone" viewBox="0 0 24 24"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></symbol><symbol id="i-sms" viewBox="0 0 24 24"><path d="M4 5h16v11H9l-5 4z" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M8 10h.01M12 10h.01M16 10h.01" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></symbol><symbol id="i-mail" viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="m3 7 9 6 9-6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></symbol><symbol id="i-truck" viewBox="0 0 24 24"><path d="M3 6h11v10H3zM14 9h4l3 3v4h-7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="7" cy="17.5" r="1.8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="17" cy="17.5" r="1.8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></symbol><symbol id="i-return" viewBox="0 0 24 24"><path d="M9 14 4 9l5-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></symbol><symbol id="i-card" viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M3 10h18M7 15h3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></symbol><symbol id="i-shield" viewBox="0 0 24 24"><path d="M12 3 5 6v5c0 4.5 3 8.5 7 10 4-1.5 7-5.5 7-10V6z" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="m9 12 2 2 4-4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></symbol>
</svg>
      <span class="logo__text">
        <span class="logo__name">MyPet</span>
        <span class="logo__tagline">Vì thú cưng hạnh phúc hơn</span>
      </span>
    </a>

    <form class="search" id="search-form" role="search" aria-label="Tìm trên MyPet">
      <label for="search-input" class="visually-hidden">Tìm kiếm</label>
      <input id="search-input" type="search" placeholder="Tìm cơ sở thú y, sản phẩm, bài viết, thú cưng thất lạc…" autocomplete="off">
      <button type="button" class="search__location" id="btn-location">
        <svg class="icon icon--sm" aria-hidden="true"><use href="#i-pin"/></svg>
        <span id="location-label">Hà Nội</span>
      </button>
      <button type="submit" class="search__submit" aria-label="Tìm">
        <svg class="icon" aria-hidden="true"><use href="#i-search"/></svg>
      </button>
    </form>

    <div class="header-actions">
      <div class="dropdown dropdown--help">
        <button type="button" class="header-link" id="btn-help" aria-expanded="false" aria-controls="help-menu">
          <svg class="icon icon--brand" aria-hidden="true"><use href="#i-chat"/></svg>
          <span>Hỗ trợ 24/7</span>
          <svg class="icon icon--xs" aria-hidden="true"><use href="#i-chev"/></svg>
        </button>
        <div class="dropdown__menu" id="help-menu" hidden>
          <p class="dropdown__note">Đội ngũ MyPet hỗ trợ mọi lúc</p>
          <a href="#">Chat qua Zalo</a>
          <a href="#">Hotline: [SỐ HOTLINE]</a>
          <hr>
          <a href="#">Trung tâm trợ giúp</a>
          <a href="#">Tra cứu lịch hẹn</a>
          <a href="#">Tải app MyPet</a>
        </div>
      </div>
      <a class="btn btn--primary btn--sm header-cta" href="add-pet.html">
        <svg class="icon icon--sm" aria-hidden="true"><use href="#i-qr"/></svg>
        Đăng ký PetID
      </a>
      ${accountHeaderHTML()}
      <!-- Giỏ hàng: chỉ hiện trên các trang Petshop (body data-page="petshop") -->
      <a class="cart-link" href="petshop.html" id="cart-link" hidden>
        <svg class="icon" aria-hidden="true"><use href="#i-cart"/></svg>
        Giỏ hàng
        <span class="cart-badge" id="cart-count" aria-label="sản phẩm trong giỏ">0</span>
      </a>
    </div>
  </div>

  <!-- Tầng 2: menu chính (JS tạo các nút từ NAV_ITEMS trong data.js) -->
  <nav class="main-nav" aria-label="Danh mục chính">
    <div class="container main-nav__inner">
      <div class="main-nav__list" id="nav-list"></div>
      <div class="main-nav__quick">
        <a class="pill pill--green" href="my-pets.html" data-nav="profile">
          <svg class="icon icon--sm" aria-hidden="true"><use href="#i-paw"/></svg>
          Hồ sơ thú cưng
        </a>
        <a class="pill pill--orange" href="lost.html" data-nav="lost">
          <svg class="icon icon--sm" aria-hidden="true"><use href="#i-alert"/></svg>
          Báo mất thú cưng
        </a>
      </div>
    </div>
  </nav>

  <!-- Mega menu (JS đổ nội dung theo mục đang mở) -->
  <div class="mega" id="mega" hidden></div>
</header>
<div class="backdrop" id="backdrop" hidden></div>`;

const FOOTER_HTML = `
<footer class="site-footer">
  <div class="container footer-grid">
    <div class="footer-brand">
      <div class="footer-brand__name">MyPet</div>
      <p>Đồng hành trọn đời cùng thú cưng</p>
      <address>
        [TÊN PHÁP NHÂN]<br>
        [ĐỊA CHỈ]<br>
        Hotline: [SỐ HOTLINE]<br>
        Email: [EMAIL]
      </address>
      <div class="socials">
        <a href="#">Facebook</a><a href="#">Zalo</a><a href="#">YouTube</a><a href="#">TikTok</a>
      </div>
    </div>
    <nav class="footer-col" aria-label="Về MyPet">
      <h3>Về MyPet</h3>
      <a href="#">Giới thiệu</a><a href="#">Blog</a><a href="#">Cộng đồng</a><a href="#">Trở thành đối tác</a>
    </nav>
    <nav class="footer-col" aria-label="Dịch vụ">
      <h3>Dịch vụ</h3>
      <a href="vets.html?type=phong-kham">Phòng khám thú y</a><a href="vets.html?type=benh-vien">Bệnh viện thú y</a><a href="vets.html?service=tiem-phong">Tiêm phòng</a><a href="vets.html?service=xet-nghiem">Xét nghiệm</a><a href="vets.html?stay=1">Pet hotel</a>
    </nav>
    <nav class="footer-col" aria-label="Hỗ trợ">
      <h3>Hỗ trợ</h3>
      <a href="knowledge.html">Kiến thức chăm sóc</a><a href="#">Hướng dẫn khai báo</a><a href="#">Tài khoản MyPet</a><a href="#">Câu hỏi thường gặp</a>
    </nav>
    <form class="newsletter" id="newsletter" novalidate>
      <label for="nl-email" class="newsletter__title">Nhận kiến thức qua email</label>
      <div class="newsletter__row">
        <input id="nl-email" type="email" placeholder="Email của bạn" autocomplete="email">
        <button type="submit" class="btn btn--primary btn--sm">Đăng ký</button>
      </div>
      <label class="check check--light"><input type="checkbox" id="nl-consent"><span>Tôi đồng ý nhận tin từ MyPet và đã đọc <a href="#">Chính sách bảo mật</a>.</span></label>
      <p class="newsletter__error" id="nl-error" role="alert"></p>
    </form>
  </div>
  <div class="container footer-bottom">
    <span>© 2026 MyPet · Một sản phẩm trong hệ sinh thái TG Corp</span>
    <span class="footer-bottom__links"><a href="#">Chính sách bảo mật</a><a href="#">Điều khoản sử dụng</a></span>
  </div>
</footer>
<div class="toast" id="toast" role="status" aria-live="polite" hidden></div>`;

document.body.insertAdjacentHTML('afterbegin', SPRITE_HTML);
$('#site-header').outerHTML = HEADER_HTML;
$('#site-footer').outerHTML = FOOTER_HTML;

// Chiều cao header (header dính trên cùng) → biến CSS --header-h,
// dùng cho banner trang chủ và các cột dính (bộ lọc, xem trước tin)
const siteHeader = $('#site-header');
function updateHeaderHeight() {
  document.documentElement.style.setProperty('--header-h', siteHeader.offsetHeight + 'px');
}
updateHeaderHeight();
new ResizeObserver(updateHeaderHeight).observe(siteHeader);

/* ---------- 3. MENU + MEGA MENU ---------- */
const navList = $('#nav-list');
const mega = $('#mega');
const backdrop = $('#backdrop');
let openMenuId = null;

// Mục có href (VD Kiến thức) → link sang thẳng trang; mục không có href → nút mở mega menu
navList.innerHTML = NAV_ITEMS.map((item) => `
  ${item.sepBefore ? '<span class="nav-sep" aria-hidden="true"></span>' : ''}
  ${item.href
    ? `<a class="nav-btn nav-link ${item.main ? 'nav-btn--main' : ''}" href="${esc(item.href)}" data-nav="${item.id}">${item.icon ? icon(item.icon, 'icon icon--sm') : ''}${esc(item.label)}</a>`
    : `<button type="button" class="nav-btn ${item.main ? 'nav-btn--main' : ''}" data-menu="${item.id}" data-nav="${item.id}" aria-expanded="false" aria-controls="mega">
    ${item.icon ? icon(item.icon, 'icon icon--sm') : ''}${esc(item.label)}${icon('i-chev', 'icon icon--xs')}
  </button>`}`).join('') + `
  <a class="nav-btn nav-link" href="petshop.html" data-nav="petshop">${icon('i-bag', 'icon icon--sm')}Petshop</a>`;

// Đánh dấu mục đang ở (Petshop, Báo mất, Cộng đồng…) theo data-page của trang.
// Link thì là "trang hiện tại" (page); nút mở menu thì chỉ là "mục hiện tại" (true).
$$('[data-nav]').forEach((el) => {
  if (el.dataset.nav === PAGE) { el.classList.add('is-active'); el.setAttribute('aria-current', el.tagName === 'A' ? 'page' : 'true'); }
});

// Link trong mega menu: chữ (chưa có trang → href="#") hoặc { label, href } khi đã có trang
const megaLink = (l) => (typeof l === 'string' ? `<a href="#">${esc(l)}</a>` : `<a href="${esc(l.href)}">${esc(l.label)}</a>`);

function renderMega(menu) {
  if (menu.type === 'cols') {
    const cols = menu.cols.map((col) => `
      <div class="mega__col">
        <a class="mega__col-title" href="${esc(col.href || '#')}">${esc(col.title)} ›</a>
        ${col.links.map(megaLink).join('')}
      </div>`).join('');
    return `
      <div class="container mega__cols">
        ${cols}
        <div class="mega__promo">
          <h3>${esc(menu.promo.title)}</h3>
          <p>${esc(menu.promo.desc)}</p>
          <a class="btn btn--primary btn--sm" href="${menu.promo.href || '#'}">${esc(menu.promo.cta)}</a>
        </div>
      </div>`;
  }
  const cards = menu.cards.map((c) => `
    <a class="mega-card" href="${c.href || '#'}">
      <span class="mega-card__icon">${icon('i-paw')}</span>
      <span class="mega-card__body">
        <span class="mega-card__title">${esc(c.title)}</span>
        <span class="mega-card__desc">${esc(c.desc)}</span>
        <span class="mega-card__cta">${esc(c.cta)} →</span>
      </span>
    </a>`).join('');
  return `
    <div class="container mega__cards-wrap">
      <div class="mega__cards">${cards}</div>
      <div class="mega__links">
        <span class="mega__links-label">${esc(menu.linksLabel)}</span>
        ${menu.links.map(megaLink).join('')}
      </div>
    </div>`;
}

function openMenu(id) {
  closeDropdowns();
  openMenuId = id;
  mega.innerHTML = renderMega(MEGA_MENUS[id]);
  mega.hidden = false;
  backdrop.hidden = false;
  $$('.nav-btn[data-menu]').forEach((btn) => btn.setAttribute('aria-expanded', String(btn.dataset.menu === id)));
}
function closeMenu() {
  openMenuId = null;
  mega.hidden = true;
  backdrop.hidden = true;
  $$('.nav-btn[data-menu]').forEach((btn) => btn.setAttribute('aria-expanded', 'false'));
}
navList.addEventListener('click', (e) => {
  const btn = e.target.closest('.nav-btn[data-menu]');
  if (!btn) return;
  const id = btn.dataset.menu;
  openMenuId === id ? closeMenu() : openMenu(id);
});
backdrop.addEventListener('click', closeMenu);

/* ---------- 4. MENU THẢ XUỐNG (HỖ TRỢ 24/7, TÀI KHOẢN), PHÍM ESC ---------- */
// Mỗi lúc chỉ mở 1 menu: mở cái này thì đóng cái kia (và đóng mega menu)
const dropdowns = [['#btn-help', '#help-menu'], ['#btn-account', '#account-menu']]
  .map(([b, m]) => ({ btn: $(b), menu: $(m) }))
  .filter((d) => d.btn);   // chưa đăng nhập thì không có menu tài khoản
function closeDropdowns() {
  dropdowns.forEach(({ btn, menu }) => { menu.hidden = true; btn.setAttribute('aria-expanded', 'false'); });
}
dropdowns.forEach(({ btn, menu }) => {
  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    const willOpen = menu.hidden;
    closeMenu();
    closeDropdowns();
    menu.hidden = !willOpen;
    btn.setAttribute('aria-expanded', String(willOpen));
  });
});
document.addEventListener('click', (e) => {
  if (!e.target.closest('.dropdown')) closeDropdowns();
});
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  if (openMenuId) { const btn = $(`.nav-btn[data-menu="${openMenuId}"]`); closeMenu(); btn.focus(); }
  const open = dropdowns.find((d) => !d.menu.hidden);
  if (open) { closeDropdowns(); open.btn.focus(); }
});

// Đăng xuất (demo): xóa phiên, giữ thông tin người nuôi để các form vẫn điền sẵn.
// Đang ở trang Tài khoản → về trang chủ; trang khác → tải lại để header về "Đăng nhập"
// (bỏ ?dangnhap=1 khỏi link nếu có, không thì tải lại sẽ tự đăng nhập lại).
// Nút nào có data-logout (menu header, menu trái trang Tài khoản) đều dùng chung.
$$('[data-logout]').forEach((btn) => btn.addEventListener('click', () => {
  Account.logout();   // BACKEND: POST /api/logout
  const url = new URL(location.href);
  url.searchParams.delete('dangnhap');
  if (PAGE === 'account') location.assign('index.html');
  else if (url.href !== location.href) location.replace(url.href);
  else location.reload();
}));

/* ---------- 5. GIỎ HÀNG ----------
   Bản demo lưu số lượng trong localStorage của trình duyệt.
   Bản thật: gọi API giỏ hàng của backend. */
const Cart = {
  KEY: 'mypet_cart_count',
  get() {
    try { return Number(localStorage.getItem(this.KEY)) || 0; } catch (e) { return 0; }
  },
  add(qty) {
    const next = this.get() + qty;
    try { localStorage.setItem(this.KEY, String(next)); } catch (e) { /* trình duyệt chặn lưu: bỏ qua */ }
    this.render(next);
  },
  render(count = this.get()) {
    $('#cart-count').textContent = count;
    $('#cart-link').setAttribute('aria-label', `Giỏ hàng, ${count} sản phẩm`);
  }
};
if (PAGE === 'petshop') { $('#cart-link').hidden = false; Cart.render(); }

/* ---------- 6. TÌM KIẾM, NHẬN TIN, LINK DEMO ---------- */
// Trang nào tự xử lý ô tìm kiếm / nút khu vực trên header thì gán hàm vào đây.
// VD vets.html: tìm → lọc danh sách cơ sở; bấm "Hà Nội" → mở hộp chọn khu vực (xem assets/js/pages/vets.js).
const SiteSearch = { onSearch: null, onLocation: null };
$('#search-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const q = $('#search-input').value.trim();
  if (SiteSearch.onSearch) { SiteSearch.onSearch(q); return; }
  if (!q) { $('#search-input').focus(); return; }
  showToast(`Tìm "${q}" cần backend: tra cứu cơ sở, sản phẩm và bài viết trong database.`);
});
$('#btn-location').addEventListener('click', () => {
  if (SiteSearch.onLocation) { SiteSearch.onLocation(); return; }
  showToast('Chọn khu vực: bản demo đang cố định Hà Nội.');
});

$('#newsletter').addEventListener('submit', (e) => {
  e.preventDefault();
  const email = $('#nl-email').value.trim();
  const error = $('#nl-error');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { error.textContent = 'Vui lòng nhập email hợp lệ.'; $('#nl-email').focus(); return; }
  if (!$('#nl-consent').checked) { error.textContent = 'Vui lòng đồng ý với Chính sách bảo mật.'; $('#nl-consent').focus(); return; }
  error.textContent = '';
  e.target.reset();
  showToast('Đăng ký thành công (demo). Bản thật cần backend để lưu email.');
});

// Link href="#" (trang chưa làm) hiện thông báo nhỏ thay vì nhảy lên đầu trang
document.addEventListener('click', (e) => {
  const link = e.target.closest('a[href="#"]');
  if (!link) return;
  e.preventDefault();
  const name = link.textContent.replace(/\s+/g, ' ').replace('→', '').trim();
  showToast(link.dataset.demo || `"${name}" chưa có trang trong bản demo.`);
});
