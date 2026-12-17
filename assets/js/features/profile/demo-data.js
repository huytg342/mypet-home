/* Dữ liệu minh họa dùng chung cho các trang hồ sơ. */
const DEFAULT_PETS = [
  { id: 'milo', name: 'Milo', species: 'Chó', breed: 'Golden Retriever', age: '2 tuổi 3 tháng', weight: '28 kg', code: 'MP25000123', sex: 'Đực', birth: '15/09/2024', color: 'Vàng kem', chip: 'Chưa cập nhật', marks: 'Đốm trắng ở ngực, tai chảy xệ',
    bg: '#F4E3C8', hasId: true, cta: 'Đặt lịch khám', ctaHref: 'vet-booking.html?pet=milo' },
  { id: 'mochi', name: 'Mochi', species: 'Mèo', breed: 'Anh lông ngắn', age: '1 tuổi', weight: '4,2 kg', code: 'Chưa kích hoạt', sex: 'Cái', birth: '10/10/2025', color: 'Xám xanh', chip: 'Chưa cập nhật', marks: 'Đuôi tròn, mắt xanh lá',
    bg: '#E6EEF8', hasId: false, cta: 'Đăng ký PetID', ctaHref: 'add-pet.html' },
  { id: 'bong', name: 'Bông', species: 'Thỏ', breed: 'Hà Lan', age: '8 tháng', weight: '1,6 kg', code: 'Chưa kích hoạt', sex: 'Cái', birth: '10/04/2026', color: 'Trắng xám', chip: 'Chưa cập nhật', marks: 'Tai đen, vệt nâu ở mũi',
    bg: '#FBE7E1', hasId: false, cta: 'Đăng ký PetID', ctaHref: 'add-pet.html' }
];
const OWNER_DEMO_PETS = [
  { id: 'nala', name: 'Nala', species: 'Chó', breed: 'Corgi', age: '3 tuổi', weight: '11 kg', code: 'MP25000125', sex: 'Cái', birth: '05/05/2023', color: 'Vàng trắng', chip: 'Chưa cập nhật', marks: 'Chân ngắn, ngực trắng',
    bg: '#F7E8D5', hasId: true, cta: 'Đặt lịch khám', ctaHref: 'vet-booking.html?pet=nala' },
  { id: 'luna', name: 'Luna', species: 'Mèo', breed: 'Mèo ta', age: '2 tuổi', weight: '3,8 kg', code: 'Chưa kích hoạt', sex: 'Cái', birth: '12/04/2024', color: 'Tam thể', chip: 'Chưa cập nhật', marks: 'Vệt trắng trên mũi',
    bg: '#F5E9E5', hasId: false, cta: 'Đăng ký PetID', ctaHref: 'add-pet.html' },
  { id: 'leo', name: 'Leo', species: 'Chó', breed: 'Poodle', age: '4 tuổi', weight: '5 kg', code: 'Chưa kích hoạt', sex: 'Đực', birth: '18/02/2022', color: 'Nâu đỏ', chip: 'Chưa cập nhật', marks: 'Lông xoăn, tai dài',
    bg: '#EDE1D6', hasId: false, cta: 'Đăng ký PetID', ctaHref: 'add-pet.html' },
  { id: 'coco', name: 'Coco', species: 'Mèo', breed: 'Mướp', age: '1 tuổi', weight: '3,5 kg', code: 'MP25000126', sex: 'Đực', birth: '20/06/2025', color: 'Xám vằn', chip: 'Chưa cập nhật', marks: 'Đuôi dài có vằn',
    bg: '#E8EDF1', hasId: true, cta: 'Đặt lịch khám', ctaHref: 'vet-booking.html?pet=coco' },
  { id: 'tieu', name: 'Tiêu', species: 'Chó', breed: 'Phốc sóc', age: '2 tuổi', weight: '3 kg', code: 'Chưa kích hoạt', sex: 'Đực', birth: '14/08/2024', color: 'Trắng', chip: 'Chưa cập nhật', marks: 'Lông bông, tai nhỏ',
    bg: '#EDF2E9', hasId: false, cta: 'Đăng ký PetID', ctaHref: 'add-pet.html' },
  { id: 'dau', name: 'Đậu', species: 'Thỏ', breed: 'Tai cụp', age: '1 tuổi', weight: '1,8 kg', code: 'Chưa kích hoạt', sex: 'Cái', birth: '02/03/2025', color: 'Nâu trắng', chip: 'Chưa cập nhật', marks: 'Tai cụp, đốm trắng ở trán',
    bg: '#F1E8DE', hasId: false, cta: 'Đăng ký PetID', ctaHref: 'add-pet.html' },
  { id: 'su', name: 'Su', species: 'Mèo', breed: 'Anh lông dài', age: '3 tuổi', weight: '4,5 kg', code: 'Chưa kích hoạt', sex: 'Cái', birth: '09/09/2023', color: 'Kem', chip: 'Chưa cập nhật', marks: 'Lông dài, mắt vàng',
    bg: '#F4EEE0', hasId: false, cta: 'Đăng ký PetID', ctaHref: 'add-pet.html' }
];

