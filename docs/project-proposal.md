# Đề xuất dự án — Archstudio

**Môn học:** CSE122 · Phát triển ứng dụng Web
**Sản phẩm:** Archstudio — Hệ thống hỗ trợ giảng dạy và học tập môn Nguyên lý Thiết kế Kiến trúc
**Mã nhóm:** cyberbully
**Phiên bản tài liệu:** 1.0 (viết ngược từ mã nguồn hoàn thiện)

---

## 1. Đặt vấn đề và bối cảnh nghiệp vụ

### 1.1. Bối cảnh

Môn **Nguyên lý Thiết kế Kiến trúc (CSE122)** là môn học lý thuyết gắn chặt với thực hành đồ án. Sinh viên phải:

1. Đọc tài liệu lý thuyết theo chương và ghi nhớ các khái niệm, nguyên lý thiết kế.
2. Quan sát công trình thực tế để hiểu cách lý thuyết được chuyển hóa thành không gian, kết cấu và vật liệu.
3. Tìm hiểu vật liệu: đơn giá, công dụng, độ phù hợp với khí hậu.
4. Phác thảo ý tưởng mặt bằng và viết thuyết minh.
5. Nộp đồ án và nhận phản hồi theo tiêu chí để cải thiện.

Trong thực tế, các hoạt động này diễn ra ở nhiều công cụ rời rạc: bài giảng là file PDF, công trình là thư mục ảnh, vật liệu là bảng tính, bài nộp và điểm trao đổi qua nhiều kênh. Hệ quả là:

- **Sinh viên** khó thấy mối liên hệ giữa bài học — công trình — vật liệu, khó theo dõi hạn nộp và khó hiểu vì sao bài mình bị trừ điểm.
- **Giảng viên** khó quản lý nội dung nhất quán, khó theo dõi tiến độ và mất nhiều thời gian tổng hợp điểm theo tiêu chí.
- **Khoa/Bộ môn** thiếu một nơi kiểm soát tài khoản và chất lượng học liệu (đặc biệt là vật liệu trước khi công bố).

### 1.2. Vấn đề cần giải quyết

Cần một **nền tảng web mô phỏng quy trình dạy–học–đánh giá khép kín**, trong đó dữ liệu học thuật được liên kết bằng mã tham chiếu, phân quyền rõ ràng theo vai trò, và mọi thao tác quan trọng đều có phản hồi trực quan. Đồ án hướng tới việc chứng minh năng lực **phân tích nghiệp vụ + thiết kế giao diện + lập trình front-end thuần** của nhóm trong khuôn khổ môn CSE122.

### 1.3. Định hướng giải pháp

Archstudio cung cấp bốn không gian làm việc độc lập nhưng chia sẻ cùng một nguồn dữ liệu:

- **Khách tham quan** trải nghiệm công khai môn học, công trình mẫu và vật liệu.
- **Sinh viên** học bài, phác thảo ý tưởng trên mặt bằng SVG, dựng mô hình 3D, nộp bài và xem điểm.
- **Giảng viên** quản lý bài giảng/công trình/bài tập, chấm đồ án trực tiếp trên mặt bằng.
- **Quản trị viên** duyệt vật liệu, quản lý tài khoản, giám sát và khôi phục dữ liệu.

---

## 2. Mục tiêu hệ thống

### 2.1. Mục tiêu tổng quát

Xây dựng một website front-end hoàn chỉnh, **chạy trực tiếp trên trình duyệt không cần backend**, mô phỏng đầy đủ vòng đời nghiệp vụ của một môn học kiến trúc: từ chuẩn bị học liệu, học tập, thực hành thiết kế, nộp bài, chấm điểm đến quản trị dữ liệu.

### 2.2. Mục tiêu cụ thể

