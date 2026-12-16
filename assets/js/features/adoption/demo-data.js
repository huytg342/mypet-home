const ADOPTION_STATUSES = {
  pending: 'Chờ xem xét',
  reviewing: 'Đang trao đổi',
  accepted: 'Được chấp nhận',
  rejected: 'Từ chối',
  completed: 'Đã hoàn tất'
};

const DEFAULT_POSTS = [
  {
    id: 'post-bong', name: 'Bông', species: 'cho', speciesLabel: 'Chó', breed: 'Chó ta lai', age: '8 tháng', sex: 'Cái',
    area: 'Hà Nội', location: 'Cầu Giấy, Hà Nội', bg: '#FBE7E1', status: 'Sẵn sàng tìm chủ',
    color: 'Vàng nâu, trắng ngực', health: 'Khỏe mạnh', vaccinated: 'Đã tiêm đầy đủ mũi cơ bản',
    personality: 'Hiền, thích người, dễ dưỡng', story: 'Được cứu hộ từ khu công nghiệp, hiện đang ở trạm tạm trú.',
    icon: '🐕',
    careCost: '200.000 – 350.000đ/tháng',
    medicalCost: 'Đã tiêm full mũi cơ bản, chưa triệt sản',
    hygiene: 'Rụng lông trung bình, cần chải 2-3 lần/tuần, đi vệ sinh đúng chỗ',
    activity: 'Cần dắt đi dạo 1-2 lần/ngày',
    healthNotes: 'Không có bệnh nền, không dị ứng thức ăn',
    personalityNotes: 'Hòa đồng với trẻ nhỏ và thú cưng khác',
    mandatoryConditions: 'Bắt buộc lưới an toàn ban công (mèo), không thả rông (chó), gia đình đồng ý nuôi',
    readiness: 'ready',
    ownerId: 'u1', ownerName: 'Nguyễn Văn An', ownerPhone: '0912345678'
  },
  {
    id: 'post-luna', name: 'Luna', species: 'meo', speciesLabel: 'Mèo', breed: 'Anh lông ngắn', age: '1 tuổi', sex: 'Cái',
    area: 'Hà Nội', location: 'Ba Đình, Hà Nội', bg: '#EEF3E6', status: 'Đang điều trị',
    color: 'Xám bạc', health: 'Đang điều trị viêm đường hô hấp nhẹ', vaccinated: 'Đã tiêm',
    personality: 'Độc lập, thận thiện, phù hợp gia đình trật tự', story: 'Tìm thấy vờn quanh chung cư, không chủ nào nhận.',
    icon: '🐱',
    careCost: '150.000 – 250.000đ/tháng',
    medicalCost: 'Đã tiêm, đang điều trị viêm đường hô hấp (hoàn thành 12/2026)',
    hygiene: 'Rụng lông ít, tự vệ sinh tốt, dùng khay cát',
    activity: 'Chủ yếu ở trong nhà, cần cây mèo mọe',
    healthNotes: 'Đang uống thuốc hỗ trợ hô hấp, sẽ hết thuốc cuối tháng này',
    personalityNotes: 'Nhát người lạ, cần thời gian hòa nhập',
    mandatoryConditions: 'Bắt buộc lưới an toàn cửa sổ, không thả ra ngoài',
    readiness: 'not-ready',
    ownerId: 'u1', ownerName: 'Nguyễn Văn An', ownerPhone: '0912345678'
  },
  {
    id: 'post-gau', name: 'Gấu', species: 'cho', speciesLabel: 'Chó', breed: 'Corgi lai', age: '2 tuổi', sex: 'Đực',
    area: 'TP. Hồ Chí Minh', location: 'Quận 7, TP. Hồ Chí Minh', bg: '#F4E9D8', status: 'Sẵn sàng tìm chủ',
    color: 'Vàng, đuôi ngắn', health: 'Khỏe mạnh', vaccinated: 'Đã tiêm đầy đủ',
    personality: 'Năng động, cần người nuôi có thời gian vận động', story: 'Chủ trước không có thời gian chăm sóc.',
    icon: '🐶',
    careCost: '250.000 – 400.000đ/tháng',
    medicalCost: 'Đã tiêm đầy đủ, đã triệt sản',
    hygiene: 'Rụng lông seasonal, chải 1 lần/tuần, đi vệ sinh đúng chỗ',
    activity: 'Cần dắt đi dạo mỗi ngày, nhiều năng lượng',
    healthNotes: 'Khỏe mạnh, không bệnh nền',
    personalityNotes: 'Hòa đồng, dễ đàm phán với chó khác',
    mandatoryConditions: 'Có sân/không gian thoáng, dắt dạo hàng ngày, khu vực TP.HCM',
    readiness: 'ready',
    ownerId: 'u2', ownerName: 'Trần Thị Bình', ownerPhone: '0987654321'
  }
];
