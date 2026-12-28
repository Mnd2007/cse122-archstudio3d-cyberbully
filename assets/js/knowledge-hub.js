// Trang tổng hợp trực quan hoá kiến thức và tiện ích mở rộng AI cho cả 4 vai trò.
// Mọi thao tác CRUD/lọc/tìm kiếm đi qua api.js + data/db.json; phân quyền theo auth.js.

import { requireAuth } from './auth.js';
import { createScope, createPageScope } from './core/scope.js';
import { createAiAssistant } from './modules/ai-assistant.js';
import { createFlashcardsView } from './modules/flashcards.js';
import { createKnowledgeMap } from './modules/knowledge-map.js';
import { createQuizView } from './modules/quiz.js';
import { DEFAULT_SAMPLE_BLOCKS, createStepSimulation } from './modules/step-simulation.js';
import { loadLearningData, queryRecords, scopeSuggestions } from './modules/learning-data.js';
import { renderError, renderSkeleton } from './ui.js';
import { ROLE_LABELS } from './ui/layout-nav.js';
import { escapeHtml } from './utils.js';

const user = await requireAuth();
if (!user) throw new Error('Yêu cầu đăng nhập để mở Trung tâm tri thức.');

const region = document.querySelector('#hub-region');
const summary = document.querySelector('#hub-summary');
const searchInput = document.querySelector('#hub-search');
const searchResults = document.querySelector('#hub-search-results');
const roleBadge = document.querySelector('#hub-role');
const scope = createPageScope('knowledge-hub');

const state = {
  data: null,
  tab: 'map',
  tabScope: null,
  flashcardFilter: {},
  flashcardsView: null,
  query: ''
};

roleBadge.textContent = `${ROLE_LABELS[user.role] || user.role} · ${user.name}`;

function disposeTab() {
  state.tabScope?.dispose();
  state.tabScope = null;
  state.flashcardsView = null;
}

function renderSummary() {
  const d = state.data;
  const cards = [
    ['Bài giảng công bố', d.lessons.filter((item) => item.status === 'published').length],
    ['Công trình mẫu', d.projects.length],
    ['Vật liệu đã duyệt', d.materials.filter((item) => item.status === 'approved').length],
    ['Flashcard', d.flashcards.length],
    ['Lượt ôn / quiz', scopeAttemptsSafe(d.quizAttempts).length],
    ['Gợi ý AI đã lưu', scopeSuggestions(d.aiSuggestions, user).length]
  ];
  summary.innerHTML = cards.map(([label, count]) => `
    <div class="hub-stat"><strong>${count}</strong><span>${escapeHtml(label)}</span></div>
  `).join('');
}

function scopeAttemptsSafe(attempts) {
  return ['teacher', 'admin'].includes(user.role)
    ? attempts
    : attempts.filter((item) => item.userId === user.id);
}

