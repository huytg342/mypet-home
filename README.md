# MyPet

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
├── my-pets.html          Hồ sơ – danh sách thú cưng + việc sắp tới
├── pet-profile.html      Hồ sơ – hồ sơ 1 bé (5 tab + việc sắp tới)
├── add-pet.html          Hồ sơ – tạo hồ sơ / đăng ký PetID (5 bước, bước 1 là thông tin người nuôi)
├── account.html          Tài khoản – hồ sơ người dùng: mục "Thông tin cá nhân" (các mục khác ở menu trái: Sắp có)
├── login.html            Tài khoản – đăng nhập (Người nuôi / Đối tác)
├── register.html         Tài khoản – đăng ký người nuôi (SĐT → OTP → thông tin)
├── register-partner.html Tài khoản – đăng ký đối tác (phòng khám, spa, hotel)
├── forgot-password.html  Tài khoản – quên mật khẩu
├── ambassadors.html      Cộng đồng – Đại sứ MyPet (giới thiệu, danh sách đại sứ, giấy chứng nhận mẫu, form đăng ký)
├── knowledge.html        Kiến thức – trang chính (loài, dành cho bé, bài mới, hỏi đáp)
├── knowledge-list.html   Kiến thức – trang 1 loài / danh sách bài: thanh chủ đề (5 + nút mở thêm 3), lưới bài viết
├── article.html          Kiến thức – chi tiết 1 bài (?id=…): mục lục, sản phẩm liên quan, bài liên quan
├── assets/
│   ├── css/
│   │   ├── style.css         Dùng chung: màu, nút, header, footer, trang chủ
│   │   ├── petshop.css       Chỉ cho 3 trang Petshop
│   │   ├── lost.css          Trang Thất lạc (+ thanh bước, thẻ chọn dùng lại ở Hồ sơ, Thú y)
│   │   ├── vets.css          Chỉ cho 3 trang Dịch vụ thú y
│   │   ├── profile.css       Chỉ cho 3 trang Hồ sơ thú cưng
│   │   ├── ambassador.css    Chỉ cho trang Đại sứ MyPet
│   │   ├── knowledge.css     Chỉ cho 3 trang Kiến thức
│   │   ├── account.css       Chỉ cho trang hồ sơ người dùng (account.html)
│   │   └── auth.css          Chỉ cho 4 trang đăng nhập / đăng ký / quên mật khẩu
│   ├── js/
│   │   ├── core/             Dùng chung cho mọi trang
│   │   │   ├── layout.js     Header, footer, icon, mega menu, giỏ hàng, tìm kiếm, đăng nhập giả lập (Account)
│   │   │   └── clinic.js     Thẻ cơ sở thú y, giờ mở cửa, sắp xếp (trang chủ + 3 trang Thú y)
│   │   ├── data/             Dữ liệu mẫu (sau này thay bằng API backend)
│   │   │   ├── data.js       Menu, mega menu, cơ sở thú y, bài viết
│   │   │   ├── shop-data.js  Sản phẩm, banner, danh mục Petshop
│   │   │   ├── lost-data.js  Tin thất lạc
│   │   │   ├── ambassador-data.js  Đại sứ, vai trò đại sứ
│   │   │   └── knowledge-data.js   Kiến thức: loài, chủ đề, bài viết (POSTS + bài mẫu), hỏi đáp
│   │   └── pages/            Tương tác riêng của từng khu
│   │       ├── home.js       Trang chủ: banner, bộ lọc thú y, tab hồ sơ
│   │       ├── home-fullscreen.js  Trang chủ + Đại sứ (bản thử): banner phủ kín màn hình, chuyển cảnh bằng GSAP
│   │       ├── petshop.js    3 trang Petshop
│   │       ├── lost.js       4 trang Thất lạc
│   │       ├── vets.js       3 trang Dịch vụ thú y (danh sách, chi tiết, đặt lịch)
│   │       ├── profile.js    3 trang Hồ sơ (kèm dữ liệu mẫu)
│   │       ├── ambassador.js Trang Đại sứ: lọc đại sứ, xem giấy chứng nhận cỡ lớn, form đăng ký
│   │       ├── knowledge.js  3 trang Kiến thức (trang chính, danh sách, chi tiết bài)
│   │       ├── account.js    Trang hồ sơ người dùng: các ô có nút Sửa, đổi SĐT bằng OTP, ảnh đại diện, quét QR
│   │       └── auth.js       4 trang đăng nhập / đăng ký (chạy riêng, không cần layout.js)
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
   Script riêng dùng lại hàm của `layout.js` (`$`, `esc`, `icon`, `showToast`, `Cart`,
   `quickExpand` = thanh lối tắt có mũi tên kéo ra (Chủ đề ở Kiến thức, Danh mục ở Petshop),
   `circleRail` = hàng ô tròn ảnh to trượt ngang (Kiến thức "Khám phá theo loài", Petshop "Mua theo thú cưng"),
   `Account` = đăng nhập giả lập + thông tin người nuôi dùng chung, xem mục 5).
