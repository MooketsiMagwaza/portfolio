/**
 * Keyboard navigation for the whole desktop. Arrow keys act on whatever is in front, so nothing has to be
 * clicked first: a focused row of controls (Dock, desktop icons, filters) moves within itself, and otherwise
 * the keys go to the front window. Menus, Spotlight, Quick Look and tab lists handle their own keys.
 */
import { apps } from '@/data/apps';
import { finderKey } from './finder';
import { $, $$, isTypingTarget, must } from './lib';
import { isQuickLookOpen } from './quicklook';
import { isSpotlightOpen } from './spotlight';
import { closeApp, focusFront, getActiveId, openApp } from './windows';

type Group = { selector: string; items: string; vertical?: boolean; activate?: boolean };

const groups: Group[] = [
  { selector: '.dock', items: '.dock__btn' },
  { selector: '.desktop-icons', items: '.desktop-icon', vertical: true },
  { selector: '.chips', items: '.chip', activate: true },
  { selector: '.sidebar__nav', items: '.side-item', vertical: true },
  { selector: '[role="radiogroup"]', items: '[role="radio"]', activate: true },
];

const dockApps = apps.filter((app) => app.dock);

/** Move within a row or column of controls. Returns false when the key means nothing there. */
function moveInGroup(event: KeyboardEvent, group: Group, root: HTMLElement): boolean {
  const items = $$<HTMLElement>(group.items, root).filter((el) => el.checkVisibility());
  const at = items.indexOf((event.target as HTMLElement).closest<HTMLElement>(group.items) as HTMLElement);
  if (at < 0) return false;
  const [prev, next] = group.vertical ? ['ArrowUp', 'ArrowDown'] : ['ArrowLeft', 'ArrowRight'];
  let to = -1;
  if (event.key === prev) to = (at - 1 + items.length) % items.length;
  else if (event.key === next) to = (at + 1) % items.length;
  else if (event.key === 'Home') to = 0;
  else if (event.key === 'End') to = items.length - 1;
  const item = items[to];
  if (!item) return false;
  item.focus();
  item.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  if (group.activate) item.click();
  return true;
}

/** Scroll the part of a window that overflows. */
function scrollWindow(win: HTMLElement, key: string): boolean {
  const pane = $$<HTMLElement>('.inspector, .view, .about__panels, .contact__scroll, .scroll-fade', win).find(
    (el) => el.checkVisibility() && el.scrollHeight > el.clientHeight + 1 && getComputedStyle(el).overflowY !== 'visible',
  );
  if (!pane) return false;
  const page = pane.clientHeight * 0.85;
  const by: Record<string, number> = { ArrowDown: 56, ArrowUp: -56, PageDown: page, PageUp: -page };
  if (!by[key]) return false;
  pane.scrollBy({ top: by[key] });
  return true;
}

/** Step through a window's own tab list, from anywhere in that window. */
function stepTab(win: HTMLElement, delta: number): boolean {
  const tabs = $$<HTMLElement>('[role="tab"]', win);
  const at = tabs.findIndex((tab) => tab.getAttribute('aria-selected') === 'true');
  const next = tabs[(at + delta + tabs.length) % tabs.length];
  if (!next) return false;
  next.click();
  next.focus({ preventScroll: true });
  return true;
}

function windowKey(event: KeyboardEvent): boolean {
  const id = getActiveId();
  const { key } = event;
  if (!id) {
    if (!key.startsWith('Arrow')) return false;
    const first = $$<HTMLElement>('.desktop-icon, .dock__btn').find((el) => el.checkVisibility());
    first?.focus();
    return Boolean(first);
  }
  const win = must(`[data-window="${id}"]`);
  if (id === 'finder' && finderKey(event)) return true;
  if (id === 'about' && (key === 'ArrowLeft' || key === 'ArrowRight')) return stepTab(win, key === 'ArrowRight' ? 1 : -1);
  if (id === 'notes' && (key === 'ArrowUp' || key === 'ArrowDown')) return stepTab(win, key === 'ArrowDown' ? 1 : -1);
  return scrollWindow(win, key);
}

function onKey(event: KeyboardEvent): boolean {
  const target = event.target as HTMLElement;
  const { key } = event;

  if (isTypingTarget(target) && (target as HTMLInputElement).type !== 'checkbox') {
    // Escape steps out of a field, back to its window, where the shortcuts work again.
    const win = target.closest<HTMLElement>('[data-window]');
    if (key !== 'Escape' || !win) return false;
    win.focus({ preventScroll: true });
    return true;
  }

  for (const group of groups) {
    const root = target.closest<HTMLElement>(group.selector);
    if (root && moveInGroup(event, group, root)) return true;
  }

  // Up from the Dock goes back to the front window.
  if (key === 'ArrowUp' && target.closest('.dock')) return focusFront();

  if (key === '?') {
    openShortcuts();
    return true;
  }
  const app = event.repeat ? undefined : dockApps[Number(key) - 1];
  if (app) {
    openApp(app.id);
    return true;
  }

  // Everything below belongs to the front window, so leave the menu bar, Dock and panels alone.
  if (target !== document.body && !target.closest('[data-window]')) return false;
  const id = getActiveId();
  if (key === 'Escape' && id && !event.repeat) {
    closeApp(id);
    return true;
  }
  return windowKey(event);
}

const sheet = (): HTMLDialogElement => must<HTMLDialogElement>('[data-shortcuts]');

export function openShortcuts(): void {
  if (!sheet().open) sheet().showModal();
}

export function initKeyboard(): void {
  const dialog = sheet();
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog || (event.target as Element).closest('[data-shortcuts-close]')) dialog.close();
  });
  dialog.addEventListener('keydown', (event) => {
    // Nothing behind the sheet should react; Escape still closes it natively.
    event.stopPropagation();
    if (event.key === '?') dialog.close();
  });
  document.addEventListener('shortcuts:open', openShortcuts);

  document.addEventListener('keydown', (event) => {
    if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) return;
    if (isQuickLookOpen() || isSpotlightOpen() || $('.menu') || $('[data-notifications] :focus')) return;
    if (onKey(event)) event.preventDefault();
  });
}
