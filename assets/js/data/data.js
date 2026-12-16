/* =========================================================
   DỮ LIỆU MẪU CHO TRANG CHỦ
   Khi có backend, thay các mảng này bằng dữ liệu lấy từ API
   (ví dụ: fetch('/api/clinics')).
   Giá trị null = chưa có dữ liệu thật → giao diện hiện [placeholder].
   ========================================================= */

/* ---------- Menu tầng 2 ---------- */
const NAV_ITEMS = [
  { id: 'petid', label: 'PetID', main: true, icon: 'i-qr' },
  { id: 'thuy', label: 'Thú y', main: true, icon: 'i-steth' },
  { id: 'knowledge', label: 'Kiến thức', sepBefore: true, href: 'knowledge.html' },
  { id: 'congdong', label: 'Cộng đồng' }
  // Petshop không mở mega menu: là link sang petshop.html (xem layout.js)
];

/* Nội dung mega menu của từng mục.
   type 'cols'  = các cột link + 1 thẻ nổi bật bên phải
   type 'cards' = 4 thẻ dịch vụ + 1 hàng link nhanh
   Mỗi link là chữ (dùng action demo) hoặc { label, href } khi đã có trang. */
const MEGA_MENUS = {
  petid: {
    type: 'cards',
    cards: [
      { title: 'Đăng ký PetID', desc: 'Tạo mã định danh và thẻ QR cho bé.', cta: 'Đăng ký', href: 'add-pet.html' },
      { title: 'Tra cứu PetID', desc: 'Nhặt được thú cưng? Quét QR hoặc nhập mã.', cta: 'Tra cứu', href: 'petid-lookup.html' },
      { title: 'Chuyển chủ / Tặng', desc: 'Chuyển hồ sơ cho chủ mới, giữ nguyên lịch sử sức khỏe.', cta: 'Bắt đầu', href: 'pet-transfer.html' },
      { title: 'Hướng dẫn khai báo', desc: 'Các bước khai báo thú cưng với phường, xã.', cta: 'Xem hướng dẫn', href: 'knowledge-detail.html?id=khai-bao-thu-cung' },
    ],
    linksLabel: 'Hỏi nhanh:',
    links: [
      { label: 'PetID là gì?', href: 'knowledge-detail.html?id=petid-la-gi' },
      { label: 'Thẻ QR đeo ở đâu?', href: 'knowledge-detail.html?id=the-qr-deo-o-dau' },
      { label: 'Mất thẻ thì sao?', href: 'knowledge-detail.html?id=mat-the-thi-sao' }
    ]
  },
  thuy: {
    type: 'cards',
    cards: [
      { title: 'Tìm cơ sở thú y', desc: 'Lọc theo dịch vụ, loài chữa được và đánh giá.', cta: 'Mở bản đồ', href: 'vets.html?view=map' },
      { title: 'Đặt lịch khám', desc: 'Chọn cơ sở, giờ khám và hồ sơ của bé.', cta: 'Đặt lịch', href: 'vet-booking.html' },
      { title: 'Cấp cứu 24/7', desc: 'Kiểm tra tình trạng rồi tìm cơ sở đang mở gần bạn.', cta: 'Kiểm tra', href: 'emergency.html' },
      { title: 'Tiêm phòng', desc: 'Lịch tiêm theo tuổi, nhắc trước khi đến hạn.', cta: 'Xem lịch tiêm', href: 'knowledge-detail.html?id=lich-tiem-phong' },
    ],
    linksLabel: 'Theo dịch vụ:',
    links: [
      { label: 'Phòng khám', href: 'vets.html?type=phong-kham' },
      { label: 'Bệnh viện', href: 'vets.html?type=benh-vien' },
      { label: 'Tiêm phòng', href: 'vets.html?service=tiem-phong' },
      { label: 'Xét nghiệm', href: 'vets.html?service=xet-nghiem' },
      { label: 'Pet hotel', href: 'vets.html?stay=1' },
      { label: 'Spa / Grooming', href: 'vets.html?service=spa' },
      { label: 'Dinh dưỡng', href: 'knowledge-detail.html?id=dinh-duong-thu-cung' },
      { label: 'Huấn luyện', href: 'knowledge-detail.html?id=huuan-luyen-thu-cung' }
    ]
  },
  congdong: {
    type: 'cards',
    cards: [
      { title: 'Nhận nuôi', desc: 'Thú cưng đang cần chủ mới quanh bạn.', cta: 'Tìm bé', href: 'adoption.html' },
      { title: 'Thất lạc & tìm thấy', desc: 'Báo mất hoặc báo tìm thấy, kèm vị trí.', cta: 'Xem tin', href: 'lost.html' },
      { title: 'Chiến dịch cộng đồng', desc: 'Cùng chung tay vì quyền lợi động vật.', cta: 'Tham gia', href: 'campaign.html' },
      { title: 'Đại sứ MyPet', desc: 'Những người lan tỏa việc nuôi có trách nhiệm.', cta: 'Gặp đại sứ', href: 'ambassadors.html' }
    ],
    linksLabel: 'Khác:',
    links: [
      'Mua / bán vật nuôi',
      { label: 'Hỏi đáp', href: 'faq.html' },
      'Nhóm theo khu vực'
    ]
  }
};

