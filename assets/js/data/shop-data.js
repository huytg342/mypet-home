/* =========================================================
   DỮ LIỆU MẪU – PETSHOP
   MyPet là bên bán duy nhất (không có gian hàng của shop khác).
   Giá, điểm đánh giá, số đã bán chưa có dữ liệu thật → hiện [placeholder].
   Khi có backend: thay bằng fetch('/api/products').
   ========================================================= */

// kind: 'cho' | 'meo' | 'all'   ·   fit: hợp với hồ sơ thú cưng đang chọn (Milo)
const PRODUCTS = [
  { id: 1, name: 'Hạt khô cho chó trưởng thành vị gà, túi 2 kg', bg: '#F4E9D8', sale: true, freeship: true, fit: true, kind: 'cho', sold: 72 },
  { id: 2, name: 'Pate cho mèo vị cá ngừ, hộp 85 g', bg: '#E6EEF8', sale: true, freeship: true, kind: 'meo', sold: 45 },
  { id: 3, name: 'Cát đậu nành cho mèo, khử mùi, túi 6 L', bg: '#EEF3E6', kind: 'meo', sold: 88 },
  { id: 4, name: 'Vòng cổ phản quang có khắc tên', bg: '#FBE7E1', sale: true, fit: true, kind: 'cho', sold: 30 },
  { id: 5, name: 'Thẻ đeo QR PetID chống nước', bg: '#DFF2E8', freeship: true, fit: true, kind: 'all', sold: 64 },
  { id: 6, name: 'Bánh thưởng sạch răng cho chó cỡ vừa', bg: '#F6EFD9', sale: true, fit: true, kind: 'cho', sold: 52 },
  { id: 7, name: 'Nệm tròn lông mềm cho chó mèo', bg: '#EDE6F5', freeship: true, kind: 'all', sold: 20 },
  { id: 8, name: 'Lược chải lông rụng cho chó lông dài', bg: '#E3F0F1', fit: true, kind: 'cho', sold: 40 },
  { id: 9, name: 'Balo vận chuyển có cửa sổ trong suốt', bg: '#F2E8E3', sale: true, kind: 'meo', sold: 35 },
  { id: 10, name: 'Đồ chơi cần câu lông vũ cho mèo', bg: '#FFF3D6', freeship: true, kind: 'meo', sold: 60 },
  { id: 11, name: 'Sữa tắm dịu nhẹ cho chó da nhạy cảm', bg: '#E5F0FB', kind: 'cho', sold: 25 },
  { id: 12, name: 'Bát ăn chậm chống nghẹn', bg: '#EAF5E4', sale: true, fit: true, kind: 'all', sold: 47 }
];

// Sản phẩm mẫu của trang danh sách (petshop-list.html?loai=cho). Bản demo mới có sản phẩm mẫu cho Chó.
// cat: id danh mục trong SHOP_CATEGORIES (bấm danh mục trên thanh Danh mục → lọc theo cat)
const DOG_FOOD = [
  { id: 21, name: 'Hạt khô cho chó trưởng thành vị gà, túi 2 kg', bg: '#F4E9D8', sale: true, freeship: true, fit: true, age: 'Chó trưởng thành', size: 'Giống lớn', cat: 'hat' },
  { id: 22, name: 'Hạt khô cho chó trưởng thành vị bò, túi 8 kg', bg: '#F6EFD9', fit: true, age: 'Chó trưởng thành', size: 'Giống lớn', cat: 'hat' },
  { id: 23, name: 'Hạt cho chó con giống lớn, túi 3 kg', bg: '#EEF3E6', freeship: true, age: 'Chó con', size: 'Giống lớn', cat: 'hat' },
  { id: 24, name: 'Pate cho chó vị gà rau củ, lon 400 g', bg: '#E6EEF8', sale: true, age: 'Chó trưởng thành', size: 'Giống vừa', cat: 'pate' },
  { id: 25, name: 'Hạt cho chó lớn tuổi, ít béo, túi 2 kg', bg: '#EDE6F5', age: 'Chó lớn tuổi', size: 'Giống vừa', cat: 'hat' },
  { id: 26, name: 'Hạt khô cho chó da nhạy cảm vị cá hồi', bg: '#E3F0F1', sale: true, fit: true, freeship: true, age: 'Chó trưởng thành', size: 'Giống lớn', cat: 'hat' },
  { id: 27, name: 'Súp thưởng cho chó vị gà, gói 4 thanh', bg: '#FFF3D6', age: 'Chó trưởng thành', size: 'Giống nhỏ', cat: 'banh-thuong' },
  { id: 28, name: 'Hạt cho chó giống nhỏ vị cừu, túi 1,5 kg', bg: '#FBE7E1', age: 'Chó trưởng thành', size: 'Giống nhỏ', cat: 'hat' },
  { id: 29, name: 'Thức ăn ướt cho chó trưởng thành, khay 100 g', bg: '#EAF5E4', fit: true, age: 'Chó trưởng thành', size: 'Giống lớn', cat: 'pate' },
  { id: 30, name: 'Hạt hữu cơ cho chó, túi 2 kg', bg: '#F2E8E3', sale: true, age: 'Chó con', size: 'Giống nhỏ', cat: 'hat' },
  { id: 31, name: 'Hạt cho chó con giống nhỏ, túi 1 kg', bg: '#F4E9D8', freeship: true, age: 'Chó con', size: 'Giống nhỏ', cat: 'hat' },
  { id: 32, name: 'Hạt kiểm soát cân nặng cho chó, túi 2 kg', bg: '#E5F0FB', age: 'Chó lớn tuổi', size: 'Giống lớn', cat: 'hat' }
];

