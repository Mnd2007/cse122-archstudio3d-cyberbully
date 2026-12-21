// Cầu nối giữa layout động và tầng kiểm chứng: trigger Evidence Drawer + thông báo migration.

import { createPageScope } from '../core/scope.js';
import { consumeMigrationNotice, getSystemConfig } from '../core/store.js';
import { closeDrawer, mountDrawerTrigger, openDrawer } from './drawer.js';
import { isStateBarEnabled, mountStateBarIfEnabled } from './view-state.js';
import { showToast } from './toast.js';

const scope = createPageScope('verification');

function reportMigration() {
  const notice = consumeMigrationNotice();
  if (notice) showToast(notice, 'info');
}

async function announceConfig() {
  const config = await getSystemConfig().catch(() => null);
  if (!config) return;
  if (config.canvasGridSizePx !== 20) {
    console.info(`[ArchStudio] canvasGridSizePx = ${config.canvasGridSizePx}px cho Concept Studio.`);
  }
}

export function initVerification() {
  const controls = document.querySelector('.site-header__controls');
  if (!controls) return;

  mountDrawerTrigger(controls);
  scope.on(controls, 'click', (event) => {
    if (event.target.closest('.drawer-trigger')) event.preventDefault();
  });
  scope.on(document, 'keydown', (event) => {
    if (event.altKey && (event.key === 'd' || event.key === 'D')) {
      event.preventDefault();
      const drawer = document.querySelector('#evidence-drawer');
      if (drawer?.classList.contains('is-open')) closeDrawer();
      else openDrawer();
    }
  });

  reportMigration();
  announceConfig();
}

// layout.js mount header/footer theo promise nên chờ event ready.
if (isStateBarEnabled()) mountStateBarIfEnabled();

if (document.querySelector('.site-header__controls')) {
  initVerification();
} else {
  window.addEventListener('archstudio:layout-ready', initVerification, { once: true });
}