/* ---------- Cơ sở thú y (trang chủ + 3 trang Dịch vụ thú y) ----------
   Cơ sở 1–4: tên, địa chỉ, số điện thoại lấy từ trang chủ mypet.com.vn.
     Trường nào không ghi (null) là dữ liệu CHƯA CÓ — cần MyPet bổ sung và xác minh.
     Giao diện hiện [placeholder] và không coi là "có" khi lọc.
   Cơ sở 5–6 (sample: true): DỮ LIỆU MẪU để xem trước giờ mở cửa, nhãn Cấp cứu 24/7,
     bảng dịch vụ… Trên giao diện có nhãn "Dữ liệu mẫu". XÓA khi có dữ liệu thật.

   id            số trên link: vet-detail.html?id=1
   type          'benh-vien' | 'phong-kham' (tên hiển thị ở FILTER_OPTIONS.types)
   district      khu vực, dùng cho bộ lọc "Khu vực"
   services      tên dịch vụ, viết giống FILTER_OPTIONS.services[].label
   species       loài tiếp nhận, viết giống FILTER_OPTIONS.species[].label
   hours         giờ mở cửa 7 ngày [Thứ Hai … Chủ Nhật]: '08:00-20:00' hoặc 'Nghỉ'
   emergency247  nhận cấp cứu 24/7 (đã xác minh)
   inpatient     có chỗ lưu trú cho thú cưng (nội trú / khách sạn thú cưng)
   rating        điểm đánh giá thật – chỉ hiện khi khác null
   serviceGroups bảng dịch vụ theo nhóm ở trang chi tiết
   x, y          vị trí trên BẢN ĐỒ MINH HỌA (%), không phải tọa độ thật */
const CLINIC_EMPTY = {
  type: null, phone: null, services: [], species: null, rating: null, reviewCount: null, distanceKm: null,
  hours: null, emergency247: null, inpatient: null, verified: null, intro: null, doctors: null, equipment: null,
  serviceGroups: null, emergencyNote: null, website: null, social: null, sample: false, x: null, y: null
};

