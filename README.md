# Archstudio

**Archstudio** là website mô phỏng hệ thống hỗ trợ giảng dạy và học tập môn **Nguyên lý Thiết kế Kiến trúc (CSE122)**. Sản phẩm phục vụ bốn nhóm người dùng — **Khách tham quan, Sinh viên, Giảng viên và Quản trị viên** — trong cùng một môi trường: tra cứu bài giảng, quan sát công trình mẫu, tìm hiểu vật liệu, phác thảo ý tưởng mặt bằng, nộp và chấm đồ án, cũng như quản trị dữ liệu hệ thống.

> Đồ án môn học **CSE122 – Phát triển ứng dụng Web**. Mã nhóm: `cyberbully`. Tên thư mục kỹ thuật và tiền tố dữ liệu mẫu vẫn dùng nhãn nội bộ `ArchStudio`.

**🌐 Chạy thử trực tuyến (GitHub Pages):** <https://cse122-cyberbully-team.github.io/cse122-archstudio3d-cyberbully/>

**📦 Mã nguồn:** <https://github.com/Mnd2007/cse122-archstudio3d-cyberbully> (nhánh tích hợp `dev`)

---

## 1. Giới thiệu tổng quan

### 1.1. Mục tiêu bài toán

Sinh viên kiến trúc phải đọc nhiều tài liệu lý thuyết, quan sát công trình thực tế, hiểu vật liệu và liên tục nộp đồ án thiết kế để được nhận xét. Quy trình này thường phân tán: bài giảng nằm trong file PDF, công trình minh họa nằm trong thư mục ảnh, vật liệu ghi trong bảng tính, còn bài nộp và điểm số trao đổi qua nhiều kênh khác nhau. Giảng viên khó theo dõi tiến độ, còn sinh viên khó liên kết giữa lý thuyết — công trình — vật liệu — bài tập.

Archstudio giải quyết bài toán đó bằng **một không gian web duy nhất**, trong đó:

- Nội dung học tập (bài giảng, công trình mẫu, vật liệu) được **liên kết với nhau bằng mã tham chiếu** thay vì nằm rời rạc.
- Sinh viên vừa học, vừa thực hành phác thảo mặt bằng, vừa nộp bài và xem phản hồi theo **từng tiêu chí đánh giá**.
- Giảng viên quản lý nội dung, xây dựng bài tập có thang điểm, và chấm đồ án trực tiếp trên **mặt bằng SVG chỉ đọc kèm chú thích**.
- Quản trị viên kiểm soát tài khoản, phân quyền và **duyệt vật liệu** trước khi vật liệu xuất hiện công khai.

### 1.2. Điểm nổi bật của sản phẩm

| Nhóm tính năng | Mô tả ngắn |
|---|---|
| Bốn vai trò, bốn không gian | Khách, Sinh viên, Giảng viên, Admin có sidebar, dashboard, quyền truy cập riêng. |
| Học theo công trình | Bài giảng tham chiếu công trình mẫu; công trình gắn vật liệu; vật liệu gắn hotspot mặt cắt. |
| Quiz ôn tập | Ngân hàng câu hỏi theo từng chương, quiz tổng ôn 100 câu, chấm ngay, giải thích đáp án và lưu kết quả theo tài khoản. |
| Concept Studio | Phác thảo mặt bằng SVG theo lưới, kéo–thả, đổi kích thước và **Trợ lý quy tắc 10 luật**. |
| Chấm đồ án có cấu trúc | Thang điểm theo tiêu chí, tổng điểm tự tính, nhận xét và **pin chú thích** trên mặt bằng. |
| Studio 3D & dự toán | Mô hình nhà 3D, tách tầng, X-ray, khung giàn giáo, so sánh 3 phương án A/B/C, bảng dự toán vật tư. |
| Kiểm chứng dữ liệu | Evidence Drawer, audit log, xuất/nhập `db.json`, thanh kiểm thử trạng thái giao diện. |

