/* =========================================================
   CƠ SỞ THÚ Y – PHẦN DÙNG CHUNG (clinic.js)
   Dùng ở trang chủ (khối "Cơ sở thú y") và 3 trang Dịch vụ thú y
   (vets.html, vet-detail.html, vet-booking.html).
   Nạp sau data.js (CLINICS, FILTER_OPTIONS) và layout.js ($, esc, icon).
   1. Tra cứu nhanh   2. Giờ mở cửa   3. Thẻ cơ sở   4. Sắp xếp, tìm kiếm
   ========================================================= */

/* ---------- 1. TRA CỨU NHANH ---------- */
const findClinic = (id) => CLINICS.find((c) => c.id === Number(id)) || null;
const optionLabel = (list, id) => (list.find((o) => o.id === id) || {}).label;
const typeLabel = (c) => optionLabel(FILTER_OPTIONS.types, c.type) || '[Loại hình]';
const formatPhone = (p) => String(p).replace(/^(\d{4})(\d{3})(\d+)$/, '$1 $2 $3');   // 0975639882 → 0975 639 882
// Chỉ đường: mở Google Maps tới địa chỉ cơ sở (bản thật dùng tọa độ chính xác)
const directionsUrl = (c) => `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(c.address)}`;

/* ---------- 2. GIỜ MỞ CỬA ---------- */
const WEEKDAYS = ['Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy', 'Chủ Nhật'];
const weekdayIndex = (date = new Date()) => (date.getDay() + 6) % 7;   // 0 = Thứ Hai … 6 = Chủ Nhật
const hoursOn = (c, date = new Date()) => (c.hours ? c.hours[weekdayIndex(date)] : null);
const toMinutes = (hhmm) => { const [h, m] = hhmm.split(':').map(Number); return h * 60 + m; };
const formatHours = (h) => (h === 'Nghỉ' ? 'Nghỉ' : h.replace('-', ' – '));

// Đang mở cửa? true / false, hoặc null khi chưa có giờ mở cửa (không khẳng định)
function isOpenNow(c, now = new Date()) {
  const h = hoursOn(c, now);
  if (!h) return null;
  if (h === 'Nghỉ') return false;
  const [from, to] = h.split('-').map(toMinutes);
  const mins = now.getHours() * 60 + now.getMinutes();
  return mins >= from && mins < to;
}

// Nhãn trạng thái: chấm màu + chữ (không chỉ dựa vào màu)
function openStatus(c) {
  const open = isOpenNow(c);
  if (open === null) return '<span class="tag tag--todo">[Giờ mở cửa]</span>';
  return open ? '<span class="open-st open-st--on">Đang mở cửa</span>' : '<span class="open-st open-st--off">Đã đóng cửa</span>';
}

// Nhãn + giờ, dùng trên thẻ: "● Đang mở cửa · đến 20:00"
function openBadge(c) {
  const open = isOpenNow(c);
  if (open === null) return openStatus(c);
  const h = hoursOn(c);
  if (open) return `${openStatus(c)} · đến ${h.split('-')[1]}`;
  return `${openStatus(c)} · ${h === 'Nghỉ' ? 'hôm nay nghỉ' : `hôm nay ${formatHours(h)}`}`;
}

/* ---------- 3. THẺ CƠ SỞ ---------- */
function clinicCard(c) {
  const meta = [openBadge(c), c.distanceKm === null ? '[Khoảng cách]' : `${c.distanceKm} km`];
  // Điểm đánh giá chỉ hiện khi có đánh giá thật
  if (c.rating !== null) meta.push(`★ ${c.rating.toFixed(1)}${c.reviewCount ? ` (${c.reviewCount})` : ''}`);
  const tags = c.services.slice(0, 3).map((s) => `<span class="tag">${esc(s)}</span>`);
  if (c.services.length > 3) tags.push(`<span class="tag">+${c.services.length - 3}</span>`);
  if (c.emergency247 === true) tags.push('<span class="tag tag--sos">Cấp cứu 24/7</span>');
  if (c.sample) tags.push('<span class="tag tag--sample">Dữ liệu mẫu</span>');
  const detail = `vet-detail.html?id=${c.id}`;
  return `
    <article class="card">
      <div class="card__img">Ảnh cơ sở</div>
      <div class="card__body">
        <span class="card__type">${esc(typeLabel(c))}</span>
        <h3 class="card__title"><a href="${detail}">${esc(c.name)}</a></h3>
        <div class="card__meta">${meta.join(' · ')}</div>
        <div class="card__tags">${tags.join('')}</div>
        <div class="card__addr">${esc(c.address)}</div>
        <div class="card__actions">
          ${c.phone ? `<a class="btn btn--outline btn--sm" href="tel:${esc(c.phone)}">${icon('i-phone', 'icon icon--sm')}Gọi điện</a>` : ''}
          <a class="btn btn--primary btn--sm" href="${detail}">Xem chi tiết</a>
        </div>
      </div>
    </article>`;
}

/* ---------- 4. SẮP XẾP, TÌM KIẾM ---------- */
// 'near': gần nhất trước · 'rating': điểm cao trước · khác: giữ nguyên thứ tự.
// Cơ sở chưa có dữ liệu xếp cuối, giữ nguyên thứ tự gốc.
function sortClinics(list, sort) {
  const key = sort === 'rating' ? 'rating' : sort === 'near' ? 'distanceKm' : null;
  if (!key) return list;
  const dir = key === 'rating' ? -1 : 1;
  return [...list].sort((a, b) => {
    if (a[key] === null && b[key] === null) return 0;
    if (a[key] === null) return 1;
    if (b[key] === null) return -1;
    return (a[key] - b[key]) * dir;
  });
}

// Bỏ dấu, chữ thường: "Cầu Giấy" → "cau giay" (gõ không dấu vẫn tìm được)
const plainText = (s) => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd');
