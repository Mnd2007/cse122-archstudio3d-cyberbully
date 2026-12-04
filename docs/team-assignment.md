# Phân công công việc & Quy ước làm việc nhóm

**Sản phẩm:** Archstudio · **Môn:** CSE122 – Phát triển ứng dụng Web
**Mã nhóm:** cyberbully
**Thành viên:** Dương Minh Nhật (2551261062) · Nguyễn Việt Hoàng (2551261031) · Nguyễn Tuấn Phi (2551261066)

---

## 1. Nguyên tắc phân chia

Nhóm chia theo **phân hệ giao diện** để giảm xung đột tệp, kết hợp **phân công chéo khi tích hợp**:

- **Nhật** — phụ trách giao diện **Khách & dùng chung** (nền tảng layout, xác thực, trang hạ tầng). Đây là phần mọi phân hệ phụ thuộc, nên hoàn thành sớm.
- **Hoàng** — phụ trách giao diện **Sinh viên** (học, thực hành, nộp bài, Studio 3D phía sinh viên).
- **Phi** — phụ trách giao diện **Giảng viên & Admin** (quản trị nội dung, chấm điểm, quản trị hệ thống, tích hợp `studio3d/`).

Dữ liệu (`data/db.json`) và các module lõi (`assets/js/core/*`) do nhóm cùng thống nhất; người sửa phải thông báo trước để tránh ghi đè.

---

## 2. Bảng phân công theo giai đoạn

Ký hiệu: **L** = Lead (chịu trách nhiệm chính), **P** = Phối hợp, **R** = Review/kiểm tra.

### Giai đoạn 1 — Khởi tạo & Phân tích (Tuần 1)

| Hạng mục | Nhật | Hoàng | Phi | Sản phẩm bàn giao |
|---|:--:|:--:|:--:|---|
| Khảo sát bài toán, chốt 4 vai trò | L | P | P | `docs/project-proposal.md` phần 1–2 |
| Thiết kế mô hình dữ liệu 7 entity | P | P | **L** | `data/db.json`, sơ đồ quan hệ |
| Chốt danh sách màn hình & mã màn hình | **L** | P | P | `docs/screen-list.md` |
| Khởi tạo repo, cấu trúc thư mục, seed dữ liệu | **L** | P | P | `index.html`, `assets/`, `data/db.json` |
| Thiết lập layout khung (header/sidebar/footer) | **L** | R | R | `layout.js`, `layout.css`, `layout-nav.js` |

### Giai đoạn 2 — Thiết kế giao diện (Tuần 2)

| Hạng mục | Nhật | Hoàng | Phi | Sản phẩm bàn giao |
|---|:--:|:--:|:--:|---|
| Wireframe & design system (màu, typography, component) | **L** | P | P | `design/figma-link.txt`, `global.css`, `components.css` |
| Frame Khách + trang hạ tầng (G01–G06, V01–V03) | **L** | — | — | Khung HTML các trang Khách |
| Frame Sinh viên (S01–S06) | R | **L** | — | Khung HTML các trang Sinh viên |
| Frame Giảng viên + Admin (T01–T06, A01–A03) | R | — | **L** | Khung HTML các trang Giảng viên/Admin |
| CSS phân hệ | **L** (visitor) | **L** (student) | **L** (teacher, admin) | `visitor.css`, `student.css`, `teacher.css`, `admin.css` |
| Responsive & trạng thái | **L** | P | P | `responsive.css`, `states.css` |

### Giai đoạn 3 — Lập trình giao diện (Tuần 3–4)

| Hạng mục | Nhật | Hoàng | Phi | Sản phẩm bàn giao |
|---|:--:|:--:|:--:|---|
| Trang chủ, đăng nhập, đăng ký, hồ sơ | **L** | — | — | `home.js`, `forms.js`, `login/register/profile.html` |
| Ba màn hình Khách | **L** | — | — | `visitor/*.js` |
| Dashboard + bài giảng + gallery Sinh viên | P | **L** | — | `student/main.js`, `lessons.js`, `gallery.js` |
| Concept Studio (editor + trợ lý quy tắc) | — | **L** | P | `concept-studio.js`, `concept-editor.js`, `rule-helper.js`, `rules.js` |
| Bài tập & nộp bài Sinh viên | — | **L** | — | `assignments.js`, `submission-templates.js` |
| Dashboard + quản lý bài giảng/công trình/bài tập | — | — | **L** | `teacher/main.js`, `lessons-manage.js`, `projects-manage.js`, `assignments-build.js` |
| Chấm đồ án (mặt bằng chỉ đọc + pin + form điểm) | — | P | **L** | `review.js`, `review-plan.js`, `review-form.js` |
| Quản trị người dùng & vật liệu | — | — | **L** | `admin/users-manage.js`, `materials-manage.js` |
| Viewer 4 tab (3D/CAD/thông số) dùng chung | P | P | **L** | `ui/viewer*.js`, `graphics/*` |
| Studio 3D: trang nhúng + app 3D | R | **L** (S06) | **L** (T06, `studio3d/`) | `student-3d-studio.html`, `teacher-3d-studio.html`, `studio3d/*` |

