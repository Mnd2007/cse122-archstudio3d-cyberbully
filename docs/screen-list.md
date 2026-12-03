# Kiểm kê màn hình — Archstudio

**Môn:** CSE122 · **Nhóm:** cyberbully · **Sản phẩm:** Archstudio
Tài liệu được lập bằng cách quét toàn bộ mã nguồn (25 tệp HTML cấp trang + `studio3d/index.html`, các module `assets/js/*`, `assets/css/*`, `data/db.json`) và đối chiếu với hành vi thực tế.

**Phạm vi kiểm kê:**

- **24 màn hình cấp trang** tại thư mục gốc: 6 trang hạ tầng/dùng chung, 3 trang Khách, 6 trang Sinh viên, 6 trang Giảng viên, 3 trang Admin.
- **01 ứng dụng 3D độc lập** (`studio3d/index.html`) chạy trong iframe, dùng chung cho Sinh viên và Giảng viên.
- **16 thành phần giao diện** (modal, drawer, tooltip, trạng thái, toast) xuất hiện lặp lại hoặc mang tính hệ thống.
- `__shot.html` là tiện ích chụp màn hình nội bộ, **không** tính là màn hình nghiệp vụ (xem Phụ lục).

**Quy ước trạng thái:** tất cả màn hình dưới đây đã có mã nguồn hoàn chỉnh và chạy được trong phạm vi mock dữ liệu, nên cột trạng thái ghi **Hoàn thành**.

---

## 1. Nhóm dùng chung & Khách (Guest)

Phụ trách: **Dương Minh Nhật (2551261062)** — giao diện Khách & dùng chung.

| STT | Mã màn hình | Tên màn hình / Chức năng | Vai trò truy cập | Mô tả chức năng & thành phần UI chính (khớp với code) | Người phụ trách | Trạng thái |
|---:|---|---|---|---|---|---|
| 1 | G01 | Trang chủ (`index.html`) | Công khai | Hero với tiêu đề "Không gian bắt đầu từ một ý tưởng", khối `hero__meta` (04 vai trò, 07 nhóm dữ liệu, CSE122), hai CTA "Khám phá với tư cách Khách"/"Đăng nhập". Lưới `quick-access__grid` gồm 4 `role-card` mang `data-demo-email` để đăng nhập nhanh; vùng `#featured-projects` do `home.js` đổ 3 công trình `published`; navbar công khai từ `PUBLIC_LINKS`. | Dương Minh Nhật | Hoàn thành |
| 2 | G02 | Đăng nhập (`login.html`) | Công khai (chặn khi đã đăng nhập) | Form `#login-form` gồm email/mật khẩu, `#login-error`; khối `#demo-title` với 4 nút tài khoản mẫu; `forms.js` kiểm tra định dạng; `auth.login()` loại bỏ `password` khỏi phiên; chuyển hướng theo `ROLE_HOME_PAGES` hoặc quay lại `archstudio_return_url`. | Dương Minh Nhật | Hoàn thành |
| 3 | G03 | Đăng ký (`register.html`) | Công khai | Form `#register-form`: họ tên, email, `#role` (chỉ `student`/`visitor`), mật khẩu, nhập lại mật khẩu; kiểm tra email trùng không phân biệt hoa/thường, mật khẩu ≥ 8 ký tự; tạo tài khoản `active`, tự đăng nhập và vào dashboard tương ứng; `#register-error`. | Dương Minh Nhật | Hoàn thành |
| 4 | G04 | Hồ sơ cá nhân (`profile.html`) | Đã đăng nhập (mọi vai trò) | Thẻ hồ sơ hiển thị avatar/tên/vai trò; form `#profile-form` cho sửa họ tên và chọn `#profile-avatar`; email `#profile-email` và vai trò `#profile-role` chỉ đọc; nút lưu/khôi phục; `updateSessionUser()` cập nhật header/sidebar tức thời; `#profile-alert`, `#profile-status`. | Dương Minh Nhật | Hoàn thành |
| 5 | G05 | Không có quyền (`403.html`) | Người dùng bị chặn | Đọc query `required` và `actual` để hiển thị vai trò cần/đang có; nút `#dashboard-link` về không gian phù hợp, `#login-link` đăng nhập tài khoản khác, `#logout-button` đăng xuất; `auth.redirectToForbidden()` sinh URL này. | Dương Minh Nhật | Hoàn thành |
| 6 | G06 | Không tìm thấy trang (`404.html`) | Công khai | Thông báo "Không gian này chưa tồn tại", đường quay về trang chủ và khu vực Khách; dùng chung header/footer. | Dương Minh Nhật | Hoàn thành |
| 7 | V01 | Tổng quan môn học (`visitor-course-overview.html`) | Khách / công khai | `#published-lesson-count` đếm chương `published`; `#roadmap-meta` mô tả "N chương · Dữ liệu xem trước"; `#lesson-roadmap` render các chương dạng thẻ mở rộng (`<details>`), mỗi chương hiện category, tiêu đề, tóm tắt, nội dung và badge công trình tham chiếu (`projectRefId`); có skeleton/empty/error qua `createViewStateController`; tài liệu PDF `documentUrl`. | Dương Minh Nhật | Hoàn thành |
| 8 | V02 | Công trình mẫu (`visitor-project-gallery.html`) | Khách / công khai | Thanh lọc `#project-search`, `#project-style`, `#project-area`; `#project-results` báo số kết quả; `#project-gallery` render `project-card` (ảnh, phong cách, diện tích, vị trí); nút "Hồ sơ vẽ 3D / CAD" mở dialog `#project-drawing-dialog` chứa viewer `#visitor-project-viewer` ở chế độ chỉ đọc (không có X-ray, không sửa pin). | Dương Minh Nhật | Hoàn thành |
| 9 | V03 | Thư viện vật liệu (`visitor-material-library.html`) | Khách / công khai | Chỉ nạp vật liệu `approved`; `#material-stage` là mặt cắt SVG với 4 hotspot cố định (Mái `mat-004`, Tường `mat-007`, Sàn `mat-005`, Kính `mat-003`); tooltip `#material-tooltip` hiển thị giá/đơn vị, công dụng, độ phù hợp khí hậu; `#material-search`, `#material-type`, `#material-count`, `#material-grid` liệt kê vật liệu; hotspot hỗ trợ hover/focus/click ghim, đóng bằng nút/Escape/nhấp ngoài. | Dương Minh Nhật | Hoàn thành |