const SHOP_BANNERS = [
  { bg: '#0E2E5C', eyebrow: 'MÙA LẠNH', title: 'Ấm áp cho bé suốt mùa đông', desc: 'Nệm, chăn và áo giữ ấm cho chó mèo.', cta: 'Mua ngay' },
  { bg: '#05603C', eyebrow: 'PETID', title: 'Thẻ đeo QR PetID – đeo là yên tâm', desc: 'Người nhặt được quét mã là liên hệ được với bạn.', cta: 'Xem thẻ PetID' },
  { bg: '#9A3412', eyebrow: 'NHẮC MUA LẠI', title: 'Không bao giờ hết thức ăn giữa chừng', desc: 'MyPet nhắc bạn đặt lại trước khi bao hạt sắp hết.', cta: 'Bật nhắc mua lại' }
];

// Danh mục: không còn ở trang chủ Petshop; hiện trong trang của từng loài (petshop-list.html?loai=…)
// dạng thanh lối tắt có mũi tên kéo ra. Bấm 1 danh mục → lọc sản phẩm (?danh-muc=…).
// pets: loài có danh mục này; không ghi pets = mọi loài.
// BẢN MẪU – danh mục thật cho từng loài do MyPet chốt (VD cá cảnh còn bể, lọc nước…).
const SHOP_CATEGORIES = [
  { id: 'hat', label: 'Thức ăn hạt', bg: '#F4E9D8' },
  { id: 'pate', label: 'Pate & thức ăn ướt', bg: '#E6EEF8', pets: ['cho', 'meo'] },
  { id: 'banh-thuong', label: 'Bánh thưởng', bg: '#F6EFD9', pets: ['cho', 'meo', 'thu-nho'] },
  { id: 'cat-ve-sinh', label: 'Cát vệ sinh', bg: '#EEF3E6', pets: ['meo', 'thu-nho'] },
  { id: 'vong-co', label: 'Vòng cổ & dây dắt', bg: '#FBE7E1', pets: ['cho', 'meo'] },
  { id: 'chuong-nem', label: 'Chuồng & nệm', bg: '#EDE6F5', pets: ['cho', 'meo', 'chim', 'bo-sat', 'thu-nho'] },
  { id: 'do-choi', label: 'Đồ chơi', bg: '#FFF3D6', pets: ['cho', 'meo', 'chim', 'thu-nho'] },
  { id: 'sua-tam', label: 'Sữa tắm & chải lông', bg: '#E5F0FB', pets: ['cho', 'meo', 'thu-nho'] },
  { id: 'vitamin', label: 'Vitamin & bổ sung', bg: '#EAF5E4' },
  { id: 'balo', label: 'Balo vận chuyển', bg: '#F2E8E3', pets: ['cho', 'meo', 'thu-nho'] }
];

// Mua theo thú cưng (trang chủ Petshop): hàng ô tròn ảnh to trượt ngang, giống "Khám phá theo loài" ở Kiến thức.
// Bấm 1 loài → petshop-list.html?loai=<id>.
// img: ảnh trong ô tròn. Đang null → nền màu (bg) + chữ "Ảnh …". Có ảnh thì chép vào assets/images/shop/
//      rồi ghi đường dẫn, VD img: 'assets/images/shop/cho.jpg' (ảnh vuông, nên từ 320 × 320 px trở lên).
const SHOP_PETS = [
  { id: 'cho', label: 'Chó', bg: '#F4E9D8', img: null },
  { id: 'meo', label: 'Mèo', bg: '#E6EEF8', img: null },
  { id: 'chim', label: 'Chim', bg: '#FFF3D6', img: null },
  { id: 'bo-sat', label: 'Bò sát', bg: '#EAF5E4', img: null },
  { id: 'thu-nho', label: 'Thú nhỏ', bg: '#FBE7E1', img: null },
  { id: 'ca', label: 'Cá cảnh', bg: '#E3F0F1', img: null }
];

const SHOP_BRANDS = ['Thức ăn chó', 'Thức ăn mèo', 'Cát vệ sinh', 'Phụ kiện', 'Đồ chơi', 'Chăm sóc lông', 'Vitamin', 'Chuồng, nệm'];

const LIST_FILTERS = [
  { title: 'Độ tuổi', key: 'age', open: true, items: ['Chó con', 'Chó trưởng thành', 'Chó lớn tuổi'] },
  { title: 'Kích cỡ giống', key: 'size', open: true, items: ['Giống nhỏ', 'Giống vừa', 'Giống lớn'] },
  { title: 'Nhu cầu đặc biệt', key: 'need', items: ['Da, lông nhạy cảm', 'Kiểm soát cân nặng', 'Tiêu hóa'] },
  { title: 'Thương hiệu', key: 'brand', items: ['[Thương hiệu A]', '[Thương hiệu B]', '[Thương hiệu C]'] },
  { title: 'Ưu đãi', key: 'deal', items: ['Freeship', 'Đang giảm giá', 'Từ 4★ trở lên'] }
];