3. **`<body data-page="...">`** cho biết đang ở khu nào:
   `home` (trang chủ), `petshop` (hiện nút Giỏ hàng, tô sáng mục Petshop), `lost` (tô sáng nút Báo mất), `profile` (tô sáng nút Hồ sơ thú cưng), `congdong` (tô sáng mục Cộng đồng), `thuy` (tô sáng mục Thú y), `kienthuc` (tô sáng mục Kiến thức).
   Trang Thú y nạp thêm `clinic.js` sau `layout.js`: `data.js` → `layout.js` → `clinic.js` → `vets.js`.
4. **Giỏ hàng** lưu số lượng trong `localStorage` của trình duyệt → bấm "Thêm vào giỏ" ở trang sản phẩm,
   chuyển sang trang Petshop khác số vẫn giữ. Bản thật thay bằng API giỏ hàng.
5. **Đăng nhập (giả lập, chưa có máy chủ):** `Account` trong `layout.js`, lưu trong `localStorage`.
   - Vào trạng thái đã đăng nhập: ở `login.html` tab Người nuôi, nhập SĐT / email đúng định dạng + mật khẩu bất kỳ
     → tự chuyển sang `account.html`; hoặc thêm `?dangnhap=1` vào link bất kỳ (`?dangnhap=0` = đăng xuất).
   - Đã đăng nhập: nút "Xin chào" trên header có ảnh / chữ cái đầu + tên gọi, bấm mở menu (Hồ sơ của tôi, Thú cưng của tôi,
     Lịch hẹn, Đơn hàng, Đăng xuất); mục "Dành cho bé nhà bạn" ở Kiến thức hiện ra.
   - Thông tin người nuôi (`mypet_owner`) **dùng chung**: sửa ở `account.html` thì bước 1 tạo hồ sơ thú cưng,
     form Đại sứ, form Đặt lịch khám tự điền theo; ngược lại điền ở bước 1 tạo hồ sơ cũng hiện trong `account.html`.
6. **Link chính:**

| Bấm ở | Đi tới |
|---|---|
| Menu **Petshop** (mọi trang), lối tắt "Mua sắm phụ kiện" | `petshop.html` |
| Ô tròn "Mua theo thú cưng" (trang chủ Petshop) | `petshop-list.html?loai=…` (trang của loài đó, có thanh Danh mục; `&danh-muc=…` = chọn sẵn danh mục) |
| "Xem thêm" và các link Petshop khác không ghi loài | `petshop-list.html` (mặc định trang Chó) |
| Thẻ sản phẩm | `product.html?id=…` |
| Nút **Báo mất thú cưng** trên header, lối tắt "Tìm thú cưng thất lạc", mega menu Cộng đồng › Thất lạc | `lost.html` |
| Nút "Báo mất thú cưng" (trang chủ, trang Thất lạc) | `lost-report.html` |
| Thẻ tin thất lạc, nút "Tôi đã thấy bé" | `lost-detail.html?id=…` |
| "Mua thẻ đeo QR PetID" (trang Thất lạc) | `petshop.html` |
| "Xin chào / Đăng nhập" trên header (mọi trang, chưa đăng nhập) | `login.html` |
| Đăng nhập xong (tab Người nuôi, bản demo) · "Hồ sơ của tôi" trong menu tài khoản | `account.html` |
| Nút **Đăng ký PetID** (header, mega menu, trang chủ), "Tạo hồ sơ thú cưng" | `add-pet.html` |
| Tra cứu PetID (banner, mega menu, trang thất lạc hoặc biểu mẫu tìm chủ) | `petid-lookup.html` (`?code=…` điền và tra mã) |
| Nút **Hồ sơ thú cưng** trên header | `my-pets.html` |
| "Xem hồ sơ" trên thẻ bé | `pet-profile.html` |
| "Tôi nhặt được thú cưng" (trang chủ, trang Thất lạc) | `found-report.html` |
| Banner Thú y "Đặt lịch khám", lối tắt "Đặt lịch khám thú y", mega menu Thú y › Đặt lịch | `vet-booking.html` (bước 1 có ô chọn cơ sở) |
| Banner Thú y "Cấp cứu 24/7 gần bạn", mega menu Thú y › Cấp cứu 24/7 | `vets.html?emergency=1` |
| Lối tắt "Cơ sở thú y", nút "Xem tất cả cơ sở thú y" (trang chủ) | `vets.html` |
| "Xem bản đồ tất cả cơ sở" (trang chủ), mega menu Thú y › Tìm cơ sở thú y | `vets.html?view=map` |
| Mega menu Thú y › Phòng khám / Bệnh viện / Tiêm phòng / Xét nghiệm / Pet hotel / Spa, cột Dịch vụ ở footer | `vets.html?type=…`, `?service=…`, `?stay=1` (tiêu đề đổi theo mục) |
| "Xem chi tiết" trên thẻ cơ sở | `vet-detail.html?id=…` |
| "Gửi yêu cầu đặt lịch" (trang chi tiết) | `vet-booking.html?id=…` (đã chọn sẵn cơ sở) |
| "Đặt lịch khám" ở hồ sơ thú cưng, việc sắp tới | `vet-booking.html?pet=milo` (chọn sẵn bé) |
| "Gặp đại sứ" (trang chủ), mega menu Cộng đồng › Đại sứ MyPet | `ambassadors.html` |
| "Đăng ký đại sứ" (trang chủ) | `ambassadors.html#dang-ky` (cuộn tới form) |
| Mục **Kiến thức** trên menu (mọi trang, không mở mega menu), lối tắt "Kiến thức nuôi thú cưng", "Xem tất cả bài viết" (trang chủ), footer "Kiến thức chăm sóc" | `knowledge.html` |
| Ảnh loài Chó / Mèo / Chim / Bò sát / Thú nhỏ / Cá cảnh (trang Kiến thức) | `knowledge-list.html?loai=…&nhom=…&chu-de=…` (chọn sẵn bộ lọc) |
| "Đọc tiếp" (bài viết ở trang chủ), thẻ bài viết | `article.html?id=…` |
| Tab Người nuôi / Đối tác ở trang đăng ký | `register.html` ↔ `register-partner.html` |
| "Đăng nhập" ở trang đăng ký đối tác | `login.html?role=partner` (mở sẵn tab Đối tác) |