### 1.3. Công nghệ sử dụng

- **HTML5** ngữ nghĩa, **CSS3** thuần với CSS custom properties và media query.
- **JavaScript ES Modules** thuần (`type="module"`), không framework, không bundler, không bước build.
- **Mock API** mô phỏng độ trễ mạng, dữ liệu seed từ `data/db.json`, lưu trạng thái bằng `localStorage`.
- **Session** đăng nhập bằng `sessionStorage`.
- **SVG** cho mặt bằng Concept Studio, mặt bằng CAD, mặt cắt và viewer công trình.
- **Three.js + Tailwind qua CDN** cho ứng dụng 3D nhúng trong Studio 3D (cần Internet).
- Không sử dụng React, Vue, Bootstrap hay Tailwind trong mã nguồn chính; Tailwind chỉ xuất hiện bên trong iframe Studio 3D.

---

## 2. Cây thư mục dự án

```text
archstudio-3d/
├── index.html                      # Trang chủ công khai (G01)
├── login.html                      # Đăng nhập (G02)
├── register.html                   # Đăng ký Sinh viên / Khách (G03)
├── profile.html                    # Hồ sơ cá nhân (G04)
├── 403.html                        # Không có quyền truy cập (G05)
├── 404.html                        # Không tìm thấy trang (G06)
├── __shot.html                     # Tiện ích chụp màn hình nội bộ (không phải màn hình nghiệp vụ)
│
├── visitor-course-overview.html    # Khách · Tổng quan môn học (V01)
├── visitor-project-gallery.html    # Khách · Công trình mẫu (V02)
├── visitor-material-library.html   # Khách · Thư viện vật liệu (V03)
│
├── student-dashboard.html          # Sinh viên · Tổng quan học tập (S01)
├── student-lesson-view.html        # Sinh viên · Học bài giảng (S02)
├── student-review.html             # Sinh viên · Ôn tập quiz theo chương & tổng ôn
├── student-project-gallery.html    # Sinh viên · Gallery công trình (S03)
├── student-concept-studio.html     # Sinh viên · Concept Studio (S04)
├── student-assignment-do.html      # Sinh viên · Bài tập & nộp bài (S05)
├── student-3d-studio.html          # Sinh viên · Studio 3D & dự toán (S06)
│
├── teacher-dashboard.html          # Giảng viên · Tổng quan giảng dạy (T01)
├── teacher-lesson-manage.html      # Giảng viên · Quản lý bài giảng (T02)
├── teacher-project-manage.html     # Giảng viên · Quản lý công trình (T03)
├── teacher-assignment-build.html   # Giảng viên · Xây dựng bài tập (T04)
├── teacher-review.html             # Giảng viên · Chấm đồ án (T05)
├── teacher-3d-studio.html          # Giảng viên · Studio 3D & dự toán (T06)
│
├── admin-dashboard.html            # Admin · Tổng quan hệ thống (A01)
├── admin-user-management.html      # Admin · Quản lý người dùng (A02)
├── admin-material-management.html  # Admin · Quản lý vật liệu (A03)
│
├── studio3d/                       # Ứng dụng 3D gốc, chạy trong iframe
│   ├── index.html
│   ├── style.css
│   └── script.js                   # Dựng cảnh, tách tầng, X-ray, dự toán vật tư
│
├── assets/
│   ├── css/                        # 11 tệp
│   │   ├── global.css              # Reset, biến màu, typography, tiện ích
│   │   ├── components.css          # Button, form, badge, card, dialog, table
│   │   ├── layout.css              # Header, sidebar, footer, app-layout
│   │   ├── visitor.css             # Giao diện Khách
│   │   ├── student.css             # Giao diện Sinh viên
│   │   ├── teacher.css             # Giao diện Giảng viên
│   │   ├── admin.css               # Giao diện Quản trị
│   │   ├── graphics.css            # SVG, viewer, CAD, pin
│   │   ├── states.css              # Skeleton, empty, error, toast
│   │   ├── studio3d.css            # Khung nhúng Studio 3D
│   │   └── responsive.css          # Điểm ngắt responsive dùng chung
│   │
│   ├── docs/lectures/              # module-1.pdf … module-7.pdf
│   │
│   ├── images/
│   │   ├── avatars/                # admin.svg, student.svg, teacher.svg, visitor.svg
│   │   └── projects/               # 4 công trình × (phối cảnh + chi tiết) = 8 SVG
│   │
│   └── js/                         # 70 module (studio3d/script.js nằm trong studio3d/)
│       ├── api.js                  # Facade Mock API (getAll/getById/create/update/remove/reset)
│       ├── auth.js                 # Đăng nhập, phiên, requireAuth/requireRole/requireGuest
│       ├── layout.js               # Lắp header/sidebar/footer theo data-layout
│       ├── forms.js                # Quy tắc kiểm tra form, validation blur/input
│       ├── ui.js                   # Skeleton, empty, error, loading, field error
│       ├── utils.js                # escapeHtml, formatCurrency/Date, query, debounce
│       ├── home.js                 # Trang chủ: nút demo & công trình nổi bật
│       │
│       ├── core/                   # Tầng dữ liệu
│       │   ├── store.js            # Kho dữ liệu, migration, import/export
│       │   ├── schema.js           # Chuẩn hóa schema
│       │   ├── validators.js       # Kiểm tra trường trước khi ghi
│       │   ├── storage.js          # localStorage theo phiên bản
│       │   ├── audit.js            # Nhật ký thay đổi
│       │   ├── sanitize.js         # Làm sạch dữ liệu nhập
│       │   ├── scope.js            # Page scope, event delegation, cleanup
│       │   ├── merge.js            # Merge-on-seed khi nhập db.json
│       │   ├── rules.js            # 10 luật đánh giá mặt bằng
│       │   ├── blocks.js           # Loại khối chức năng mặc định
│       │   ├── geometry.js         # Hình học mặt bằng
│       │   └── constants.js        # Hằng số dùng chung
│       │
│       ├── graphics/               # Đồ họa SVG / 3D
│       │   ├── scene.js            # Dựng cảnh 3D
│       │   ├── camera3d.js         # Camera quỹ đạo
│       │   ├── orbit.js            # Điều khiển xoay
│       │   ├── cutaway3d.js        # Mặt cắt 3D
│       │   ├── houseSvg.js         # Phối cảnh SVG
│       │   ├── conceptPlan.js      # Mặt bằng Concept (viewBox 1000×600)
│       │   ├── cadPlan.js          # Mặt bằng CAD
│       │   ├── cadSymbols.js       # Ký hiệu CAD
│       │   ├── pins.js             # Pin chú thích
│       │   ├── svg.js              # Helper tạo SVG
│       │   ├── geometry.js         # Hình học đồ họa
│       │   └── color.js            # Bảng màu vật liệu
│       │
│       ├── ui/                     # Thành phần giao diện dùng chung
│       │   ├── screens.js          # Router trạng thái màn hình
│       │   ├── layout-nav.js       # Bảng link navbar/sidebar theo vai trò
│       │   ├── layout-sidebar.js   # Render sidebar
│       │   ├── view-state.js       # Developer State Bar (?states=1)
│       │   ├── viewer.js           # Viewer 4 tab (3D / Mặt cắt / CAD / Thông số)
│       │   ├── viewer-stage3d.js   # Sân khấu 3D
│       │   ├── viewer-controls.js  # Điều khiển camera
│       │   ├── viewer-specs.js     # Bảng thông số & vật liệu
│       │   ├── concept-editor.js   # Kéo–thả, snap, resize khối
│       │   ├── rule-helper.js      # Trợ lý quy tắc
│       │   ├── review-plan.js      # Mặt bằng chỉ đọc + Chuẩn kỹ thuật + pin
│       │   ├── review-form.js      # Form nhập điểm theo tiêu chí
│       │   ├── review-templates.js # Template danh sách bài nộp
│       │   ├── submission-templates.js
│       │   ├── project-filters.js  # Lọc công trình dùng chung
│       │   ├── project-admin-templates.js
│       │   ├── drawer.js           # Evidence Drawer
│       │   ├── transfer.js         # Xuất/Nhập db.json
│       │   ├── verification.js     # Nạp tầng kiểm chứng
│       │   └── toast.js            # Toast layer
│       │
│       ├── modules/                # Tính năng dùng chung
│       │   ├── lesson-quiz.js      # Chấm quiz ngay, lưu kết quả localStorage
│       │   └── quiz-bank/          # Ngân hàng câu hỏi 7 chương + quiz tổng ôn 100 câu
│       │
│       ├── visitor/                # course.js, projects.js, materials.js
│       ├── student/                # main.js, lessons.js, review.js, lesson-flashcard.js,
│       │                           # gallery.js, concept-studio.js, assignments.js, storage.js
│       ├── teacher/                # main.js, lessons-manage.js, projects-manage.js,
│       │                           # assignments-build.js, review.js, project-drawing.js
│       ├── admin/                  # main.js, users-manage.js, materials-manage.js
│       └── studio3d/main.js        # Chặn truy cập theo data-role, offline, fullscreen
│
├── data/
│   └── db.json                     # Seed: meta, systemConfig, auditLogs + 7 entity
│
├── docs/
│   ├── project-proposal.md         # Đề xuất dự án (đặt vấn đề, phạm vi, kiến trúc)
│   ├── team-assignment.md          # Phân công & quy ước làm việc nhóm
│   └── screen-list.md              # Kiểm kê toàn bộ màn hình/modal/trạng thái
│
└── design/
    └── figma-link.txt              # Placeholder link thiết kế + danh sách frame
```

