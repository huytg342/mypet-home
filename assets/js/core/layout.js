/* =========================================================
   MYPET – PHẦN DÙNG CHUNG CHO MỌI TRANG (layout.js)
   Header, footer, bộ icon và các tiện ích được viết MỘT lần ở đây.
   Mỗi trang chỉ cần:
     <body data-page="home|petshop|lost">
       <div id="site-header"></div> ... <div id="site-footer"></div>
     <script src="assets/js/data/data.js"></script>
     <script src="assets/js/core/layout.js"></script>
     <script src="assets/js/pages/<trang>.js"></script>
   1. Tiện ích chung     4. Hỗ trợ 24/7, phím Esc
   2. Chèn header/footer 5. Giỏ hàng (lưu trong trình duyệt)
   3. Menu + mega menu   6. Tìm kiếm, nhận tin, link demo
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
  <symbol id="i-logout" viewBox="0 0 24 24"><path d="M10 4H5v16h5M14 8l4 4-4 4M8 12h10" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></symbol>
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
      <div class="dropdown">
        <button type="button" class="header-link" id="btn-help" aria-expanded="false" aria-controls="help-menu">
          <svg class="icon icon--brand" aria-hidden="true"><use href="#i-chat"/></svg>
          <span>Hỗ trợ</span>
          <svg class="icon icon--xs" aria-hidden="true"><use href="#i-chev"/></svg>
        </button>
        <div class="dropdown__menu" id="help-menu" hidden>
          <p class="dropdown__note">Kênh hỗ trợ trực tiếp chưa hoạt động trong bản demo.</p>
          <button type="button" class="footer-link" data-demo-action="Chat qua Zalo">Chat qua Zalo</button>
          <hr>
          <a href="support.html">Trung tâm trợ giúp</a>
          <a href="appointment-lookup.html">Tra cứu lịch hẹn</a>
          <a href="app-download.html">Tải app MyPet</a>
        </div>
      </div>
      <a class="btn btn--primary btn--sm header-cta" href="add-pet.html">
        <svg class="icon icon--sm" aria-hidden="true"><use href="#i-qr"/></svg>
        Đăng ký PetID
      </a>
      <div class="account-dropdown">
        <a class="header-link header-link--account" href="login.html">
          <svg class="icon icon--lg" aria-hidden="true"><use href="#i-user"/></svg>
          <span class="account-text">
            <span class="account-text__hello">Xin chào</span>
            <span class="account-text__action">Đăng nhập</span>
          </span>
        </a>
        <div class="dropdown__menu account-menu" id="account-menu" hidden>
          <a href="account-profile.html">Xem hồ sơ</a>
          <a href="account-settings.html">Cài đặt tài khoản</a>
          <button type="button" class="header-link header-link--logout">
            <svg class="icon icon--sm" aria-hidden="true"><use href="#i-logout"/></svg><span>Đăng xuất</span>
          </button>
        </div>
      </div>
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
        <a class="pill pill--green" href="account-profile.html#pets" data-nav="profile">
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
        MyPet Việt Nam<br>
        Hà Nội, Việt Nam<br>
        Bản demo giao diện
      </address>
      <div class="socials">
        <button type="button" class="footer-link" data-demo-action="Cộng đồng Facebook MyPet">Facebook</button>
        <button type="button" class="footer-link" data-demo-action="Hỗ trợ qua Zalo">Zalo</button>
        <button type="button" class="footer-link" data-demo-action="Kênh video MyPet">YouTube</button>
        <button type="button" class="footer-link" data-demo-action="Kênh TikTok MyPet">TikTok</button>
      </div>
    </div>
    <nav class="footer-col" aria-label="Về MyPet">
      <h3>Về MyPet</h3>
      <button type="button" class="footer-link" data-demo-action="Giới thiệu MyPet">Giới thiệu</button>
      <a href="knowledge.html">Kiến thức</a>
      <a href="ambassadors.html">Cộng đồng</a>
      <a href="register-partner.html">Trở thành đối tác</a>
    </nav>
    <nav class="footer-col" aria-label="Dịch vụ">
      <h3>Dịch vụ</h3>
      <a href="vets.html?type=phong-kham">Phòng khám thú y</a><a href="vets.html?type=benh-vien">Bệnh viện thú y</a><a href="vets.html?service=tiem-phong">Tiêm phòng</a><a href="vets.html?service=xet-nghiem">Xét nghiệm</a><a href="vets.html?stay=1">Pet hotel</a>
    </nav>
    <nav class="footer-col" aria-label="Hỗ trợ">
      <h3>Hỗ trợ</h3>
      <a href="knowledge.html">Kiến thức chăm sóc</a>
      <a href="add-pet.html">Hướng dẫn khai báo</a>
      <a href="login.html">Tài khoản MyPet</a>
      <a href="faq.html">Câu hỏi thường gặp</a>
    </nav>
    <form class="newsletter" id="newsletter" novalidate>
      <label for="nl-email" class="newsletter__title">Nhận kiến thức qua email</label>
      <div class="newsletter__row">
        <input id="nl-email" type="email" placeholder="Email của bạn" autocomplete="email">
        <button type="submit" class="btn btn--primary btn--sm">Đăng ký</button>
      </div>
      <label class="check check--light"><input type="checkbox" id="nl-consent"><span>Tôi đồng ý nhận tin từ MyPet và đã đọc <a href="privacy.html">Chính sách bảo mật</a>.</span></label>
      <p class="newsletter__error" id="nl-error" role="alert"></p>
    </form>
  </div>
  <div class="container footer-bottom">
    <span>© 2026 MyPet · Một sản phẩm trong hệ sinh thái TG Corp</span>
    <span class="footer-bottom__links">
      <a href="privacy.html">Chính sách bảo mật</a>
      <a href="terms.html">Điều khoản sử dụng</a>
    </span>
  </div>
</footer>
<dialog class="demo-dialog" id="demo-dialog" aria-labelledby="demo-dialog-title">
  <div class="demo-dialog__body">
    <span class="eyebrow">CHẾ ĐỘ MINH HỌA</span>
    <h2 id="demo-dialog-title">Tính năng chưa được mô phỏng</h2>
    <p id="demo-dialog-desc"></p>
    <button type="button" class="btn btn--primary btn--sm" id="demo-dialog-close">Đã hiểu</button>
  </div>
</dialog>
<div class="toast" id="toast" role="status" aria-live="polite" hidden></div>`;

document.body.insertAdjacentHTML('afterbegin', SPRITE_HTML);
$('#site-header').outerHTML = HEADER_HTML;
$('#site-footer').outerHTML = FOOTER_HTML;

/* ---------- 2b. HEADER THEO TRẠNG THÁI ĐĂNG NHẬP ---------- */
const SESSION_KEY = 'mypet_session';
function getSession() {
  try { return JSON.parse(localStorage.getItem(SESSION_KEY)); } catch (e) { return null; }
}
const profilePill = $('#site-header .pill[data-nav="profile"]');
let accountLink = $('#site-header .header-link--account');
const accountMenu = $('#account-menu');

