/* =========================================================
   DỮ LIỆU MẪU – TRANG ĐẠI SỨ MYPET
   Tên, khu vực, câu nói để null: MyPet cung cấp thông tin người thật rồi điền vào.
   Giá trị null hiện thành [placeholder] trên trang. Bản thật lấy từ API backend.
   ========================================================= */

// Vai trò: dùng cho chip lọc và câu hỏi "Bạn là" trong form đăng ký
const AMB_ROLES = [
  { id: 'kol', label: 'Nghệ sĩ & KOL' },
  { id: 'vet', label: 'Bác sĩ thú y' },
  { id: 'volunteer', label: 'Tình nguyện viên' }
];

const AMBASSADORS = [
  { name: null, role: 'kol', area: null, quote: null },
  { name: null, role: 'vet', area: null, quote: null },
  { name: null, role: 'volunteer', area: null, quote: null },
  { name: null, role: 'kol', area: null, quote: null },
  { name: null, role: 'volunteer', area: null, quote: null },
  { name: null, role: 'vet', area: null, quote: null },
  { name: null, role: 'volunteer', area: null, quote: null },
  { name: null, role: 'kol', area: null, quote: null }
];