---

## 3. Cài đặt và chạy demo cục bộ

Ứng dụng **không có bước build và không cần `npm install`**. Chỉ cần một web server tĩnh phục vụ đúng MIME (`text/javascript` cho `.js`, `application/json` cho `.json`).

### Cách 1 — VS Code + Live Server

1. Mở **thư mục gốc** `archstudio-3d/` trong VS Code (thư mục chứa `index.html`, `assets/`, `data/`).
2. Cài extension **Live Server**.
3. Chuột phải `index.html` → **Open with Live Server**.
4. Truy cập `http://127.0.0.1:5500/`.

### Cách 2 — Server tĩnh bằng dòng lệnh

Chạy tại thư mục gốc rồi mở `http://127.0.0.1:4174/`:

```bash
# Python 3
python -m http.server 4174 --bind 127.0.0.1

# Node.js
npx --yes serve -l 4174 .

# PHP
php -S 127.0.0.1:4174
```

> **Không mở bằng `file://`.** ES Modules, `fetch('data/db.json')` và các đường dẫn tương đối `assets/...` cần được phục vụ qua HTTP. Studio 3D (S06/T06) cần **Internet** để tải Three.js và Tailwind từ CDN.

### Tài khoản trải nghiệm

Bốn tài khoản dùng chung mật khẩu **`Arch@123`**. Trang `index.html` và `login.html` có nút chọn nhanh từng vai trò.

