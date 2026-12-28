# ArchStudio · CSE122

ArchStudio là website mô phỏng hệ thống hỗ trợ giảng dạy và học tập môn **Nguyên lý Thiết kế Kiến trúc (CSE122)**. Dự án có đủ bốn vai trò: **Khách tham quan, Sinh viên, Giảng viên và Quản trị viên**.

Website được xây dựng hoàn toàn bằng **HTML5, CSS3 và JavaScript ES Modules thuần**. Không sử dụng React, Vue, Bootstrap, Tailwind hay framework frontend nào khác. Dữ liệu được mô phỏng bằng Mock API, `localStorage` và `sessionStorage`; không cần cài đặt dependency hay chạy bước build.

## Mục lục

- [Chạy dự án với Live Server](#chạy-dự-án-với-live-server)
- [Tài khoản trải nghiệm](#tài-khoản-trải-nghiệm)
- [Cấu trúc dự án](#cấu-trúc-dự-án)
- [Danh mục 16 màn hình nghiệp vụ](#danh-mục-16-màn-hình-nghiệp-vụ)
- [Sáu trang hạ tầng](#sáu-trang-hạ-tầng)
- [Mô hình dữ liệu](#mô-hình-dữ-liệu)
- [Kiến trúc kỹ thuật](#kiến-trúc-kỹ-thuật)
  - [`api.js` và Mock API](#apijs-và-mock-api)
  - [Xác thực, phiên và phân quyền](#xác-thực-phiên-và-phân-quyền)
  - [Layout dùng chung](#layout-dùng-chung)
  - [Concept Studio: mặt bằng SVG](#concept-studio-mặt-bằng-svg)
  - [Material Tooltip](#material-tooltip)
- [Các luồng nghiệp vụ liên thông](#các-luồng-nghiệp-vụ-liên-thông)
- [Hướng dẫn sửa nhanh](#hướng-dẫn-sửa-nhanh)
- [Bốn luồng kiểm thử nhanh](#bốn-luồng-kiểm-thử-nhanh)
- [Kiểm tra và xử lý sự cố](#kiểm-tra-và-xử-lý-sự-cố)
- [Trung tâm tri thức & AI (milestone archstudio-3d)](#trung-tâm-tri-thức--ai-milestone-archstudio-3d)
- [Kết quả rà soát](#kết-quả-rà-soát)

## Chạy dự án với Live Server

### Cách 1: VS Code và Live Server

1. Mở **toàn bộ thư mục gốc ArchStudio** trong VS Code. Thư mục gốc phải chứa `index.html`, `assets/` và `data/`.
2. Cài extension **Live Server**.
3. Nhấp chuột phải vào `index.html` và chọn **Open with Live Server**.
4. Truy cập địa chỉ do Live Server cung cấp, thường là:

   ```text
   http://127.0.0.1:5500/
   ```

5. Mở `login.html`, chọn một tài khoản mẫu hoặc nhập thông tin bên dưới.

> Không mở website bằng `file://`. ES Modules, `fetch('/data/db.json')` và các đường dẫn bắt đầu bằng `/assets/...` cần được phục vụ qua HTTP. Nếu mở một thư mục con thay vì thư mục gốc, trình duyệt có thể không tìm thấy tài nguyên.

### Cách 2: Server tĩnh bằng dòng lệnh

Chạy một trong các lệnh sau **tại thư mục gốc** (thư mục chứa `index.html`), rồi mở `http://127.0.0.1:4174/`:

```bash
# Python 3
python -m http.server 4174 --bind 127.0.0.1

# Node.js (không cần cài thêm)
npx --yes serve -l 4174 .

# PHP
php -S 127.0.0.1:4174
```

Chỉ cần server trả về đúng tệp tĩnh với MIME `text/javascript` cho `.js` và `application/json` cho `.json`; không có bước build, không bundler, không `npm install`.

> Nếu cổng 4174 đã bị chiếm, đổi sang cổng khác và nhớ rằng mỗi cổng là một origin riêng → kho `localStorage` riêng.

### Lưu ý về dữ liệu trình duyệt

- `localStorage` lưu bảy bộ dữ liệu mô phỏng, tiến độ học và ghi chú công trình.
- `sessionStorage` lưu phiên đăng nhập của tab hiện tại.
- Mỗi origin và cổng có kho dữ liệu riêng. Chuyển từ cổng `5500` sang `4173` sẽ tạo kho dữ liệu mới.
- Nút **Khôi phục dữ liệu gốc (Reset DB)** trong Dashboard Admin đưa bảy entity về đúng nội dung `data/db.json`.
- Reset DB không xóa tiến độ học, ghi chú cá nhân hay phiên đăng nhập. Muốn xóa toàn bộ dữ liệu thử nghiệm, mở DevTools và chạy:

  ```js
  localStorage.removeItem('archstudio_database_v1');
  localStorage.removeItem('archstudio_db_version');
  localStorage.removeItem('archstudio_lesson_progress_v1');
  localStorage.removeItem('archstudio_project_notes_v1');
  sessionStorage.clear();
  location.reload();
  ```

## Tài khoản trải nghiệm

Bốn tài khoản dùng chung mật khẩu **`Arch@123`**. Trang đăng nhập có các nút chọn nhanh từng vai trò.

| Vai trò | Họ tên | Email | Mật khẩu | Trang sau đăng nhập |
|---|---|---|---|---|
| Khách tham quan | Lê Minh Anh | `visitor@archstudio.vn` | `Arch@123` | `visitor-course-overview.html` |
| Sinh viên | Trần Quốc Bảo | `student@archstudio.vn` | `Arch@123` | `student-dashboard.html` |
| Giảng viên | TS. Ngô Thanh Hải | `teacher@archstudio.vn` | `Arch@123` | `teacher-dashboard.html` |
| Quản trị viên | Phạm Thu Hà | `admin@archstudio.vn` | `Arch@123` | `admin-dashboard.html` |

Đây là dữ liệu mô phỏng phục vụ học tập. Mật khẩu trong `data/db.json` ở dạng rõ để thuận tiện demo; không dùng cơ chế này cho hệ thống thật.

## Cấu trúc dự án

```text
ArchStudio/
├── index.html
├── login.html
├── register.html
├── profile.html
├── 403.html
├── 404.html
├── visitor-course-overview.html
├── visitor-project-gallery.html
├── visitor-material-library.html
├── student-dashboard.html
├── student-lesson-view.html
├── student-project-gallery.html
├── student-concept-studio.html
├── student-assignment-do.html
├── teacher-dashboard.html
├── teacher-lesson-manage.html
├── teacher-project-manage.html
├── teacher-assignment-build.html
├── teacher-review.html
├── admin-dashboard.html
├── admin-user-management.html
├── admin-material-management.html
├── assets/
│   ├── css/
│   │   ├── global.css
│   │   ├── components.css
│   │   ├── layout.css
│   │   ├── visitor.css
│   │   ├── student.css
│   │   ├── teacher.css
│   │   ├── admin.css
│   │   ├── responsive.css
│   │   ├── states.css
│   │   └── graphics.css
│   ├── images/
│   │   ├── avatars/
│   │   └── projects/
│   └── js/
│       ├── api.js
│       ├── auth.js
│       ├── forms.js
│       ├── layout.js
│       ├── ui.js
│       ├── utils.js
│       ├── home.js
│       ├── core/          # schema, store, audit, sanitize, scope, rules, blocks…
│       ├── graphics/      # camera3d, scene, houseSvg, cutaway3d, orbit, cadPlan, pins, conceptPlan…
│       ├── ui/            # view-state, viewer, drawer, transfer, concept-editor, rule-helper, review-plan…
│       ├── visitor/
│       ├── student/
│       ├── teacher/
│       └── admin/
└── data/
    └── db.json
```

Dự án có **22 file HTML**: 16 màn hình nghiệp vụ và 6 trang hạ tầng.

## Danh mục 16 màn hình nghiệp vụ

| STT | Màn hình | Vai trò / quyền | Luồng nghiệp vụ chính | Module chính |
|---|---|---|---|---|
| V01 | `visitor-course-overview.html` | Công khai; Khách | Xem giới thiệu môn học, lộ trình và danh sách bài giảng đã công bố; mở công trình minh họa liên quan. Dữ liệu: `lessons`, `projects`. | `visitor/course.js` |
| V02 | `visitor-project-gallery.html` | Công khai; Khách | Tìm/lọc công trình công khai, mở Lightbox, xem nhiều ảnh, thông số, vật liệu và vị trí. Dữ liệu: `projects`, `materials`. | `visitor/projects.js` |
| V03 | `visitor-material-library.html` | Công khai; Khách | Tìm/lọc vật liệu `approved`; tương tác bốn hotspot trên mặt cắt để xem giá, công dụng và độ phù hợp khí hậu. | `visitor/materials.js` |
| S01 | `student-dashboard.html` | Sinh viên | Xem tiến độ học, bài tập gần hạn, bài đã nộp, điểm mới nhất và đường dẫn nhanh đến các công cụ học tập. | `student/main.js` |
| S02 | `student-lesson-view.html` | Sinh viên | Chọn bài giảng `published`, đọc nội dung, đánh dấu hoàn thành và mở Gallery của công trình tham chiếu. | `student/lessons.js` |
| S03 | `student-project-gallery.html` | Sinh viên | Xem công trình công khai, lọc theo phong cách/diện tích, mở Lightbox và lưu ghi chú cá nhân theo từng công trình. | `student/gallery.js` |
| S04 | `student-concept-studio.html` | Sinh viên | Tạo Concept trong ba bước: ý tưởng → phong cách và vật liệu đã duyệt → bố trí mặt bằng SVG có bám lưới và Trợ lý quy tắc; lưu và mở lại Concept. | `student/concept-studio.js` |
| S05 | `student-assignment-do.html` | Sinh viên | Chọn bài tập, xem tiêu chí, đính kèm Concept, viết thuyết minh, nộp bài mới và xem lịch sử nộp cùng kết quả chấm. | `student/assignments.js` |
| T01 | `teacher-dashboard.html` | Giảng viên | Xem thống kê bài giảng, công trình, bài tập, bài nộp, điểm trung bình và hàng đợi bài chờ chấm. | `teacher/main.js` |
| T02 | `teacher-lesson-manage.html` | Giảng viên | CRUD bài giảng; liên kết công trình minh họa; chuyển trạng thái `draft`, `published`, `archived`; tìm kiếm và lọc. | `teacher/lessons-manage.js` |
| T03 | `teacher-project-manage.html` | Giảng viên | CRUD công trình mẫu; nhập nhiều URL ảnh; chọn vật liệu; công bố, lưu nháp hoặc lưu trữ; tìm kiếm và lọc phong cách. | `teacher/projects-manage.js` |
| T04 | `teacher-assignment-build.html` | Giảng viên | CRUD bài tập; thiết lập hạn nộp; thêm/xóa tiêu chí động với `name` và `maxScore`; kiểm tra tổng điểm. | `teacher/assignments-build.js` |
| T05 | `teacher-review.html` | Giảng viên | Chọn bài nộp, xem mặt bằng SVG chỉ đọc kèm bảng Chuẩn kỹ thuật và pin chú thích, nhập điểm và nhận xét từng tiêu chí, tính tổng điểm và lưu trạng thái `graded`. | `teacher/review.js` |
| A01 | `admin-dashboard.html` | Quản trị viên | Xem thống kê toàn hệ thống, phân bố người dùng theo bốn vai trò, tình trạng dữ liệu và thực hiện Reset DB. | `admin/main.js` |
| A02 | `admin-user-management.html` | Quản trị viên | CRUD tài khoản; đổi vai trò; khóa/mở khóa; tìm kiếm; lọc vai trò và trạng thái; bảo vệ tài khoản đang đăng nhập. | `admin/users-manage.js` |
| A03 | `admin-material-management.html` | Quản trị viên | CRUD vật liệu; duyệt `pending` → `approved`; sửa đơn giá/thông số; lưu trữ/khôi phục; tìm kiếm và lọc. | `admin/materials-manage.js` |

Ba màn hình Student, năm màn hình Teacher và ba màn hình Admin đều gọi `requireRole(...)` trước khi tải dữ liệu. Truy cập bằng vai trò khác sẽ chuyển đến `403.html`; chưa đăng nhập sẽ chuyển đến `login.html` và lưu đường dẫn muốn quay lại.

## Sáu trang hạ tầng

| Trang | Mục đích |
|---|---|
| `index.html` | Trang chủ công khai, giới thiệu giá trị dự án và một số công trình nổi bật. |
| `login.html` | Đăng nhập bằng email/mật khẩu hoặc bốn nút tài khoản mẫu; kiểm tra định dạng và chuyển hướng theo vai trò. |
| `register.html` | Đăng ký tài khoản Sinh viên hoặc Khách; kiểm tra dữ liệu, email trùng và mật khẩu. |
| `profile.html` | Xem và cập nhật họ tên, ảnh đại diện; email và vai trò chỉ đọc; cập nhật phiên sau khi lưu. |
| `403.html` | Thông báo không có quyền, đọc query `required` và `actual`, đề xuất trang phù hợp. |
| `404.html` | Trang không tìm thấy, cung cấp đường quay lại trang chủ và khu vực Khách. |

## Studio 3D và Dự toán vật tư (tính năng mới)

Tích hợp mô hình nhà 3D (Three.js) có tách tầng, X-ray, khung giàn giáo, so sánh 3 phương án A/B/C và xuất báo cáo dự toán.

| Tệp | Vai trò |
|---|---|
| `student-3d-studio.html` | Trang cho **Sinh viên**, dùng layout/sidebar chung |
| `teacher-3d-studio.html` | Trang cho **Giảng viên**, dùng layout/sidebar chung |
| `studio3d/index.html`, `style.css`, `script.js` | App 3D gốc, chạy trong `<iframe>` để không xung đột CSS |
| `assets/js/studio3d/main.js` | Chặn truy cập theo `data-role`, nút toàn màn hình, cảnh báo mất mạng |
| `assets/css/studio3d.css` | Kiểu cho khung nhúng |

Lưu ý: app 3D tải Three.js, Tailwind và font từ CDN nên **cần Internet**. Khách và Quản trị viên không vào được (chuyển về `403.html`). Mục "Studio 3D" nằm trong sidebar của Sinh viên và Giảng viên (`assets/js/ui/layout-nav.js`).

## Mô hình dữ liệu

Nguồn seed nằm trong `data/db.json`. Bảy entity có tổng cộng **43 bản ghi**:

| Entity | Số bản ghi | Trường quan trọng | Quan hệ |
|---|---:|---|---|
| `users` | 4 | `id`, `role`, `name`, `email`, `password`, `avatar`, `status` | Được tham chiếu bởi Concept, Bài tập và Bài nộp. |
| `lessons` | 9 | `title`, `category`, `summary`, `content`, `projectRefId`, `status` | `projectRefId` → `projects.id`. |
| `projects` | 6 | `name`, `style`, `area`, `location`, `photos[]`, `materialsUsed[]`, `status` | `materialsUsed[]` → `materials.id`. |
| `concepts` | 6 | `userId`, `title`, `style`, `idea`, `blocks[]`, `status` | `userId` → `users.id`. |
| `materials` | 8 | `name`, `type`, `use`, `price`, `unit`, `climateSuitability`, `note`, `status` | Bảy bản ghi `approved`, một bản ghi `pending`. |
| `assignments` | 5 | `title`, `description`, `deadline`, `criteria[]`, `createdBy` | `createdBy` → `users.id`; `criteria[]` chứa `name`, `maxScore`. |
| `submissions` | 5 | `userId`, `assignmentId`, `conceptRef`, `criteriaScores[]`, `totalScore`, `feedback`, `status` | Ba bản ghi `graded`, hai bản ghi `pending`. |

Các trạng thái đang dùng:

- Bài giảng: `draft`, `published`, `archived`.
- Công trình: `draft`, `published`, `archived`.
- Vật liệu: `pending`, `approved`, `archived`.
- Bài nộp: `pending`, `graded`.
- Tài khoản: `active`, `disabled`.

Khi xóa tài khoản, công trình hoặc vật liệu, Mock API không tự động xóa các bản ghi đang tham chiếu đến ID đó. Giao diện Admin có cảnh báo trước khi xóa; cần kiểm tra lại dữ liệu liên quan nếu thao tác trên bộ dữ liệu thật.

## Kiến trúc kỹ thuật

### `api.js` và Mock API

`assets/js/api.js` là **facade** truy cập dữ liệu của ứng dụng: giữ nguyên sáu chữ ký hàm công khai để 22 trang không phải sửa, còn phần việc thật nằm trong `assets/js/core/store.js` (kho dữ liệu + kiểm tra schema), `core/schema.js` / `core/validators.js` (chuẩn hóa trước khi ghi), `core/audit.js` (nhật ký thay đổi) và `core/storage.js` (localStorage theo `STORAGE_VERSION_KEY`). Các màn hình không đọc hoặc ghi `localStorage` trực tiếp cho bảy entity; chúng gọi các hàm sau:

| Hàm | Chức năng |
|---|---|
| `getAll(entity)` | Trả về toàn bộ bản ghi của entity. |
| `getById(entity, id)` | Trả về một bản ghi hoặc `null`. |
| `create(entity, data)` | Tạo ID mới, thêm bản ghi và ghi lại `localStorage`. |
| `update(entity, id, data)` | Cập nhật bản ghi; loại bỏ mọi nỗ lực thay đổi `id`. |
| `remove(entity, id)` | Xóa bản ghi và ghi lại dữ liệu. |
| `resetDatabase()` | Tải lại `data/db.json`, ghi đè kho lưu trữ và đồng bộ cả đối tượng dữ liệu đang giữ trong bộ nhớ. |

Điểm kiến trúc quan trọng:

1. Khi chưa có `archstudio_database_v1`, API tải `/data/db.json` bằng `fetch`.
2. `initializationPromise` đảm bảo quá trình khởi tạo chỉ diễn ra một lần trong phiên module.
3. Mỗi thao tác có độ trễ mô phỏng `DELAY_MS = 300`.
4. Dữ liệu trả về đều là bản sao sâu nhờ `clone(...)`, tránh sửa ngoài ý muốn đối tượng nội bộ.
5. ID được tạo theo tiền tố và số thứ tự: `usr-`, `les-`, `prj-`, `con-`, `mat-`, `asg-`, `sub-`.
6. Entity không hợp lệ sẽ bị từ chối bởi `assertEntity`.
7. `resetDatabase()` cập nhật từng mảng trong đối tượng database hiện hành, không chỉ ghi `localStorage`. Nhờ vậy các lần `getAll()` ngay sau Reset vẫn trả dữ liệu mới.

Ví dụ gọi API trong một module:

```js
import { create, getAll, update } from '../api.js';

const materials = await getAll('materials');
const created = await create('materials', {
  name: 'Gỗ tái chế',
  type: 'Gỗ',
  price: 450000,
  unit: 'm²',
  use: 'Ốp tường nội thất',
  climateSuitability: 'Phù hợp khu vực ẩm vừa',
  status: 'pending'
});

await update('materials', created.id, { status: 'approved' });
```

Để thay độ trễ hoặc nguồn dữ liệu, sửa các hằng số ở đầu `assets/js/api.js`.

### Xác thực, phiên và phân quyền

`assets/js/auth.js` quản lý:

- Đăng nhập và đăng ký.
- `archstudio_session` trong `sessionStorage`.
- Loại bỏ `password` khỏi đối tượng phiên.
- `requireAuth`, `requireRole`, `requireGuest`.
- Trang đích theo vai trò.
- Lưu và đọc đường dẫn quay lại sau đăng nhập.
- Sự kiện `archstudio:auth-changed` để cập nhật layout.

Mẫu bảo vệ một trang:

```js
import { requireRole } from '../auth.js';

const user = await requireRole('admin');
if (user) {
  // Tải dữ liệu và gắn sự kiện.
}
```

Khi Admin sửa chính tài khoản đang đăng nhập, `users-manage.js` gọi `updateSessionUser(saved)` để header, sidebar và phiên không bị giữ thông tin cũ. Vai trò và trạng thái của tài khoản hiện tại bị khóa để tránh tự khóa hoặc tự mất quyền.

### Layout dùng chung

`assets/js/layout.js` lắp ngay khi module được nạp. Mỗi trang chỉ cần khai báo các vùng:

```html
<div data-layout="header"></div>
<div data-layout="sidebar"></div>
<div data-layout="footer"></div>
```

Sidebar được chọn bằng thuộc tính trên `<body>`:

```html
<body data-sidebar="admin" data-sidebar-title="Trung tâm vận hành">
```

Các giá trị chính là `visitor`, `student`, `teacher`, `admin`. Danh sách liên kết từng vai trò nằm trong các hằng `VISITOR_SIDEBAR_LINKS`, `STUDENT_SIDEBAR_LINKS`, `TEACHER_SIDEBAR_LINKS`, `ADMIN_SIDEBAR_LINKS`.

Layout còn xử lý menu mobile, nút đăng xuất, trạng thái `aria-expanded`, `aria-current`, đóng menu bằng Escape và lắp lại giao diện khi phiên thay đổi.

Các helper dùng chung:

- `assets/js/ui.js`: skeleton, empty state, error state, loading button, alert và lỗi trường.
- `assets/js/forms.js`: quy tắc kiểm tra đăng nhập, đăng ký, hồ sơ và validation khi blur/input.
- `assets/js/utils.js`: `escapeHtml`, định dạng tiền/ngày, query parameter, initials và debounce.

### Concept Studio: mặt bằng SVG

Module `assets/js/student/concept-studio.js` quản lý quy trình ba bước; phần mặt bằng do `assets/js/ui/concept-editor.js` + `assets/js/graphics/conceptPlan.js` đảm nhiệm. Mỗi khối lưu bằng phần trăm:

```js
{
  type: 'living-room',
  label: 'Phòng khách',
  x: 5,
  y: 10,
  w: 25,
  h: 25,
  color: '#d9b48f'
}
```

`x`, `y`, `w`, `h` nằm trong hệ 0–100 nên bố cục không phụ thuộc kích thước màn hình. Mặt bằng là SVG `viewBox="0 0 1000 600"` gồm hai lớp `[data-layer="grid"]` và `[data-layer="blocks"]`; mỗi khối là một `<g data-block-id>` được tái sử dụng theo khóa (keyed diff), khi kéo chỉ ghi lại `x/y/width/height` chứ không dựng lại DOM.

Lưới snap lấy từ `systemConfig.canvasGridSizePx` (mặc định 20px). Bước lưới theo phần trăm được tính từ kích thước thật của SVG:

```js
const stepX = (gridSizePx / svgRect.width) * 100;
const stepY = (gridSizePx / svgRect.height) * 100;
```

Tương tác gồm:

- Thêm khối chức năng từ toolbar.
- Nhấp để chọn; kéo để di chuyển.
- Kéo ô trắng ở góc dưới phải để đổi kích thước.
- Đổi màu và xóa khối trong inspector.
- Phím mũi tên dịch một bước lưới; giữ Shift để đi 1%.
- Delete/Backspace xóa khối đang chọn.
- Công tắc **Bám lưới** bật/tắt snap; `ResizeObserver` giữ lưới và khối đúng tỉ lệ khi đổi kích thước.

**Trợ lý quy tắc** (`assets/js/ui/rule-helper.js`) chạy `evaluatePlan()` trong `assets/js/core/rules.js` sau mỗi thay đổi: 10 luật (khung 0–100, kích thước tối thiểu 5%, chồng lấn, mật độ 30–85%, phòng khách, phòng ngủ, giao thông, cây xanh ≥ 15%, tỉ lệ cạnh ≤ 6:1, tối đa 24 khối). Luật lỗi/cảnh báo đánh dấu khối vi phạm bằng nét đứt đỏ; nhấp vào một luật để phóng chiếu đúng các khối liên quan.

`_id` chỉ tồn tại trong bộ nhớ để theo dõi lựa chọn. `serializeBlocks()` loại bỏ `_id` trước khi lưu vào `concepts.blocks`. Giảng viên đọc lại chính cấu trúc này qua `assets/js/ui/review-plan.js`: cùng mặt bằng SVG ở chế độ chỉ đọc, cùng bảng luật (nhãn **Chuẩn kỹ thuật**) và thêm lớp pin chú thích lưu trong `submissions.pins` theo tọa độ phần trăm.

### Material Tooltip

Module `assets/js/visitor/materials.js` chỉ nạp vật liệu có `status === 'approved'`. Bốn hotspot được ánh xạ cố định trong `hotspotDefinitions`:

| Phần | ID vật liệu |
|---|---|
| Mái | `mat-004` |
| Tường | `mat-007` |
| Sàn | `mat-005` |
| Kính | `mat-003` |

Nếu một trong các ID không tồn tại hoặc chưa được duyệt, hotspot tương ứng không được render.

Hành vi tooltip:

- `mouseenter` hoặc `focus`: hiện thông tin tạm thời.
- `click`: ghim thông tin; nhấp lại để bỏ ghim.
- Nút đóng, phím Escape hoặc nhấp ngoài khu vực mặt cắt: đóng.
- Hotspot đang mở có `aria-expanded="true"` và `aria-describedby="material-tooltip"`.
- Nội dung dùng `escapeHtml` trước khi đưa vào `innerHTML`.

Thay đổi ID ánh xạ hoặc vị trí CSS của hotspot trong `assets/js/visitor/materials.js` và `assets/css/visitor.css`.

## Các luồng nghiệp vụ liên thông

### 1. Giảng viên chuẩn bị nội dung → Sinh viên học và nộp bài

1. Giảng viên tạo công trình mẫu trong `teacher-project-manage.html`.
2. Giảng viên tạo bài giảng và chọn `projectRefId`; chuyển bài giảng sang `published`.
3. Giảng viên tạo bài tập và thiết lập `criteria[]`.
4. Sinh viên đọc bài giảng, đánh dấu hoàn thành và xem công trình tham chiếu.
5. Sinh viên tạo Concept, chọn vật liệu đã duyệt và bố trí mặt bằng.
6. Sinh viên chọn bài tập, đính kèm Concept và gửi thuyết minh.
7. Hệ thống tạo một bản ghi `submissions` mới với trạng thái `pending`.
8. Giảng viên mở bàn chấm, nhập điểm và nhận xét; hệ thống lưu `criteriaScores`, `totalScore`, `feedback`, `status: 'graded'`.
9. Sinh viên xem lại kết quả theo từng tiêu chí.

### 2. Admin duyệt vật liệu → Khách và Sinh viên sử dụng

1. Admin thêm vật liệu hoặc chỉnh bản ghi `pending`.
2. Admin nhấn **Duyệt** để đổi trạng thái thành `approved`.
3. Vật liệu xuất hiện trong Thư viện vật liệu công khai.
4. Sinh viên có thể chọn vật liệu đó trong Concept Studio.
5. Khi vật liệu bị `archived`, nó biến mất khỏi các lựa chọn công khai nhưng vẫn còn trong dữ liệu Admin.
6. **Khôi phục** đưa vật liệu về `pending`, đòi hỏi duyệt lại trước khi hiển thị công khai.

### 3. Admin quản lý tài khoản → Phân quyền có hiệu lực

1. Admin tạo tài khoản, đặt vai trò và mật khẩu.
2. Email được kiểm tra trùng không phân biệt hoa/thường.
3. Khi khóa, `login()` từ chối đăng nhập. Trong mô phỏng này, phiên đang mở chưa bị thu hồi tức thời; tài khoản cần đăng xuất rồi đăng nhập lại để nhận trạng thái mới.
4. Khi đổi vai trò, phiên mới đăng nhập sẽ có sidebar và quyền tương ứng.
5. Admin không thể khóa, xóa hoặc đổi vai trò/trạng thái của chính tài khoản đang dùng.

### 4. Reset DB

1. Admin xác nhận hộp thoại cảnh báo.
2. `resetDatabase()` tải lại seed.
3. Dashboard dùng dữ liệu trả về để vẽ lại thống kê ngay.
4. Nếu tài khoản phiên hiện tại vẫn tồn tại và `active`, giữ phiên; nếu không, đăng xuất.
5. Các thay đổi CRUD trước đó trong bảy entity bị ghi đè.

## Hướng dẫn sửa nhanh

| Muốn thay đổi | Nơi cần sửa | Lưu ý |
|---|---|---|
| Nội dung mẫu, tài khoản, bài học, bài tập | `data/db.json` | Sau khi sửa, nhấn Reset DB hoặc xóa `archstudio_database_v1` rồi tải lại. |
| Màu chủ đạo, font, khoảng cách nền | `assets/css/global.css` | Ưu tiên sửa CSS custom properties ở đầu tệp. |
| Nút, form, badge, card, dialog | `assets/css/components.css` | Giữ cấu trúc class dùng chung để các trang không bị lệch. |
| Header, sidebar, footer, menu mobile | `assets/js/layout.js` và `assets/css/layout.css` | Thêm liên kết vào đúng mảng sidebar theo vai trò. |
| Bố cục riêng Khách/Sinh viên/Giảng viên/Admin | `visitor.css`, `student.css`, `teacher.css`, `admin.css` | Không đặt style trùng lặp nếu class đã có ở `components.css`. |
| Điểm ngắt responsive | `assets/css/responsive.css` và media query cuối mỗi CSS phân hệ | Kiểm tra cả menu, toolbar, card và dialog. |
| Độ trễ Mock API | `DELAY_MS` trong `assets/js/api.js` | Giá trị tính bằng milliseconds. |
| Trang đích sau đăng nhập | `ROLE_HOME_PAGES` trong `assets/js/auth.js` | Giữ tên file trùng với file thực tế. |
| Quy tắc mật khẩu/email | `assets/js/forms.js` | Form Admin có validation riêng; sửa cả hai nơi nếu muốn thống nhất toàn hệ thống. |
| Loại khối mặt bằng mặc định | `BLOCK_TYPES` trong `assets/js/core/blocks.js` | Cần cập nhật nhãn, kích thước và màu mặc định. |
| Vật liệu gắn với hotspot | `hotspotDefinitions` trong `assets/js/visitor/materials.js` | ID phải tồn tại và có trạng thái `approved`. |
| Thêm ảnh đại diện | `assets/images/avatars/` | Cập nhật đường dẫn `avatar` trong dữ liệu người dùng. |
| Thêm ảnh công trình | `assets/images/projects/` | Đưa đường dẫn vào `projects.photos[]`. |

### Thêm một màn hình mới

1. Tạo file HTML ở thư mục gốc và sao chép cấu trúc layout của trang cùng phân hệ.
2. Đặt `data-sidebar` phù hợp trên `<body>`.
3. Nạp CSS nền, CSS phân hệ và `responsive.css` đúng thứ tự.
4. Nạp `layout.js` và module xử lý của trang.
5. Gọi `requireRole('...')` nếu trang cần bảo vệ.
6. Dùng `getAll`, `create`, `update`, `remove` thay vì truy cập dữ liệu trực tiếp.
7. Thêm liên kết vào sidebar hoặc dashboard nếu cần.
8. Kiểm tra trạng thái loading, empty, error, form validation, bàn phím và viewport mobile.

### Thêm một entity mới

Cần cập nhật đồng bộ:

1. `ENTITIES` và `ID_PREFIXES` trong `assets/js/api.js`.
2. Bảy mảng seed trong `data/db.json`.
3. Dashboard Admin nếu muốn đếm entity đó.
4. Các module sử dụng entity.
5. README và dữ liệu kiểm thử.

## Bốn luồng kiểm thử nhanh

Bốn luồng dưới đây phủ các tính năng nâng cấp; mỗi luồng chạy được trong khoảng một phút.

### 1. Developer State Bar (`?states=1`)

1. Mở bất kỳ trang danh sách nào với tham số `?states=1`, ví dụ `http://127.0.0.1:4174/visitor-material-library.html?states=1`.
2. Thanh **Kiểm thử giao diện** hiện ở đầu trang, liệt kê số vùng dữ liệu được điều khiển.
3. Lần lượt bấm **Đang tải / Trống / Lỗi / Dữ liệu thực**: vùng dữ liệu phải chuyển sang skeleton, empty-state, error-state rồi trở lại dữ liệu thật.
4. Bỏ `?states=1` và tải lại: thanh biến mất, trang chạy bình thường.

### 2. Evidence Drawer + Xuất/Nhập db.json

1. Bấm nút **Kiểm chứng & dữ liệu** trên header (hoặc `Alt + D`).
2. Kiểm tra bảng thống kê đủ bảy bộ dữ liệu và nhật ký `auditLogs` (tác nhân, vai trò, hành động, đối tượng, diff).
3. Bấm **Xuất db.json**, mở tệp: phải có `meta`, `systemConfig`, `auditLogs` và bảy entity; nhật ký không chứa mật khẩu.
4. Sửa một bản ghi trong tệp rồi **Nhập**: bản ghi sửa được cập nhật, bản ghi bị xóa được khôi phục từ seed, bản ghi giống hệt bị bỏ qua (báo cáo `added / updated / skipped / conflicts / warnings`).
5. Nhập một tệp JSON hỏng: phải báo lỗi rõ ràng và không ghi đè dữ liệu hiện tại.

### 3. Hồ sơ vẽ 3D / CAD / Pin theo vai trò

1. **Khách**: mở `visitor-project-gallery.html` → **Hồ sơ vẽ 3D / CAD**. Đủ bốn tab; điều khiển camera ở chế độ chỉ đọc và không có lớp X-ray.
2. **Sinh viên**: mở `student-project-gallery.html` → cùng viewer, có thêm bộ chọn tầng và đầy đủ điều khiển camera.
3. **Giảng viên**: mở `teacher-project-manage.html` → viewer cho phép bật sửa pin, nhấp lên mặt bằng để thêm pin, kéo để dời, Delete để xóa; pin lưu vào `projects.pins`.
4. Ở cả ba vai trò: chuyển tab **Mặt bằng CAD** phải hiện lưới trục, kích thước và nhãn; tab **Bảng thông số** hiện chip tổng hợp và bảng vật liệu/phòng.

### 4. Kéo–snap và Trợ lý quy tắc

1. **Sinh viên**: vào `student-concept-studio.html`, đi hết bước 1 → 3.
2. Thêm vài khối, kéo một khối: với **Bám lưới** bật, tọa độ phải là bội số của bước lưới (`canvasGridSizePx`, mặc định 20px); tắt công tắc thì khối di chuyển tự do.
3. Kéo ô vuông góc phải để đổi kích thước; dùng phím mũi tên (Shift = 1%) và Delete.
4. **Trợ lý quy tắc** cập nhật ngay: khối vi phạm bị viền nét đứt đỏ; nhấp vào một luật để chọn đúng khối liên quan.
5. Lưu Concept, mở lại bằng `?concept=<id>`: khối, vật liệu và phong cách phải khôi phục đúng.
6. **Giảng viên**: mở `teacher-review.html`, chọn bài nộp → bảng **Chuẩn kỹ thuật** phản ánh đúng mặt bằng của sinh viên; nhấp lên mặt bằng để tạo pin chú thích (pin trong vùng vi phạm tự nhận loại *điểm trừ*), sửa nhãn/ghi chú rồi kiểm tra pin đã lưu vào `submissions.pins`.

## Kiểm tra và xử lý sự cố

### Website không tải được dữ liệu

- Kiểm tra đang mở qua Live Server chứ không phải `file://`.
- Kiểm tra `http://127.0.0.1:5500/data/db.json` mở được.
- Kiểm tra thư mục gốc đã được mở đúng.
- Mở DevTools, xem tab Console và Network.
- Nếu `localStorage` bị lỗi, xóa khoá `archstudio_database_v1` rồi tải lại.

### Đăng nhập không chuyển trang

- Dùng đúng email và mật khẩu `Arch@123`.
- Kiểm tra tài khoản có `status: 'active'`.
- Nếu vừa Reset DB, dữ liệu tài khoản đã trở về bốn tài khoản seed.
- Phiên lưu theo tab; mở tab mới có thể chưa có phiên.

### Trang bảo vệ chuyển về `403.html`

Đây là hành vi đúng khi vai trò hiện tại không khớp `requireRole`. Đăng xuất rồi chọn tài khoản có vai trò tương ứng.

### Vật liệu không xuất hiện ở trang Khách

Chỉ vật liệu `approved` được hiển thị. Kiểm tra trạng thái trong `admin-material-management.html`.

### Mặt bằng trống hoặc không đúng kích thước

- Vào đúng bước 3 của Concept Studio.
- Thêm ít nhất một khối chức năng.
- Kiểm tra SVG `#concept-plan` có kích thước CSS khác 0 (phần tử ẩn sẽ trả về 0 và lưới tạm dùng kích thước chuẩn 1000×600).
- Resize cửa sổ để `ResizeObserver` chạy lại.
- Kiểm tra dữ liệu `concepts.blocks` có `w`, `h` ≥ 5 và `x + w`, `y + h` không vượt 100.

### Muốn quay lại dữ liệu sạch

Dùng nút Reset DB nếu chỉ muốn khôi phục bảy entity. Dùng đoạn mã xóa toàn bộ khoá ở phần [Chạy dự án với Live Server](#chạy-dự-án-với-live-server) nếu muốn xóa cả tiến độ và ghi chú.

## Trung tâm tri thức & AI (milestone archstudio-3d)

Mục tiêu: **Hệ thống chạy đầy đủ luồng nghiệp vụ CRUD, lọc/tìm kiếm và trực quan hóa kiến thức**, kèm tiện ích mở rộng AI trên nhánh `dev`.

Trang `knowledge-hub.html` (có trong Navbar, Sidebar và lối tắt từ `student-dashboard.html`) phục vụ cả bốn vai trò với phân quyền rõ ràng: Khách tham quan xem trước và ôn tập không ghi dữ liệu; Sinh viên/Giảng viên/Quản trị viên thao tác CRUD đầy đủ.

| Tab | Module JS | Chức năng |
| --- | --- | --- |
| 01 · Sơ đồ tri thức | `assets/js/modules/knowledge-map.js` | Sơ đồ SVG tương tác liên kết **Bài giảng → Công trình → Vật liệu**, hiển thị số flashcard và nhảy tới ôn tập theo bài |
| 02 · Flashcard | `assets/js/modules/flashcards.js` | Lật thẻ, tìm kiếm, lọc chủ đề/bài giảng, xáo trộn, đánh dấu đã nhớ, CRUD thẻ và lưu tiến độ vào `quizAttempts` |
| 03 · Mini-quiz | `assets/js/modules/quiz.js` | Sinh đề ngẫu nhiên từ flashcard, chấm điểm, giải thích từng câu, lưu lịch sử `quizAttempts` |
| 04 · Mô phỏng từng bước | `assets/js/modules/step-simulation.js` | 6 bước dựng mặt bằng trên SVG với phát tự động, chỉ bước, tô khối vi phạm và đối chiếu 10 quy tắc `core/rules.js` |
| 05 · Trợ lý AI | `assets/js/modules/ai-assistant.js` + `assets/js/core/ai-engine.js` | Luồng 7 bước **Input → Validation → Processing → Result → Explanation → Accept/Edit/Reject → Save** |

### Luồng AI 7 bước

1. **Input**: nhập mô tả công năng/bối cảnh hoặc chọn gợi ý mẫu, tuỳ chọn gắn vào một `concept`.
2. **Validation**: kiểm tra độ dài 10–500 ký tự, chặn HTML/liên kết/mã thực thi, trích xuất yêu cầu (cây xanh, nhà ống, nhiều thế hệ, văn hoá…).
3. **Processing**: chọn mẫu mặt bằng, sinh khối trong khung 0–100%, chạy `evaluatePlan()` để hiệu chỉnh tỉ lệ cây xanh.
4. **Result**: xem sơ đồ SVG, chỉ số diện tích/phủ/cây xanh/pass-warn-fail và bảng khối có thể sửa trực tiếp.
5. **Explanation**: giải thích bằng tiếng Việt kèm 10 quy tắc đối chiếu và trích dẫn bài giảng/vật liệu/ý tưởng trong `db.json`.
6. **Accept / Edit / Reject**: chấp nhận, chỉnh sửa toạ độ/kích thước rồi áp dụng (tính lại quy tắc), hoặc từ chối kèm lý do.
7. **Save**: ghi bản ghi vào `aiSuggestions`, cập nhật `concepts.<id>.blocks` khi được chấp nhận và ghi `auditLogs` thông qua `core/store.js`.

Tầng truy vấn dùng chung `assets/js/modules/learning-data.js` cung cấp tìm kiếm không dấu, lọc đa trường, sắp xếp, phân trang và phân quyền theo bản ghi. Schema nâng lên **v5** với ba collection mới: `flashcards` (12 thẻ mẫu), `quizAttempts` (3 lượt mẫu), `aiSuggestions` (2 phương án mẫu).

## Kết quả rà soát

Dự án đã được kiểm tra chéo theo các nhóm sau:

- **22/22 file HTML** có đủ tài nguyên CSS/JS/ảnh cục bộ (220 đường dẫn được kiểm tra); không có CSS hoặc script bị nạp trùng.
- **69/69 module JavaScript** có import tương đối hợp lệ; 463 named import khớp đúng export thật; không file nào vượt 300 dòng (lớn nhất 298).
- **16/16 màn hình nghiệp vụ** tải được với vai trò phù hợp, không ghi nhận lỗi console.
- **6/6 trang hạ tầng** tải được, gồm luồng chưa đăng nhập và đăng nhập nhanh.
- **10 tệp CSS**: 50 biến được định nghĩa, không có biến nào dùng thiếu (ngoại trừ biến đặt inline từ JS đã qua `sanitizeCssColor`); các selector trùng tên giữa `components.css`/`responsive.css` là chủ đích ghi đè theo breakpoint.
- Ba trang Admin đều chuyển vai trò Sinh viên sang `403.html?required=admin&actual=student`; trang Giảng viên chặn vai trò Admin tương tự.
- Trang Sinh viên chưa đăng nhập chuyển về `login.html` và lưu đường dẫn quay lại.
- Admin user CRUD đã được kiểm tra: tạo, đổi vai trò, giữ mật khẩu khi để trống, cập nhật ảnh đại diện, khóa/mở khóa, tìm/lọc, cập nhật phiên và xóa.
- Admin material CRUD đã được kiểm tra: tạo, sửa giá, duyệt, hiển thị công khai, lưu trữ, khôi phục và xóa.
- Reset DB đã được kiểm tra cả dữ liệu trong `localStorage` và dữ liệu nội bộ của API.
- Developer State Bar cưỡng bức được cả bốn trạng thái trên nhiều vùng dữ liệu cùng lúc.
- Evidence Drawer hiển thị đủ thống kê và `auditLogs`; Xuất/Nhập db.json giữ đúng ngữ nghĩa merge-on-seed và từ chối JSON hỏng.
- Viewer 3D/CAD chạy đúng phân quyền ba vai trò (Khách chỉ đọc và ẩn X-ray, Sinh viên chọn tầng, Giảng viên sửa pin).
- Concept Studio: kéo–snap theo `canvasGridSizePx`, đổi kích thước, phím mũi tên, Delete, lưu và mở lại bằng `?concept=`; Trợ lý quy tắc và Chuẩn kỹ thuật dùng chung một bộ luật.
- Material Tooltip đáp ứng hover, focus, ghim và Escape.
- Kiểm tra viewport mobile hẹp không phát hiện tràn ngang.
- Dữ liệu cuối cùng khớp `data/db.json`: **4 users, 9 lessons, 6 projects, 6 concepts, 8 materials, 5 assignments, 5 submissions**, không trùng ID và không có tham chiếu hỏng.

---

**Phạm vi:** Đây là ứng dụng frontend mô phỏng cho môn học. Chưa có backend, xác thực phía máy chủ, mã hóa mật khẩu, kiểm soát quyền phía server, cơ chế realtime giữa nhiều tab hoặc lưu trữ đám mây.