function applyAuthHeader() {
  const user = getSession();
  if (user) {
    if (profilePill) profilePill.hidden = false;
    const button = document.createElement('button');
    button.type = 'button';
    button.className = accountLink.className;
    button.innerHTML = accountLink.innerHTML;
    button.querySelector('.account-text__action').textContent = user.name;
    button.title = `Tài khoản của ${user.name}`;
    button.setAttribute('aria-label', `Tài khoản của ${user.name}`);
    button.setAttribute('aria-controls', 'account-menu');
    button.setAttribute('aria-expanded', 'false');
    accountLink.replaceWith(button);
    accountLink = button;
    accountLink.addEventListener('click', () => {
      const willOpen = accountMenu.hidden;
      closeMenu();
      closeHelp();
      accountMenu.hidden = !willOpen;
      accountLink.setAttribute('aria-expanded', String(willOpen));
    });
  } else {
    if (profilePill) profilePill.hidden = true;
    if (accountLink) {
      accountLink.href = 'login.html';
      accountLink.querySelector('.account-text__hello').textContent = 'Xin chào';
      accountLink.querySelector('.account-text__action').textContent = 'Đăng nhập';
      accountLink.title = 'Đăng nhập';
      accountLink.setAttribute('aria-label', 'Đăng nhập');
    }
  }
}
applyAuthHeader();
$('.header-link--logout', accountMenu).addEventListener('click', () => {
  try {
    localStorage.removeItem(SESSION_KEY);
  } catch (error) {
    console.error('[MyPet] Không thể đăng xuất.', error);
    showToast('Không thể đăng xuất. Hãy kiểm tra quyền lưu trữ của trình duyệt.');
    return;
  }
  location.href = 'index.html';
});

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

navList.innerHTML = NAV_ITEMS.map((item) => `
  ${item.sepBefore ? '<span class="nav-sep" aria-hidden="true"></span>' : ''}
  ${item.href
    ? `<a class="nav-btn nav-link" href="${esc(item.href)}" data-nav="${item.id}">${item.icon ? icon(item.icon, 'icon icon--sm') : ''}${esc(item.label)}</a>`
    : `<button type="button" class="nav-btn ${item.main ? 'nav-btn--main' : ''}" data-menu="${item.id}" data-nav="${item.id}" aria-expanded="false" aria-controls="mega">
        ${item.icon ? icon(item.icon, 'icon icon--sm') : ''}${esc(item.label)}${icon('i-chev', 'icon icon--xs')}
      </button>`}`).join('') + `
  <a class="nav-btn nav-link" href="petshop.html" data-nav="petshop">${icon('i-bag', 'icon icon--sm')}Petshop</a>`;

