/* =========================================================
   KIẾN THỨC – TƯƠNG TÁC (dùng cho 3 trang)
   knowledge.html (trang chính) · knowledge-list.html (danh sách + bộ lọc) · article.html (chi tiết 1 bài)
   Nạp sau: data.js (POSTS) → layout.js ($, $$, esc, icon, orTodo) → knowledge-data.js
            (article.html nạp thêm shop-data.js để lấy sản phẩm liên quan).
   Mỗi phần chỉ chạy khi trang có <main data-kt="...">.
   1. Dùng chung   2. Trang chính   3. Trang danh sách   4. Trang chi tiết
   ========================================================= */

/* ---------- 1. DÙNG CHUNG ---------- */
const KT_QS = new URLSearchParams(location.search);
const ktFind = (list, id) => list.find((x) => x.id === id);
const ktTopicLabel = (a) => (ktFind(KT_TOPICS, a.topic) || {}).label || '';
const ktUrl = (a) => `article.html?id=${a.id}`;

// Nhãn loài trên thẻ: "Chó", "Mèo", "Chó & mèo"; Vật nuôi khác thì hiện nhóm ("Chim", "Cá cảnh"…)
function ktSpeciesLabel(a) {
  if (a.species.includes('khac')) return (ktFind(KT_GROUPS, a.group) || ktFind(KT_SPECIES, 'khac')).label;
  return a.species.map((id, i) => (i ? ktFind(KT_SPECIES, id).label.toLowerCase() : ktFind(KT_SPECIES, id).label)).join(' & ');
}

// Thẻ bài viết (trang chính, danh sách, bài liên quan). Bài mẫu có nhãn "Bài mẫu".
function ktCard(a, extraClass = '') {
  return `
    <article class="card kt-card ${extraClass}">
      <div class="card__img card__img--warm">Ảnh minh họa</div>
      <div class="card__body">
        <div class="kt-card__tags">
          <span class="post-tag">${esc(ktSpeciesLabel(a))}</span>
          ${a.sample ? '<span class="tag tag--sample">Bài mẫu</span>' : ''}
        </div>
        <h3 class="card__title"><a class="kt-card__link" href="${ktUrl(a)}">${esc(a.title)}</a></h3>
        <p class="post-desc">${esc(orTodo(a.desc, '[Mô tả ngắn]'))}</p>
        <span class="card__meta">${esc(ktTopicLabel(a))}</span>
      </div>
    </article>`;
}