const CLINICS = [
  // services: mypet.com.vn ghi "Khám chữa bệnh" → xếp vào nhóm "Khám tổng quát" của bộ lọc
  { id: 1, name: 'Bệnh viện thú y PetHealth Cầu Giấy', type: 'benh-vien', province: 'Hà Nội', district: 'Cầu Giấy',
    address: '455 Nguyễn Khang, Yên Hoà, Cầu Giấy, Hà Nội', phone: '0975639882', services: ['Khám tổng quát'], x: 40, y: 40 },
  { id: 2, name: 'Bệnh viện thú y PetHealth Long Biên', type: 'benh-vien', province: 'Hà Nội', district: 'Long Biên',
    address: '443 Nguyễn Văn Cừ, Ngọc Lâm, Long Biên, Hà Nội', phone: '0933428882', services: ['Khám tổng quát'], x: 74, y: 34 },
  { id: 3, name: 'Bệnh viện thú y PetHealth Bắc Từ Liêm', type: 'benh-vien', province: 'Hà Nội', district: 'Bắc Từ Liêm',
    address: '286 Trần Cung, Cổ Nhuế, Bắc Từ Liêm, Hà Nội', phone: '0986947882', services: ['Khám tổng quát'], x: 30, y: 20 },
  { id: 4, name: 'Bệnh viện thú y PetHealth Mỹ Đình', type: 'benh-vien', province: 'Hà Nội', district: 'Từ Liêm',
    address: '87 ngõ 59 Dương Khuê, Từ Liêm, Hà Nội', phone: '0936005882', services: ['Khám tổng quát'], x: 24, y: 52 },

  // ----- DỮ LIỆU MẪU (xóa khi có dữ liệu thật) -----
  { id: 5, sample: true, name: 'Phòng khám thú y An Khang', type: 'phong-kham', province: 'Hà Nội', district: 'Đống Đa',
    address: '42 Xuân Thủy, Dịch Vọng, Cầu Giấy, Hà Nội',
    services: ['Khám tổng quát', 'Tiêm phòng', 'Xét nghiệm & Siêu âm'], species: ['Chó', 'Mèo'],
    hours: ['08:00-20:00', '08:00-20:00', '08:00-20:00', '08:00-20:00', '08:00-20:00', '08:00-20:00', '08:00-12:00'],
    emergency247: true, inpatient: false, verified: true,
    intro: '[Giới thiệu ngắn do cơ sở cung cấp: năm thành lập, thế mạnh, cam kết với khách hàng.]',
    doctors: ['BS. Trần Minh Anh · Nội khoa', 'BS. Lê Quốc Bảo · Ngoại khoa'],
    equipment: ['Máy siêu âm', 'Máy xét nghiệm máu', 'Phòng cách ly'],
    serviceGroups: [
      { group: 'Khám & điều trị', items: ['Khám tổng quát', 'Khám da liễu', 'Cấp cứu 24/7'] },
      { group: 'Phòng bệnh', items: ['Tiêm phòng', 'Tẩy giun, phòng ve rận'] },
      { group: 'Chẩn đoán', items: ['Xét nghiệm máu', 'Siêu âm'] }
    ],
    emergencyNote: 'Ngoài giờ mở cửa vẫn nhận ca cấp cứu. Gọi trước để bác sĩ trực chuẩn bị.',
    x: 52, y: 56 },
  { id: 6, sample: true, name: 'Phòng khám thú y Pet Care', type: 'phong-kham', province: 'Hà Nội', district: 'Hai Bà Trưng',
    address: '18 Nguyễn Chí Thanh, Láng Hạ, Đống Đa, Hà Nội',
    services: ['Khám tổng quát', 'Tiêm phòng', 'Phẫu thuật', 'Spa & Làm đẹp'], species: ['Chó', 'Mèo', 'Thú nhỏ khác'],
    hours: ['07:30-21:00', '07:30-21:00', '07:30-21:00', '07:30-21:00', '07:30-21:00', '07:30-21:00', '07:30-21:00'],
    emergency247: false, inpatient: true, verified: true,
    intro: '[Giới thiệu ngắn do cơ sở cung cấp.]',
    doctors: ['BS. Phạm Thảo My · Phẫu thuật', 'BS. Nguyễn Đức Long · Nội khoa'],
    equipment: ['Phòng mổ vô trùng', 'Khu lưu trú có camera'],
    serviceGroups: [
      { group: 'Khám & điều trị', items: ['Khám tổng quát', 'Phẫu thuật triệt sản'] },
      { group: 'Phòng bệnh', items: ['Tiêm phòng'] },
      { group: 'Chăm sóc & lưu trú', items: ['Tắm, cắt tỉa lông', 'Lưu trú theo ngày'] }
    ],
    emergencyNote: 'Không nhận cấp cứu ngoài giờ. Ngoài giờ, hãy tìm cơ sở có nhãn Cấp cứu 24/7.',
    x: 62, y: 70 }
].map((c) => ({ ...CLINIC_EMPTY, ...c }));

/* Lựa chọn của bộ lọc (trang chủ + trang Dịch vụ thú y).
   id: dùng trên link, VD vets.html?service=tiem-phong · label: chữ hiện trên giao diện */
const FILTER_OPTIONS = {
  types: [{ id: 'phong-kham', label: 'Phòng khám thú y' }, { id: 'benh-vien', label: 'Bệnh viện thú y' }],
  services: [
    { id: 'kham-tong-quat', label: 'Khám tổng quát' },
    { id: 'tiem-phong', label: 'Tiêm phòng' },
    { id: 'phau-thuat', label: 'Phẫu thuật' },
    { id: 'xet-nghiem', label: 'Xét nghiệm & Siêu âm' },
    { id: 'spa', label: 'Spa & Làm đẹp' }
  ],
  species: [{ id: 'cho', label: 'Chó' }, { id: 'meo', label: 'Mèo' }, { id: 'thu-nho', label: 'Thú nhỏ khác' }],
  distances: [1, 3, 5, 10],
  provinces: ['Hà Nội', 'TP. Hồ Chí Minh', 'Đà Nẵng']
};

