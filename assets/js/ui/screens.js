// Registry 18 màn hình có vùng dữ liệu dùng cho viewState + Evidence Drawer checklist.

export const VIEW_STATES = ['normal', 'loading', 'empty', 'error'];

export const STATE_LABELS = {
  normal: 'Dữ liệu thực',
  loading: 'Đang tải',
  empty: 'Trống',
  error: 'Lỗi'
};

export const SCREENS = [
  {
    file: 'index.html',
    role: 'visitor',
    title: 'Trang chủ',
    regions: [{ id: 'featured-projects', label: 'Công trình nổi bật' }]
  },
  {
    file: 'visitor-course-overview.html',
    role: 'visitor',
    title: 'Tổng quan môn học',
    regions: [{ id: 'chapter-list', label: 'Chương & bài giảng' }]
  },
  {
    file: 'visitor-project-gallery.html',
    role: 'visitor',
    title: 'Công trình mẫu',
    regions: [{ id: 'project-grid', label: 'Danh sách công trình' }]
  },
  {
    file: 'visitor-material-library.html',
    role: 'visitor',
    title: 'Thư viện vật liệu',
    regions: [
      { id: 'material-stage', label: 'Mặt cắt tương tác' },
      { id: 'material-grid', label: 'Danh sách vật liệu' }
    ]
  },
  {
    file: 'student-dashboard.html',
    role: 'student',
    title: 'Tổng quan học tập',
    regions: [
      { id: 'metrics-region', label: 'Thẻ số liệu' },
      { id: 'progress-region', label: 'Tiến độ học tập' },
      { id: 'upcoming-assignments', label: 'Bài tập sắp tới' },
      { id: 'graded-submissions', label: 'Điểm đã công bố' }
    ]
  },
  {
    file: 'student-lesson-view.html',
    role: 'student',
    title: 'Học bài giảng',
    regions: [
      { id: 'lesson-list', label: 'Danh sách bài giảng' },
      { id: 'lesson-detail', label: 'Chi tiết bài giảng' }
    ]
  },
  {
    file: 'student-review.html',
    role: 'student',
    title: 'Ôn tập',
    regions: [
      { id: 'review-chapter-list', label: 'Danh sách chương ôn tập' },
      { id: 'review-chapter-mount', label: 'Quiz theo chương' },
      { id: 'review-final-mount', label: 'Quiz tổng ôn' }
    ]
  },
  {
    file: 'student-project-gallery.html',
    role: 'student',
    title: 'Gallery công trình',
    regions: [{ id: 'student-project-grid', label: 'Kết quả tìm kiếm' }]
  },
  {
    file: 'student-concept-studio.html',
    role: 'student',
    title: 'Concept Studio',
    regions: [
      { id: 'studio-data', label: 'Concept đã lưu' },
      { id: 'material-options', label: 'Gợi ý vật liệu' }
    ]
  },
  {
    file: 'student-assignment-do.html',
    role: 'student',
    title: 'Bài tập và nộp bài',
    regions: [
      { id: 'assignment-list', label: 'Danh sách bài tập' },
      { id: 'assignment-detail', label: 'Chi tiết đề bài' },
      { id: 'submission-history', label: 'Lịch sử nộp bài' }
    ]
  },
  {
    file: 'teacher-dashboard.html',
    role: 'teacher',
    title: 'Tổng quan giảng dạy',
    regions: [
      { id: 'metrics-region', label: 'Thẻ số liệu' },
      { id: 'teacher-chart', label: 'Biểu đồ tiến độ' },
      { id: 'review-queue', label: 'Hàng chờ chấm bài' }
    ]
  },
  {
    file: 'teacher-lesson-manage.html',
    role: 'teacher',
    title: 'Quản lý bài giảng',
    regions: [{ id: 'lesson-admin-list', label: 'Bảng bài giảng' }]
  },
  {
    file: 'teacher-project-manage.html',
    role: 'teacher',
    title: 'Quản lý công trình',
    regions: [
      { id: 'project-admin-list', label: 'Bảng công trình' },
      { id: 'project-material-options', label: 'Vật liệu gắn công trình' }
    ]
  },
  {
    file: 'teacher-assignment-build.html',
    role: 'teacher',
    title: 'Xây dựng bài tập',
    regions: [{ id: 'assignment-admin-list', label: 'Bảng bài tập & rubric' }]
  },
  {
    file: 'teacher-review.html',
    role: 'teacher',
    title: 'Chấm đồ án',
    regions: [
      { id: 'submission-list', label: 'Danh sách bài nộp' },
      { id: 'review-detail', label: 'Chi tiết bài nộp' }
    ]
  },
  {
    file: 'admin-dashboard.html',
    role: 'admin',
    title: 'Tổng quan hệ thống',
    regions: [
      { id: 'metrics-region', label: 'Thẻ số liệu' },
      { id: 'role-breakdown', label: 'Người dùng theo vai trò' },
      { id: 'system-health', label: 'Việc cần xử lý' },
      { id: 'entity-counts', label: 'Kiểm kê dữ liệu' }
    ]
  },
  {
    file: 'admin-user-management.html',
    role: 'admin',
    title: 'Quản lý người dùng',
    regions: [{ id: 'user-admin-list', label: 'Bảng tài khoản' }]
  },
  {
    file: 'admin-material-management.html',
    role: 'admin',
    title: 'Quản lý vật liệu',
    regions: [{ id: 'material-admin-list', label: 'Bảng vật liệu' }]
  }
];

export function getCurrentScreen(file = currentFile()) {
  return SCREENS.find((screen) => screen.file === file) || null;
}

export function currentFile() {
  return window.location.pathname.split('/').pop() || 'index.html';
}
