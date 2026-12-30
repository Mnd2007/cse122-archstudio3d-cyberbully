/**
 * Ngân hàng câu hỏi ôn tập CSE122 — tổng hợp 7 chương.
 * Mỗi chương gồm 25 câu hỏi trắc nghiệm có đáp án và giải thích.
 */

import chapter1 from './chapter-1.js';
import chapter2 from './chapter-2.js';
import chapter3 from './chapter-3.js';
import chapter4 from './chapter-4.js';
import chapter5 from './chapter-5.js';
import chapter6 from './chapter-6.js';
import chapter7 from './chapter-7.js';

export const CHAPTER_LABELS = {
  'les-001': 'Chương 1',
  'les-002': 'Chương 2',
  'les-003': 'Chương 3',
  'les-004': 'Chương 4',
  'les-005': 'Chương 5',
  'les-006': 'Chương 6',
  'les-007': 'Chương 7'
};

export const CHAPTER_QUIZ_BANK = {
  'les-001': chapter1,
  'les-002': chapter2,
  'les-003': chapter3,
  'les-004': chapter4,
  'les-005': chapter5,
  'les-006': chapter6,
  'les-007': chapter7
};

/** Chọn các câu trải đều trong chương để bài tổng ôn bao phủ toàn bộ nội dung. */
function pickEvenly(list, count) {
  if (count >= list.length) return [...list];
  return Array.from({ length: count }, (_, index) => list[Math.floor(index * list.length / count)]);
}

/**
 * Tạo đề tổng ôn kiểm tra khoảng 100 câu từ ngân hàng các chương đã công bố.
 * Phân bổ đều theo chương rồi đan xen để đề không bị dồn theo từng chương.
 */
export function buildFinalQuizQuestions(lessonIds = []) {
  const published = Array.isArray(lessonIds) ? lessonIds.filter((id) => CHAPTER_QUIZ_BANK[id]?.length) : [];
  const chapterIds = (published.length ? published : Object.keys(CHAPTER_QUIZ_BANK))
    .filter((id, index, array) => CHAPTER_QUIZ_BANK[id]?.length && array.indexOf(id) === index);

  if (!chapterIds.length) return [];

  const available = chapterIds.reduce((sum, id) => sum + CHAPTER_QUIZ_BANK[id].length, 0);
  const target = Math.min(100, available);
  const base = Math.floor(target / chapterIds.length);
  const extra = target % chapterIds.length;

  const picks = chapterIds.map((id, index) => {
    const take = Math.min(CHAPTER_QUIZ_BANK[id].length, base + (index < extra ? 1 : 0));
    return pickEvenly(CHAPTER_QUIZ_BANK[id], take).map((question) => ({
      ...question,
      lessonId: id,
      chapter: CHAPTER_LABELS[id] || id
    }));
  });

  const questions = [];
  const maxLength = Math.max(...picks.map((items) => items.length));
  for (let i = 0; i < maxLength; i += 1) {
    picks.forEach((items) => {
      if (items[i]) questions.push(items[i]);
    });
  }
  return questions;
}