/* ---------- Thú cưng thất lạc (dữ liệu minh họa cho trang chủ) ---------- */
const LOST_PETS = [
  { id: 1, name: 'Mochi', kind: 'Chó · Poodle nâu', place: 'Cầu Giấy', time: '2 giờ trước' },
  { id: 2, name: 'Luna', kind: 'Mèo · Anh lông ngắn', place: 'Ba Đình', time: '1 ngày trước' },
  { id: 3, name: 'Bông', kind: 'Chó · Phốc sóc', place: 'Thanh Xuân', time: '5 giờ trước' }
];

/* ---------- Bài viết mẫu; tác giả và ngày đăng phục vụ bộ lọc prototype ---------- */
const POSTS = [
  {
    id: 'chai-long', tag: 'Chó & mèo', tags: ['Chó & mèo', 'Sức khỏe'],
    title: 'Chải lông cho chó mèo: xây dựng thói quen dễ chịu',
    desc: 'Bắt đầu nhẹ nhàng, chọn dụng cụ phù hợp và chia buổi chải ngắn.',
    author: 'Nguyễn Văn An', createdAt: '2026-12-05', minutes: 5
  },
  {
    id: 'cho-con-moi', tag: 'Chó', tags: ['Chó', 'Dinh dưỡng'],
    title: 'Đón chó con về nhà: chuẩn bị gì trong tuần đầu?',
    desc: 'Góc nghỉ riêng, đồ dùng cơ bản và lịch sinh hoạt cho tuần đầu.',
    author: 'Trần Thị Bình', createdAt: '2026-11-25', minutes: 6
  },
  {
    id: 'goc-ngu', tag: 'Chó & mèo', tags: ['Chó & mèo', 'Sức khỏe'],
    title: 'Góc ngủ an toàn và thoải mái cho thú cưng',
    desc: 'Vị trí yên tĩnh, bề mặt dễ vệ sinh và kích thước vừa với cơ thể.',
    author: 'Nguyễn Văn An', createdAt: '2026-11-20', minutes: 4
  },
  {
    id: 'meo-moi-ve-nha', tag: 'Mèo', tags: ['Mèo', 'Sức khỏe'],
    title: 'Mèo mới về nhà: giúp bé làm quen nhẹ nhàng',
    desc: 'Một căn phòng yên tĩnh và quyền tự khám phá là điểm khởi đầu tốt.',
    author: 'Lê Minh Tâm', createdAt: '2026-11-15', minutes: 7
  },
  {
    id: 'khai-bao-thu-cung', tag: 'PetID', tags: ['PetID', 'Pháp lý'],
    title: 'Hướng dẫn khai báo thú cưng',
    desc: 'Cách chuẩn bị thông tin và tìm hiểu việc khai báo vật nuôi tại địa phương.',
    content: '1. Liên hệ UBND xã, phường hoặc bộ phận thú y tại địa phương để hỏi loại vật nuôi cần khai báo, thời hạn, nơi tiếp nhận và mẫu biểu hiện hành. Quy định và cách thực hiện có thể khác nhau theo địa phương.\n\n2. Chuẩn bị thông tin chủ nuôi và vật nuôi theo hướng dẫn của cơ quan tiếp nhận. Bạn có thể ghi sẵn tên, địa chỉ liên hệ, loài, số lượng, đặc điểm nhận dạng và thông tin tiêm phòng; chỉ cung cấp giấy tờ khi được yêu cầu.\n\n3. Nộp thông tin theo hướng dẫn của địa phương, kiểm tra lại nội dung đã khai và giữ giấy xác nhận nếu được cấp. Khi thông tin thay đổi, hãy hỏi cơ quan tiếp nhận cách cập nhật.\n\nLưu ý: PetID và thẻ QR trên MyPet là tính năng minh họa riêng, không thay thế thủ tục khai báo với cơ quan có thẩm quyền. Trang web này chưa gửi hồ sơ khai báo đến chính quyền.',
    author: 'Nguyễn Văn An', createdAt: '2026-10-28', minutes: 8
  },
  {
    id: 'lich-tiem-phong', tag: 'Thú y', tags: ['Thú y', 'Tiêm phòng'],
    title: 'Lịch tiêm phòng cho chó mèo',
    desc: 'Mũi tiêm căn bản và nhắc nhở trước khi đến hạn tiêm lại.',
    author: 'Trần Thị Bình', createdAt: '2026-11-30', minutes: 6
  },
  {
    id: 'petid-la-gi', tag: 'PetID', tags: ['PetID'],
    title: 'PetID là gì?',
    desc: 'Mã định danh duy nhất cho thú cưng, giúp người nhặt được liên hệ chủ nuôi qua MyPet.',
    author: 'Lê Minh Tâm', createdAt: '2026-10-15', minutes: 5
  },
  {
    id: 'the-qr-deo-o-dau', tag: 'PetID', tags: ['PetID'],
    title: 'Thẻ QR đeo ở đâu?',
    desc: 'Cách đeo và quét thẻ QR PetID trên cổ thanh cho chó mèo.',
    author: 'Nguyễn Văn An', createdAt: '2026-10-10', minutes: 4
  },
  {
    id: 'mat-the-thi-sao', tag: 'PetID', tags: ['PetID'],
    title: 'Mất thẻ QR thì sao?',
    desc: 'Tra cứu mã PetID trên trang web và yêu cầu cấp thẻ thay thế.',
    author: 'Trần Thị Bình', createdAt: '2026-10-05', minutes: 5
  },
  {
    id: 'dinh-duong-thu-cung', tag: 'Thú y', tags: ['Thú y', 'Dinh dưỡng'],
    title: 'Dinh dưỡng cho chó mèo',
    desc: 'Chọn thức ăn phù hợp theo tuổi, giống và kích thước thú cưng.',
    author: 'Lê Minh Tâm', createdAt: '2026-09-25', minutes: 6
  },
  {
    id: 'huuan-luyen-thu-cung', tag: 'Thú y', tags: ['Thú y', 'Chó', 'Huấn luyện'],
    title: 'Huấn luyện cơ bản cho chó',
    desc: 'Các lệnh đơn giản và thói quen vệ sinh đi tiêu cho chó con.',
    author: 'Nguyễn Văn An', createdAt: '2026-12-12', minutes: 7
  },
  {
    id: 'vaccin-nhac-lich', tag: 'Tiêm phòng', tags: ['Chó', 'Tiêm phòng', 'Sức khỏe'],
    title: 'Lịch nhắc vaccine cho chó sau mũi đầu tiên',
    desc: 'Những thông tin cần ghi lại và trao đổi với bác sĩ thú y về lịch tiêm của chó.',
    content: 'Sau mỗi lần tiêm, hãy giữ sổ hoặc giấy xác nhận để bác sĩ biết chó đã được tiêm loại vaccine nào và khi nào cần hẹn lại.\n\nHướng dẫn của AAHA phân biệt vaccine thiết yếu với những vaccine cần cân nhắc theo nguy cơ và môi trường sống. Lịch cụ thể phụ thuộc vào tuổi, tiền sử tiêm và đánh giá của bác sĩ thú y.\n\nNếu đã lỡ lịch hoặc không rõ lịch sử tiêm, hãy mang các giấy tờ hiện có đến cơ sở thú y để được tư vấn. Khuyến nghị và quy định tại Việt Nam có thể khác nguồn tham khảo nước ngoài; không tự thay thế lịch do bác sĩ chỉ định.',
    references: [{ label: 'AAHA — Hướng dẫn tiêm vaccine cho chó (cập nhật 2024)', url: 'https://www.aaha.org/resources/2022-aaha-canine-vaccination-guidelines/' }],
    author: 'MyPet tổng hợp', createdAt: '2026-12-15', minutes: 3
  },
  {
    id: 'meo-uong-nuoc', tag: 'Mèo', tags: ['Mèo', 'Dinh dưỡng'],
    title: 'Mẹo giúp mèo uống đủ nước mỗi ngày',
    desc: 'Thử thay đổi vị trí bát nước và cách phục vụ để mèo chủ động uống hơn.',
    content: 'Mèo nhận nước từ cả thức ăn lẫn nước uống. Lượng uống từ bát vì vậy có thể khác nhau tùy khẩu phần; hãy hỏi bác sĩ thú y nếu bạn lo bé uống quá ít hoặc lượng uống thay đổi bất thường.\n\nLuôn chuẩn bị nước sạch ở nơi mèo dễ tiếp cận. Nếu có nhiều thú cưng, hãy quan sát xem một bé có bị ngăn tiếp cận bát nước hay không. Một số mèo thích vòi nước tuần hoàn, nhưng sở thích của từng bé có thể khác nhau.\n\nNếu nghi ngờ mèo mất nước hoặc mèo có biểu hiện yếu, bỏ ăn hay bất thường, hãy liên hệ bác sĩ thú y sớm.',
    references: [{ label: 'Cornell Feline Health Center — Hydration', url: 'https://www.vet.cornell.edu/departments-centers-and-institutes/cornell-feline-health-center/health-information/feline-health-topics/hydration' }],
    author: 'MyPet tổng hợp', createdAt: '2026-12-10', minutes: 3
  },
  {
    id: 'tieu-chay-thu-cung', tag: 'Sức khỏe', tags: ['Chó & mèo', 'Sức khỏe', 'Thú y'],
    title: 'Khi thú cưng bị tiêu chảy: dấu hiệu cần đi khám',
    desc: 'Nhận biết dấu hiệu mất nước và thời điểm nên liên hệ bác sĩ thú y.',
    content: 'Tiêu chảy kéo dài, có máu hoặc đi kèm nôn mửa là dấu hiệu cần được kiểm tra.',
    author: 'Nguyễn Văn An', createdAt: '2026-12-02', minutes: 6
  },
  {
    id: 've-sinh-rang-meo', tag: 'Mèo', tags: ['Mèo', 'Chăm sóc'],
    title: 'Vệ sinh răng miệng cho mèo tại nhà',
    desc: 'Làm quen với bàn chải và kem đánh răng dành riêng cho thú cưng.',
    content: 'Hôi miệng hoặc nướu đỏ có thể là dấu hiệu mèo cần được khám răng.',
    author: 'Phạm Quốc Huy', createdAt: '2026-11-18', minutes: 5
  },
  {
    id: 'hamster-an-gi', tag: 'Dinh dưỡng', tags: ['Thú nhỏ', 'Dinh dưỡng'],
    title: 'Hamster ăn gì để đủ chất?',
    desc: 'Khẩu phần cân bằng giúp hamster nhận đủ hạt, rau củ và nước sạch.',
    content: 'Không nên cho hamster ăn quá nhiều hạt hướng dương vì hàm lượng chất béo cao.',
    author: 'Lê Minh Tâm', createdAt: '2026-10-03', minutes: 5
  },
  {
    id: 'can-nang-meo', tag: 'Mèo', tags: ['Mèo', 'Dinh dưỡng', 'Sức khỏe'],
    title: 'Kiểm soát cân nặng cho mèo sống trong nhà',
    desc: 'Điều chỉnh khẩu phần và tăng thời gian vận động để duy trì thể trạng phù hợp.',
    content: 'Cân nặng chỉ là một phần của việc đánh giá thể trạng. Bác sĩ thú y có thể kiểm tra cơ thể mèo và giúp xác định mục tiêu phù hợp với từng bé.\n\nNếu mèo cần giảm cân, hãy trao đổi về khẩu phần, cách theo dõi và vận động phù hợp. Không tự cho mèo nhịn ăn hoặc cắt khẩu phần đột ngột vì có thể gây vấn đề sức khỏe nghiêm trọng.\n\nTheo dõi cân nặng theo hướng dẫn và báo bác sĩ khi mèo bỏ ăn hoặc có biểu hiện bất thường.',
    references: [{ label: 'Cornell Feline Health Center — Obesity', url: 'https://www.vet.cornell.edu/departments-centers-and-institutes/cornell-feline-health-center/health-information/feline-health-topics/obesity' }],
    author: 'MyPet tổng hợp', createdAt: '2025-12-11', minutes: 3
  },
  {
    id: 'cho-so-hai-tieng-on', tag: 'Huấn luyện', tags: ['Chó', 'Huấn luyện'],
    title: 'Giúp chó bình tĩnh khi nghe tiếng ồn',
    desc: 'Tạo nơi trú ẩn an toàn và tập làm quen âm thanh với cường độ thấp.',
    content: 'Không phạt chó khi bé sợ tiếng sấm; hãy để bé tự chọn khoảng cách an toàn.',
    author: 'Trần Thị Bình', createdAt: '2026-08-14', minutes: 6
  },
  {
    id: 'soc-nhiet-thu-cung', tag: 'Sức khỏe', tags: ['Chó & mèo', 'Sức khỏe', 'Thú y'],
    title: 'Cách nhận biết nguy cơ sốc nhiệt ở chó mèo',
    desc: 'Thở gấp, lờ đờ và mất thăng bằng cần được xử lý kịp thời trong ngày nóng.',
    content: 'Không để thú cưng trong xe đóng kín; hãy đưa bé đến nơi mát và liên hệ thú y khi có dấu hiệu bất thường.',
    author: 'Phạm Quốc Huy', createdAt: '2026-07-02', minutes: 6
  }
];