| Mã | Mục tiêu | Cách hệ thống đáp ứng |
|---|---|---|
| MT1 | Liên kết học liệu thành mạch học tập | Bài giảng `projectRefId` → công trình; công trình `materialsUsed[]` → vật liệu; vật liệu hiển thị qua hotspot mặt cắt |
| MT2 | Cho phép sinh viên thực hành thiết kế | Concept Studio 3 bước với mặt bằng SVG bám lưới, Trợ lý quy tắc 10 luật |
| MT3 | Số hóa quy trình nộp – chấm – phản hồi | Bài tập có `criteria[]`; bài nộp lưu `criteriaScores`, `totalScore`, `feedback`, `pins` |
| MT4 | Phân quyền chặt chẽ theo vai trò | `requireAuth`/`requireRole`/`requireGuest`, trang `403` khi sai quyền, sidebar riêng |
| MT5 | Kiểm soát chất lượng học liệu | Duyệt vật liệu `pending` → `approved`; trạng thái `draft/published/archived` |
| MT6 | Trực quan hóa công trình | Viewer 4 tab (Phối cảnh 3D, Mặt cắt 3D, Mặt bằng CAD, Bảng thông số); Studio 3D và dự toán |
| MT7 | Đảm bảo trải nghiệm nhất quán | Layout dùng chung, skeleton/empty/error, toast, responsive, hỗ trợ bàn phím |
| MT8 | Minh bạch dữ liệu phục vụ kiểm thử | Evidence Drawer, audit log, xuất/nhập `db.json`, thanh trạng thái `?states=1` |

### 2.3. Yêu cầu phi chức năng

- **Không build**: chỉ HTML/CSS/JS thuần, ES Modules, không bundler.
- **Hiệu năng**: dữ liệu seed nhỏ, thao tác có độ trễ mô phỏng 300 ms; SVG tái sử dụng theo khóa khi kéo khối.
- **Tương thích**: trình duyệt hiện đại, responsive từ mobile đến desktop.
- **Truy cập (a11y)**: skip-link, `aria-*`, focus, `aria-live`, thao tác bàn phím, escape để đóng lớp phủ.
- **An toàn cơ bản**: `escapeHtml` trước khi chèn chuỗi người dùng vào `innerHTML`; không lưu mật khẩu trong audit log; session loại bỏ trường `password`.

---

## 3. Phạm vi dự án

### 3.1. In-scope (đã hiện thực trong mã nguồn)

| Nhóm | Chức năng trong phạm vi |
|---|---|
| Xác thực & phiên | Đăng nhập email/mật khẩu, 4 nút tài khoản mẫu, đăng ký Sinh viên/Khách, đăng xuất, cập nhật phiên, lưu đường dẫn quay lại, chuyển hướng theo vai trò |
| Khách | Tổng quan môn học + lộ trình chương, gallery công trình có tìm/lọc + lightbox, viewer 3D/CAD, thư viện vật liệu đã duyệt với 4 hotspot mặt cắt |
| Sinh viên | Dashboard tiến độ/hạn nộp/điểm, đọc bài giảng và đánh dấu hoàn thành, gallery có ghi chú cá nhân, Concept Studio (3 bước + trợ lý quy tắc), Studio 3D & dự toán, chọn bài tập – đính kèm concept – nộp bài – xem lịch sử chấm |
| Giảng viên | Dashboard thống kê & hàng đợi chấm, CRUD bài giảng (liên kết công trình, đổi trạng thái), CRUD công trình (nhiều URL ảnh, chọn vật liệu, chỉnh pin trên viewer), CRUD bài tập (hạn nộp, tiêu chí động, tổng điểm), chấm đồ án theo tiêu chí + pin chú thích, Studio 3D |
| Quản trị | Dashboard thống kê/phân bố vai trò/kiểm kê dữ liệu + Reset DB, CRUD tài khoản (đổi vai trò, khóa/mở, bảo vệ tài khoản đang đăng nhập), CRUD vật liệu (duyệt, sửa giá/thông số, lưu trữ/khôi phục) |
| Dùng chung | Layout header/sidebar/footer, trang hồ sơ, 403/404, skeleton/empty/error, toast, Evidence Drawer, xuất/nhập `db.json`, thanh kiểm thử `?states=1` |
| Dữ liệu | Mock API 7 entity, seed `db.json`, `localStorage` + `sessionStorage`, audit log |