### Giai đoạn 4 — Tích hợp logic & dữ liệu (Tuần 5)

| Hạng mục | Nhật | Hoàng | Phi | Sản phẩm bàn giao |
|---|:--:|:--:|:--:|---|
| Facade `api.js` + `core/store.js` + schema/validators | **L** | P | P | `api.js`, `core/*` |
| Xác thực, phiên, phân quyền, chuyển hướng | **L** | R | R | `auth.js`, `403.html` |
| Liên kết bài giảng → công trình → vật liệu → bài nộp | P | **L** | P | Luồng nghiệp vụ 1 |
| Luồng duyệt vật liệu Admin → Khách/Sinh viên | — | P | **L** | Luồng nghiệp vụ 2 |
| Audit log, Evidence Drawer, xuất/nhập `db.json` | **L** | — | P | `core/audit.js`, `ui/drawer.js`, `ui/transfer.js` |
| Thanh kiểm thử trạng thái `?states=1` | **L** | — | — | `ui/view-state.js` |
| Rà soát accessibility & bàn phím | P | P | **L** | Toàn bộ |

### Giai đoạn 5 — Kiểm thử & Hoàn thiện (Tuần 6)

| Hạng mục | Nhật | Hoàng | Phi | Sản phẩm bàn giao |
|---|:--:|:--:|:--:|---|
| Kiểm thử 4 luồng nghiệp vụ liên thông | R | **L** | P | Biên bản kiểm thử |
| Kiểm thử phân quyền (sai vai trò, chưa đăng nhập) | **L** | P | P | Kết quả 403/redirect |
| Kiểm thử CRUD Giảng viên/Admin + Reset DB | — | — | **L** | Kết quả CRUD |
| Kiểm thử responsive (mobile/tablet/desktop) | **L** | P | P | Ảnh chụp các breakpoint |
| Kiểm thử trạng thái tải/trống/lỗi | P | P | **L** | `?states=1` |
| Rà soát tài liệu, README, screen-list | **L** | P | P | Bộ tài liệu `docs/` |
| Đóng gói, chuẩn bị demo | **L** | P | P | Bản chạy demo |

> **Ghi chú:** mọi thành viên đều tham gia review chéo ít nhất một phân hệ không phải của mình trước khi merge vào `dev`.

---

## 3. Quy ước làm việc nhóm

### 3.1. Mô hình nhánh Git

Nhóm dùng mô hình rút gọn hai nhánh chính:

| Nhánh | Vai trò | Quy tắc |
|---|---|---|
| `main` | Nhánh ổn định, dùng để demo/nộp bài | Chỉ merge từ `dev` khi đã kiểm thử; có thể gắn tag phiên bản (`v1.0.0`) |
| `dev` | Nhánh tích hợp | Nhận merge từ các nhánh tính năng; phải chạy được |
| `feature/<phân-hệ>-<mô-tả>` | Nhánh tính năng cá nhân | Tách từ `dev`, ví dụ `feature/student-concept-studio` |
| `fix/<mô-tả>` | Nhánh sửa lỗi | Tách từ `dev` hoặc `main` khi cần hotfix |

Quy trình:

1. `git checkout dev && git pull origin dev`
2. `git checkout -b feature/<phân-hệ>-<mô-tả>`
3. Commit theo quy tắc bên dưới, push lên remote.
4. Mở Pull Request vào `dev`, gắn ít nhất một reviewer khác phân hệ.
5. Review xong, squash-merge vào `dev`; khi đủ ổn định mới merge `dev` → `main`.

**Không** commit trực tiếp lên `main`; **không** force-push lên `main`/`dev`.

### 3.2. Quy tắc đặt tên commit

Định dạng: `type(scope): mô tả ngắn ở thể mệnh lệnh`

| `type` | Dùng khi |
|---|---|
| `feat` | Thêm tính năng/màn hình mới |
| `fix` | Sửa lỗi |
| `style` | Chỉnh CSS, định dạng, không đổi logic |
| `refactor` | Tái cấu trúc, đổi tên, không đổi hành vi |
| `docs` | Cập nhật tài liệu (`README`, `docs/`) |
| `data` | Thay đổi `data/db.json` |
| `test` | Thêm/sửa kiểm thử |
| `chore` | Cấu hình, dọn dẹp |

