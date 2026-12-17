/* =========================================================
   MYPET PETSHOP – TƯƠNG TÁC (dùng cho 3 trang)
   petshop.html (trang chủ Petshop) · petshop-list.html (danh sách) · product.html (chi tiết)
   Mỗi phần chỉ chạy khi trang có phần tử tương ứng.
   1. Thẻ sản phẩm dùng chung   3. Trang danh sách
   2. Trang chủ Petshop         4. Trang chi tiết
   ========================================================= */

/* ---------- 1. THẺ SẢN PHẨM DÙNG CHUNG ---------- */
function productCard(p) {
  return `
    <a class="product-card" href="product.html?id=${p.id}">
      <span class="product-card__img ph" style="background:${p.bg}">
        Ảnh sản phẩm
        ${p.sale ? '<span class="product-card__sale">-[%]</span>' : ''}
      </span>
      <span class="product-card__body">
        <span class="product-card__name">${esc(p.name)}</span>
        <span class="product-card__tags">
          ${p.freeship ? '<span class="ptag ptag--line">Freeship</span>' : ''}
          ${p.fit ? '<span class="ptag ptag--mint">Hợp với Milo</span>' : ''}
        </span>
        <span class="product-card__price">[Giá] ${p.sale ? '<s>[Giá gốc]</s>' : ''}</span>
        <span class="product-card__meta">★ [Điểm] · Đã bán [N]</span>
      </span>
    </a>`;
}
const renderGrid = (el, list) => { el.innerHTML = list.map(productCard).join(''); };

/* ---------- 2. TRANG CHỦ PETSHOP ---------- */
if ($('#shop-home')) {
  // Banner: bấm gạch để đổi
  let banner = 0;
  const bannerEl = $('#shop-banner');
  function paintBanner() {
    const b = SHOP_BANNERS[banner];
    bannerEl.style.background = b.bg;
    $('#shop-banner-eyebrow').textContent = b.eyebrow;
    $('#shop-banner-title').textContent = b.title;
    $('#shop-banner-desc').textContent = b.desc;
    $('#shop-banner-cta').textContent = b.cta;
    $$('.shop-banner__dot').forEach((d, i) => d.setAttribute('aria-current', String(i === banner)));
  }
  $('#shop-banner-dots').innerHTML = SHOP_BANNERS.map((b, i) =>
    `<button type="button" class="shop-banner__dot" data-i="${i}" aria-label="Banner ${i + 1}/${SHOP_BANNERS.length}"><span></span></button>`).join('');
  $('#shop-banner-dots').addEventListener('click', (e) => {
    const d = e.target.closest('.shop-banner__dot');
    if (d) { banner = Number(d.dataset.i); paintBanner(); }
  });
  paintBanner();

  // Mua theo thú cưng + danh mục
  $('#shop-pets').innerHTML = SHOP_PETS.map((p) =>
    `<a class="pet-chip" href="petshop-list.html"><span class="pet-chip__dot" style="background:${p.bg}">${icon('i-paw', 'icon icon--sm')}</span>${esc(p.label)}</a>`).join('');
  $('#shop-cats').innerHTML = SHOP_CATEGORIES.map((c) =>
    `<a class="cat-tile" href="petshop-list.html"><span class="cat-tile__img ph" style="background:${c.bg}">Ảnh${c.image ? `<img src="${c.image.src}" alt="">` : ''}</span>${esc(c.label)}</a>`).join('');
  $('#shop-category-credits').innerHTML = SHOP_CATEGORIES.filter((c) => c.image).map((c) =>
    `<li>${esc(c.label)}: <a href="${c.image.source}">${esc(c.image.author)} / Wikimedia Commons</a> · <a href="${c.image.licenseUrl}" title="Ảnh đã được thu nhỏ và cắt khung khi hiển thị" aria-label="${c.image.license}; ảnh đã được thu nhỏ và cắt khung khi hiển thị">${c.image.license}</a></li>`).join('');
  $('#shop-cats').addEventListener('error', (event) => {
    const image = event.target;
    if (!(image instanceof HTMLImageElement) || !image.closest('.cat-tile__img')) return;
    console.warn('[MyPet] Không thể tải ảnh minh họa danh mục.', image.src);
    image.remove();
  }, true);

  // Flash sale: đồng hồ đếm ngược + thanh "đã bán"
  let left = 2 * 3600 + 14 * 60 + 9;   // thời gian còn lại (giây) – bản thật lấy từ backend
  const pad = (n) => String(n).padStart(2, '0');
  function paintClock() {
    $('#fs-h').textContent = pad(Math.floor(left / 3600));
    $('#fs-m').textContent = pad(Math.floor((left % 3600) / 60));
    $('#fs-s').textContent = pad(left % 60);
  }
  paintClock();
  setInterval(() => { if (left > 0) { left -= 1; paintClock(); } }, 1000);
  $('#flash-list').innerHTML = PRODUCTS.filter((p) => p.sale).slice(0, 6).map((p) => `
    <div class="flash-item">
      ${productCard(p)}
      <div class="sold-bar"><span style="width:${p.sold}%"></span><em>Đã bán [N]</em></div>
    </div>`).join('');

  // Gợi ý cho Milo + thương hiệu
  renderGrid($('#milo-list'), PRODUCTS.filter((p) => p.fit).slice(0, 4));
  $('#brand-list').innerHTML = SHOP_BRANDS.map((b) =>
    `<a class="brand-tile" href="petshop-list.html"><strong>[Thương hiệu]</strong><span>${esc(b)}</span></a>`).join('');

  // Gợi ý hôm nay: tab + xem thêm
  const TABS = [['Tất cả', null], ['Cho chó', 'cho'], ['Cho mèo', 'meo'], ['Hợp với Milo', 'fit']];
  let tab = 0;
  let shown = 12;
  $('#feed-tabs').innerHTML = TABS.map(([label], i) =>
    `<button type="button" role="tab" class="seg__btn" data-i="${i}" aria-selected="${i === 0}">${label}</button>`).join('');
  function paintFeed() {
    const key = TABS[tab][1];
    const pool = PRODUCTS.filter((p) => !key || (key === 'fit' ? p.fit : p.kind === key || p.kind === 'all'));
    let list = [];
    while (list.length < shown && pool.length) list = list.concat(pool);   // dữ liệu mẫu ít nên lặp lại
    renderGrid($('#feed-list'), list.slice(0, shown));
    $$('#feed-tabs .seg__btn').forEach((b, i) => b.setAttribute('aria-selected', String(i === tab)));
  }
  $('#feed-tabs').addEventListener('click', (e) => {
    const b = e.target.closest('.seg__btn');
    if (b) { tab = Number(b.dataset.i); shown = 12; paintFeed(); }
  });
  $('#feed-more').addEventListener('click', () => { shown += 6; paintFeed(); });
  paintFeed();
}