function renderSearchResults() {
  const q = state.query.trim();
  if (!q) {
    searchResults.hidden = true;
    searchResults.innerHTML = '';
    return;
  }
  const d = state.data;
  const groups = [
    { label: 'Flashcard', tab: 'flashcards', items: queryRecords(d.flashcards, { q, entity: 'flashcards', pageSize: 5 }).items, text: (item) => item.front, detail: (item) => item.category },
    { label: 'Bài giảng', tab: 'map', items: queryRecords(d.lessons, { q, entity: 'lessons', pageSize: 4 }).items, text: (item) => item.title, detail: (item) => item.category },
    { label: 'Công trình', tab: 'map', items: queryRecords(d.projects, { q, entity: 'projects', pageSize: 4 }).items, text: (item) => item.name, detail: (item) => item.style },
    { label: 'Vật liệu', tab: 'map', items: queryRecords(d.materials, { q, entity: 'materials', pageSize: 4 }).items, text: (item) => item.name, detail: (item) => item.type },
    { label: 'Gợi ý AI', tab: 'ai', items: queryRecords(scopeSuggestions(d.aiSuggestions, user), { q, entity: 'aiSuggestions', pageSize: 4 }).items, text: (item) => item.input, detail: (item) => item.decision }
  ];
  const found = groups.filter((group) => group.items.length);

  searchResults.hidden = false;
  searchResults.innerHTML = found.length ? `
    <div class="hub-search-results__head"><strong>Kết quả cho “${escapeHtml(q)}”</strong><span>${found.reduce((sum, g) => sum + g.items.length, 0)} mục</span></div>
    <div class="hub-search-results__grid">
      ${found.map((group) => `
        <div class="hub-search-group">
          <h3>${escapeHtml(group.label)}</h3>
          <ul>
            ${group.items.map((item) => `
              <li><button type="button" data-hub-jump="${group.tab}" data-hub-value="${escapeHtml(item.lessonId || item.id)}">
                <strong>${escapeHtml(group.text(item))}</strong><small>${escapeHtml(group.detail(item) || '')}</small>
              </button></li>
            `).join('')}
          </ul>
        </div>
      `).join('')}
    </div>
  ` : `<p class="muted">Không tìm thấy kết quả cho “${escapeHtml(q)}”.</p>`;
}

function syncData() {
  return loadLearningData().then((data) => {
    if (state.data) Object.assign(state.data, data);
    else state.data = data;
    renderSummary();
    renderSearchResults();
  }).catch((error) => {
    renderError(region, error.message || 'Không nạp được dữ liệu từ db.json.');
  });
}

function reloadAll() {
  return syncData().then(renderTab);
}

function selectTab(tab) {
  state.tab = tab;
  document.querySelectorAll('[data-hub-tab]').forEach((button) => {
    const active = button.dataset.hubTab === tab;
    button.classList.toggle('is-active', active);
    button.setAttribute('aria-selected', String(active));
  });
  renderTab();
}

function renderTab() {
  if (!state.data) return;
  disposeTab();
  const scopeTab = createScope(`hub-${state.tab}`);
  state.tabScope = scopeTab;
  renderSkeleton(region, 2, 'card');

  const shared = { data: state.data, user, scope: scopeTab, onChange: syncData };

  if (state.tab === 'map') {
    createKnowledgeMap(region, state.data, {
      scope: scopeTab,
      onSelect: (action, value) => {
        if (action === 'flashcards') {
          state.flashcardFilter = { lessonId: value };
          selectTab('flashcards');
        }
      }
    });
    return;
  }

  if (state.tab === 'flashcards') {
    state.flashcardsView = createFlashcardsView(region, {
      ...shared,
      initialFilter: state.flashcardFilter
    });
    state.flashcardFilter = {};
    return;
  }

  if (state.tab === 'quiz') {
    createQuizView(region, shared);
    return;
  }

  if (state.tab === 'simulation') {
    const sourceBlocks = state.data.aiSuggestions[0]?.result?.blocks || DEFAULT_SAMPLE_BLOCKS;
    createStepSimulation(region, { scope: scopeTab, blocks: sourceBlocks, title: 'Mô phỏng mặt bằng từng bước' });
    return;
  }

  createAiAssistant(region, shared);
}

scope.delegate(document.querySelector('.hub-tabs'), 'click', '[data-hub-tab]', (_event, element) => {
  selectTab(element.dataset.hubTab);
});
scope.on(searchInput, 'input', (event) => {
  state.query = event.target.value;
  renderSearchResults();
});
scope.delegate(searchResults, 'click', '[data-hub-jump]', (_event, element) => {
  const target = element.dataset.hubJump;
  if (target === 'flashcards' && element.dataset.hubValue) {
    state.flashcardFilter = { lessonId: element.dataset.hubValue };
  }
  selectTab(target);
  region.scrollIntoView({ behavior: 'smooth', block: 'start' });
});
scope.on(document.querySelector('#hub-reload'), 'click', reloadAll);

await reloadAll();