### 3.2. Out-of-scope (không có trong mã nguồn)

- **Backend thật, cơ sở dữ liệu quan hệ, REST API thật** — hiện chỉ mô phỏng bằng Mock API và `localStorage`.
- **Xác thực bảo mật thật** — mật khẩu lưu dạng rõ, không hash, không JWT/OAuth, không phân quyền phía server.
- **Upload tệp thật** — ảnh công trình nhập bằng URL; bài giảng dùng PDF tĩnh trong `assets/docs/lectures`.
- **Thanh toán, đặt lịch, chat/thông báo thời gian thực, email** — không có.
- **Trình soạn thảo 3D tự phát triển** — Studio 3D dùng Three.js qua CDN, cần Internet, cấu hình chỉ lưu trong phiên Studio.
- **Quản lý nhiều môn học/đa lớp** — dữ liệu gắn với một môn CSE122.
- **Ứng dụng di động native** — chỉ web responsive.
- **Xuất PDF/DOCX báo cáo chính thức** — chỉ có xuất SVG (viewer) và xuất dự toán trong Studio 3D.
- **Quên mật khẩu, xác thực email, 2FA** — không có.

---

## 4. Phân tích nhóm người dùng và luồng nghiệp vụ chính

### 4.1. Khách tham quan (Visitor)

**Đặc điểm:** người chưa đăng nhập hoặc tài khoản vai trò `visitor`. Chỉ xem nội dung công khai.

**Quyền truy cập:** `index.html`, `login.html`, `register.html`, ba màn hình `visitor-*`; có thể xem `profile.html` khi đã đăng nhập vai trò Khách.

**Luồng nghiệp vụ chính:**

1. Vào trang chủ, chọn "Khám phá với tư cách Khách" hoặc đăng nhập.
2. Xem **Tổng quan môn học**: số chương đã công bố, lộ trình 7 chương, mở chi tiết bài giảng và công trình tham chiếu.
3. Mở **Công trình mẫu**: tìm theo tên, lọc phong cách/diện tích, mở lightbox nhiều ảnh, xem thông số/vật liệu/vị trí, mở viewer 3D/CAD ở chế độ chỉ đọc.
4. Mở **Thư viện vật liệu**: chỉ thấy vật liệu `approved`; tương tác 4 hotspot trên mặt cắt (mái, tường, sàn, kính) để xem giá, công dụng, độ phù hợp khí hậu.
5. Đăng ký tài khoản mới (chỉ chọn Sinh viên hoặc Khách) hoặc đăng nhập.

**Ràng buộc:** Khách không vào được Studio 3D, không truy cập khu vực Sinh viên/Giảng viên/Admin; cố truy cập sẽ bị chuyển tới `403.html`.

### 4.2. Sinh viên (Student)

**Đặc điểm:** người học, cần theo dõi tiến độ và nộp đồ án.

**Quyền truy cập:** toàn bộ màn hình `student-*` + `profile.html`; xem được nội dung công khai.

**Luồng nghiệp vụ chính:**

1. **Đăng nhập** → Dashboard: xem tiến độ học, bài tập sắp đến hạn, các bài đã nộp gần đây và điểm mới nhất.
2. **Học bài giảng**: chọn bài `published`, đọc nội dung/tài liệu PDF, đánh dấu hoàn thành, mở gallery công trình tham chiếu.
3. **Quan sát công trình**: lọc theo phong cách/diện tích, mở lightbox, xem viewer 3D/CAD (chế độ có bộ chọn tầng), lưu **ghi chú cá nhân** theo từng công trình.
4. **Phác thảo Concept** theo 3 bước: đặt tên + ý tưởng → chọn phong cách + vật liệu đã duyệt → bố trí mặt bằng SVG (thêm/kéo/resize khối, bám lưới, chạy Trợ lý quy tắc) → lưu và mở lại.
5. **Studio 3D & dự toán**: dựng mô hình nhà, tách tầng, X-ray, so sánh 3 phương án A/B/C, xem bảng dự toán vật tư.
6. **Nộp bài**: chọn bài tập, xem tiêu chí và hạn nộp, đính kèm Concept, viết thuyết minh, nộp bài mới; xem lịch sử nộp và **điểm theo từng tiêu chí** sau khi được chấm.
7. Cập nhật hồ sơ cá nhân.