// Đánh dấu mục đang ở (Petshop, Báo mất, Cộng đồng…) theo data-page của trang.
// Link thì là "trang hiện tại" (page); nút mở menu thì chỉ là "mục hiện tại" (true).
$$('[data-nav]').forEach((el) => {
  if (el.dataset.nav === PAGE) { el.classList.add('is-active'); el.setAttribute('aria-current', el.tagName === 'A' ? 'page' : 'true'); }
});

// Link trong mega menu: route thật hoặc action demo có dialog rõ ràng.
const megaLink = (l) => (typeof l === 'string'
  ? `<button type="button" class="mega__demo-link" data-demo-action="${esc(l)}">${esc(l)}</button>`
  : `<a href="${esc(l.href)}">${esc(l.label)}</a>`);

function renderMega(menu) {
  if (menu.type === 'cols') {
    const cols = menu.cols.map((col) => `
      <div class="mega__col">
        ${col.href
          ? `<a class="mega__col-title" href="${esc(col.href)}">${esc(col.title)} ›</a>`
          : `<button type="button" class="mega__col-title mega__demo-link" data-demo-action="${esc(col.title)}">${esc(col.title)} ›</button>`}
        ${col.links.map(megaLink).join('')}
      </div>`).join('');
    return `
      <div class="container mega__cols">
        ${cols}
        <div class="mega__promo">
          <h3>${esc(menu.promo.title)}</h3>
          <p>${esc(menu.promo.desc)}</p>
          ${menu.promo.href
            ? `<a class="btn btn--primary btn--sm" href="${esc(menu.promo.href)}">${esc(menu.promo.cta)}</a>`
            : `<button type="button" class="btn btn--primary btn--sm" data-demo-action="${esc(menu.promo.cta)}">${esc(menu.promo.cta)}</button>`}
        </div>
      </div>`;
  }
  const cards = menu.cards.map((c) => c.href ? `
    <a class="mega-card" href="${esc(c.href)}">
      <span class="mega-card__icon">${icon('i-paw')}</span>
      <span class="mega-card__body">
        <span class="mega-card__title">${esc(c.title)}</span>
        <span class="mega-card__desc">${esc(c.desc)}</span>
        <span class="mega-card__cta">${esc(c.cta)} →</span>
      </span>
    </a>` : `
    <button type="button" class="mega-card mega-card--button" data-demo-action="${esc(c.title)}">
      <span class="mega-card__icon">${icon('i-paw')}</span>
      <span class="mega-card__body">
        <span class="mega-card__title">${esc(c.title)}</span>
        <span class="mega-card__desc">${esc(c.desc)}</span>
        <span class="mega-card__cta">${esc(c.cta)} →</span>
      </span>
    </button>`).join('');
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
  closeHelp();
  closeAccountMenu();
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

/* ---------- 4. HỖ TRỢ 24/7, PHÍM ESC ---------- */
const helpBtn = $('#btn-help');
const helpMenu = $('#help-menu');
function closeAccountMenu() {
  accountMenu.hidden = true;
  if (accountLink.tagName === 'BUTTON') accountLink.setAttribute('aria-expanded', 'false');
}
function closeHelp() {
  helpMenu.hidden = true;
  helpBtn.setAttribute('aria-expanded', 'false');
}
helpBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  const willOpen = helpMenu.hidden;
  closeMenu();
  closeAccountMenu();
  helpMenu.hidden = !willOpen;
  helpBtn.setAttribute('aria-expanded', String(willOpen));
});
document.addEventListener('click', (e) => {
  if (!helpMenu.hidden && !e.target.closest('.dropdown')) closeHelp();
  if (!accountMenu.hidden && !e.target.closest('.account-dropdown')) closeAccountMenu();
});
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  if (openMenuId) { const btn = $(`.nav-btn[data-menu="${openMenuId}"]`); closeMenu(); btn.focus(); }
  if (!helpMenu.hidden) { closeHelp(); helpBtn.focus(); }
  if (!accountMenu.hidden) { closeAccountMenu(); accountLink.focus(); }
});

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

const demoDialog = $('#demo-dialog');

document.addEventListener('click', (e) => {
  const demoAction = e.target.closest('[data-demo-action]');
  if (!demoAction) return;
  e.preventDefault();
  const name = demoAction.dataset.demoAction;
  $('#demo-dialog-title').textContent = name;
  $('#demo-dialog-desc').textContent =
    `Tính năng "${name}" chưa có trang tương tác trong proposal này. Đây là điểm chờ dữ liệu và luồng hoàn thiện ở giai đoạn tiếp theo.`;
  if (typeof demoDialog.showModal === 'function') demoDialog.showModal();
  else demoDialog.hidden = false;
});

$('#demo-dialog-close').addEventListener('click', () => {
  if (typeof demoDialog.close === 'function') demoDialog.close();
  else demoDialog.hidden = true;
});
