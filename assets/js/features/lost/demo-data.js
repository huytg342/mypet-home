/* =========================================================
   DỮ LIỆU MẪU – THẤT LẠC & TÌM THẤY
   Đây là dữ liệu minh họa có tên, địa điểm gần đúng và thời gian rõ ràng
   để thử luồng Lost & Found. Không dùng làm dữ liệu thực.
   Vị trí chỉ hiện gần đúng (phường/quận) để bảo vệ chủ nuôi.
   Khi có backend: fetch('/api/lost-posts?status=&species=&area=&radius=').
   ========================================================= */

// status: 'lost' (bé bị mất) | 'found' (được tìm thấy) | 'home' (đã đoàn tụ)
const LOST_POSTS = [
  { id: 1, status: 'lost', species: 'cho', name: 'Mochi', desc: 'Chó Poodle nâu, vòng cổ đỏ', breed: 'Poodle nâu', identity: 'Tai trái cụp, vết trắng ở chân trước trái', wear: 'Vòng cổ đỏ, thẻ PetID', area: 'Ngã Tư Dịch Vọng, Cầu Giấy', time: '2 giờ trước', petid: true, bg: '#F4E9D8', x: 30, y: 40 },
  { id: 2, status: 'found', species: 'meo', name: 'Mèo chưa rõ tên', desc: 'Mèo mướp xám, rất dạn người', breed: 'Mèo mướp', identity: 'Lông xám, đuôi dài, chấm đen quanh mõm', wear: 'Không rõ', area: 'Phố Chùa Bộc, Đống Đa', time: '1 giờ trước', petid: false, bg: '#E6EEF8', x: 55, y: 55 },
  { id: 3, status: 'lost', species: 'meo', name: 'Luna', desc: 'Mèo Anh lông ngắn xám xanh', breed: 'Anh lông ngắn', identity: 'Mắt xanh lá, đeo chuông bạc', wear: 'Vòng cổ bạc, có chuông', area: 'Khu vực Giảng Võ, Ba Đình', time: '1 ngày trước', petid: true, bg: '#EEF3E6', x: 42, y: 30 },
  { id: 4, status: 'home', species: 'cho', name: 'Gấu', desc: 'Chó Corgi, đã về nhà sau 3 ngày', breed: 'Corgi', identity: 'Màu cam trắng, đuôi ngắn', wear: 'Vòng cổ vàng', area: 'Ven hồ Tây, Tây Hồ', time: '3 ngày trước', petid: true, bg: '#DFF2E8', x: 38, y: 18 },
  { id: 5, status: 'lost', species: 'cho', name: 'Bông', desc: 'Chó Phốc sóc trắng, nhút nhát', breed: 'Phốc sóc', identity: 'Lông trắng dài, tai đứng, sợ tiếng xe máy', wear: 'Dây dắt xanh', area: 'Ngõ Văn Quán, Thanh Xuân', time: '5 giờ trước', petid: false, bg: '#FBE7E1', x: 48, y: 72 },
  { id: 6, status: 'found', species: 'cho', name: 'Chó chưa rõ tên', desc: 'Chó ta vàng, có vòng cổ xanh', breed: 'Chó ta', identity: 'Nâu vàng, chân trước hơi ngắn', wear: 'Vòng cổ xanh', area: 'Gần trạm xe Hoàng Mai', time: '4 giờ trước', petid: false, bg: '#F6EFD9', x: 66, y: 80 },
  { id: 7, status: 'lost', species: 'khac', name: 'Kiki', desc: 'Vẹt xanh lá, biết nói vài từ', breed: 'Vẹt két', identity: 'Đầu đỏ, cánh xanh lá, nhút nhát', wear: 'Không đeo', area: 'Công viên Thanh Nhàn, Hai Bà Trưng', time: '2 ngày trước', petid: false, bg: '#EAF5E4', x: 62, y: 60 },
  { id: 8, status: 'home', species: 'meo', name: 'May', desc: 'Mèo tam thể, đã về nhà nhờ quét PetID', breed: 'Mèo tam thể', identity: 'Ba màu đen trắng vàng, đuôi tròn', wear: 'Thẻ PetID', area: 'Phố Ngọc Lâm, Long Biên', time: '4 ngày trước', petid: true, bg: '#EDE6F5', x: 78, y: 35 }
];

const LOST_STATUS = {
  lost: { label: 'Bé bị mất', cls: 'st--lost' },
  found: { label: 'Được tìm thấy', cls: 'st--found' },
  home: { label: 'Đã đoàn tụ', cls: 'st--home' }
};

// Hồ sơ thú cưng của người dùng (để điền sẵn khi báo mất). Bản thật lấy từ tài khoản.
const MY_PETS = [
  { id: 'milo', name: 'Milo', info: 'Chó · Golden Retriever · 2 tuổi 3 tháng · PetID MP25000123', traits: ['Chó', 'Golden Retriever', 'Màu vàng kem', '28 kg', 'Đã gắn thẻ PetID'] }
];

// Mã PetID trong proposal. Hai nơi tra cứu (lost.html và found-report.html)
// dùng chung fixture này để kết quả không lệch nhau.
const PETID_LOOKUP = [
  { code: 'MP25000123', ownerPetId: 'milo', name: 'Milo', species: 'Chó', breed: 'Golden Retriever', color: 'Vàng kem', marks: 'Đốm trắng ở ngực', status: 'active', bg: '#F4E3C8' },
  { code: 'MP25000124', sampleImagePetId: 'mochi', name: 'Luna', species: 'Mèo', breed: 'Anh lông ngắn', color: 'Xám xanh', marks: 'Mắt xanh lá, đeo chuông bạc', status: 'active', bg: '#EEF3E6' },
  { code: 'MP25000125', ownerPetId: 'nala', name: 'Nala', species: 'Chó', breed: 'Corgi', color: 'Vàng trắng', marks: 'Chân ngắn, ngực trắng', status: 'active', bg: '#F7E8D5' },
  { code: 'MP25000126', ownerPetId: 'coco', name: 'Coco', species: 'Mèo', breed: 'Mướp', color: 'Xám vằn', marks: 'Đuôi dài có vằn', status: 'active', bg: '#E8EDF1' }
];

// Các lần có người báo đã thấy bé (trang chi tiết)
const SIGHTINGS = [
  { when: '08:30, hôm nay', where: 'Gần công viên Nghĩa Đô, Cầu Giấy', note: 'Thấy bé chạy về hướng công viên.' },
  { when: '18:45, hôm qua', where: 'Đường Dương Quảng Hàm, Cầu Giấy', note: 'Bé đứng gần cửa hàng tiện lợi, không cho lại gần.' }
];
