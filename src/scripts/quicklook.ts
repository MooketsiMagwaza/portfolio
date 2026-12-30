import { projects, shotsOf } from '@/data/projects';
import { $, $$, must, onSwipe } from './lib';

let root: HTMLElement;
let panel: HTMLElement;
let previousFocus: HTMLElement | null = null;

export const isQuickLookOpen = (): boolean => !root.hidden;

/** Show one screenshot of a project inside its Quick Look page. A project without screenshots has none to show. */
function showShot(slug: string, index: number): void {
  const project = projects.find((entry) => entry.slug === slug);
  const page = $(`[data-ql="${slug}"]`, root);
  if (!project || !page) return;
  const shots = shotsOf(project);
  const total = shots.length;
  if (!total) return;
  const next = (index + total) % total;
  page.dataset.current = String(next);
  $$('[data-shot]', page).forEach((frame) => (frame.hidden = Number(frame.dataset.shot) !== next));
  const caption = $('[data-ql-caption]', page);
  const count = $('[data-ql-count]', page);
  if (caption) caption.textContent = shots[next]?.caption ?? '';
  if (count) count.textContent = `${next + 1} / ${total}`;
  // The grid of thumbnails marks the one on show.
  $$('[data-ql-pick]', page).forEach((tile) => tile.setAttribute('aria-pressed', String(Number(tile.dataset.qlPick) === next)));
}

const activePage = (): HTMLElement | null => $<HTMLElement>('[data-ql]:not([hidden])', root);

const stepActive = (delta: number): boolean => {
  const page = activePage();
  const slug = page?.dataset.ql;
  if (!page || !slug) return false;
  showShot(slug, Number(page.dataset.current ?? 0) + delta);
  return true;
};

export type QuickLookEvent = { slug: string; shot: number; delta: number };

/** Tell Finder which project and screenshot are on show, so it can keep up or pick the next project. */
function report(name: 'ql:step' | 'ql:close', delta: number, page = activePage()): void {
  if (!page) return;
  const detail: QuickLookEvent = { slug: page.dataset.ql ?? '', shot: Number(page.dataset.current ?? 0), delta };
  document.dispatchEvent(new CustomEvent(name, { detail }));
}

export function openQuickLook(slug: string, shot = 0): void {
  const project = projects.find((entry) => entry.slug === slug);
  if (!project) return;

  $$('[data-ql]', root).forEach((page) => {
    page.hidden = page.dataset.ql !== slug;
    page.scrollTop = 0;
  });
  showShot(slug, shot);
  must('[data-ql-title]', root).textContent = project.filename;
  // The repository link only appears for a project whose repository is public.
  const open = must<HTMLAnchorElement>('[data-ql-open]', root);
  open.hidden = !project.repository;
  if (project.repository) open.href = project.repository;
  else open.removeAttribute('href');

  if (root.hidden) previousFocus = document.activeElement as HTMLElement | null;
  root.hidden = false;
  panel.focus({ preventScroll: true });
}

export function closeQuickLook(): void {
  if (root.hidden) return;
  const page = activePage();
  root.hidden = true;
  previousFocus?.focus({ preventScroll: true });
  previousFocus = null;
  if (page) report('ql:close', 0, page);
}

export function initQuickLook(): void {
  root = must('[data-ql-root]');
  panel = must('.quicklook__panel', root);

  $$('[data-quicklook-close]', root).forEach((el) => el.addEventListener('click', closeQuickLook));
  $$('[data-ql-step]', root).forEach((button) => {
    button.addEventListener('click', () => stepActive(Number(button.dataset.qlStep)));
  });
  // A thumbnail in the grid opens that screenshot on the stage.
  $$('[data-ql-pick]', root).forEach((tile) => {
    tile.addEventListener('click', () => {
      const slug = tile.closest<HTMLElement>('[data-ql]')?.dataset.ql;
      if (slug) showShot(slug, Number(tile.dataset.qlPick));
    });
  });

  $$('.quicklook__stage', root).forEach((stage) => onSwipe(stage, stepActive));

  // Space or Escape dismisses, like the real Quick Look. Capture so nothing underneath reacts.
  document.addEventListener(
    'keydown',
    (event) => {
      if (root.hidden) return;
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      // A focused button or thumbnail keeps its own Space.
      const onControl = Boolean((event.target as Element).closest('button, a'));
      if (event.key === 'Escape' || (event.key === ' ' && !onControl)) {
        event.preventDefault();
        event.stopPropagation();
        closeQuickLook();
      } else if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        // Arrow keys browse screenshots, as they do in the real Quick Look.
        if (stepActive(event.key === 'ArrowRight' ? 1 : -1)) {
          event.preventDefault();
          event.stopPropagation();
        }
      } else if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
        // Up and down change the project, and Finder decides which one is next.
        event.preventDefault();
        event.stopPropagation();
        panel.focus({ preventScroll: true });
        report('ql:step', event.key === 'ArrowDown' ? 1 : -1);
      } else if (event.key === 'PageDown' || event.key === 'PageUp') {
        event.preventDefault();
        const page = activePage();
        page?.scrollBy({ top: page.clientHeight * (event.key === 'PageDown' ? 0.85 : -0.85) });
      } else if (event.key === 'Tab') {
        // Keep focus inside the dialog.
        const focusable = $$<HTMLElement>('a[href], button', panel).filter((el) => !el.closest('[hidden]'));
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (!first || !last) return;
        if (event.shiftKey && (document.activeElement === first || document.activeElement === panel)) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    },
    true,
  );
}
