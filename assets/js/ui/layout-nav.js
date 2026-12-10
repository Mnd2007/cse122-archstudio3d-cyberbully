// Dữ liệu điều hướng dùng chung cho Navbar/Sidebar/Footer: bảng liên kết theo vai trò.

export const ROLE_LABELS = {
  visitor: 'Khách tham quan',
  student: 'Sinh viên',
  teacher: 'Giảng viên',
  admin: 'Quản trị viên'
};

export const ROLE_DASHBOARDS = {
  student: 'student-dashboard.html',
  teacher: 'teacher-dashboard.html',
  admin: 'admin-dashboard.html'
};

export const PUBLIC_LINKS = [
  { href: 'index.html', label: 'Trang chủ' },
  { href: 'visitor-course-overview.html', label: 'Môn học' },
  { href: 'visitor-project-gallery.html', label: 'Công trình' },
  { href: 'visitor-material-library.html', label: 'Vật liệu' },
  { href: 'knowledge-hub.html', label: 'Tri thức & AI' }
];

export const VISITOR_SIDEBAR_LINKS = [
  { href: 'visitor-course-overview.html', index: '01', label: 'Tổng quan môn học', description: 'Lộ trình học theo chương' },
  { href: 'visitor-project-gallery.html', index: '02', label: 'Công trình mẫu', description: 'Không gian và phong cách' },
  { href: 'visitor-material-library.html', index: '03', label: 'Thư viện vật liệu', description: 'Tra cứu và mặt cắt tương tác' },
  { href: 'knowledge-hub.html', index: '04', label: 'Tri thức & AI', description: 'Sơ đồ, flashcard, quiz và trợ lý thiết kế' }
];

export const TEACHER_SIDEBAR_LINKS = [
  { href: 'teacher-dashboard.html', index: '01', label: 'Tổng quan giảng dạy', description: 'Thống kê lớp học và bài chờ chấm' },
  { href: 'teacher-lesson-manage.html', index: '02', label: 'Quản lý bài giảng', description: 'Nội dung, công bố và lưu trữ' },
  { href: 'teacher-project-manage.html', index: '03', label: 'Quản lý công trình', description: 'Hồ sơ mẫu và thư viện ảnh' },
  { href: 'teacher-assignment-build.html', index: '04', label: 'Xây dựng bài tập', description: 'Đề bài và tiêu chí đánh giá' },
  { href: 'teacher-review.html', index: '05', label: 'Chấm đồ án', description: 'Canvas, điểm và phản hồi' },
  { href: 'teacher-3d-studio.html', index: '06', label: 'Studio 3D', description: 'Mô hình 3D và dự toán vật tư' },
  { href: 'knowledge-hub.html', index: '07', label: 'Tri thức & AI', description: 'Sơ đồ, flashcard, quiz và trợ lý thiết kế' },
  { href: 'profile.html', index: '08', label: 'Hồ sơ cá nhân', description: 'Thông tin tài khoản' }
];

export const STUDENT_SIDEBAR_LINKS = [
  { href: 'student-dashboard.html', index: '01', label: 'Tổng quan học tập', description: 'Tiến độ, bài tập và điểm số' },
  { href: 'student-lesson-view.html', index: '02', label: 'Học bài giảng', description: 'Nội dung và công trình tham chiếu' },
  { href: 'student-project-gallery.html', index: '03', label: 'Gallery công trình', description: 'Lightbox và ghi chú cá nhân' },
  { href: 'student-concept-studio.html', index: '04', label: 'Concept Studio', description: 'Phác thảo mặt bằng 3 bước' },
  { href: 'student-3d-studio.html', index: '05', label: 'Studio 3D', description: 'Mô hình 3D và dự toán vật tư' },
  { href: 'student-assignment-do.html', index: '06', label: 'Bài tập và nộp bài', description: 'Thuyết minh, bài nộp và nhận xét' },
  { href: 'knowledge-hub.html', index: '07', label: 'Tri thức & AI', description: 'Sơ đồ, flashcard, quiz và trợ lý thiết kế' },
  { href: 'profile.html', index: '08', label: 'Hồ sơ cá nhân', description: 'Thông tin tài khoản' }
];

export const ADMIN_SIDEBAR_LINKS = [
  { href: 'admin-dashboard.html', index: '01', label: 'Tổng quan hệ thống', description: 'Thống kê, phân quyền và khôi phục dữ liệu' },
  { href: 'admin-user-management.html', index: '02', label: 'Quản lý người dùng', description: 'Tài khoản, vai trò và trạng thái hoạt động' },
  { href: 'admin-material-management.html', index: '03', label: 'Quản lý vật liệu', description: 'Duyệt, cập nhật giá và lưu trữ' },
  { href: 'knowledge-hub.html', index: '04', label: 'Tri thức & AI', description: 'Giám sát sơ đồ, thẻ học và gợi ý AI' },
  { href: 'profile.html', index: '05', label: 'Hồ sơ cá nhân', description: 'Thông tin tài khoản' }
];

/** Danh sách liên kết Navbar: vai trò đăng nhập được thêm "Không gian của tôi". */
export function navigationLinksFor(user) {
  if (!user) return PUBLIC_LINKS;
  return [
    ...(ROLE_DASHBOARDS[user.role]
      ? [{ href: ROLE_DASHBOARDS[user.role], label: 'Không gian của tôi' }]
      : []),
    ...PUBLIC_LINKS.filter((link) => link.href !== 'index.html')
  ];
}

/** Sidebar lấy danh sách theo data-sidebar của trang, chỉ khớp vai trò mới dùng menu nội bộ. */
export function sidebarLinksFor(user, sidebarType = 'public') {
  if (sidebarType === 'visitor') {
    return [
      ...VISITOR_SIDEBAR_LINKS,
      ...(user ? [{ href: 'profile.html', index: '05', label: 'Hồ sơ cá nhân', description: 'Thông tin tài khoản' }] : [])
    ];
  }

  if (sidebarType === 'admin' && user?.role === 'admin') return ADMIN_SIDEBAR_LINKS;
  if (sidebarType === 'teacher' && user?.role === 'teacher') return TEACHER_SIDEBAR_LINKS;
  if (sidebarType === 'student' && user?.role === 'student') return STUDENT_SIDEBAR_LINKS;

  if (user) {
    return [
      ...(ROLE_DASHBOARDS[user.role]
        ? [{ href: ROLE_DASHBOARDS[user.role], index: '01', label: 'Không gian của tôi', description: ROLE_LABELS[user.role] }]
        : []),
      ...VISITOR_SIDEBAR_LINKS.map((link, index) => ({ ...link, index: String(index + 2).padStart(2, '0') })),
      { href: 'profile.html', index: '06', label: 'Hồ sơ cá nhân', description: 'Thông tin tài khoản' }
    ];
  }

  return VISITOR_SIDEBAR_LINKS;
}