---

## 2. Nhóm Sinh viên (Student)

Phụ trách: **Nguyễn Việt Hoàng (2551261031)** — giao diện Sinh viên. Cả 6 trang gọi `requireRole('student')` trước khi tải dữ liệu.

| STT | Mã màn hình | Tên màn hình / Chức năng | Vai trò truy cập | Mô tả chức năng & thành phần UI chính (khớp với code) | Người phụ trách | Trạng thái |
|---:|---|---|---|---|---|---|
| 10 | S01 | Tổng quan học tập (`student-dashboard.html`) | Sinh viên | Lời chào theo tên; `#metrics-region` hiển thị các chỉ số (bài giảng, bài tập, điểm trung bình…); `#progress-region` thể hiện tiến độ học; `#upcoming-assignments` liệt kê bài sắp đến hạn kèm hạn nộp; `#graded-submissions` liệt kê bài đã nộp và điểm mới nhất; liên kết nhanh tới các công cụ học tập. | Nguyễn Việt Hoàng | Hoàn thành |
| 11 | S02 | Học bài giảng (`student-lesson-view.html`) | Sinh viên | `#lesson-list` chỉ liệt kê bài `published`; chọn bài hiển thị `#lesson-detail` gồm tóm tắt, nội dung, liên kết PDF (`documentUrl`) và công trình tham chiếu; nút đánh dấu hoàn thành lưu vào `archstudio_lesson_progress_v1`; `#lesson-progress-label` hiển thị tiến độ; hỗ trợ query `?lesson=` để mở thẳng; skeleton/empty/error. | Nguyễn Việt Hoàng | Hoàn thành |
| 12 | S03 | Gallery công trình Sinh viên (`student-project-gallery.html`) | Sinh viên | Lọc `#student-project-search`, `#student-project-style`, `#student-project-area`; `#student-project-results`, `#student-project-grid`; mở lightbox `#project-lightbox` (ảnh lớn `#lightbox-image`, `#lightbox-counter`, dải thumbnail, vị trí/diện tích/phong cách/số ảnh, danh sách vật liệu); ô ghi chú `#project-note` + `#save-project-note` lưu vào `archstudio_project_notes_v1`, badge "Đã có ghi chú"; nút mở viewer 3D/CAD `#lightbox-viewer` (có bộ chọn tầng, đầy đủ điều khiển camera). | Nguyễn Việt Hoàng | Hoàn thành |
| 13 | S04 | Concept Studio (`student-concept-studio.html`) | Sinh viên | Stepper 3 bước (`data-step-panel` 1–3): (1) tên concept + ý tưởng chủ đạo; (2) phong cách kiến trúc + chọn vật liệu `approved` trong `#material-options`; (3) mặt bằng SVG `#concept-plan` với toolbar thêm khối, kéo di chuyển, resize góc, đổi màu/xóa trong inspector, phím mũi tên/Shift/Delete, công tắc `#snap-toggle` (lưới 20px), bộ đếm `#block-count`, Trợ lý quy tắc 10 luật và bảng vi phạm; `#existing-concept` mở concept đã lưu bằng `?concept=<id>`; `#save-concept` lưu `blocks[]` (loại bỏ `_id` tạm), style, `materials[]`. | Nguyễn Việt Hoàng | Hoàn thành |
| 14 | S05 | Bài tập & nộp bài (`student-assignment-do.html`) | Sinh viên | `#assignment-list` + `#assignment-count` liệt kê bài tập; `#assignment-detail` hiển thị đề bài, hạn nộp, thang điểm và `criteria[]`; form nộp gồm chọn Concept đính kèm + thuyết minh; nộp tạo `submissions` trạng thái `pending`; `#submission-history` hiển thị lịch sử nộp và điểm từng tiêu chí/nhận xét khi đã `graded`. | Nguyễn Việt Hoàng | Hoàn thành |
| 15 | S06 | Studio 3D & Dự toán (`student-3d-studio.html`) | Sinh viên | Trang bọc (`data-role="student"`, `data-sidebar="student"`) nhúng `studio3d/index.html` trong `#studio3d-frame`; nút `#studio3d-fullscreen` toàn màn hình, link mở tab mới; banner `#studio3d-offline` cảnh báo mất mạng; ghi chú cấu hình chỉ lưu trong phiên Studio; `assets/js/studio3d/main.js` chặn truy cập ngoài vai trò Sinh viên/Giảng viên. | Nguyễn Việt Hoàng | Hoàn thành |