## Tích hợp tra cứu PetID

Trang tra cứu chưa kết nối backend; nút xem minh họa không tìm kiếm dữ liệu thật và không thông báo cho chủ nuôi. `lookupPetId(code)` trong `assets/js/data/petid-lookup.js` là điểm thay bằng adapter sau khi hai nhóm thống nhất API. Mã được bỏ khoảng trắng, giữ nguyên chữ hoa/thường và dấu gạch; URL HTTP(S) được lấy tham số `code` hoặc thành phần cuối của đường dẫn. Giao diện chấp nhận mã chữ/số với dấu gạch, microchip 15 chữ số và mã EAN/UPC gồm 8, 12 hoặc 13 chữ số; cần điều chỉnh quy tắc nếu hợp đồng PetID thực tế khác.

Trang tải thư viện `html5-qrcode` phiên bản 2.3.8 từ unpkg; QR, Code 128, EAN và UPC được đọc trên trình duyệt, không gửi ảnh hoặc video lên server. Có thể chọn, dán hoặc kéo thả ảnh JPG, PNG, WebP. Camera cần HTTPS (hoặc localhost), quyền truy cập và thiết bị tương thích; nếu thư viện không tải được hoặc camera không khả dụng, người dùng có thể nhập mã thủ công. Đầu đọc USB HID có thể nhập mã rồi gửi Enter vào ô đang focus. Điện thoại không thể trực tiếp đọc microchip thú cưng 134,2 kHz; trang chưa hỗ trợ Web NFC.

Adapter trả Promise với một trong các kết quả:

- `{ status: 'found', pet: { name, species?, verified?, lost? } }`: thông tin công khai; `name` là bắt buộc, `verified` và `lost` là boolean nếu biết.
- `{ status: 'not-found' }`: backend xác nhận không tìm thấy.
- `{ status: 'unavailable' }`: dịch vụ chưa được cấu hình hoặc chưa khả dụng.
- Lỗi kết nối hoặc phản hồi không hợp lệ: throw/reject; giao diện báo lỗi và cho phép thử lại.