const KIND = { TIÊM: ['#FFF1EC', '#B33A16'], GIUN: ['#FFF4E5', '#7A3E00'], MUA: ['#ECFAF4', '#05603C'], KHÁM: ['#E8EEF5', '#0E2E5C'] };
const DUE = { urgent: ['#FFF1EC', '#B33A16'], soon: ['#FFF4E5', '#7A3E00'], ok: ['#ECFAF4', '#05603C'], later: ['#F2F6F9', '#3D4F68'] };
const TODOS = [
  { id: 1, pet: 'milo', kind: 'TIÊM', title: 'Tiêm nhắc lại vắc xin dại', when: 'Hạn 21/12/2026', due: 'Còn 6 ngày', level: 'urgent', action: 'Đặt lịch', href: 'vet-booking.html?pet=milo' },
  { id: 2, pet: 'mochi', kind: 'GIUN', title: 'Tẩy giun định kỳ', when: 'Hạn 27/12/2026', due: 'Còn 12 ngày', level: 'soon', action: 'Ghi lại', href: 'pet-profile.html?pet=mochi' },
  { id: 3, pet: 'milo', kind: 'MUA', title: 'Hạt khô sắp hết (túi 8 kg)', when: 'Mua lần trước 25/11/2026', due: 'Khoảng 1 tuần', level: 'ok', action: 'Mua lại', href: 'petshop.html', done: true },
  { id: 4, pet: 'mochi', kind: 'KHÁM', title: 'Khám sức khỏe định kỳ', when: 'Gợi ý theo hồ sơ', due: 'Tháng sau', level: 'later', action: 'Đặt lịch', href: 'vet-booking.html?pet=mochi' },
  { id: 5, pet: 'milo', kind: 'GIUN', title: 'Tẩy giun định kỳ', when: 'Hạn 04/01/2027', due: 'Còn 20 ngày', level: 'soon', action: 'Ghi lại', href: 'pet-profile.html?pet=milo#p-vac' },
  { id: 6, pet: 'milo', kind: 'KHÁM', title: 'Khám sức khỏe định kỳ', when: 'Gợi ý theo hồ sơ', due: 'Tháng sau', level: 'later', action: 'Đặt lịch', href: 'vet-booking.html?pet=milo' }
];

const VACCINES = [
  { name: 'Vắc xin dại', date: '21/12/2025', next: '21/12/2026 · còn 6 ngày', place: 'PetHealth Cầu Giấy', status: 'soon', verified: true },
  { name: 'Vắc xin phòng nhiều bệnh (mũi nhắc lại)', date: '02/08/2026', next: '02/08/2027', place: 'PetHealth Cầu Giấy', status: 'ok', verified: true },
  { name: 'Tẩy giun', date: '15/11/2026', next: '15/01/2027', place: 'Tự làm tại nhà', status: 'ok' },
  { name: 'Phòng ve, rận', date: '15/11/2026', next: '—', place: 'Tự làm tại nhà', status: 'done' }
];
const VAC_STATUS = { soon: ['Sắp đến hạn', 'tag--orange'], ok: ['Còn hiệu lực', 'tag--mint'], done: ['Đã xong', 'tag--grey'] };
const DEFAULT_VACCINES = VACCINES.map((item) => ({ ...item }));
const VISITS = [
  { id: 'visit-general', date: '10/11/2026', title: 'Khám tổng quát', place: 'PetHealth Cầu Giấy · BS Nguyễn Minh Anh', note: 'Thể trạng tốt, cân nặng phù hợp', file: 'Xem phiếu khám' },
  { id: 'visit-rabies', date: '02/08/2026', title: 'Tiêm vắc xin dại', place: 'PetHealth Cầu Giấy', note: 'Hẹn tiêm nhắc lại sau 12 tháng', file: 'Xem sổ tiêm' },
  { id: 'visit-skin', date: '19/05/2026', title: 'Khám da', place: 'PetHealth Cầu Giấy · BS Trần Quốc Bảo', note: 'Da ổn định, tiếp tục dưỡng ẩm', file: 'Xem đơn thuốc' }
];
const WEIGHTS = [['T7', 24.5], ['T8', 25.6], ['T9', 26.4], ['T10', 27.1], ['T11', 27.6], ['T12', 28.0]];
const DOCS = [
  { id: 'vaccination-book', name: 'Sổ tiêm phòng', meta: 'Ảnh · cập nhật 10/11/2026', type: 'ẢNH', bg: '#F6EFD9' },
  { id: 'petid-certificate', name: 'Giấy chứng nhận PetID', meta: 'PDF · cấp 15/01/2026', type: 'PDF', bg: '#ECFAF4' },
  { id: 'origin-document', name: 'Giấy tờ nguồn gốc', meta: 'Giấy nhận nuôi · 02/02/2025', type: 'ẢNH', bg: '#E6EEF8' }
];