---

## 3. Nhóm Giảng viên (Lecturer)

Phụ trách: **Nguyễn Tuấn Phi (2551261066)** — giao diện Giảng viên & Admin. Cả 6 trang gọi `requireRole('teacher')`.

| STT | Mã màn hình | Tên màn hình / Chức năng | Vai trò truy cập | Mô tả chức năng & thành phần UI chính (khớp với code) | Người phụ trách | Trạng thái |
|---:|---|---|---|---|---|---|
| 16 | T01 | Tổng quan giảng dạy (`teacher-dashboard.html`) | Giảng viên | Lời chào theo tên; `#metrics-region` thống kê bài giảng, công trình, bài tập, bài nộp, điểm trung bình; `#teacher-chart` trực quan hóa tình trạng nội dung & đánh giá; `#review-queue` là hàng đợi bài nộp `pending` cần chấm, bấm để sang trang chấm. | Nguyễn Tuấn Phi | Hoàn thành |
| 17 | T02 | Quản lý bài giảng (`teacher-lesson-manage.html`) | Giảng viên | Nút `#new-lesson`; tìm kiếm `#lesson-search`, lọc trạng thái `#lesson-status-filter`, bộ đếm `#lesson-admin-count`, danh sách `#lesson-admin-list`; dialog `#lesson-dialog` với form `#lesson-form` gồm tiêu đề, chuyên mục, trạng thái (`draft/published/archived`), tóm tắt, nội dung, chọn công trình liên kết `#lesson-project`; thông báo `#lesson-form-status`; CRUD qua API. | Nguyễn Tuấn Phi | Hoàn thành |
| 18 | T03 | Quản lý công trình mẫu (`teacher-project-manage.html`) | Giảng viên | `#new-project`; tìm/lọc `#project-admin-search`, `#project-admin-style`; `#project-admin-count`, `#project-admin-list`; dialog `#project-dialog` gồm tên, phong cách, diện tích, vị trí, danh sách URL ảnh động (`#photo-url-list`, `#add-photo-url`), chọn vật liệu `#project-material-options`, ghi chú, trạng thái; nút mở `#project-drawing-dialog` với viewer cho phép **bật sửa pin**, nhấp thêm/kéo dời/Delete xóa pin lưu vào `projects.pins`; `#drawing-pin-status`. | Nguyễn Tuấn Phi | Hoàn thành |
| 19 | T04 | Xây dựng bài tập (`teacher-assignment-build.html`) | Giảng viên | `#new-assignment`; tìm kiếm `#assignment-admin-search`, `#assignment-admin-count`, danh sách `#assignment-admin-list`; dialog `#assignment-dialog` + `#assignment-form`: tiêu đề, đề bài, hạn nộp `#assignment-deadline`, khối tiêu chí động `#criteria-rows` (mỗi dòng `name` + `maxScore`), nút `#add-criterion`, tổng điểm `#criteria-total` (đối chiếu thang 100), `#assignment-form-status`; CRUD qua API. | Nguyễn Tuấn Phi | Hoàn thành |
| 20 | T05 | Chấm đồ án (`teacher-review.html`) | Giảng viên | `#review-count`; tìm `#review-search`, lọc `#review-status-filter` (`all/pending/graded`), `#review-status`; `#submission-list` chọn bài nộp; `#review-detail` hiển thị mặt bằng SVG **chỉ đọc** qua `review-plan.js` kèm bảng **Chuẩn kỹ thuật** (10 luật) và lớp pin chú thích (pin trong vùng vi phạm tự nhận loại điểm trừ); form nhập điểm từng tiêu chí, tổng điểm tự tính, ô nhận xét chung; lưu cập nhật `criteriaScores`, `totalScore`, `feedback`, `pins`, `status: graded`. | Nguyễn Tuấn Phi | Hoàn thành |
| 21 | T06 | Studio 3D & Dự toán (`teacher-3d-studio.html`) | Giảng viên | Trang bọc tương tự S06 với `data-role="teacher"`, `data-sidebar="teacher"`; nhúng `studio3d/index.html`, nút toàn màn hình, mở tab mới, banner mất mạng; dùng cùng ứng dụng 3D nhưng trong không gian giảng dạy. | Nguyễn Tuấn Phi | Hoàn thành |