/* ---------- 2. TRANG CHÍNH (knowledge.html) ---------- */
if ($('[data-kt="hub"]')) {
  /* 2a. Khám phá theo loài: 1 hàng ô tròn to có ảnh, dưới chỉ ghi tên, trượt ngang (kiểu carousel).
     Chó, Mèo + 4 nhóm của Vật nuôi khác (Chim, Bò sát, Thú nhỏ, Cá cảnh). */
  const circles = [
    ...KT_SPECIES.filter((s) => s.id !== 'khac').map((s) => ({ ...s, href: `knowledge-list.html?loai=${s.id}` })),
    ...KT_GROUPS.map((g) => ({ ...g, href: `knowledge-list.html?loai=khac&nhom=${g.id}` }))
  ];
  circleRail($('#kt-species'), circles, { labelledby: 'h-pets' });   // vẽ ô + nút ‹ › (layout.js, dùng chung với Petshop)

  /* 2b. Dành cho bé nhà bạn: CHỈ HIỆN KHI ĐÃ ĐĂNG NHẬP.
     Chưa đăng nhập thì cả mục giữ nguyên hidden (ẩn hẳn, không hiện gì).
     Bản demo: đăng nhập ở login.html (hoặc thêm ?dangnhap=1 vào link) để xem, dùng hồ sơ mẫu KT_MY_PETS.
     BACKEND: Account.loggedIn() kiểm tra phiên thật; KT_MY_PETS thay bằng thú cưng trong tài khoản. */
  const loggedIn = Account.loggedIn();   // trạng thái đăng nhập dùng chung (layout.js)
  const forPet = $('#kt-forpet');
  let petId = KT_MY_PETS[0].id;
  // Bài hợp với bé: đúng loài (Vật nuôi khác thì đúng nhóm) và đúng độ tuổi (bài không ghi tuổi = hợp mọi tuổi)
  const fitsPet = (a, p) => a.species.includes(p.species)
    && (p.species !== 'khac' || a.group === p.group)
    && (!a.ages.length || a.ages.includes(p.age));

  function renderForPet() {
    const pet = ktFind(KT_MY_PETS, petId);
    const list = ARTICLES.filter((a) => fitsPet(a, pet)).slice(0, 4);
    const moreHref = `knowledge-list.html?loai=${pet.species}${pet.group ? `&nhom=${pet.group}` : ''}`;
    forPet.innerHTML = `
      <div class="chips" role="group" aria-label="Chọn bé">
        ${KT_MY_PETS.map((p) => `<button type="button" class="chip" data-pet="${p.id}" aria-pressed="${p.id === petId}"><span class="kt-pet-dot" style="background:${p.bg}"></span>${esc(p.name)}<span class="kt-forpet__info">· ${esc(p.info)}</span></button>`).join('')}
      </div>
      <p class="muted">Gợi ý theo loài và độ tuổi trong hồ sơ của ${esc(pet.name)}.</p>
      <div class="card-grid">
        ${list.length ? list.map((a) => ktCard(a)).join('') : `<div class="empty-state"><strong>Chưa có bài viết cho ${esc(pet.name)}</strong><a class="link-strong" href="knowledge-list.html">Xem tất cả bài viết →</a></div>`}
      </div>
      <a class="link-strong" href="${moreHref}">Xem thêm bài cho ${esc(pet.name)} →</a>`;
  }
  if (loggedIn) {
    $('#cho-be').hidden = false;
    forPet.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-pet]');
      if (!btn) return;
      petId = btn.dataset.pet;
      renderForPet();
      $(`[data-pet="${petId}"]`, forPet).focus();   // vẽ lại xong thì đặt lại con trỏ bàn phím vào nút vừa bấm
    });
    renderForPet();
  }

  /* 2c. Bài viết mới: bài đầu tiên to, 4 bài sau nhỏ */
  $('#kt-latest').innerHTML = ARTICLES.slice(0, 5)
    .map((a, i) => ktCard(a, i === 0 ? 'kt-card--big' : 'kt-card--small')).join('');

  /* 2d. Câu hỏi thường gặp */
  $('#kt-faq').innerHTML = KT_FAQ.map((f) => `
    <details class="kt-faq__item">
      <summary>${esc(f.q)}${icon('i-chev', 'icon icon--sm')}</summary>
      <p>${esc(orTodo(f.a, '[Câu trả lời: bác sĩ thú y MyPet cung cấp]'))}</p>
    </details>`).join('');
}