**Ràng buộc:** chỉ thấy bài giảng `published`; chỉ chọn được vật liệu `approved`; bài nộp mới ở trạng thái `pending` cho đến khi Giảng viên chấm.

### 4.3. Giảng viên (Lecturer)

**Đặc điểm:** người phụ trách nội dung và đánh giá.

**Quyền truy cập:** toàn bộ màn hình `teacher-*` + `profile.html`.

**Luồng nghiệp vụ chính:**

1. **Dashboard**: thống kê bài giảng, công trình, bài tập, bài nộp, điểm trung bình; hàng đợi bài chờ chấm.
2. **Quản lý bài giảng**: thêm/sửa/xóa, liên kết công trình minh họa, chuyển `draft`/`published`/`archived`, tìm kiếm và lọc.
3. **Quản lý công trình**: thêm/sửa/xóa, nhập nhiều URL ảnh, chọn vật liệu, công bố/lưu nháp/lưu trữ, tìm/lọc phong cách; mở viewer và **chỉnh pin chú thích** trên mặt bằng.
4. **Xây dựng bài tập**: thêm/sửa/xóa, đặt hạn nộp, thêm/xóa tiêu chí động (`name`, `maxScore`), kiểm tra tổng điểm (thang 100).
5. **Chấm đồ án**: chọn bài nộp, xem mặt bằng SVG chỉ đọc kèm bảng **Chuẩn kỹ thuật** và pin, nhập điểm từng tiêu chí, nhận xét, tổng điểm tự tính, lưu trạng thái `graded`.
6. **Studio 3D & dự toán** (dùng chung với Sinh viên).
7. Cập nhật hồ sơ cá nhân.

### 4.4. Quản trị viên (Admin)

**Đặc điểm:** người vận hành hệ thống, không can thiệp nội dung học thuật chuyên môn.

**Quyền truy cập:** toàn bộ màn hình `admin-*` + `profile.html`.

**Luồng nghiệp vụ chính:**

1. **Dashboard**: thống kê toàn hệ thống, phân bố người dùng theo 4 vai trò, tình trạng dữ liệu, kiểm kê số bản ghi từng entity; **Reset DB** kèm hộp thoại cảnh báo.
2. **Quản lý người dùng**: CRUD tài khoản, đổi vai trò, khóa/mở khóa, tìm kiếm, lọc vai trò/trạng thái; kiểm tra email trùng; **bảo vệ tài khoản đang đăng nhập** (không tự khóa/xóa/đổi vai trò) và cập nhật phiên sau khi sửa.
3. **Quản lý vật liệu**: CRUD vật liệu, **duyệt `pending` → `approved`**, sửa đơn giá/thông số, lưu trữ/khôi phục (`archived` → `pending`), tìm kiếm và lọc loại/trạng thái.
4. Cập nhật hồ sơ cá nhân.

**Ràng buộc:** tài khoản bị khóa không đăng nhập được; Reset DB ghi đè mọi thay đổi của 7 entity; xóa bản ghi không tự động xóa dữ liệu tham chiếu (giao diện cảnh báo trước).

### 4.5. Ma trận quyền truy cập màn hình

| Khu vực | Khách | Sinh viên | Giảng viên | Admin |
|---|:--:|:--:|:--:|:--:|
| Trang chủ, đăng nhập, đăng ký | ✓ | ✓ | ✓ | ✓ |
| Ba màn hình `visitor-*` | ✓ | ✓ | ✓ | ✓ |
| Sáu màn hình `student-*` | ✗ | ✓ | ✗ | ✗ |
| Sáu màn hình `teacher-*` | ✗ | ✗ | ✓ | ✗ |
| Ba màn hình `admin-*` | ✗ | ✗ | ✗ | ✓ |
| Hồ sơ cá nhân | ✓* | ✓ | ✓ | ✓ |
| Studio 3D | ✗ | ✓ | ✓ | ✗ |