---

## 4. Nhóm Quản trị viên (Admin)

Phụ trách: **Nguyễn Tuấn Phi (2551261066)**. Cả 3 trang gọi `requireRole('admin')`.

| STT | Mã màn hình | Tên màn hình / Chức năng | Vai trò truy cập | Mô tả chức năng & thành phần UI chính (khớp với code) | Người phụ trách | Trạng thái |
|---:|---|---|---|---|---|---|
| 22 | A01 | Tổng quan hệ thống (`admin-dashboard.html`) | Admin | Lời chào; `#metrics-region` thống kê toàn hệ thống; `#role-breakdown` phân bố người dùng theo 4 vai trò; `#system-health` tình trạng dữ liệu; `#entity-counts` kiểm kê số bản ghi 7 entity; nút `#reset-database` gọi `resetDatabase()` sau hộp thoại `window.confirm` cảnh báo ghi đè, cập nhật lại dashboard ngay; `#admin-status` báo kết quả, giữ phiên nếu tài khoản hiện tại còn tồn tại và `active`. | Nguyễn Tuấn Phi | Hoàn thành |
| 23 | A02 | Quản lý người dùng (`admin-user-management.html`) | Admin | `#new-user`; tìm `#user-search`, lọc `#user-role-filter`, `#user-status-filter`, `#user-admin-count`, `#user-admin-status`, danh sách `#user-admin-list`; dialog `#user-dialog` + `#user-form` gồm họ tên, email, vai trò, trạng thái `active/disabled`, mật khẩu `#user-password` + gợi ý `#user-password-hint`, chọn avatar; kiểm tra email trùng, đổi vai trò, khóa/mở khóa; khóa quyền tự sửa vai trò/trạng thái/xóa tài khoản đang đăng nhập; `#user-form-status`; cập nhật phiên khi sửa chính mình. | Nguyễn Tuấn Phi | Hoàn thành |
| 24 | A03 | Quản lý vật liệu (`admin-material-management.html`) | Admin | `#new-material`; tìm `#material-admin-search`, lọc loại `#material-admin-type`, trạng thái `#material-admin-status`, `#material-admin-count`, `#material-admin-status-message`, danh sách `#material-admin-list`; dialog `#material-dialog` + `#material-form` gồm tên, loại, đơn giá (VND), đơn vị, công dụng, độ phù hợp khí hậu, ghi chú, trạng thái; thao tác **Duyệt** `pending → approved`, **Lưu trữ** `archived`, **Khôi phục** về `pending`; CRUD qua API. | Nguyễn Tuấn Phi | Hoàn thành |

