/* =========================================================
   DỮ LIỆU MẪU – KIẾN THỨC (knowledge.html, knowledge-list.html, article.html)
   Nạp sau data.js: dùng POSTS (4 bài thật lấy từ mypet.com.vn).
   Nội dung y tế (câu trả lời hỏi đáp, thân bài) PHẢI do bác sĩ thú y MyPet cung cấp
   → để null, giao diện hiện [placeholder]. Khi có backend: thay bằng fetch('/api/articles').
   ========================================================= */

// Loài: chip "Loài" ở trang danh sách (?loai=cho).
// Hàng ô tròn Loài ở trang chính = Chó, Mèo + 4 nhóm của Vật nuôi khác (KT_GROUPS).
// img: ảnh trong ô tròn. Đang null → ô tròn hiện nền màu (bg) + chữ "Ảnh …".
//      Có ảnh thì chép vào assets/images/knowledge/ rồi ghi đường dẫn, VD img: 'assets/images/knowledge/cho.jpg'
//      (ảnh vuông, nên từ 320 × 320 px trở lên: ô tròn 160px, màn hình sắc nét cần ảnh gấp đôi; ảnh tự cắt tròn, lấy phần giữa).
const KT_SPECIES = [
  { id: 'cho', label: 'Chó', bg: '#F4E3C8', img: null },
  { id: 'meo', label: 'Mèo', bg: '#E6EEF8', img: null },
  { id: 'khac', label: 'Vật nuôi khác', bg: '#EAF5E4', img: null }
];

// Nhóm con của "Vật nuôi khác" → ?loai=khac&nhom=chim
const KT_GROUPS = [
  { id: 'chim', label: 'Chim', bg: '#FFF3D6', img: null },
  { id: 'bo-sat', label: 'Bò sát', bg: '#EAF5E4', img: null },
  { id: 'thu-nho', label: 'Thú nhỏ', bg: '#FBE7E1', img: null },
  { id: 'ca', label: 'Cá cảnh', bg: '#E3F0F1', img: null }
];

// Chủ đề: 8 ô ở trang chính, chip "Chủ đề" ở trang danh sách (?chu-de=dinh-duong)
const KT_TOPICS = [
  { id: 'moi-nuoi', label: 'Mới nuôi', icon: 'i-paw' },
  { id: 'dinh-duong', label: 'Dinh dưỡng', icon: 'i-bag' },
  { id: 'hanh-vi', label: 'Huấn luyện & hành vi', icon: 'i-chat' },
  { id: 'suc-khoe', label: 'Sức khỏe & tiêm phòng', icon: 'i-steth' },
  { id: 'so-cuu', label: 'Sơ cứu tại nhà', icon: 'i-alert' },
  { id: 'giong', label: 'Các giống phổ biến', icon: 'i-search' },
  { id: 'nghia-vu', label: 'Nghĩa vụ chủ nuôi', icon: 'i-shield' },
  { id: 'du-lich', label: 'Du lịch cùng thú cưng', icon: 'i-truck' }
];

// Độ tuổi: các giá trị dùng trong ages của bài viết và age của bé (mục "Dành cho bé nhà bạn").
// Trang danh sách không còn chip lọc theo tuổi (user bỏ ngày 16/12/2026).
const KT_AGES = [
  { id: 'con-non', label: 'Con non' },
  { id: 'truong-thanh', label: 'Trưởng thành' },
  { id: 'lon-tuoi', label: 'Lớn tuổi' }
];

