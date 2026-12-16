const form = $('#emergency-form');
const result = $('#emergency-result');

function setResult(level) {
  if (level === 'danger') {
    result.innerHTML = `
      <span class="emergency-result__tag emergency-result__tag--danger">NGUY CƠ KHẨN CẤP</span>
      <h2>Cần đi cơ sở thú y hoặc viện cấp cứu ngay</h2>
      <p>Bé có dấu hiệu cần can thiệp tức thì. Gọi cơ sở trước khi di chuyển nếu có thể, giữ bé yên lặng và tránh tự xử trí bằng thuốc.</p>
      <div class="emergency-result__action">
        <a class="btn btn--danger" href="vets.html?emergency=1">Tìm cơ sở cấp cứu 24/7</a>
        <a class="btn btn--outline" href="tel:115">Gọi 115 nếu có nguy hiểm cho người</a>
      </div>`;
  } else if (level === 'soon') {
    result.innerHTML = `
      <span class="emergency-result__tag emergency-result__tag--soon">NÊN KHÁM SỚM</span>
      <h2>Bé cần được bác sĩ xem trong hôm nay</h2>
      <p>Theo dõi triệu chứng, không cho thuốc nếu chưa được tư vấn. Đặt lịch hoặc gọi cơ sở để được bác sĩ hướng dẫn tiếp theo.</p>
      <div class="emergency-result__action">
        <a class="btn btn--primary" href="vet-booking.html">Đặt lịch khám</a>
        <a class="btn btn--outline" href="vets.html">Tìm cơ sở gần bạn</a>
      </div>`;
  } else {
    result.innerHTML = `
      <span class="emergency-result__tag">THEO DÕI</span>
      <h2>Chưa có dấu hiệu khẩn cấp rõ ràng trong câu trả lời</h2>
      <p>Tiếp tục theo dõi bé. Nếu triệu chứng tăng nặng, đổi hành vi đột ngột hoặc không chắc chắn, hãy liên hệ cơ sở thú y.</p>
      <div class="emergency-result__action">
        <a class="btn btn--primary" href="vet-booking.html">Đặt lịch thường</a>
        <a class="btn btn--outline" href="vets.html">Tìm cơ sở thú y</a>
      </div>`;
  }
}

form.addEventListener('submit', (e) => {
  e.preventDefault();
  const danger = $$('input[name="danger"]:checked').length > 0;
  const soon = $$('input[name="soon"]:checked').length > 0;
  setResult(danger ? 'danger' : soon ? 'soon' : 'watch');
  result.scrollIntoView({ behavior: UserSettings.scrollBehavior(), block: 'nearest' });
});