`scope` là phân hệ hoặc module: `guest`, `student`, `teacher`, `admin`, `layout`, `api`, `concept`, `review`, `viewer`, `studio3d`, `auth`, `docs`…

Ví dụ:

```text
feat(student): thêm bước 3 bố trí mặt bằng trong Concept Studio
fix(auth): chặn chuyển hướng tới đường dẫn ngoài sau đăng nhập
style(admin): căn lại toolbar lọc vật liệu trên mobile
feat(teacher): thêm pin chú thích trên mặt bằng khi chấm đồ án
data: bổ sung vật liệu pending mat-008 vào seed
docs: cập nhật bảng kiểm kê màn hình theo vai trò
refactor(api): tách store khỏi facade api.js
```

Quy ước bổ sung:

- Tiêu đề ≤ 72 ký tự, không viết hoa chữ đầu sau dấu hai chấm, không dấu chấm cuối.
- Mỗi commit chỉ giải quyết **một** mục đích; tránh commit trộn nhiều phân hệ.
- Nếu cần giải thích dài, thêm phần thân commit nêu **lý do** thay đổi.

### 3.3. Quy tắc thư mục và tệp

| Vị trí | Quy ước |
|---|---|
| Trang HTML nghiệp vụ | Đặt ở **thư mục gốc**, tiền tố theo vai trò: `visitor-`, `student-`, `teacher-`, `admin-`; trang hạ tầng giữ tên gốc (`index`, `login`, `register`, `profile`, `403`, `404`) |
| CSS | Chỉ trong `assets/css/`; phân hệ một tệp (`visitor/student/teacher/admin.css`), phần dùng chung đặt ở `global/components/layout/states/graphics/responsive` |
| JS nghiệp vụ | `assets/js/<vai-tro>/<màn-hình>.js`, tên tệp kebab-case trùng màn hình |
| JS lõi | `assets/js/core/` (dữ liệu, quy tắc, hình học); không import ngược từ `core` sang `student/teacher/...` |
| Thành phần UI dùng chung | `assets/js/ui/` |
| Đồ họa | `assets/js/graphics/` |
| Ảnh | `assets/images/{avatars,projects}/`, đặt tên kebab-case |
| Học liệu | `assets/docs/lectures/module-<n>.pdf` |
| Dữ liệu | Chỉ `data/db.json`; không tạo file dữ liệu rời |
| Tài liệu | `docs/`; thiết kế ở `design/` |

Quy tắc mã nguồn:

- Dùng **ES Modules** (`import`/`export`), không biến toàn cục; thao tác DOM bọc trong `createPageScope` khi có cleanup.
- Mọi chèn chuỗi do người dùng nhập vào `innerHTML` phải qua `escapeHtml`.
- Truy cập dữ liệu qua 6 hàm của `api.js`, **không** đọc/ghi trực tiếp `localStorage` cho 7 entity.
- Trang bảo vệ phải `await requireRole(...)`/`requireAuth([...])` trước khi tải dữ liệu.
- Giữ nguyên cấu trúc class dùng chung trong `components.css`; style riêng đặt ở CSS phân hệ.
- Không thêm thư viện front-end mới vào mã nguồn chính (Three.js/Tailwind chỉ trong `studio3d/`).

### 3.4. Quy trình review & Definition of Done

Một tính năng được coi là **hoàn thành** khi:

1. Chạy đúng trên Live Server, không lỗi Console.
2. Trang bảo vệ chặn đúng vai trò, chuyển hướng đúng.
3. Có đủ trạng thái tải/trống/lỗi; thao tác ghi có toast/alert/loading.
4. Responsive ở mobile (≤ 480px), tablet (≤ 768px), desktop (≥ 1024px).
5. Thao tác bàn phím và escape hoạt động với lớp phủ.
6. Được ít nhất một thành viên khác phân hệ review.
7. Tài liệu (`screen-list.md`) cập nhật nếu thêm/đổi màn hình.

### 3.5. Kênh phối hợp

- Trao đổi hằng ngày qua nhóm chat; chốt quyết định kỹ thuật bằng ghi chú trong PR hoặc `docs/`.
- Trước khi sửa `data/db.json`, `assets/js/core/*`, `assets/js/api.js`, `assets/js/auth.js`, `assets/js/layout.js`: thông báo nhóm và nêu lý do.
- Cuối mỗi tuần: họp ngắn rà soát tiến độ theo bảng giai đoạn, cập nhật trạng thái màn hình trong `docs/screen-list.md`.
