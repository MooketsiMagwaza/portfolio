import { initAppUi } from './appui';
import { initDock } from './dock';
import { initFinder } from './finder';
import { initKeyboard } from './keyboard';
import { isTouch } from './lib';
import { initMenus } from './menus';
import { notify } from './notify';
import { initQuickLook } from './quicklook';
import { initSpotlight } from './spotlight';
import { initStatusBar } from './statusbar';
import { initTerminal } from './terminal';
import { initTheme } from './theme';
import { initWindows, openApp } from './windows';

/** Start with the professional summary and CV so a recruiter does not need to search for context. */
function openFirstWindows(): void {
  openApp('about');
}

function welcome(): void {
  const hint = document.createElement('span');
  if (isTouch()) {
    hint.append('Tap an app below to look around. Swipe a screenshot to see the next one.');
  } else {
    const key = document.createElement('kbd');
    key.textContent = '?';
    hint.append('Use the arrow keys to look around. Press ', key, ' for every shortcut.');
  }
  const dismiss = notify({ title: 'Welcome', body: hint, icon: 'contacts', timeout: 7000 });
  // It has done its job once someone starts exploring.
  document.addEventListener('wm:change', dismiss, { once: true });
}

function boot(): void {
  initTheme();
  initWindows();
  initFinder();
  initQuickLook();
  initDock();
  initSpotlight();
  initMenus();
  initStatusBar();
  initTerminal();
  initAppUi();
  initKeyboard();

  openFirstWindows();
  window.setTimeout(welcome, 1600);
}

boot();
