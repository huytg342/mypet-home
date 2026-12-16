/* =========================================================
   DỮ LIỆU MẪU – TRANG ĐẠI SỨ MYPET
   Đây là hồ sơ minh họa có chủ đích để thử lọc vai trò và thẻ đại sứ.
   Không dùng làm thông tin đại sứ thật.
   ========================================================= */

// Vai trò: dùng cho chip lọc và câu hỏi "Bạn là" trong form đăng ký
const AMB_ROLES = [
  { id: 'kol', label: 'Nghệ sĩ & KOL' },
  { id: 'vet', label: 'Bác sĩ thú y' },
  { id: 'volunteer', label: 'Tình nguyện viên' }
];

const AMBASSADORS = [
  { name: 'Minh Anh', role: 'kol', area: 'Hà Nội', quote: 'Nuôi thú cưng là cam kết với cả gia đình.' },
  { name: 'Nguyễn Quốc Bảo', role: 'vet', area: 'TP. Hồ Chí Minh', quote: 'Kiến thức đúng giúp chủ nuôi xử lý bình tĩnh.' },
  { name: 'Lan Trinh', role: 'volunteer', area: 'Đà Nẵng', quote: 'Mỗi bé đều xứng đáng được đưa về nhà.' },
  { name: 'Hà Linh', role: 'kol', area: 'Cần Thơ', quote: 'Chia sẻ đúng cách có thể cứu bé khỏi rủi ro.' },
  { name: 'Tuấn Kiệt', role: 'volunteer', area: 'Hải Phòng', quote: 'Cộng đồng giúp nhau tìm được nhiều bé hơn.' },
  { name: 'Phạm Thảo My', role: 'vet', area: 'Huế', quote: 'Tiêm phòng và sơ cứu là nền tảng chăm sóc.' },
  { name: 'Mai Nguyễn', role: 'volunteer', area: 'Nghệ An', quote: 'Một địa chỉ gần giúp chủ nuôi hành động nhanh.' },
  { name: 'Thanh Duy', role: 'kol', area: 'Hà Nội', quote: 'Lan tỏa trách nhiệm nuôi thú cưng mỗi ngày.' }
];