/* ---------- 3. TRANG DANH SÁCH (knowledge-list.html) ---------- */
if ($('[data-kt="list"]')) {
  const PAGE_SIZE = 8;                                   // 2 hàng × 4 thẻ
  // Bộ lọc đọc từ link, VD ?loai=cho&chu-de=dinh-duong (giá trị lạ thì bỏ qua):
  //   loài + nhóm: từ ô tròn đã bấm ở trang chính (trang này không có chip chọn loài)
  //   chủ đề: từ 8 ô chủ đề trên trang
  const FILTERS = { loai: KT_SPECIES, nhom: KT_GROUPS, chuDe: KT_TOPICS };
  const PARAMS = { loai: 'loai', nhom: 'nhom', chuDe: 'chu-de' };   // tên trên link
  const state = {};
  Object.entries(PARAMS).forEach(([k, param]) => { state[k] = ktFind(FILTERS[k], KT_QS.get(param)) ? KT_QS.get(param) : ''; });
  if (state.nhom) state.loai = 'khac';                   // nhóm (Chim, Cá cảnh…) luôn thuộc Vật nuôi khác
  let shown = PAGE_SIZE;

  // Lọc theo loài, nhóm (chưa tính chủ đề: dùng để đếm số bài trong từng ô chủ đề)
  const matchesBase = (a) => (!state.loai || a.species.includes(state.loai))
    && (!state.nhom || a.group === state.nhom);
  const matches = (a) => matchesBase(a) && (!state.chuDe || a.topic === state.chuDe);

  // Tiêu đề theo bộ lọc: "Dinh dưỡng · Chó", "Kiến thức nuôi mèo", "Sơ cứu tại nhà"…
  function pageTitle() {
    const s = ktFind(KT_SPECIES, state.loai);
    const g = ktFind(KT_GROUPS, state.nhom);
    const t = ktFind(KT_TOPICS, state.chuDe);
    const who = g ? g.label : (s ? s.label : '');
    if (t && who) return `${t.label} · ${who}`;
    if (t) return t.label;
    if (s && s.id === 'khac' && !g) return 'Vật nuôi khác';
    if (who) return `Kiến thức nuôi ${who.toLowerCase()}`;
    return 'Tất cả bài viết';
  }

  // Ghi bộ lọc lên link: tải lại trang hoặc gửi link cho người khác vẫn giữ đúng bộ lọc
  function saveToUrl() {
    const p = new URLSearchParams();
    Object.entries(PARAMS).forEach(([k, param]) => { if (state[k]) p.set(param, state[k]); });
    const qs = p.toString();
    try { history.replaceState(null, '', qs ? `?${qs}` : location.pathname); } catch (e) { /* mở bằng file:// có trình duyệt chặn: bỏ qua */ }
  }

  // Chủ đề: thanh lối tắt có mũi tên mở rộng (quickExpand() trong layout.js) – 5 chủ đề, mũi tên kéo ra phần còn lại.
  // Tạo 1 lần; mỗi lần lọc chỉ đổi aria-pressed + số bài (không vẽ lại → không mất vị trí con trỏ bàn phím)
  const TOPICS_SHOWN = 5;                                // số chủ đề hiện sẵn ở hàng đầu
  const topicBox = $('#kt-topics');
  const topicBtn = (t) => `
    <button type="button" class="quick__item kt-topic" data-topic="${t.id}">
      <span class="quick__icon">${icon(t.icon)}</span>
      <span class="kt-topic__text"><span>${esc(t.label)}</span><span class="muted" data-count></span></span>
    </button>`;
  const openExtraTopics = quickExpand(topicBox, KT_TOPICS.map((t) => topicBtn(t)), { shown: TOPICS_SHOWN, label: 'chủ đề' });
  // Link có sẵn chủ đề nằm ở hàng ẩn (VD ?chu-de=du-lich) thì mở sẵn để thấy ô đang chọn
  openExtraTopics(KT_TOPICS.slice(TOPICS_SHOWN).some((t) => t.id === state.chuDe));

  const grid = $('#kt-grid');
  const more = $('#kt-more');
  function render() {
    const list = ARTICLES.filter(matches);
    const title = pageTitle();
    $('#kt-title').textContent = title;
    $('#kt-crumb').textContent = title;
    document.title = `${title} – Kiến thức – MyPet`;
    $('#kt-count').textContent = `${list.length} bài viết`;
    grid.innerHTML = list.length
      ? list.slice(0, shown).map((a) => ktCard(a)).join('')
      : `<div class="empty-state"><strong>Chưa có bài viết phù hợp</strong>${state.chuDe ? '<span class="muted">Chủ đề này chưa có bài cho loài đang xem.</span><button type="button" class="btn btn--outline btn--sm" id="kt-clear">Bỏ chọn chủ đề</button>' : ''}</div>`;
    more.hidden = shown >= list.length;                  // hết bài thì ẩn nút "Xem thêm"
    $$('[data-topic]', topicBox).forEach((b) => {
      b.setAttribute('aria-pressed', String(b.dataset.topic === state.chuDe));
      $('[data-count]', b).textContent = `${ARTICLES.filter((a) => matchesBase(a) && a.topic === b.dataset.topic).length} bài viết`;
    });
    saveToUrl();
  }

  // Ô chủ đề: bấm để chọn, bấm lại ô đang chọn để bỏ lọc (mũi tên mở / thu gọn do quickExpand() lo)
  topicBox.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-topic]');
    if (!btn) return;
    state.chuDe = state.chuDe === btn.dataset.topic ? '' : btn.dataset.topic;
    shown = PAGE_SIZE;
    render();
  });
  // Nút "Bỏ chọn chủ đề" (khi chủ đề đang chọn không có bài): giữ loài, bỏ chủ đề, đưa con trỏ về ô vừa bỏ
  grid.addEventListener('click', (e) => {
    if (!e.target.closest('#kt-clear')) return;
    const prev = state.chuDe;
    state.chuDe = '';
    shown = PAGE_SIZE;
    render();
    $(`[data-topic="${prev}"]`, topicBox).focus();
  });
  more.addEventListener('click', () => { shown += PAGE_SIZE; render(); });
  render();
}