/* ---------- 3. TRANG DANH SÁCH ---------- */
if ($('#shop-list')) {
  const state = { fitOnly: false, checked: {}, sort: 0, page: 1 };

  // Bộ lọc bên trái (nhóm thu gọn được bằng <details>)
  $('#filter-groups').innerHTML = LIST_FILTERS.map((g) => `
    <details class="fgroup" ${g.open ? 'open' : ''}>
      <summary>${esc(g.title)}</summary>
      <div class="fgroup__items">
        ${g.items.map((it) => `<label class="check check--sm"><input type="checkbox" data-key="${g.key}" value="${esc(it)}">${esc(it)}</label>`).join('')}
      </div>
    </details>`).join('');

  function matches(p) {
    if (state.fitOnly && !p.fit) return false;
    for (const [key, values] of Object.entries(state.checked)) {
      if (!values.length) continue;
      if (key === 'age' && !values.includes(p.age)) return false;
      if (key === 'size' && !values.includes(p.size)) return false;
      if (key === 'deal') {
        if (values.includes('Freeship') && !p.freeship) return false;
        if (values.includes('Đang giảm giá') && !p.sale) return false;
        if (values.includes('Từ 4★ trở lên')) return false;   // chưa có dữ liệu đánh giá
      }
      if (key === 'need' || key === 'brand') return false;    // chưa có dữ liệu
    }
    return true;
  }

  function paint() {
    const list = DOG_FOOD.filter(matches);
    $('#list-count').textContent = `${list.length} sản phẩm`;
    if (list.length) renderGrid($('#list-grid'), list);
    else $('#list-grid').innerHTML = '<div class="empty-state"><strong>Chưa có sản phẩm phù hợp</strong><p class="muted">Thử bỏ bớt bộ lọc.</p></div>';

    const chips = [];
    if (state.fitOnly) chips.push('Hợp với Milo');
    Object.values(state.checked).forEach((v) => chips.push(...v));
    $('#active-filters').innerHTML = chips.length
      ? '<span class="muted">Đang lọc:</span>' + chips.map((c) => `<span class="fchip">${esc(c)}</span>`).join('')
      : '';
  }

  $('#fit-only').addEventListener('change', (e) => { state.fitOnly = e.target.checked; paint(); });
  $('#filter-groups').addEventListener('change', (e) => {
    const key = e.target.dataset.key;
    state.checked[key] = $$(`#filter-groups input[data-key="${key}"]:checked`).map((i) => i.value);
    paint();
  });
  $('#filter-clear').addEventListener('click', () => {
    state.fitOnly = false; state.checked = {};
    $$('#shop-filter input[type="checkbox"]').forEach((i) => { i.checked = false; });
    $$('#shop-filter input[inputmode="numeric"]').forEach((i) => { i.value = ''; });
    paint();
  });

  $('#price-apply').addEventListener('click', () => showToast('Lọc theo giá cần dữ liệu giá thật từ backend.'));

  // Sắp xếp + phân trang (bản demo chỉ đổi trạng thái nút; bản thật gọi API)
  $('#sort-bar').addEventListener('click', (e) => {
    const b = e.target.closest('.seg__btn');
    if (!b) return;
    $$('#sort-bar .seg__btn').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
  });
  $('#pager').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-page]');
    if (!b) return;
    $$('#pager button[data-page]').forEach((x) => x.removeAttribute('aria-current'));
    b.setAttribute('aria-current', 'page');
    window.scrollTo({ top: 0, behavior: UserSettings.scrollBehavior() });
  });
  paint();
}

