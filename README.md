# MyPet

Font Inter được lưu cục bộ từ [Inter](https://github.com/rsms/inter/tree/353b61b9f4430d5f420d56605a6e7993e0941470), theo giấy phép [SIL OFL 1.1](assets/fonts/inter/OFL.txt).

## Cấu trúc

```
mypet-home/
├── index.html            Trang chủ
├── vets.html             Thú y – danh sách cơ sở + bản đồ + bộ lọc (dùng ô tìm kiếm, nút khu vực trên header)
├── vet-detail.html       Thú y – chi tiết 1 cơ sở (?id=…)
├── vet-booking.html      Thú y – gửi yêu cầu đặt lịch (4 bước + màn hình xác nhận)
├── petshop.html          Petshop – trang chủ cửa hàng
├── petshop-list.html     Petshop – danh sách "Thức ăn cho chó" + bộ lọc
├── product.html          Petshop – chi tiết sản phẩm
├── lost.html             Thất lạc – danh sách tin + bản đồ + tra cứu PetID
├── lost-report.html      Thất lạc – form báo mất 4 bước
├── lost-detail.html      Thất lạc – chi tiết 1 tin
├── found-report.html     Thất lạc – người nhặt được khai báo (4 bước)
├── petid-lookup.html     PetID – tra cứu công khai 1 mã riêng khỏi tin thất lạc
├── clinic-dashboard.html Đối tác – quản lý lịch hẹn, lịch làm việc và thông tin cơ sở
├── adoption.html         Cộng đồng – danh sách thú cưng cần chủ mới
├── adoption-detail.html  Cộng đồng – chi tiết bé và form quan tâm nhận nuôi
├── campaign.html         Cộng đồng – danh sách chiến dịch
├── campaign-detail.html  Cộng đồng – chi tiết và form ký tên
├── faq.html              Hỗ trợ – câu hỏi thường gặp
├── app-download.html     Hỗ trợ – tải ứng dụng
├── 404.html              Hệ thống – trang không tìm thấy
├── appointment-lookup.html Thú y – tra cứu trạng thái lịch hẹn
├── emergency.html         Thú y – triage cấp cứu trước khi tìm cơ sở
├── knowledge-detail.html Kiến thức – trang chi tiết bài viết
├── knowledge-write.html  Kiến thức – viết bài chia sẻ demo
├── pet-transfer.html    PetID – yêu cầu chuyển chủ có xác nhận
├── pet-document.html    Hồ sơ – xem phiếu khám, sổ tiêm và giấy tờ
├── support.html         Hỗ trợ – trung tâm trợ giúp
├── privacy.html         Pháp lý – chính sách bảo mật
├── terms.html           Pháp lý – điều khoản sử dụng
├── account-profile.html  Hồ sơ – thông tin cá nhân, thú cưng và việc sắp tới
├── account-settings.html Cài đặt điều hướng và thứ tự bài kiến thức
├── my-pets.html          Liên kết cũ chuyển đến mục thú cưng trong hồ sơ
├── pet-profile.html      Hồ sơ – hồ sơ 1 bé (5 tab + việc sắp tới)
├── add-pet.html          Hồ sơ – tạo hồ sơ / đăng ký PetID (5 bước, bước 1 là thông tin người nuôi)
├── login.html            Tài khoản – đăng nhập (Người nuôi / Đối tác)
├── social-auth.html      Tài khoản – xác nhận đăng nhập mạng xã hội (minh họa)
├── register.html         Tài khoản – đăng ký người nuôi (SĐT → OTP → thông tin)
├── register-partner.html Tài khoản – đăng ký đối tác (phòng khám, spa, hotel)
├── forgot-password.html  Tài khoản – quên mật khẩu
├── ambassadors.html      Cộng đồng – Đại sứ MyPet (giới thiệu, danh sách đại sứ, giấy chứng nhận mẫu, form đăng ký)
├── knowledge.html        Kiến thức – tìm kiếm, lọc và sắp xếp bài viết
├── assets/
│   ├── css/
│   │   ├── style.css         Dùng chung: màu, nút, header, footer, trang chủ
│   │   ├── petshop.css       Chỉ cho 3 trang Petshop
│   │   ├── lost.css          Trang Thất lạc (+ thanh bước, thẻ chọn dùng lại ở Hồ sơ, Thú y)
│   │   ├── vets.css          Chỉ cho 3 trang Dịch vụ thú y
│   │   ├── profile.css       Chỉ cho 3 trang Hồ sơ thú cưng
│   │   ├── ambassador.css    Chỉ cho trang Đại sứ MyPet
│   │   └── auth.css          Chỉ cho 4 trang Tài khoản
│   ├── js/
│   │   ├── core/             Dùng chung cho mọi trang
│   │   │   ├── layout.js     Header, footer, icon, mega menu, giỏ hàng, tìm kiếm
│   │   │   └── clinic.js     Thẻ cơ sở thú y, giờ mở cửa, sắp xếp (trang chủ + 3 trang Thú y)
│   │   ├── data/             Dữ liệu mẫu (sau này thay bằng API backend)
│   │   │   ├── data.js       Menu, mega menu, cơ sở thú y, bài viết
│   │   │   ├── shop-data.js  Sản phẩm, banner, danh mục Petshop
│   │   │   └── ambassador-data.js  Đại sứ, vai trò đại sứ
│   │   ├── features/
│   │   │   ├── adoption/     Dữ liệu minh họa và lưu trữ nhận nuôi
│   │   │   ├── knowledge/    Bộ lọc, đăng bài demo và giao diện danh sách/chi tiết bài viết
│   │   │   ├── lost/         Dữ liệu demo, lưu báo tìm thấy và quyền hiển thị PetID
│   │   │   ├── profile/      Dữ liệu minh họa và lưu trữ tài khoản, thú cưng
│   │   │   └── vets/         Dữ liệu minh họa và lưu trữ lịch hẹn
│   │   └── pages/            Tương tác riêng của từng khu
│   │       ├── home.js       Trang chủ: banner, bộ lọc thú y, tab hồ sơ
│   │       ├── home-fullscreen.js  Trang Đại sứ (bản thử): banner phủ kín màn hình, chuyển cảnh bằng GSAP
│   │       ├── petshop.js    3 trang Petshop
│   │       ├── lost.js       4 trang Thất lạc
│   │       ├── vets.js       3 trang Dịch vụ thú y (danh sách, chi tiết, đặt lịch)
│   │       ├── profile.js    3 trang Hồ sơ (kèm dữ liệu mẫu)
│   │       ├── ambassador.js Trang Đại sứ: lọc đại sứ, xem giấy chứng nhận cỡ lớn, form đăng ký
│   │       └── auth.js       4 trang Tài khoản (chạy riêng, không cần layout.js)
│   └── images/
│       └── banners/          3 ảnh banner trang chủ
├── README.md
└── .gitignore
```

## Các trang liên kết với nhau thế nào

1. **Header/footer viết 1 lần** trong `assets/js/core/layout.js`. Mỗi trang chỉ có 2 chỗ trống
   `<div id="site-header"></div>` và `<div id="site-footer"></div>`; `layout.js` tự chèn vào.
   → Sửa menu 1 chỗ, cả 7 trang đổi theo.
2. **Thứ tự script ở cuối mỗi trang:** `data.js` → `layout.js` → script riêng của trang.
   Script riêng dùng lại hàm của `layout.js` (`$`, `esc`, `icon`, `showToast`, `Cart`).
3. **`<body data-page="...">`** cho biết đang ở khu nào:
   `home` (trang chủ), `petshop` (hiện nút Giỏ hàng, tô sáng mục Petshop), `lost` (tô sáng nút Báo mất), `profile` (tô sáng nút Hồ sơ thú cưng), `congdong` (tô sáng mục Cộng đồng), `thuy` (tô sáng mục Thú y).
   Trang Thú y nạp thêm `clinic.js` sau `layout.js`: `data.js` → `layout.js` → `clinic.js` → `vets.js`.
   Trang Kiến thức dùng `data.js` → `layout.js` → `features/knowledge/filters.js` → `features/knowledge/storage.js` → `features/knowledge/list.js`.
   Các trang danh sách, chi tiết và trang chủ nạp `features/knowledge/storage.js` trước script hiển thị bài viết.
   `POSTS` trong `data.js` là bài mẫu; bài viết mới lưu trong `localStorage` với key `mypet_knowledge_posts`.
   Bài viết demo chỉ hiển thị trong trình duyệt này, không được chia sẻ qua thiết bị khác và có thể mất khi xóa dữ liệu trình duyệt.
   Một số bài mẫu do MyPet tóm tắt từ tài liệu thú y tiếng Anh, có liên kết nguồn trong bài; ngày bài mẫu không phải ngày xuất bản của nguồn.
   Các trang hồ sơ nạp `features/profile/demo-data.js` và `features/profile/storage.js` trước `pages/profile.js`.
   Hồ sơ tài khoản dùng thêm `features/profile/account-storage.js`, giữ các key `mypet_users` và `mypet_session` hiện có.
   Mục hoạt động trong hồ sơ chỉ hiển thị bài viết, tin và đơn nhận nuôi gắn với ID tài khoản hiện tại; lịch hẹn và tin thất lạc chưa có ID chủ sở hữu tin cậy nên không được tổng hợp.
   Việc lưu hai key không phải giao dịch nguyên tử; nếu chỉ lưu được tài khoản, trang báo lỗi cập nhật phiên và cho phép thử lại.
   Cài đặt demo lưu theo tài khoản tại `mypet_settings_<userId>`: trang sau đăng nhập, thứ tự bài kiến thức, tùy chọn ghi nhớ bộ lọc, thú cưng ưu tiên, giảm chuyển động và các khối trang chủ.
   Bộ lọc kiến thức đã ghi nhớ được lưu riêng tại `mypet_knowledge_filters_<userId>`.
   Giảm chuyển động cũng tuân theo cài đặt thiết bị; khi tắt tùy chọn, một số hiệu ứng trở lại sau khi tải lại trang.
   Trang cài đặt có tìm nhanh không phân biệt dấu; lọc chỉ thay đổi phần hiển thị, không làm mất các lựa chọn chưa lưu.
   Tùy chọn nền tối, chữ lớn và mật độ gọn hiện chỉ áp dụng cho nội dung trang Cài đặt; các trang khác chưa hỗ trợ.
   Trang quay lại sau đăng nhập và thứ tự được ghi trong URL luôn được ưu tiên hơn cài đặt mặc định.
   Tùy chọn ghi nhớ bộ lọc Kiến thức lưu lựa chọn theo tài khoản, không lưu từ khóa; tắt tùy chọn không xóa bộ lọc đã lưu.
   Trang đặt lịch dùng thú cưng của tài khoản hiện tại; liên kết chỉ định thú cưng được ưu tiên và người dùng vẫn có thể chọn bé khác.
   Danh sách thú cưng vẫn lưu bằng key `mypet_pets_<userId>` và giữ nguyên migration demo hiện có.
   Các trang nhận nuôi nạp `features/adoption/demo-data.js` và `storage.js` trước `pages/adoption.js`;
   dữ liệu vẫn dùng các key `mypet_adoption_posts` và `mypet_adoption_applications`.
   Các trang thất lạc nạp `features/lost/demo-data.js` và `storage.js` trước `pages/lost.js`; trang chi tiết thú cưng
   cũng nạp tệp này để xử lý báo tìm thấy. Các trang thú y nạp `features/vets/demo-data.js` và
   `storage.js` trước `pages/vets.js`; key `mypet_found_requests` và `mypet_appointments` không đổi.
   Khi dữ liệu không đọc hoặc lưu được, trang báo lỗi thay vì xác nhận lưu thành công;
   việc nhận nuôi không có giao dịch đa key thực sự vì đây vẫn là bản demo dùng `localStorage`.
4. **Giỏ hàng** lưu số lượng trong `localStorage` của trình duyệt → bấm "Thêm vào giỏ" ở trang sản phẩm,
   chuyển sang trang Petshop khác số vẫn giữ. Bản thật thay bằng API giỏ hàng.

Backend thật do bên khác phát triển: giữ lưu trữ demo hiện tại, không tự giả định endpoint hay tự chuyển dữ liệu người dùng. Khi có đặc tả, cần thống nhất xác thực, mô hình dữ liệu, xử lý lỗi, quyền truy cập và cách người dùng đồng ý di chuyển dữ liệu trước khi tích hợp.

5. **Link chính:**

| Bấm ở | Đi tới |
|---|---|
| Menu **Petshop** (mọi trang) | `petshop.html` |
| Danh mục, "Xem thêm", chip thú cưng | `petshop-list.html` |
| Thẻ sản phẩm | `product.html?id=…` |
| Nút **Báo mất thú cưng** trên header, mega menu Cộng đồng › Thất lạc | `lost.html` |
| Nút "Báo mất thú cưng" (trang chủ, trang Thất lạc) | `lost-report.html` |
| Thẻ tin thất lạc, nút "Tôi đã thấy bé" | `lost-detail.html?id=…` |
| "Mua thẻ đeo QR PetID" (trang Thất lạc) | `petshop.html` |
| "Xin chào / Đăng nhập" trên header (mọi trang) | `login.html` |
| Nút **Đăng ký PetID** (header, mega menu, trang chủ), "Tạo hồ sơ thú cưng" | `add-pet.html` |
| Nút **Hồ sơ thú cưng** trên header | `account-profile.html#pets` |
| "Xem hồ sơ" trên thẻ bé | `pet-profile.html` |
| "Tôi nhặt được thú cưng" (trang chủ, trang Thất lạc) | `found-report.html` |
| Banner Thú y "Đặt lịch khám", mega menu Thú y › Đặt lịch | `vet-booking.html` (bước 1 có ô chọn cơ sở) |
| Banner Thú y "Cấp cứu 24/7 gần bạn", mega menu Thú y › Cấp cứu 24/7 | `vets.html?emergency=1` |
| Nút "Xem tất cả cơ sở thú y" (trang chủ) | `vets.html` |
| "Xem bản đồ tất cả cơ sở" (trang chủ), mega menu Thú y › Tìm cơ sở thú y | `vets.html?view=map` |
| Mega menu Thú y › Phòng khám / Bệnh viện / Tiêm phòng / Xét nghiệm / Pet hotel / Spa, cột Dịch vụ ở footer | `vets.html?type=…`, `?service=…`, `?stay=1` (tiêu đề đổi theo mục) |
| "Xem chi tiết" trên thẻ cơ sở | `vet-detail.html?id=…` |
| "Gửi yêu cầu đặt lịch" (trang chi tiết) | `vet-booking.html?id=…` (đã chọn sẵn cơ sở) |
| "Đặt lịch khám" ở hồ sơ thú cưng, việc sắp tới | `vet-booking.html?pet=milo` (chọn sẵn bé) |
| "Gặp đại sứ" (trang chủ), mega menu Cộng đồng › Đại sứ MyPet | `ambassadors.html` |
| "Đăng ký đại sứ" (trang chủ) | `ambassadors.html#dang-ky` (cuộn tới form) |
| Tab Người nuôi / Đối tác ở trang đăng ký | `register.html` ↔ `register-partner.html` |
| "Đăng nhập" ở trang đăng ký đối tác | `login.html?role=partner` (mở sẵn tab Đối tác) |


## Muốn sửa gì thì mở file nào

| Muốn sửa | Mở file | Tìm |
|---|---|---|
| Màu thương hiệu, bo góc, đổ bóng | `assets/css/style.css` | phần `:root` ở đầu file |
| Độ rộng trang (đang full màn hình) | `assets/css/style.css` | `--container` (đổi thành `1280px` để có lề 2 bên) và `--gutter` |
| Chữ trên banner, tiêu đề các section | `index.html` | tìm theo chữ đang hiện |
| Các mục trong mega menu | `assets/js/data/data.js` | `MEGA_MENUS` |
| Danh sách cơ sở thú y (2 cơ sở `sample: true` là dữ liệu mẫu, xóa khi có thật) | `assets/js/data/data.js` | `CLINICS` |
| Lựa chọn bộ lọc thú y (dịch vụ, loài, khoảng cách, tỉnh) | `assets/js/data/data.js` | `FILTER_OPTIONS` |
| Thẻ cơ sở thú y (trang chủ + trang Thú y) | `assets/js/core/clinic.js` | `clinicCard` |
| Khung giờ đặt lịch, thú cưng mẫu | `assets/js/features/vets/demo-data.js` | `VETS_DEMO_SLOTS`, `VETS_DEMO_PETS` |
| Bài viết | `assets/js/data/data.js` | `POSTS` |
| Thời gian mỗi slide banner | `assets/js/pages/home.js` | `SLIDE_MS = 5000` |
| Tốc độ chuyển banner ⇄ nội dung (bản thử GSAP) | `assets/js/pages/home-fullscreen.js` | `DURATION`, `FADE`, `RISE` |
| Menu, header, footer (mọi trang) | `assets/js/core/layout.js` | `HEADER_HTML`, `FOOTER_HTML` |
| Sản phẩm, banner, danh mục Petshop | `assets/js/data/shop-data.js` | `PRODUCTS`, `SHOP_BANNERS`, `SHOP_CATEGORIES` |
| Bộ lọc trang danh sách | `assets/js/data/shop-data.js` | `LIST_FILTERS` |
| Tin thất lạc | `assets/js/features/lost/demo-data.js` | `LOST_POSTS` |
| Danh sách đại sứ, các vai trò | `assets/js/data/ambassador-data.js` | `AMBASSADORS`, `AMB_ROLES` |

## Những gì đã chạy được (frontend)

- **Header:** bấm từng mục để mở mega menu; tên tài khoản mở menu hồ sơ, cài đặt và đăng xuất. Bấm ra ngoài hoặc nhấn `Esc` để đóng; các kênh hỗ trợ trực tiếp là demo.
- **Trang chủ:** khi đăng nhập, mục tổng quan hiển thị số hồ sơ, thú cưng ưu tiên và liên kết hoạt động theo tài khoản demo. Dữ liệu cơ sở thú y và tin thất lạc là minh họa, không dựa trên vị trí hiện tại.
- **Tùy chỉnh trang chủ:** trong cài đặt tài khoản, có thể ẩn hoặc đổi thứ tự giới thiệu hồ sơ, cộng đồng và bài viết bằng cách kéo hoặc dùng nút lên/xuống; banner và mục thất lạc luôn hiển thị. Liên kết trực tiếp đến một khối bị ẩn tạm thời hiển thị khối đó.
- **Banner trang Đại sứ phủ kín màn hình (bản thử, dùng GSAP + Observer từ CDN):** đang ở banner mà cuộn / vuốt xuống
  (hoặc phím ↓ PageDown Space) thì nội dung hiện ngay tại chỗ banner, banner được gỡ khỏi trang.
  Ở đầu trang cuộn / vuốt lên tiếp thì banner hiện lại. Nếu không tải được GSAP hoặc bật giảm chuyển động,
  trang hiển thị bình thường.
- **Banner:** tự chuyển sau 5 giây, thanh gạch chạy đầy dần, bấm gạch để nhảy slide, rê chuột vào thì dừng.
  Tự dừng nếu máy bật chế độ giảm chuyển động hoặc khi tab bị ẩn.
- **Cơ sở thú y (trang chủ):** chip lọc nhanh + **Bộ lọc** (khu vực, khoảng cách, dịch vụ, loài, giờ mở cửa…).
  Lọc thật trên dữ liệu trong `data.js`; số bộ lọc đang bật hiện trên nút; hiện tối đa 5 cơ sở.
- **Dịch vụ thú y (`vets.html`):** bộ lọc cột trái lọc ngay khi bấm (điện thoại: bảng trượt từ dưới lên, nút "Xem N kết quả"),
  ô tìm kiếm trên header lọc danh sách (gõ không dấu được), nút "Hà Nội" mở hộp chọn khu vực,
  chuyển Danh sách / Bản đồ vẫn giữ bộ lọc, bấm ghim → thẻ tóm tắt + Chỉ đường. Bộ lọc ghi lên link nên tải lại vẫn giữ.
  Chỉ xin quyền vị trí khi người dùng chọn khoảng cách hoặc bấm "Dùng vị trí hiện tại".
  Có khung xám khi đang tải; thêm `?demo=loi` vào link để xem trạng thái lỗi + nút Thử lại.
- **Chi tiết cơ sở (`vet-detail.html`):** giờ mở cửa hôm nay + trạng thái Đang mở / Đã đóng (tính theo giờ máy),
  lịch 7 ngày tô đậm hôm nay, bảng dịch vụ theo nhóm, nút Chỉ đường mở Google Maps. Mục Đánh giá chỉ hiện khi có đánh giá thật.
- **Đặt lịch (`vet-booking.html`):** 4 bước có báo lỗi đỏ dưới ô, khung giờ tự khóa ngoài giờ mở cửa / giờ đã qua,
  điền sẵn họ tên + SĐT từ hồ sơ người nuôi, nút gửi bị khóa khi đang gửi, màn hình xác nhận có mã yêu cầu + trạng thái "Chờ xác nhận".
- **Hồ sơ mẫu:** bấm tab Tổng quan / Sức khỏe / Lịch sử (dùng được cả phím mũi tên).
- **Sửa hồ sơ thú cưng:** từ hồ sơ của bé chọn “Sửa hồ sơ” để cập nhật thông tin cơ bản trong `add-pet.html`; PetID và dữ liệu sức khỏe hiện có không bị thay đổi.
- **Ảnh thú cưng mẫu:** hồ sơ mẫu còn nguyên thông tin nhận diện có thể hiển thị ảnh minh họa từ Wikimedia Commons kèm nguồn và giấy phép; ảnh không được ghi vào dữ liệu thú cưng. Hồ sơ tự tạo, đã đổi thông tin nhận diện hoặc có ảnh riêng không được tự gán ảnh minh họa. Ảnh chọn trong biểu mẫu hiện chỉ dùng để xem trước, chưa được lưu.
- **Danh mục Petshop:** một số danh mục dùng ảnh loại hàng minh họa, không phải ảnh sản phẩm cụ thể; nguồn và giấy phép nằm dưới danh sách danh mục.
- **Form nhận tin:** kiểm tra định dạng email và ô đồng ý.
- **Kiến thức:** nhấn tiêu đề để mở bài viết; nhấn tag để lọc. Đăng nhập để viết bài demo với tiêu đề, tóm tắt, nội dung và tag. Bộ chọn gợi ý tag có sẵn, cảnh báo tag gần giống và cho tạo tag mới; tag mới chỉ xuất hiện trong bộ lọc sau khi lưu bài. Bài được lưu cục bộ và xuất hiện trong bộ lọc, trang chi tiết và bốn bài mới nhất trên trang chủ.
- Các bài mẫu dùng ảnh động vật từ Wikimedia Commons, lưu cục bộ; nguồn, tác giả, giấy phép và thay đổi được ghi ngay dưới ảnh. Ảnh chỉ mang tính minh họa; bài do người dùng đăng chưa có ảnh vẫn giữ ô trống.
- **Petshop:** banner đổi slide, đồng hồ Flash sale, tab "Gợi ý hôm nay" + Xem thêm, bộ lọc trang danh sách
  (Hợp với Milo, độ tuổi, kích cỡ, Freeship, giảm giá), chọn khối lượng/hương vị, số lượng, thêm vào giỏ.
- **Thất lạc:** lọc theo trạng thái và loài, chuyển Danh sách/Bản đồ, form báo mất 4 bước có kiểm tra ô bắt buộc
  và bản xem trước cập nhật khi gõ, báo "Tôi đã thấy bé", sao chép link, in tờ rơi, đánh dấu "Đã tìm thấy bé".
- Responsive: trên điện thoại các khối tự xếp lại, menu tầng 2 vuốt ngang được.

## Kiểm thử hồi quy

Trên Windows, cài Firefox và dùng PowerShell 7 chạy `.\tests\regression.ps1`. Nếu Firefox
ở vị trí khác, dùng `.\tests\regression.ps1 -Firefox 'C:\đường-dẫn\firefox.exe'`.
Bộ kiểm thử mở Firefox headless với hồ sơ tạm, không sử dụng dữ liệu trình duyệt cá nhân.
Có thể chạy thêm `.\tools\audit-ui-proposal.ps1` để kiểm tra các liên kết và tài nguyên.
