const CAMPAIGNS = [
  { id: 'no-dog-meat', title: 'Nói không với buôn bán thịt chó mèo', summary: 'Lan tỏa kiến thức, bảo vệ quyền lợi động vật và thúc đẩy nuôi có trách nhiệm.', status: 'Đang vận động', signatures: 1248, target: 5000, bg: '#0E2E5C' },
  { id: 'microchip-community', title: 'Mỗi bé đều có mã định danh', summary: 'Khuyến khích chủ nuôi đăng ký hồ sơ, PetID hoặc microchip để tăng cơ hội về nhà.', status: 'Đang vận động', signatures: 860, target: 3000, bg: '#05603C' },
  { id: 'stray-care', title: 'Chăm sóc an toàn vật nuôi lang thang', summary: 'Hướng dẫn phối hợp khu dân cư, trạm cứu hộ và cơ sở thú y khi gặp bé mất chủ.', status: 'Sắp triển khai', signatures: 420, target: 2000, bg: '#C2410C' }
];

if ($('#campaign-grid')) {
  $('#campaign-grid').innerHTML = CAMPAIGNS.map((campaign) => `
    <article class="campaign-card">
      <div class="campaign-card__cover" style="background:${campaign.bg}">
        ${icon('i-paw', 'icon icon--lg icon--brand')}
        <span>${esc(campaign.status)}</span>
      </div>
      <div class="campaign-card__body">
        <h2>${esc(campaign.title)}</h2>
        <p>${esc(campaign.summary)}</p>
        <div class="campaign-progress">
          <div><span style="width:${Math.min(100, Math.round(campaign.signatures / campaign.target * 100))}%"></span></div>
          <em>${campaign.signatures.toLocaleString('vi-VN')} / ${campaign.target.toLocaleString('vi-VN')} lượt ký tên</em>
        </div>
        <a class="btn btn--primary btn--sm" href="campaign-detail.html?id=${esc(campaign.id)}">Xem chiến dịch</a>
      </div>
    </article>`).join('');
}

if ($('[data-campaign-detail]')) {
  const id = new URLSearchParams(location.search).get('id');
  const campaign = CAMPAIGNS.find((item) => item.id === id);
  if (!campaign) {
    $('#campaign-detail').hidden = true;
    $('#campaign-missing').hidden = false;
  } else {
    document.title = `${campaign.title} – MyPet`;
    $('#campaign-crumb').textContent = campaign.title;
    $('#campaign-detail').innerHTML = `
      <section class="campaign-detail">
        <div class="campaign-detail__cover" style="background:${campaign.bg}">
          ${icon('i-paw', 'icon icon--lg icon--brand')}
          <span>${esc(campaign.status)}</span>
        </div>
        <form class="panel campaign-sign" id="campaign-sign" novalidate>
          <span class="eyebrow">KÝ TÊN ỦNG HỘ</span>
          <h1>${esc(campaign.title)}</h1>
          <p>${esc(campaign.summary)}</p>
          <div class="campaign-progress">
            <div><span id="campaign-progress-bar"></span></div>
            <em id="campaign-progress-label"></em>
          </div>
          <label class="field">Họ và tên<input name="name" required placeholder="VD: Nguyễn Văn An"></label>
          <label class="field">Email (không bắt buộc)<input type="email" name="email" placeholder="ten@email.com"></label>
          <label class="check"><input type="checkbox" name="agree" required>Tôi đồng ý lưu tên và nội dung ký tên minh họa trong MyPet.</label>
          <p class="f-error" id="campaign-sign-error" role="alert"></p>
          <button type="submit" class="btn btn--primary">Ký tên ủng hộ</button>
          <p class="f-msg" id="campaign-sign-status" role="status"></p>
        </form>
      </section>`;
    const progress = Math.min(100, Math.round(campaign.signatures / campaign.target * 100));
    $('#campaign-progress-bar').style.width = `${progress}%`;
    $('#campaign-progress-label').textContent = `${campaign.signatures.toLocaleString('vi-VN')} / ${campaign.target.toLocaleString('vi-VN')} lượt ký tên`;
    $('#campaign-sign').addEventListener('submit', (e) => {
      e.preventDefault();
      const form = e.target;
      if (!form.name.value.trim()) {
        $('#campaign-sign-error').textContent = 'Vui lòng nhập họ và tên.';
        form.name.focus();
        return;
      }
      if (!form.agree.checked) {
        $('#campaign-sign-error').textContent = 'Vui lòng đồng ý lưu nội dung ký tên.';
        form.agree.focus();
        return;
      }
      $('#campaign-sign-error').textContent = '';
      const request = { campaignId: campaign.id, name: form.name.value.trim(), email: form.email.value.trim(), createdAt: new Date().toISOString() };
      try {
        const key = 'mypet_campaign_signatures';
        const saved = JSON.parse(localStorage.getItem(key)) || [];
        localStorage.setItem(key, JSON.stringify([request, ...saved].slice(0, 50)));
      } catch (event) {
        // Keep success feedback usable.
      }
      $('#campaign-sign-status').textContent = 'Cảm ơn bạn! Ký tên minh họa đã được ghi nhận.';
      form.reset();
    });
  }
}
