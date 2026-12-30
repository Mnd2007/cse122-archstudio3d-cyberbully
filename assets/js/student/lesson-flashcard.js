/**
 * student/lesson-flashcard.js
 * Khởi động Quiz tổng ôn kiểm tra toàn bộ chương trên trang student-lesson-view.html.
 */

import { requireRole } from '../auth.js';
import { getAll } from '../api.js';
import { mountFinalQuiz } from '../modules/lesson-quiz.js';
import { renderError, renderSkeleton } from '../ui.js';

const user = await requireRole('student');
const mount = document.querySelector('#flashcard-mount');
if (!mount) throw new Error('#flashcard-mount không tìm thấy trong DOM');

renderSkeleton(mount, 4, 'card');

try {
  const lessons = await getAll('lessons');
  const published = lessons.filter((l) => l.status === 'published');
  mountFinalQuiz(mount, published, user?.id || 'guest');
} catch (error) {
  renderError(mount, error, {
    onRetry: async () => {
      renderSkeleton(mount, 4, 'card');
      try {
        const lessons = await getAll('lessons');
        mountFinalQuiz(mount, lessons.filter((l) => l.status === 'published'), user?.id || 'guest');
      } catch (retryError) {
        renderError(mount, retryError);
      }
    }
  });
}