/* ---------- 4. TRANG CHI TIẾT ---------- */
if ($('#product-page')) {
  // Ảnh: bấm ảnh nhỏ để đổi ảnh lớn
  const IMGS = [['#F4E9D8', 'Ảnh chính: bao hạt'], ['#F6EFD9', 'Ảnh: mặt sau bao bì'], ['#EEF3E6', 'Ảnh: hạt thức ăn'], ['#E6EEF8', 'Ảnh: bảng thành phần'], ['#FBE7E1', 'Ảnh: chó đang ăn']];
  $('#thumbs').innerHTML = IMGS.map(([bg, label], i) =>
    `<button type="button" class="thumb" data-i="${i}" style="background:${bg}" aria-label="Xem ${label.toLowerCase()}" aria-pressed="${i === 0}"></button>`).join('');
  $('#thumbs').addEventListener('click', (e) => {
    const t = e.target.closest('.thumb');
    if (!t) return;
    const [bg, label] = IMGS[Number(t.dataset.i)];
    $('#main-img').style.background = bg;
    $('#main-img').textContent = label;
    $$('#thumbs .thumb').forEach((x) => x.setAttribute('aria-pressed', String(x === t)));
  });

  // Phân loại (khối lượng, hương vị): chọn 1 trong nhóm
  $$('.option-group').forEach((group) => {
    group.addEventListener('click', (e) => {
      const b = e.target.closest('.option');
      if (!b) return;
      $$('.option', group).forEach((x) => x.setAttribute('aria-checked', String(x === b)));
    });
  });

  // Số lượng
  let qty = 1;
  const paintQty = () => { $('#qty').textContent = qty; };
  $('#qty-dec').addEventListener('click', () => { qty = Math.max(1, qty - 1); paintQty(); });
  $('#qty-inc').addEventListener('click', () => { qty += 1; paintQty(); });

  // Thêm vào giỏ → cập nhật số trên header (Cart nằm trong layout.js)
  $('#add-cart').addEventListener('click', () => {
    Cart.add(qty);
    showToast(`Đã thêm ${qty} sản phẩm vào giỏ hàng`);
  });
  $('#buy-now').addEventListener('click', () => {
    Cart.add(qty);
    showToast('Trang thanh toán chưa có trong bản demo.');
  });

  // Tab mô tả / thành phần / đánh giá / hỏi đáp (dùng được bằng phím mũi tên)
  const tabs = $$('#product-tabs [role="tab"]');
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

  renderGrid($('#similar-list'), PRODUCTS.filter((p) => p.kind !== 'meo').slice(0, 6));
}