Chỉ gửi về các trường chủ nuôi cho phép công khai; không trả số điện thoại, địa chỉ, hồ sơ sức khỏe hay dữ liệu nhạy cảm khác cho trang này. Backend phải tự thực thi quyền riêng tư. Biểu mẫu tìm thấy hiện chỉ là minh họa; hành động liên hệ hoặc báo chủ cần thiết kế và tích hợp riêng, không suy ra từ việc tra cứu. Khi kết nối thật, cập nhật thông báo chưa kết nối trên trang và thống nhất chính sách xử lý mã trong URL/log, giới hạn truy vấn và cách xác thực với nhóm backend.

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
| Khung giờ đặt lịch, thú cưng mẫu | `assets/js/pages/vets.js` | `SLOTS`, `MY_PETS_SAMPLE` |
| Thời gian mỗi slide banner | `assets/js/pages/home.js` | `SLIDE_MS = 5000` |
| Tốc độ chuyển banner ⇄ nội dung (bản thử GSAP) | `assets/js/pages/home-fullscreen.js` | `DURATION`, `FADE`, `RISE` |
| Menu, header, footer (mọi trang) | `assets/js/core/layout.js` | `HEADER_HTML`, `FOOTER_HTML` |
| Sản phẩm, banner, danh mục Petshop | `assets/js/data/shop-data.js` | `PRODUCTS`, `DOG_FOOD` (sản phẩm mẫu trang Chó, `cat` = danh mục), `SHOP_BANNERS`, `SHOP_CATEGORIES` (`pets` = loài có danh mục đó) |
| Ảnh loài trong ô tròn "Mua theo thú cưng" (Petshop) | `assets/js/data/shop-data.js` | `img` trong `SHOP_PETS` |
| Cỡ ô tròn trượt ngang | Petshop: `assets/css/style.css` (160px) · Kiến thức: `assets/css/knowledge.css` (135px) | `--circle` |
| Bộ lọc trang danh sách | `assets/js/data/shop-data.js` | `LIST_FILTERS` |
| Tin thất lạc | `assets/js/data/lost-data.js` | `LOST_POSTS` |
| Tích hợp tra cứu PetID | `assets/js/data/petid-lookup.js` | `lookupPetId` và hướng dẫn bên dưới |
| Danh sách đại sứ, các vai trò | `assets/js/data/ambassador-data.js` | `AMBASSADORS`, `AMB_ROLES` |
| 4 bài viết thật (trang chủ + Kiến thức) | `assets/js/data/data.js` | `POSTS` |
| Bài mẫu, loài, chủ đề, độ tuổi, hỏi đáp | `assets/js/data/knowledge-data.js` | `ARTICLES`, `KT_TOPICS`, `KT_FAQ` |
| Ảnh loài trong ô tròn Chó / Mèo / Chim… (trang Kiến thức) | `assets/js/data/knowledge-data.js` | `img` trong `KT_SPECIES`, `KT_GROUPS` |
| Mục nào trên menu là link thẳng (không mở mega menu) | `assets/js/data/data.js` | `NAV_ITEMS`: thêm `href` |
| Menu tài khoản trên header (khi đã đăng nhập) | `assets/js/core/layout.js` | `accountHeaderHTML` |
| Các ô thông tin cá nhân: dòng hiện, báo lỗi | `assets/js/pages/account.js` | `CARDS` |
| Mặc định quét QR (ẩn SĐT, hiện khu vực, ẩn họ tên đầy đủ) | `assets/js/pages/account.js` | `QR_DEFAULT` |

## Những gì đã chạy được (frontend)

- **Header:** bấm từng mục để mở mega menu, bấm ra ngoài hoặc nhấn `Esc` để đóng; menu **Hỗ trợ 24/7**.
- **Banner trang chủ phủ kín màn hình (bản thử, dùng GSAP + Observer từ CDN):** đang ở banner mà cuộn / vuốt xuống
  (hoặc phím ↓ PageDown Space) thì nội dung hiện ngay tại chỗ banner (mờ → rõ 0,3 giây, nhích lên 40px trong 0,5 giây),
  banner được gỡ khỏi trang nên cuộn lên không lộ một phần banner. Ở đầu trang mà cuộn / vuốt lên tiếp (phím ↑ PageUp Home)
  thì banner hiện lại. Không tải được GSAP hoặc máy bật "giảm chuyển động" → trang như cũ: header + banner + lối tắt
  vừa đúng 1 màn hình. Trang Đại sứ (`ambassadors.html`) dùng chung hiệu ứng này (thanh số liệu thay cho thanh lối tắt).
  **Gỡ bản thử ở 1 trang:** xóa script nhỏ trong `<head>` và 3 thẻ `<script>` GSAP / `home-fullscreen.js` ở cuối trang đó.
- **Banner:** tự chuyển sau 5 giây, thanh gạch chạy đầy dần, bấm gạch để nhảy slide, rê chuột vào thì dừng.
  Tự dừng nếu máy bật chế độ giảm chuyển động hoặc khi tab bị ẩn.