`*` Khách chỉ vào hồ sơ khi đã đăng nhập bằng tài khoản vai trò Khách.

---

## 5. Kiến trúc công nghệ

### 5.1. Sơ đồ tầng

```text
┌─────────────────────────────────────────────────────────────┐
│ Lớp trình bày (25 trang HTML + 12 tệp CSS)                   │
│  - 4 bộ giao diện: visitor.css, student.css, teacher.css,    │
│    admin.css + global/components/layout/states/graphics      │
│  - Layout dùng chung: header, sidebar, footer, menu mobile   │
└──────────────────────────┬──────────────────────────────────┘
                           │ ES Modules
┌──────────────────────────▼──────────────────────────────────┐
│ Lớp nghiệp vụ (assets/js/{visitor,student,teacher,admin})    │
│  - auth.js: phiên, phân quyền, chuyển hướng                  │
│  - forms.js: validation; ui.js/utils.js: helper giao diện    │
│  - ui/*: viewer, concept-editor, rule-helper, review, drawer │
│  - graphics/*: SVG, CAD, 3D scene, pins                      │
└──────────────────────────┬──────────────────────────────────┘
                           │ gọi 6 hàm facade
┌──────────────────────────▼──────────────────────────────────┐
│ Lớp dữ liệu: api.js (facade)                                 │
│  - core/store.js: kho dữ liệu, migration, import/export      │
│  - core/schema.js, validators.js, sanitize.js, audit.js      │
│  - core/storage.js: localStorage theo phiên bản              │
└──────────────────────────┬──────────────────────────────────┘
                           │
┌──────────────────────────▼──────────────────────────────────┐
│ Lưu trữ: localStorage (archstudio_database_v1)               │
│          sessionStorage (archstudio_session)                 │
│          Seed: data/db.json (fetch lần đầu)                  │
└─────────────────────────────────────────────────────────────┘
```

### 5.2. Quyết định kiến trúc quan trọng

1. **Facade `api.js`** giữ 6 chữ ký ổn định, cho phép thay tầng lưu trữ mà không sửa 25 trang.
2. **Bản sao sâu** (`clone`) khi trả dữ liệu, tránh module sửa nhầm đối tượng nội bộ.
3. **`initializationPromise`** đảm bảo seed chỉ tải một lần trong phiên module.
4. **Schema hóa trước khi ghi**: `schema.js` + `validators.js` chuẩn hóa dữ liệu, `sanitize.js` làm sạch chuỗi.
5. **Audit log** ghi lại thao tác thay đổi (tác nhân, vai trò, hành động, đối tượng, diff) và không chứa mật khẩu.
6. **Mặt bằng SVG** dùng `viewBox="0 0 1000 600"`, tọa độ khối theo phần trăm 0–100; kéo chỉ cập nhật `x/y/width/height`, không dựng lại DOM.
7. **Lưới snap** tính từ `systemConfig.canvasGridSizePx` (mặc định 20px) và kích thước thật của SVG qua `ResizeObserver`.
8. **Studio 3D chạy trong iframe** (`studio3d/index.html`) để CSS/Tailwind của thư viện 3D không xung đột với CSS chính.

### 5.3. Công nghệ và thư viện

| Thành phần | Công nghệ | Ghi chú |
|---|---|---|
| Đánh dấu | HTML5 | `data-layout`, `data-sidebar`, `data-role` |
| Giao diện | CSS3 thuần | Custom properties, grid/flex, media query |
| Logic | JavaScript ES Modules | Không framework, không build |
| Dữ liệu | Mock API + `localStorage` | `data/db.json` là seed |
| Phiên | `sessionStorage` | Khóa `archstudio_session` |
| Đồ họa | SVG (tự sinh) | Mặt bằng, CAD, mặt cắt, pin |
| 3D | Three.js + Tailwind (CDN) | Chỉ trong `studio3d/`, cần Internet |