| Vai trò | Họ tên | Email | Mật khẩu | Trang sau đăng nhập |
|---|---|---|---|---|
| Khách tham quan | Lê Minh Anh | `visitor@archstudio.vn` | `Arch@123` | `visitor-course-overview.html` |
| Sinh viên | Trần Quốc Bảo | `student@archstudio.vn` | `Arch@123` | `student-dashboard.html` |
| Giảng viên | TS. Ngô Thanh Hải | `teacher@archstudio.vn` | `Arch@123` | `teacher-dashboard.html` |
| Quản trị viên | Phạm Thu Hà | `admin@archstudio.vn` | `Arch@123` | `admin-dashboard.html` |

Mật khẩu lưu dạng rõ trong `data/db.json` chỉ nhằm mục đích demo môn học, **không dùng cho hệ thống thật**.

### Khôi phục dữ liệu sạch

Trong giao diện Admin bấm **Reset DB** (A01). Nếu cần xóa cả tiến độ học và ghi chú cá nhân, chạy trong DevTools:

```js
localStorage.removeItem('archstudio_database_v1');
localStorage.removeItem('archstudio_db_version');
localStorage.removeItem('archstudio_lesson_progress_v1');
localStorage.removeItem('archstudio_project_notes_v1');
sessionStorage.clear();
location.reload();
```