// Bài viết: 4 bài thật (POSTS) đứng đầu, sau đó là BÀI MẪU (sample: true) để xem trước bộ lọc.
// Bài mẫu có nhãn "Bài mẫu" trên giao diện, chưa có mô tả / thân bài. XÓA khi có bài thật.
// Thứ tự = mới nhất trước (khối "Bài viết mới" lấy 5 bài đầu).
const ARTICLES = POSTS.concat([
  { id: 5, sample: true, title: 'Dinh dưỡng cho chó trưởng thành', species: ['cho'], topic: 'dinh-duong', ages: ['truong-thanh'], products: [1] },
  { id: 6, sample: true, title: 'Dạy chó con đi vệ sinh đúng chỗ', species: ['cho'], topic: 'hanh-vi', ages: ['con-non'] },
  { id: 7, sample: true, title: 'Các giống chó phổ biến ở Việt Nam', species: ['cho'], topic: 'giong', ages: [] },
  { id: 8, sample: true, title: 'Dinh dưỡng cho mèo theo từng độ tuổi', species: ['meo'], topic: 'dinh-duong', ages: [], products: [2] },
  { id: 9, sample: true, title: 'Hiểu ngôn ngữ cơ thể của mèo', species: ['meo'], topic: 'hanh-vi', ages: [], products: [10] },
  { id: 10, sample: true, title: 'Các giống mèo phổ biến', species: ['meo'], topic: 'giong', ages: [] },
  { id: 11, sample: true, title: 'Lịch tiêm phòng cho chó mèo theo tuổi', species: ['cho', 'meo'], topic: 'suc-khoe', ages: ['con-non'] },
  { id: 12, sample: true, title: 'Chăm sóc chó mèo lớn tuổi', species: ['cho', 'meo'], topic: 'suc-khoe', ages: ['lon-tuoi'] },
  { id: 13, sample: true, title: 'Sơ cứu khi thú cưng bị hóc dị vật', species: ['cho', 'meo'], topic: 'so-cuu', ages: [] },
  { id: 14, sample: true, title: 'Nghĩa vụ của chủ nuôi chó mèo theo quy định', species: ['cho', 'meo'], topic: 'nghia-vu', ages: [] },
  { id: 15, sample: true, title: 'Đưa thú cưng đi du lịch: chuẩn bị gì?', species: ['cho', 'meo'], topic: 'du-lich', ages: [], products: [9] },
  { id: 16, sample: true, title: 'Nuôi chim cảnh cho người mới', species: ['khac'], group: 'chim', topic: 'moi-nuoi', ages: [] },
  { id: 17, sample: true, title: 'Chăm sóc thỏ và các thú nhỏ', species: ['khac'], group: 'thu-nho', topic: 'moi-nuoi', ages: [] },
  { id: 18, sample: true, title: 'Bể cá cảnh đầu tiên', species: ['khac'], group: 'ca', topic: 'moi-nuoi', ages: [] },
  { id: 19, sample: true, title: 'Nuôi bò sát: những điều cần biết trước', species: ['khac'], group: 'bo-sat', topic: 'moi-nuoi', ages: [] }
]);

// Thú cưng trong tài khoản (khối "Dành cho bé nhà bạn"). Bản demo dùng hồ sơ mẫu giống my-pets.html.
// Bản thật: lấy từ tài khoản đang đăng nhập; chưa đăng nhập thì ẩn cả mục (demo: đăng nhập ở login.html hoặc thêm ?dangnhap=1 vào link).
const KT_MY_PETS = [
  { id: 'milo', name: 'Milo', info: 'Chó · Golden Retriever · 2 tuổi', species: 'cho', age: 'truong-thanh', bg: '#F4E3C8' },
  { id: 'mochi', name: 'Mochi', info: 'Mèo · Anh lông ngắn · 1 tuổi', species: 'meo', age: 'truong-thanh', bg: '#E6EEF8' },
  { id: 'bong', name: 'Bông', info: 'Thỏ · Hà Lan · 8 tháng', species: 'khac', group: 'thu-nho', age: 'truong-thanh', bg: '#FBE7E1' }
];

// Câu hỏi thường gặp: câu trả lời CHƯA CÓ — bác sĩ thú y MyPet cung cấp.
const KT_FAQ = [
  { q: 'Bao lâu nên tẩy giun cho chó mèo một lần?', a: null },
  { q: 'Mèo bao nhiêu tuổi thì triệt sản được?', a: null },
  { q: 'Chó con mấy tháng tuổi thì tắm được?', a: null },
  { q: 'Thú cưng bỏ ăn bao lâu thì cần đưa đi khám?', a: null },
  { q: 'Có nên đăng ký PetID cho thú cưng không?', a: null }
];