- **Cơ sở thú y (trang chủ):** chip lọc nhanh + **Bộ lọc** (khu vực, khoảng cách, dịch vụ, loài, giờ mở cửa…).
  Lọc thật trên dữ liệu trong `data.js`; số bộ lọc đang bật hiện trên nút; hiện 4 cơ sở + nút "Xem tất cả".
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
- **Tài khoản (`account.html`, mục Thông tin cá nhân):** menu trái (ảnh, tên, SĐT + các mục; mục chưa làm ghi "Sắp có";
  màn hình ≤ 900px thành hàng tab vuốt ngang). 5 ô: Thông tin cơ bản (ảnh đại diện, họ tên, ngày sinh, giới tính),
  Liên hệ (SĐT đã xác minh, email), Địa chỉ (tỉnh + phường / xã, không có quận / huyện), Người liên hệ khẩn cấp,
  Khi ai đó quét QR PetID (3 công tắc bật / tắt là lưu ngay + khung "Người quét sẽ thấy").
  Bấm **Sửa** → chỉ ô đó thành form, Lưu / Hủy (`Esc` = Hủy), báo lỗi đỏ dưới ô; lưu xong tên / ảnh trên header đổi theo.
  Đổi SĐT phải qua mã OTP (demo: 6 số bất kỳ, "Gửi lại mã" sau 60 giây). Ảnh đại diện được cắt vuông, thu về 192px rồi lưu.
  Chưa đăng nhập → hiện khối "Bạn chưa đăng nhập" + nút Đăng nhập. Không thu số CCCD.
- **Form nhận tin:** kiểm tra định dạng email và ô đồng ý.
- **Petshop:** banner đổi slide, "Mua theo thú cưng" là hàng ô tròn ảnh to trượt ngang (giống Kiến thức), đồng hồ Flash sale,
  tab "Gợi ý hôm nay" + Xem thêm. Bấm 1 loài → trang của loài đó ("Mua sắm cho chó"): thanh Danh mục riêng của loài
  (5 mục + mũi tên kéo ra phần còn lại; bấm để lọc, bấm lại để bỏ; ghi lên link), bộ lọc bên trái
  (Hợp với Milo, độ tuổi, kích cỡ, Freeship, giảm giá). Bản demo mới có sản phẩm mẫu cho Chó; loài khác báo "chưa có sản phẩm mẫu".
  Trang sản phẩm: chọn khối lượng/hương vị, số lượng, thêm vào giỏ.
- **Thất lạc:** lọc theo trạng thái và loài, chuyển Danh sách/Bản đồ, form báo mất 4 bước có kiểm tra ô bắt buộc
  và bản xem trước cập nhật khi gõ, báo "Tôi đã thấy bé", sao chép link, in tờ rơi, đánh dấu "Đã tìm thấy bé".
- **Kiến thức:** bấm "Kiến thức" trên menu → trang chính (không banner): 1 khối (không khung viền) gồm
  "Khám phá theo loài" (ô tròn ảnh 135×135, chỉ ghi tên, trượt ngang; thiếu chỗ thì hiện nút ‹ ›, điện thoại vuốt tay)
  + Bài viết mới; "Dành cho bé nhà bạn" chỉ hiện khi đã đăng nhập, chọn bé → gợi ý bài đúng loài, độ tuổi
  (demo: đăng nhập ở `login.html` hoặc thêm `?dangnhap=1` vào link); hỏi đáp bấm để mở. Trên máy tính khối Loài + Bài viết mới
  giãn kín màn hình (thẻ bài nhỏ cao tối thiểu 150px nên màn hình thấp dưới ~820px phải cuộn nhẹ). Bấm 1 loài → trang loài: thanh chủ đề kiểu "Lối tắt" ở trang chủ, hiện 5 chủ đề, mũi tên nhỏ ở mép dưới
  kéo ra 3 chủ đề còn lại (bấm chủ đề để lọc, bấm lại để bỏ, số bài tính theo loài đang xem); không có chip loài / độ tuổi;
  ghi bộ lọc lên link, "Xem thêm" 8 bài / lần.
  Trang bài viết có mục lục (dính bên phải; màn hình hẹp chuyển lên đầu bài), sản phẩm Petshop liên quan, bài liên quan,
  nút "Bài này có hữu ích?". 15 bài có nhãn "Bài mẫu" và mọi nội dung y tế (thân bài, câu trả lời hỏi đáp) là `[placeholder]`
  chờ bác sĩ thú y MyPet cung cấp.
- Responsive: trên điện thoại các khối tự xếp lại, menu tầng 2 vuốt ngang được.