---

## 6. Cấu trúc dữ liệu sử dụng

### 6.1. Sơ đồ quan hệ

```text
users (4)
  ├──< concepts (6)            concepts.userId
  ├──< assignments (5)         assignments.createdBy
  └──< submissions (5)         submissions.userId

lessons (7)  ──projectRefId──>  projects (6)
projects (6) ──materialsUsed[]──> materials (8)
concepts (6) ──materials[]──>    materials (8)
projects (6) ──< submissions    submissions.conceptRef (mã concept)
assignments (5) ──< submissions submissions.assignmentId
```

### 6.2. Đặc tả trường chính

**users**

| Trường | Kiểu | Mô tả |
|---|---|---|
| `id` | string | `usr-00x` |
| `role` | enum | `visitor` / `student` / `teacher` / `admin` |
| `name`, `email`, `password` | string | Email dùng đăng nhập, không phân biệt hoa/thường |
| `avatar` | string | Đường dẫn SVG trong `assets/images/avatars/` |
| `status` | enum | `active` / `disabled` |

**lessons**: `title`, `category`, `summary`, `content`, `documentUrl` (PDF), `projectRefId`, `createdBy`, `status`.

**projects**: `name`, `style`, `area` (m²), `location`, `photos[]`, `materialsUsed[]`, `pins[]`, `status`.

**concepts**: `userId`, `title`, `style`, `idea`, `blocks[]` (`type`, `label`, `x`, `y`, `w`, `h`, `color`), `materials[]` (ID vật liệu đã duyệt), `status`.

**materials**: `name`, `type`, `use`, `price`, `unit`, `climateSuitability`, `note`, `status`.

**assignments**: `title`, `description`, `deadline`, `criteria[]` (`name`, `maxScore`), `createdBy`.

**submissions**: `userId`, `assignmentId`, `conceptRef`, `fileUrl`, `note`, `criteriaScores[]` (`criterion`, `score`, `comment`), `totalScore`, `feedback`, `pins[]` (thêm khi Giảng viên chú thích), `status`.

### 6.3. Quy ước trạng thái

| Entity | Giá trị hợp lệ |
|---|---|
| lessons, projects | `draft`, `published`, `archived` |
| materials | `pending`, `approved`, `archived` |
| concepts | `draft`, `submitted` |
| submissions | `pending`, `graded` |
| users | `active`, `disabled` |

### 6.4. Cấu hình hệ thống (`systemConfig`)

| Khóa | Giá trị seed | Ý nghĩa |
|---|---|---|
| `canvasGridSizePx` | 20 | Bước lưới snap của mặt bằng Concept Studio |
| `rubricTotalPoints` | 100 | Thang điểm chuẩn của bài tập |
| `allowGuestGallery` | true | Cho phép khách xem gallery |
| `allowGuestXray` | false | Không cho khách dùng lớp X-ray |
| `requireMaterialApproval` | true | Vật liệu phải `approved` mới hiển thị công khai |

---

## 7. Tiêu chí nghiệm thu tóm tắt

1. Bốn vai trò đăng nhập được bằng tài khoản mẫu và vào đúng trang đích.
2. Truy cập sai quyền bị chặn bởi `requireRole` và chuyển tới `403.html` có thông tin `required`/`actual`.
3. Mọi danh sách có đủ ba trạng thái tải/trống/lỗi và thao tác ghi có phản hồi (toast/alert/loading).
4. Vòng đời bài nộp chạy trọn: Sinh viên nộp `pending` → Giảng viên chấm `graded` → Sinh viên thấy điểm từng tiêu chí.
5. Vật liệu `pending` không xuất hiện công khai cho đến khi Admin duyệt.
6. Concept lưu và mở lại đúng khối, phong cách, vật liệu; Trợ lý quy tắc phản ánh đúng vi phạm.
7. Reset DB khôi phục đúng seed và dashboard cập nhật ngay.
