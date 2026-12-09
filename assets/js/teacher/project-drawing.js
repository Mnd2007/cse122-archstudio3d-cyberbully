// Hộp thoại hồ sơ vẽ của Giảng viên: viewer toàn quyền + lưu pin chú thích vào project.

import { update } from '../api.js';
import { createScope } from '../core/scope.js';
import { getSystemConfigSync } from '../core/store.js';
import { hideFormAlert, showFormAlert } from '../ui.js';
import { createProjectViewer } from '../ui/viewer.js';

export function createDrawingDialog({ dialog, host, title, status, scope, onSaved }) {
  let viewer = null;
  let viewerScope = null;
  let project = null;
  let saveHandle = null;
  let pendingPins = null;

  function dispose() {
    if (saveHandle) {
      window.clearTimeout(saveHandle);
      saveHandle = null;
    }
    viewer?.dispose();
    viewerScope?.dispose();
    viewer = null;
    viewerScope = null;
  }

  async function flushPins() {
    saveHandle = null;
    if (!project || !pendingPins) return;
    const pins = pendingPins;
    pendingPins = null;
    try {
      const saved = await update('projects', project.id, { pins });
      if (!saved) throw new Error('Không tìm thấy công trình để lưu pin.');
      project = saved;
      onSaved?.(saved);
      showFormAlert(status, `Đã lưu ${pins.length} pin chú thích vào hồ sơ công trình.`, 'success');
    } catch (error) {
      showFormAlert(status, error.message);
    }
  }

  function queueSave(pins) {
    pendingPins = pins;
    if (saveHandle) window.clearTimeout(saveHandle);
    saveHandle = window.setTimeout(flushPins, 450);
  }

  function open(nextProject, materials) {
    dispose();
    project = nextProject;
    title.textContent = nextProject.name;
    hideFormAlert(status);
    viewerScope = createScope('teacher-drawing');
    viewer = createProjectViewer(host, {
      project: nextProject,
      role: 'teacher',
      config: getSystemConfigSync(),
      scope: viewerScope,
      materials,
      pins: Array.isArray(nextProject.pins) ? nextProject.pins : [],
      onPinsChange: queueSave
    });
    dialog.showModal();
    document.body.classList.add('dialog-open');
  }

  function close() {
    if (dialog.open) dialog.close();
  }

  scope.delegate(dialog, 'click', '[data-close-drawing]', close);
  scope.on(dialog, 'click', (event) => { if (event.target === dialog) close(); });
  scope.on(dialog, 'close', () => {
    document.body.classList.remove('dialog-open');
    if (pendingPins) flushPins();
    dispose();
  });

  return { open, close };
}
