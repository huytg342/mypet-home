/* =========================================================
   TRANG ĐẠI SỨ MYPET (ambassadors.html)
   Cần chạy sau: data.js → layout.js → ambassador-data.js
   1. Gặp các đại sứ: chip lọc theo vai trò + Xem thêm
   2. Giấy chứng nhận: bấm vào giấy mẫu → mở hộp nổi xem cỡ lớn
   3. Form đăng ký: điền sẵn, kiểm tra, gửi
   ========================================================= */

/* ---------- 1. GẶP CÁC ĐẠI SỨ ---------- */
const PAGE_SIZE = 5;            // mỗi lần hiện thêm 5 thẻ (1 hàng trên máy tính)
let ambRole = 'all';            // vai trò đang lọc
let ambShown = PAGE_SIZE;       // số thẻ đang hiện

const ambChips = $('#amb-chips');
const ambList = $('#amb-list');
const ambMore = $('#amb-more');
const roleLabel = (id) => (AMB_ROLES.find((r) => r.id === id) || {}).label || '';

ambChips.innerHTML = [{ id: 'all', label: 'Tất cả' }, ...AMB_ROLES]
  .map((r) => `<button type="button" class="chip" data-role="${r.id}" aria-pressed="${r.id === ambRole}">${esc(r.label)}</button>`)
  .join('');

function ambCard(a) {
  return `
    <article class="card amb-card">
      <div class="card__img">Ảnh đại sứ</div>
      <div class="card__body">
        <span class="badge badge--green amb-card__role">${esc(roleLabel(a.role))}</span>
        <h3 class="card__title">${esc(a.name)}</h3>
        <div class="card__meta amb-card__area">${icon('i-pin', 'icon icon--xs')} ${esc(a.area)}</div>
        <p class="amb-card__quote">“${esc(a.quote)}”</p>
      </div>
    </article>`;
}

function renderAmbassadors() {
  const list = ambRole === 'all' ? AMBASSADORS : AMBASSADORS.filter((a) => a.role === ambRole);
  ambList.innerHTML = list.length
    ? list.slice(0, ambShown).map(ambCard).join('')
    : `<div class="empty-state"><strong>Chưa có đại sứ ở nhóm này</strong><a class="link-strong" href="#dang-ky">Đăng ký làm đại sứ →</a></div>`;
  ambMore.hidden = ambShown >= list.length;   // hết thẻ thì ẩn nút
}

ambChips.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-role]');
  if (!btn) return;
  ambRole = btn.dataset.role;
  ambShown = PAGE_SIZE;
  $$('[data-role]', ambChips).forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
  renderAmbassadors();
});
ambMore.addEventListener('click', () => { ambShown += PAGE_SIZE; renderAmbassadors(); });
renderAmbassadors();

/* ---------- 2. GIẤY CHỨNG NHẬN: XEM CỠ LỚN ---------- */
const certDialog = $('#cert-dialog');
const certSample = $('#cert-sample');

function openCert() {
  if (!certDialog.showModal) { showToast('Trình duyệt chưa hỗ trợ xem cỡ lớn.'); return; }
  const body = $('#cert-dialog-body');
  if (!body.firstElementChild) {                 // lần mở đầu tiên: chép tờ giấy mẫu vào hộp (giấy chỉ viết 1 lần trong HTML)
    const copy = certSample.cloneNode(true);
    // Bản trong hộp chỉ để xem: bỏ id (không được trùng), bỏ vai trò "nút bấm", bỏ con trỏ kính lúp và bóng đổ
    ['id', 'role', 'tabindex', 'aria-label'].forEach((attr) => copy.removeAttribute(attr));
    copy.classList.remove('amb-cert__sample');
    body.append(copy);
  }
  certDialog.showModal();                        // mở dạng modal: nền tối, phím Esc tự đóng
}
certSample.addEventListener('click', openCert);
// Giấy mẫu là thẻ div đóng vai nút (role="button") → tự xử lý phím Enter / Space cho người dùng bàn phím
certSample.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openCert(); }
});
// Bấm ra nền tối bên ngoài thì đóng (bấm vào nền thì e.target chính là thẻ <dialog>)
certDialog.addEventListener('click', (e) => { if (e.target === certDialog) certDialog.close(); });