---

## 5. Thành phần dùng chung: modal / drawer / tooltip / trạng thái

Các thành phần dưới đây không phải trang độc lập nhưng là "màn hình phụ" bắt buộc phải có trong thiết kế và kiểm thử. Phụ trách theo phân hệ sử dụng chính.

| STT | Mã màn hình | Tên thành phần / Chức năng | Vai trò sử dụng | Mô tả chức năng & thành phần UI chính (khớp với code) | Người phụ trách | Trạng thái |
|---:|---|---|---|---|---|---|
| 25 | M01 | Lightbox công trình | Sinh viên | Dialog `#project-lightbox`: ảnh lớn + bộ đếm `#lightbox-counter`, dải thumbnail `#lightbox-thumbnails`, thông tin vị trí/diện tích/phong cách/số ảnh, danh sách vật liệu `#lightbox-materials`, ô ghi chú và nút lưu; nút mở "Hồ sơ vẽ" (`#lightbox-viewer`); điều hướng ảnh trước/sau, đóng bằng Escape/nút đóng. | Nguyễn Việt Hoàng | Hoàn thành |
| 26 | M02 | Hồ sơ vẽ 3D / CAD (viewer 4 tab) | Khách (chỉ đọc), Sinh viên, Giảng viên | `ui/viewer.js` với `role="tablist"` 4 tab: **Phối cảnh 3D**, **Mặt cắt 3D**, **Mặt bằng CAD**, **Bảng thông số**; trạng thái tab + camera nhớ theo `projectId`; điều khiển xoay/zoom; xuất SVG tab đồ họa; chế độ X-ray và bộ chọn tầng theo vai trò; lớp pin chú thích (chỉ Giảng viên được sửa). | Nguyễn Tuấn Phi (viewer), Dương Minh Nhật (luồng Khách) | Hoàn thành |
| 27 | M03 | Material Tooltip & hotspot mặt cắt | Khách | 4 hotspot (`button.hotspot`) trên mặt cắt; `#material-tooltip` + `#tooltip-content`; hiển thị phần, loại, đơn giá/đơn vị, công dụng, độ phù hợp khí hậu; hover/focus mở tạm, click ghim, nút đóng/Escape/nhấp ngoài để đóng; `aria-expanded`, `aria-describedby`; chỉ render hotspot khi ID tồn tại và `approved`. | Dương Minh Nhật | Hoàn thành |
| 28 | M04 | Concept Studio — bảng Trợ lý quy tắc & Inspector | Sinh viên | Panel `evaluatePlan()` chạy sau mỗi thay đổi với 10 luật (khung 0–100, kích thước tối thiểu 5%, chồng lấn, mật độ 30–85%, phòng khách/ngủ, giao thông, cây xanh ≥ 15%, tỉ lệ cạnh ≤ 6:1, tối đa 24 khối); luật lỗi/cảnh báo đánh dấu khối bằng nét đứt đỏ; nhấp luật để chọn đúng khối; inspector đổi màu/xóa khối đang chọn. | Nguyễn Việt Hoàng | Hoàn thành |
| 29 | M05 | Dialog thêm/sửa bài giảng | Giảng viên | `#lesson-dialog` với tiêu đề động `#lesson-dialog-title`, các trường và kiểm tra dữ liệu; mở từ nút thêm hoặc nút sửa trên thẻ bài giảng; đóng bằng nút/Escape; lưu qua `api.create/update`. | Nguyễn Tuấn Phi | Hoàn thành |
| 30 | M06 | Dialog công trình + trình sửa pin | Giảng viên | `#project-dialog` (thông tin + URL ảnh động + vật liệu + trạng thái); dialog viewer `#project-drawing-dialog` cho phép bật chế độ pin, nhấp mặt bằng thêm pin, kéo dời, Delete xóa, lưu vào `projects.pins`; `#drawing-pin-status`. | Nguyễn Tuấn Phi | Hoàn thành |
| 31 | M07 | Dialog bài tập + tiêu chí động | Giảng viên | `#assignment-dialog`: thêm/xóa dòng tiêu chí (`#criteria-rows`, `#add-criterion`), mỗi dòng `name` + `maxScore`, tổng `#criteria-total` cảnh báo khi khác thang 100; kiểm tra hạn nộp. | Nguyễn Tuấn Phi | Hoàn thành |
| 32 | M08 | Dialog vật liệu | Admin | `#material-dialog`: thêm/sửa tên, loại, đơn giá, đơn vị, công dụng, độ phù hợp khí hậu, ghi chú, trạng thái; dùng cho cả thao tác duyệt/lưu trữ/khôi phục. | Nguyễn Tuấn Phi | Hoàn thành |
| 33 | M09 | Dialog người dùng | Admin | `#user-dialog`: thêm/sửa tài khoản, đổi vai trò, trạng thái, mật khẩu, avatar; email duy nhất; chặn tự khóa/đổi vai trò/xóa tài khoản đang đăng nhập. | Nguyễn Tuấn Phi | Hoàn thành |
| 34 | M10 | Hộp thoại xác nhận xóa | Giảng viên, Admin | `window.confirm` cảnh báo trước khi xóa bài giảng/công trình/bài tập/vật liệu/người dùng; nêu rõ dữ liệu tham chiếu không tự xóa. | Nguyễn Tuấn Phi | Hoàn thành |
| 35 | M11 | Hộp thoại xác nhận Reset DB | Admin | `window.confirm` trên A01 cảnh báo ghi đè tài khoản, bài học, công trình, vật liệu và bài nộp; nút hiển thị trạng thái "Đang khôi phục…" trong lúc chạy. | Nguyễn Tuấn Phi | Hoàn thành |
| 36 | M12 | Evidence Drawer & Xuất/Nhập `db.json` | Tất cả (nút trên header) | Drawer `#evidence-drawer` (mở bằng nút header hoặc `Alt + D`): thống kê 7 entity, nhật ký `auditLogs` (tác nhân, vai trò, hành động, đối tượng, diff); dialog "Xuất / Nhập db.json": tải tệp, chọn tệp hoặc dán JSON, gộp theo id và báo cáo `added/updated/skipped/conflicts/warnings`; nhập tệp hỏng báo lỗi, không ghi đè. | Dương Minh Nhật | Hoàn thành |
| 37 | M13 | Developer State Bar (`?states=1`) | Dev/Kiểm thử | Thanh "Kiểm thử giao diện" xuất hiện khi URL có `?states=1`; liệt kê vùng dữ liệu được điều khiển; chuyển vùng giữa **Đang tải / Trống / Lỗi / Dữ liệu thực** để kiểm thử skeleton, empty, error. | Dương Minh Nhật | Hoàn thành |
| 38 | M14 | Toast layer | Tất cả | `#toast-layer` hiển thị thông báo ngắn (success/info/error) cho thao tác lưu, xóa, xuất/nhập, cảnh báo; tự ẩn sau thời gian, có `role="status"`. | Dương Minh Nhật | Hoàn thành |
| 39 | M15 | Banner Studio 3D offline + toàn màn hình | Sinh viên, Giảng viên | `#studio3d-offline` hiện khi `navigator.onLine === false` hoặc có sự kiện `offline`; `#studio3d-fullscreen` gọi Fullscreen API cho iframe, fallback mở tab mới; link "Mở trong tab mới". | Nguyễn Tuấn Phi (tích hợp), Nguyễn Việt Hoàng (S06) | Hoàn thành |
| 40 | M16 | Bộ trạng thái tải / trống / lỗi | Tất cả | Helper `renderSkeleton`, `renderEmpty`, `renderError` (có nút thử lại), `setButtonLoading`, `showFormAlert`, `setFieldError`; áp dụng cho mọi danh sách và form; `aria-live="polite"` trên vùng dữ liệu. | Dương Minh Nhật | Hoàn thành |