---

## 4. Phân công thành viên

| STT | Họ và tên | MSSV | Phần việc phụ trách | Tài liệu liên quan |
|---:|---|---|---|---|
| 1 | Dương Minh Nhật | 2551261062 | Giao diện **Khách & dùng chung**: trang chủ, đăng nhập, đăng ký, hồ sơ, 403/404, ba màn hình Khách, layout/header/sidebar, Evidence Drawer, Developer State Bar | [screen-list.md · Khách & chung](docs/screen-list.md), [figma-link.txt](design/figma-link.txt) |
| 2 | Nguyễn Việt Hoàng | 2551261031 | Giao diện **Sinh viên**: dashboard, bài giảng, gallery, Concept Studio, bài tập & nộp bài, Studio 3D (S06) | [screen-list.md · Sinh viên](docs/screen-list.md), [project-proposal.md](docs/project-proposal.md) |
| 3 | Nguyễn Tuấn Phi | 2551261066 | Giao diện **Giảng viên & Admin**: 6 màn hình Giảng viên, 3 màn hình Admin, viewer 3D/CAD, chấm đồ án, tích hợp `studio3d/` | [screen-list.md · Giảng viên/Admin](docs/screen-list.md), [team-assignment.md](docs/team-assignment.md) |

Chi tiết phân công theo giai đoạn và quy ước Git xem tại [docs/team-assignment.md](docs/team-assignment.md).

---

## 5. Liên kết & Tài liệu dự án

### Liên kết chính thức

| Hạng mục | Đường dẫn |
|---|---|
| **GitHub Repository** | <https://github.com/Mnd2007/cse122-archstudio3d-cyberbully> |
| **Figma Design** | <https://www.figma.com/design/UX7LfjvwPFbe0W7r7UCE58/ArchStudio---CSE122---Cyberbully?node-id=5-8305&t=YM72XPeNgY9ZT447-0> |
| **Live Demo** | `[Chưa triển khai — dán URL GitHub Pages / Vercel / Netlify tại đây]` |

### Tài liệu nội bộ

| Tài liệu | Nội dung |
|---|---|
| [docs/project-proposal.md](docs/project-proposal.md) | Đặt vấn đề, mục tiêu, phạm vi In-scope/Out-of-scope, 4 nhóm người dùng, luồng nghiệp vụ, kiến trúc công nghệ và mô hình dữ liệu. |
| [docs/team-assignment.md](docs/team-assignment.md) | Phân công 5 giai đoạn, quy ước nhánh `main`/`dev`, quy tắc commit và cấu trúc thư mục. |
| [docs/screen-list.md](docs/screen-list.md) | Bảng kiểm kê đầy đủ 25 đơn vị màn hình (24 trang + 1 ứng dụng 3D) và 16 thành phần modal/drawer/trạng thái, chia theo 4 vai trò. |
| [design/figma-link.txt](design/figma-link.txt) | Link Figma/Canva và danh sách frame thiết kế tương ứng từng mã màn hình. |

---

## 6. Mô hình dữ liệu tóm tắt