/* ---------- 4. TRANG CHI TIẾT (article.html?id=…) ---------- */
if ($('[data-kt="article"]')) {
  const box = $('#kt-article');
  const a = ktFind(ARTICLES, Number(KT_QS.get('id')));

  if (!a) {
    box.innerHTML = `
      <div class="empty-state">
        <strong>Không tìm thấy bài viết</strong>
        <span class="muted">Bài viết có thể đã được gỡ hoặc link chưa đúng.</span>
        <a class="btn btn--primary btn--sm" href="knowledge.html">Về trang Kiến thức</a>
      </div>`;
  } else {
    const topic = ktFind(KT_TOPICS, a.topic);
    const oneSpecies = a.species.length === 1 ? a.species[0] : '';
    document.title = `${a.title} – Kiến thức – MyPet`;

    // Đường dẫn: Trang chủ › Kiến thức › Chó › Mới nuôi › Tên bài
    const speciesCrumb = oneSpecies ? ` › <a href="knowledge-list.html?loai=${oneSpecies}">${esc(ktSpeciesLabel(a))}</a>` : '';
    const topicHref = `knowledge-list.html?${oneSpecies ? `loai=${oneSpecies}&` : ''}chu-de=${a.topic}`;
    $('#kt-crumb').insertAdjacentHTML('beforeend', `${speciesCrumb} › <a href="${topicHref}">${esc(topic.label)}</a> › <span aria-current="page">${esc(a.title)}</span>`);

    // Các mục trong bài: bài thật lấy từ sections, bài mẫu chưa có thì hiện tiêu đề chờ
    const sections = a.sections || ['[Tiêu đề mục 1]', '[Tiêu đề mục 2]', '[Tiêu đề mục 3]'];
    const tocList = `<ol>${sections.map((s, i) => `<li><a href="#muc-${i + 1}">${esc(s)}</a></li>`).join('')}</ol>`;
    // Mục lục có 2 bản: cột phải (máy tính, mở sẵn) và đầu bài (màn hình hẹp, bấm để mở). CSS ẩn bản không dùng.
    const toc = (cls, open) => `<details class="panel kt-toc ${cls}"${open ? ' open' : ''}><summary>Mục lục${icon('i-chev', 'icon icon--sm')}</summary>${tocList}</details>`;

    // Sản phẩm liên quan: bài có chọn sẵn thì lấy theo id, không thì lấy sản phẩm cùng loài
    let products = (a.products || []).map((id) => PRODUCTS.find((p) => p.id === id)).filter(Boolean);
    if (!products.length) products = PRODUCTS.filter((p) => p.kind === 'all' || a.species.includes(p.kind)).slice(0, 2);

    // Bài liên quan: cùng chủ đề được ưu tiên (2 điểm), cùng loài (1 điểm)
    const score = (b) => (b.topic === a.topic ? 2 : 0) + (b.species.some((s) => a.species.includes(s)) ? 1 : 0);
    const related = ARTICLES.filter((b) => b.id !== a.id && score(b) > 0).sort((x, y) => score(y) - score(x)).slice(0, 4);

    box.innerHTML = `
      <div class="kt-art">
        <article class="kt-art__main" aria-labelledby="kt-art-title">
          <header class="kt-art__head">
            <div class="kt-card__tags">
              <span class="post-tag">${esc(ktSpeciesLabel(a))}</span>
              <span class="tag">${esc(topic.label)}</span>
              ${a.sample ? '<span class="tag tag--sample">Bài mẫu</span>' : ''}
            </div>
            <h1 class="kt-art__title" id="kt-art-title">${esc(a.title)}</h1>
            <p class="kt-art__lead">${esc(orTodo(a.desc, '[Mô tả ngắn]'))}</p>
            <p class="kt-art__meta">
              <span>${icon('i-check', 'icon icon--sm')}Thẩm định: BS thú y ${esc(orTodo(a.reviewer, '[Tên bác sĩ]'))}</span>
              <span>Cập nhật ${esc(orTodo(a.updated, '[Ngày]'))}</span>
              <span>${esc(orTodo(a.minutes, '[N]'))} phút đọc</span>
            </p>
          </header>
          <div class="kt-art__cover ph">Ảnh bìa</div>
          ${toc('kt-toc--inline', false)}
          <div class="kt-art__body">
            ${sections.map((s, i) => `<h2 id="muc-${i + 1}">${esc(s)}</h2><p class="kt-todo">[Nội dung đoạn này: MyPet cung cấp]</p>`).join('')}
          </div>
          <div class="kt-note" role="note">
            ${icon('i-steth')}
            <p><strong>Lưu ý:</strong> bài viết chỉ để tham khảo, không thay thế việc khám thú y. Nếu bé có dấu hiệu lạ, hãy <a href="vet-booking.html">đặt lịch khám</a> hoặc tìm <a href="vets.html?emergency=1">cấp cứu 24/7</a>.</p>
          </div>
          <div class="kt-helpful">
            <span class="kt-helpful__q" id="kt-helpful-q">Bài này có hữu ích?</span>
            <div class="kt-helpful__btns" role="group" aria-labelledby="kt-helpful-q">
              <button type="button" class="chip" data-vote="yes" aria-pressed="false">Có</button>
              <button type="button" class="chip" data-vote="no" aria-pressed="false">Không</button>
            </div>
            <p class="muted" id="kt-thanks" role="status"></p>
          </div>
        </article>

        <aside class="kt-art__side" aria-label="Mục lục và sản phẩm liên quan">
          ${toc('kt-toc--side', true)}
          <div class="panel kt-products">
            <h2>Sản phẩm liên quan</h2>
            ${products.map((p) => `
              <a class="kt-prod" href="product.html?id=${p.id}">
                <span class="kt-prod__img ph" style="background:${p.bg}">Ảnh</span>
                <span class="kt-prod__text"><strong>${esc(p.name)}</strong><span class="muted">[Giá]</span></span>
              </a>`).join('')}
            <a class="link-strong" href="petshop.html">Xem thêm ở Petshop →</a>
          </div>
        </aside>
      </div>

      ${related.length ? `
      <section class="section" aria-labelledby="h-related">
        <div class="section-head">
          <div><span class="eyebrow">ĐỌC TIẾP</span><h2 class="section-title" id="h-related">Bài viết liên quan</h2></div>
        </div>
        <div class="card-grid">${related.map((b) => ktCard(b)).join('')}</div>
      </section>` : ''}`;

    // "Bài này có hữu ích?": bản demo chỉ cảm ơn, chưa lưu (bản thật gửi lên backend)
    box.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-vote]');
      if (!btn) return;
      $$('[data-vote]', box).forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
      $('#kt-thanks').textContent = 'Cảm ơn bạn đã góp ý! (Bản demo chưa lưu góp ý, bản thật cần backend.)';
    });
  }
}