/* ---------- 3. FORM ĐĂNG KÝ ---------- */
const ambForm = $('#amb-form');
const fields = ambForm.elements;

// Câu hỏi "Bạn là": tạo nút chọn từ AMB_ROLES (sửa vai trò 1 chỗ, chip lọc và form cùng đổi)
$('#f-role').innerHTML = AMB_ROLES
  .map((r) => `<label class="check"><input type="radio" name="role" value="${r.id}" required>${esc(r.label)}</label>`)
  .join('');

// Điền sẵn từ thông tin người nuôi đã nhập ở trang tạo hồ sơ thú cưng (add-pet.html, bước 1)
const PREFILL = { fullName: 'ownerName', phone: 'ownerPhone', email: 'ownerEmail', province: 'ownerProvince' };
let owner = {};
try { owner = JSON.parse(localStorage.getItem('mypet_owner')) || {}; } catch (e) { /* chưa có hoặc bị chặn: bỏ qua */ }
Object.entries(PREFILL).forEach(([field, key]) => { if (owner[key]) fields[field].value = owner[key]; });

// Ảnh chân dung: chọn xong thì hiện ảnh xem trước trong ô tròn (cách làm giống ô ảnh ở add-pet.html)
const photoUp = $('#amb-photo-up');
let photoUrl = '';
fields.photo.addEventListener('change', () => {
  const file = fields.photo.files[0];
  const isImage = !!file && file.type.startsWith('image/');
  // accept="image/*" chỉ lọc trong hộp chọn file, người dùng vẫn chọn được file khác → kiểm tra lại
  fields.photo.setCustomValidity(file && !isImage ? 'Vui lòng chọn file ảnh (JPG, PNG…).' : '');
  if (photoUrl) URL.revokeObjectURL(photoUrl);          // bỏ ảnh xem trước cũ khỏi bộ nhớ
  photoUrl = isImage ? URL.createObjectURL(file) : '';  // tạo đường dẫn tạm tới ảnh trên máy
  photoUp.style.backgroundImage = photoUrl ? `url("${photoUrl}")` : '';
  photoUp.classList.toggle('has-img', !!photoUrl);
});

// "Bạn muốn đóng góp gì": phải chọn ít nhất 1 ô → gắn lỗi vào ô đầu tiên khi chưa chọn ô nào
const helpBoxes = $$('input[name="help"]', ambForm);
function syncHelp() {
  helpBoxes[0].setCustomValidity(helpBoxes.some((b) => b.checked) ? '' : 'Vui lòng chọn ít nhất 1 việc bạn muốn đóng góp.');
}
helpBoxes.forEach((b) => b.addEventListener('change', syncHelp));
syncHelp();

ambForm.addEventListener('submit', (e) => {
  e.preventDefault();
  // Tìm ô sai đầu tiên (theo thứ tự trên form) rồi hiện thông báo của trình duyệt ngay tại ô đó
  const bad = $$('input, textarea', ambForm).find((f) => !f.checkValidity());
  if (bad) { bad.reportValidity(); return; }

  const submit = $('button[type="submit"]', ambForm);
  const original = submit.textContent;
  submit.disabled = true;
  submit.setAttribute('aria-busy', 'true');
  submit.textContent = 'Đang gửi đăng ký…';
  window.setTimeout(() => {
    $('#amb-done-phone').textContent = fields.phone.value.trim();
    ambForm.hidden = true;
    const done = $('#amb-done');
    done.hidden = false;
    $('h3', done).focus();
  }, 700);
});