Nguồn seed: `data/db.json` — 4 người dùng và 7 entity nghiệp vụ, tổng **41 bản ghi**.

| Entity | Số bản ghi | Trường chính | Quan hệ |
|---|---:|---|---|
| `users` | 4 | `id`, `role`, `name`, `email`, `password`, `avatar`, `status` | Được tham chiếu bởi concepts, assignments, submissions |
| `lessons` | 7 | `title`, `category`, `summary`, `content`, `documentUrl`, `projectRefId`, `status` | `projectRefId` → `projects.id` |
| `projects` | 6 | `name`, `style`, `area`, `location`, `photos[]`, `materialsUsed[]`, `status` | `materialsUsed[]` → `materials.id` |
| `concepts` | 6 | `userId`, `title`, `style`, `idea`, `blocks[]`, `materials[]`, `status` | `userId` → `users.id`; `materials[]` → `materials.id` |
| `materials` | 8 | `name`, `type`, `use`, `price`, `unit`, `climateSuitability`, `note`, `status` | Được tham chiếu bởi projects, concepts |
| `assignments` | 5 | `title`, `description`, `deadline`, `criteria[]`, `createdBy` | `createdBy` → `users.id` |
| `submissions` | 5 | `userId`, `assignmentId`, `conceptRef`, `fileUrl`, `note`, `criteriaScores[]`, `totalScore`, `feedback`, `pins[]`, `status` | `userId`/`assignmentId` → users/assignments |

Trạng thái đang dùng:

- Bài giảng, công trình: `draft`, `published`, `archived`.
- Vật liệu: `pending`, `approved`, `archived` (seed: 7 `approved`, 1 `pending`).
- Bài nộp: `pending`, `graded` (seed: 2 `pending`, 3 `graded`).
- Concept: `draft`, `submitted`.
- Tài khoản: `active`, `disabled`.

Seed còn có `meta`, `systemConfig` (lưới canvas 20px, thang điểm 100, cờ `allowGuestGallery`, `allowGuestXray`, `requireMaterialApproval`) và `auditLogs`.

---

## 7. Kiến trúc kỹ thuật ngắn gọn

- **`api.js`** là facade 6 hàm công khai (`getAll`, `getById`, `create`, `update`, `remove`, `resetDatabase`) để 25 trang không phụ thuộc trực tiếp vào tầng lưu trữ. Phần thật nằm ở `core/store.js` + `core/schema.js` + `core/validators.js` + `core/audit.js` + `core/storage.js`.
- **Độ trễ mô phỏng** `DELAY_MS = 300`; dữ liệu trả về là bản sao sâu (`clone`) để tránh sửa ngoài ý muốn.
- **Khóa lưu trữ**: `archstudio_database_v1` (localStorage), `archstudio_session` (sessionStorage).
- **Tiền tố ID**: `usr-`, `les-`, `prj-`, `con-`, `mat-`, `asg-`, `sub-`.
- **Phân quyền**: `auth.js` cung cấp `requireAuth`, `requireRole`, `requireGuest`; trang bảo vệ gọi trước khi tải dữ liệu. Sai vai trò → `403.html?required=...&actual=...`; chưa đăng nhập → `login.html` và lưu `archstudio_return_url`.
- **Layout**: mỗi trang khai báo `<div data-layout="header|sidebar|footer">`; sidebar chọn bằng `<body data-sidebar="...">`.
- **Trạng thái giao diện**: skeleton khi tải, empty state, error state có nút thử lại, loading button, alert, field error, toast.
- **Tiếp cận**: skip-link, `aria-expanded`/`aria-current`, `role="dialog"`, `aria-live`, thao tác bàn phím (mũi tên, Shift, Delete/Backspace, Escape) và responsive.

Chi tiết đầy đủ về kiến trúc, phạm vi và luồng nghiệp vụ xem [docs/project-proposal.md](docs/project-proposal.md).