---

## 6. Ma trận màn hình theo vai trò

| Vai trò | Màn hình chính | Thành phần phụ được dùng |
|---|---|---|
| Khách (Guest) | G01, G02, G03, G04*, G05, G06, V01, V02, V03 | M02 (chỉ đọc), M03, M12, M14, M16 |
| Sinh viên (Student) | G04, S01–S06 | M01, M02, M04, M12, M14, M15, M16 |
| Giảng viên (Lecturer) | G04, T01–T06 | M02 (sửa pin), M05, M06, M07, M10, M12, M15, M16 |
| Admin | G04, A01–A03 | M08, M09, M10, M11, M12, M16 |

`*` Khách chỉ vào G04 khi đăng nhập bằng tài khoản vai trò Khách.

---

## 7. Phụ lục

### 7.1. Ứng dụng 3D độc lập (`studio3d/index.html`)

Không phải trang trong luồng điều hướng chính; chạy trong iframe của S06/T06 hoặc mở tab riêng.

| Mã | Tên | Vai trò | Thành phần chính |
|---|---|---|---|
| D01 | Studio kiến trúc 3D & bảng dự toán | Sinh viên, Giảng viên | Chọn 4 mẫu nhà (nhà phố 3 tầng 5×16m; nhà cấp 4 mái Nhật 8×14m; biệt thự mini 2 tầng mái Thái 9×12m; nhà ống tối ưu ngân sách 4×14m); so sánh 3 phương án A/B/C; tách tầng (tất cả / T1 / T1–2 / T1–3); chế độ X-ray/2.5D khi WebGL ngắt; khung giàn giáo; hồ sơ yêu cầu khách hàng (phong cách, nhu cầu, kích thước, móng, mái, bố trí phòng, 9 nhóm vật liệu, tạp dụng cụ, nhân công, hệ số vận chuyển); bảng dự toán theo phần thô/hoàn thiện/tạp dụng cụ/nhân công; biểu đồ doughnut cơ cấu chi phí; bảng BOQ; thước đo cân đối ngân sách; toast. |

### 7.2. Tiện ích nội bộ (không tính màn hình nghiệp vụ)

| Tệp | Mục đích |
|---|---|
| `__shot.html` | Tự đăng nhập tài khoản Sinh viên, nhúng `student-lesson-view.html?lesson=...` để chụp ảnh kiểm thử; không dùng trong luồng người dùng. |

### 7.3. Ghi chú kiểm kê

- Tổng số **màn hình cấp trang**: 24 tệp HTML ở thư mục gốc (G01–G06, V01–V03, S01–S06, T01–T06, A01–A03) + 1 ứng dụng 3D (D01) = **25 đơn vị màn hình**.
- Tổng số **màn hình/thành phần phụ**: **16** (M01–M16).
- Mọi trang bảo vệ đều gọi `requireRole`/`requireAuth`; riêng ba trang `visitor-*` và `index.html` là công khai.
- Các trạng thái dữ liệu chuẩn của hệ thống: bài giảng/công trình `draft–published–archived`; vật liệu `pending–approved–archived`; bài nộp `pending–graded`; concept `draft–submitted`; tài khoản `active–disabled`.
