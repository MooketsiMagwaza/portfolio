export type ProjectTag = 'web' | 'systems' | 'mobile' | 'docs';

/**
 * How a screenshot is presented: a browser window, a tablet, or a landscape phone drawn around it,
 * or `bare` for images that already come with their own Mac window or iPhone mockup.
 */
export type Frame = 'browser' | 'tablet' | 'phone' | 'bare';

export type Shot = {
  /** File name (without extension) inside public/images/projects/<slug>/. */
  file: string;
  alt: string;
  caption: string;
  /** Pixel size of the optimised image, used to reserve space before it loads. */
  w: number;
  h: number;
  /** Overrides the project's default frame for this one image. */
  frame?: Frame;
};

/** The stack, grouped (Frontend, Backend, Data, Observability, ...), for a project whose architecture is worth showing. */
export type StackGroup = { label: string; items: string[] };

export type Project = {
  slug: string;
  name: string;
  /** How the project appears as a "file" in the Finder-style gallery. */
  filename: string;
  /** The Finder "Kind" column. */
  kind: string;
  kicker: string;
  summary: string;
  /** The longer story behind the project. */
  story: string;
  evidence: string;
  next?: string;
  /** Where the project stands when it is not finished, for example "In development". Leave it out for shipped work. */
  status?: string;
  /** Leave the list empty when the stack is not settled yet. */
  stack: string[];
  /** The same stack in groups, shown as labelled chips in the Finder and Quick Look. Optional: without it `stack` is shown as one row. */
  stackGroups?: StackGroup[];
  tags: ProjectTag[];
  /** The public repository. Leave it out while the repository is private: no link is shown. */
  repository?: string;
  featured: boolean;
  /** The default frame for this project's screenshots. Only used when the project has `shots`. */
  frame?: Frame;
  /** Colours behind the cover and the screenshots: a gradient and a soft highlight. */
  theme: { from: string; to: string; glow: string };
  /** One to three characters drawn on the cover when there is no screenshot. Defaults to the first letter of the name. */
  mark?: string;
  /**
   * Real screenshots; the first one is the cover. Optional: without them the project gets a typographic
   * cover and a "Screenshots coming soon" line, and the gallery and its pager are left out.
   */
  shots?: [Shot, ...Shot[]];
};

export const tagLabels: Record<ProjectTag, string> = {
  web: 'Web',
  systems: 'Systems',
  mobile: 'Mobile',
  docs: 'Docs',
};

/** Resolve a path inside /public against the site's base path (e.g. /portfolio). */
const base = import.meta.env.BASE_URL.replace(/\/$/, '');
export const asset = (path: string): string => `${base}/${path}`;

/** The screenshots a project has (none is fine: it then shows a typographic cover). */
export const shotsOf = (project: Project): Shot[] => project.shots ?? [];
export const hasShots = (project: Project): boolean => shotsOf(project).length > 0;

export const shotFrame = (project: Project, shot: Shot): Frame => shot.frame ?? project.frame ?? 'browser';
export const shotUrl = (project: Project, shot: Shot): string => asset(`images/projects/${project.slug}/${shot.file}.webp`);
/** The small cover image, or null when the project has no screenshots. */
export const coverThumbUrl = (project: Project): string | null => {
  const first = project.shots?.[0];
  return first ? asset(`images/projects/${project.slug}/${first.file}-sm.webp`) : null;
};

/** The characters drawn on a typographic cover. */
export const coverMark = (project: Project): string => project.mark ?? project.name.trim().charAt(0).toUpperCase();

/**
 * Aspect ratio of a framed screenshot (frame included), so layout is stable before the image loads.
 * The constants mirror the frame proportions in apps.css.
 */
export function frameAspect(frame: Frame, shot: Shot): number {
  const { w, h } = shot;
  if (frame === 'bare') return w / h;
  if (frame === 'browser') return w / (h + w * 0.04);
  const pad = frame === 'tablet' ? 0.022 : 0.018;
  return (w + 2 * pad * w) / (h + 2 * pad * w);
}

/** The flat `stack` list (Spotlight, the Terminal, search) from the groups. */
const stackOf = (groups: StackGroup[]): string[] => groups.flatMap((group) => group.items);

// Each item was checked against the repository: the Cargo workspace and package.json, the compose files,
// pyproject.toml and the CI workflows.
const tandemStack: StackGroup[] = [
  { label: 'Android', items: ['Kotlin', 'Jetpack Compose', 'OkHttp'] },
  { label: 'Linux service', items: ['Rust', 'Axum', 'Tokio', 'D-Bus'] },
  { label: 'Desktop', items: ['Tauri 2', 'JavaScript', 'HTML', 'CSS'] },
  { label: 'Connection', items: ['Tailscale', 'WebSockets', 'HTTP'] },
];

const daymarkStack: StackGroup[] = [
  { label: 'Interface', items: ['Astro', 'JavaScript', 'CSS'] },
  { label: 'Team server', items: ['Node.js', 'SQLite', 'Server-sent events'] },
  { label: 'Desktop', items: ['Tauri 2', 'Rust'] },
  { label: 'Tooling', items: ['Playwright', 'Docker Compose', 'GitHub Actions'] },
];

const tingdongStack: StackGroup[] = [
  { label: 'Course', items: ['React', 'TypeScript', 'Vite', 'FSRS'] },
  { label: 'Captions', items: ['Kotlin', 'Jetpack Compose', 'MediaProjection'] },
  { label: 'On the phone', items: ['sherpa-onnx', 'ONNX Runtime', 'ML Kit'] },
  { label: 'Tooling', items: ['Python', 'Robolectric', 'GitHub Actions'] },
];

const tagwiseStack: StackGroup[] = [
  { label: 'Frontend', items: ['React', 'TypeScript', 'Vite', 'MapLibre'] },
  { label: 'Backend', items: ['Rust', 'Axum', 'nginx gateway'] },
  { label: 'Data', items: ['PostgreSQL', 'Redis'] },
  { label: 'Observability', items: ['OpenTelemetry', 'Prometheus', 'Grafana', 'Tempo'] },
  { label: 'Tooling', items: ['Docker', 'Fumadocs', 'GitHub Actions'] },
];

// Order is the order they are shown in: Daymark, Tandem, Opaline, Tagwise, then Tingdong; the first is selected when the desktop opens. (Tsela and StockLink are company assets and are not shown here.)
//
// Adding a project is a data change: add an entry here and the Finder, Quick Look, Spotlight and the
// Terminal all pick it up. Leave out `repository` while a repository is private and `shots` until there
// are screenshots; use `stack: []` while the stack is not settled; set `status` for unfinished work.
export const projects: Project[] = [
  {
    slug: 'daymark',
    name: 'Daymark',
    filename: 'Daymark.app',
    kind: 'Collaborative calendar and workspace',
    kicker: 'A calendar, pages and a canvas in one place',
    summary:
      'A shared home for a small team: a visual calendar, block pages, a drawing canvas and a file library, all working on the same tasks.',
    story:
      'Planning a project usually means a calendar in one app, notes in another, and drawings in a third. I built Daymark to keep them together. A sticky note on the canvas can become a task, the task can be dragged onto a day, and a page can show it live. The interface is meant to be recognised at a glance: a call shows its people, a design shows its picture, and every project keeps one colour and one object everywhere it appears.',
    evidence:
      'The interface is an Astro site with plain JavaScript and CSS and no UI framework. The same build runs as a browser demo, on a Node and SQLite team server with live updates, and as a Tauri desktop app that saves its data as ordinary files. One set of design tokens feeds every screen, and a script rejects values from outside it. Unit and browser tests cover the app, including two people working on one server. All screenshots show sample data.',
    status: 'In development',
    stack: stackOf(daymarkStack),
    stackGroups: daymarkStack,
    tags: ['web', 'systems'],
    repository: 'https://github.com/MooketsiMagwaza/daymark',
    featured: true,
    frame: 'bare',
    theme: { from: '#1e1e1e', to: '#7b3fd1', glow: '#ffcd29' },
    mark: 'D',
    shots: [
      { file: 'cover', alt: 'Daymark’s Today screen on violet: projects as a tree on the left and the week beside it in pastel cards', caption: 'Today: the week as a board (sample data)', w: 1440, h: 900 },
      { file: 'week', alt: 'Daymark’s calendar week with a different card for each kind of work, and one task card lifted out in front', caption: 'A week of cards you can recognise (sample data)', w: 1440, h: 900 },
      { file: 'projects', alt: 'Three project cards in yellow, peach and mint, each with its own object in coloured glass, and the next tasks under them', caption: 'Every project has its own colour and object (sample data)', w: 1440, h: 900 },
      { file: 'canvas', alt: 'A canvas seen at an angle, with a web page, a phone screen, sticky notes and live tasks joined by arrows', caption: 'A canvas for screens, flows and rough ideas (sample data)', w: 1440, h: 900 },
      { file: 'page', alt: 'A page with a sunset cover, a callout, to-dos and a link to another page', caption: 'Pages made of blocks, with links both ways (sample data)', w: 1440, h: 900 },
      { file: 'people', alt: 'Four people as coloured cards, with what each is doing and the hours planned', caption: 'Who is on what, and where the week goes (sample data)', w: 1440, h: 900 },
      { file: 'dark', alt: 'The Today screen in dark mode, with cards in full colour', caption: 'The same day in dark mode (sample data)', w: 1440, h: 900 },
      { file: 'phone', alt: 'Three phones showing Projects, a short version of Today and the calendar', caption: 'A shorter version for a phone (sample data)', w: 1440, h: 900 },
    ],
  },
  {
    slug: 'tandem',
    name: 'Tandem',
    filename: 'Tandem.app',
    kind: 'Linux and Android companion',
    kicker: 'Review a command from your phone',
    summary: 'Follow Claude Code and Codex from Android, return to a running terminal and answer phone calls from Linux.',
    story: 'A single command can hold up a coding session while I’m away from my laptop. I built Tandem so I could read that command on my phone and approve or decline it there. When a reply needs more context, I can open the same terminal and see what happened before the request.',
    evidence: 'A Rust service keeps sessions available when the desktop window closes. The Android app and Tauri window share a WebSocket protocol over Tailscale. Terminal access requires a separate approval on the laptop. If a file transfer stalls, the service reports the last confirmed byte so the upload can resume.',
    stack: stackOf(tandemStack),
    stackGroups: tandemStack,
    tags: ['mobile', 'systems'],
    repository: 'https://github.com/MooketsiMagwaza/tandem',
    featured: true,
    frame: 'bare',
    theme: { from: '#0b1240', to: '#2f4bff', glow: '#93a3ff' },
    shots: [
      { file: 'cover', alt: 'Tandem in blue on a laptop and a phone: the battery of both, and an agent waiting for an answer', caption: 'A laptop and a phone, each able to see the other (sample data)', w: 1440, h: 900 },
      { file: 'desktop-home', alt: 'Tandem on Linux showing laptop readings and coding sessions', caption: 'Laptop activity and coding sessions', w: 1240, h: 780 },
      { file: 'phone-agents', alt: 'Android view of coding agents and their activity', caption: 'Claude Code and Codex on Android', w: 540, h: 1170 },
      { file: 'desktop-phone', alt: 'Tandem desktop showing a paired phone and its controls', caption: 'Phone controls on the Linux desktop', w: 1240, h: 780 },
      { file: 'phone-day', alt: 'Android charts of laptop activity over time', caption: 'Laptop readings throughout the day', w: 540, h: 1170 },
    ],
  },
  {
    slug: 'opaline',
    name: 'Opaline',
    filename: 'Opaline.app',
    kind: 'Local-first productivity workspace',
    kicker: 'Apps, files, time and focus in one Windows workspace',
    summary:
      'A local-first Windows productivity workspace that combines desktop organisation, installed apps, screen-time insight, Pomodoro focus, Zen mode, and a calm screen saver.',
    story:
      'Opaline turns a busy Windows desktop into a purpose-built productivity space without replacing the shell or taking control of the user’s files. A global hotkey opens a full-screen acrylic workspace with organised Desktop panes, custom home screens, a searchable installed-app library, and a mirror of pinned and running apps. Screen-time history, a configurable Pomodoro timer, Zen prompts, and an optional screen saver bring organisation and attention management into the same interface. Opaline reads the Desktop, but never moves, renames or deletes its files and makes no network requests.',
    evidence:
      'The shipped Windows application uses Tauri 2 with a Rust backend and a framework-free TypeScript and CSS interface. Its settings cover blur, tint, layout, hotkey and opt-in login startup; local JSON stores pane metadata, workspaces, screen time and shell preferences. Window previews stay in memory, screen-time data stays local, and Windows-key routing is optional and preserves system shortcuts. Release v0.2.1 is available as NSIS, MSI and portable builds. TypeScript and Rust tests cover the data and layout rules; remaining real-device checks are listed openly in the project work order.',
    stack: ['Tauri 2', 'Rust', 'TypeScript', 'CSS', 'WebView2', 'Windows APIs'],
    tags: ['systems'],
    repository: 'https://github.com/MooketsiMagwaza/opaline',
    featured: true,
    frame: 'bare',
    theme: { from: '#0c1830', to: '#315a80', glow: '#b9ddff' },
    mark: 'Op',
    shots: [
      { file: 'home', alt: 'Opaline Home showing organised desktop panes over a softened Windows desktop and a bottom taskbar mirror', caption: 'Desktop items organised into virtual panes', w: 1280, h: 800 },
      { file: 'apps', alt: 'Opaline All apps page with a searchable catalogue of installed Windows applications', caption: 'Searchable installed-app catalogue', w: 1280, h: 800 },
      { file: 'screen-time', alt: 'Opaline screen-time page with local app usage totals and a daily chart', caption: 'Local screen-time totals', w: 1280, h: 800 },
      { file: 'focus', alt: 'Opaline Focus page with a timer, daily progress and Zen controls', caption: 'Focus timer and local progress', w: 1280, h: 800 },
    ],
  },
  {
    slug: 'tagwise',
    name: 'Tagwise',
    filename: 'Tagwise.app',
    kind: 'Asset and stock register',
    kicker: 'One shared register for assets and stock',
    summary:
      'A browser-based asset, stock, batch and expiry register for retailers and organisations that need more than a spreadsheet without buying a desktop POS subscription and add-ons.',
    story:
      'Tagwise started with a pharmacy problem in my own family: my sister needed a practical way to track batches, bulk stock and expiry dates, but the usual answer was a paid point-of-sale subscription plus separate extensions and a dedicated desktop setup. Tagwise turns that workflow into a browser-based register that feels familiar to spreadsheet users. It keeps the table view, Excel and CSV import, and bulk editing people already understand, then adds expiry warnings, QR and barcode scanning, printable labels, stock movement history, multi-person stock-takes, roles and site maps. The aim is a lower-friction alternative for pharmacies, retailers, schools, clinics and offices that should work on the devices they already have.',
    evidence:
      'The app is a React and TypeScript single-page app built with Vite, with a flat Apple-style interface: system-like surfaces, hairline borders, one accent and no decorative gradients. The spreadsheet-like register supports saved views, filters and columns; stock lines carry batches and expiry dates, the dashboard calls out batches expiring within 60 days, and a saved view isolates expiring stock. It also includes asset and stock history, QR labels, typed, handheld or camera scanning, Excel and CSV import with row-level validation, multi-person stock-takes, roles, stale-edit conflict handling and a MapLibre sites map. The backend is a Rust workspace of five Axum services, identity, register, notifications, media and ops, behind an nginx gateway, with PostgreSQL and Redis. Prometheus, Grafana, Tempo, OpenTelemetry, Fumadocs, Docker Compose and GitHub Actions form the operating foundation. The development stack has been started and all ten containers reported healthy. The browser build works with a labelled local sample workspace and does not need a dedicated desktop app, but it is not yet connected to the backend services. The repository is public but currently all rights reserved; an open-source licence still needs to be chosen before calling it open source.',
    stack: stackOf(tagwiseStack),
    stackGroups: tagwiseStack,
    tags: ['web'],
    repository: 'https://github.com/MooketsiMagwaza/tagwise',
    featured: true,
    frame: 'bare',
    theme: { from: '#1f1503', to: '#a86a05', glow: '#ffb526' },
    mark: 'Tw',
    shots: [
      { file: 'cover', alt: 'Tagwise on yellow: its home page on a laptop and the list of assets on a phone', caption: 'One register, on a laptop and a phone (sample workspace)', w: 1440, h: 900 },
      { file: 'home', alt: 'Tagwise’s home page in its sample workspace: what needs attention, a stock-take in progress and recent activity', caption: 'Home: what needs attention (sample workspace)', w: 1420, h: 999 },
      { file: 'register', alt: 'Tagwise’s register: a table of assets with saved views, filters and columns', caption: 'The register, with saved views and filters (sample data)', w: 1420, h: 999 },
      { file: 'asset', alt: 'A Tagwise asset page with its details, who has it, and a QR label ready to print', caption: 'An asset with its QR label (sample data)', w: 1420, h: 999 },
      { file: 'import', alt: 'Tagwise’s spreadsheet import, with the rows that have problems marked before anything is written', caption: 'Importing a spreadsheet, problems shown first (sample data)', w: 1420, h: 999 },
      { file: 'sites', alt: 'Tagwise’s sites page: six places on a map of Botswana, with a list beside it', caption: 'Sites on a map (sample data)', w: 1420, h: 999 },
      { file: 'phone', alt: 'Tagwise’s home page on a phone, in an iPhone frame', caption: 'The same app on a phone (sample workspace)', w: 600, h: 1293 },
      { file: 'phone-register', alt: 'Tagwise’s asset register on a phone, in an iPhone frame', caption: 'The register on a phone (sample workspace)', w: 600, h: 1293 },
    ],
  },
  {
    slug: 'tingdong',
    name: 'Tingdong 听懂',
    filename: 'Tingdong.app',
    kind: 'Chinese course with live captions',
    kicker: 'Learn Chinese, then understand it when you hear it',
    summary:
      'A beginner’s Chinese course with lessons, handwriting, flashcards and quizzes that adapt, and an Android overlay that captions real videos with Chinese, pinyin and English.',
    story:
      'I am teaching myself Chinese. A course gets me the words, but the Chinese I want to understand is spoken fast, in short videos, by people who are not thinking of learners. Tingdong is for both: a path through HSK 1 and 2, a little at a time, and live captions that show those same words when real people say them. Words the course teaches stand out in the captions. The name, 听懂, means to understand what you hear.',
    evidence:
      'The course is a React and TypeScript web app with 25 units, 491 words and 371 characters to write from memory. It keeps a chance of recall for every word and picks each quiz question from it, next to spaced-repetition flashcards, tone training, stories, practice exams and a wall of paintings about Chinese culture. The captions are a Kotlin app: a foreground service passes the sound of other apps to a streaming speech model on the phone, a dictionary of 110,000 words splits the Chinese, and nothing you watch is uploaded. The Android app holds both halves: it opens on the course, and a word saved from a video comes back as a flashcard with the line it was heard in. The course also runs in the browser, and a website holds the documentation. The app has run from sound to English on an Android 16 emulator, and a real phone comes next. Screenshots use a made-up learner and made-up lines.',
    status: 'In development',
    stack: stackOf(tingdongStack),
    stackGroups: tingdongStack,
    tags: ['mobile', 'web'],
    repository: 'https://github.com/MooketsiMagwaza/tingdong',
    featured: true,
    frame: 'bare',
    theme: { from: '#16302a', to: '#1f4436', glow: '#f05a1a' },
    mark: '听',
    shots: [
      { file: 'cover', alt: 'Tingdong on a phone: a floating box with Chinese, pinyin and English over a painted video of a noodle stall, next to a woman with earphones and a phone', caption: 'What is being said, on top of the video (made-up lines)', w: 1440, h: 1080 },
      { file: 'course', alt: 'Three phones with the course: today’s plan, a new character with its parts and a memory hook, and a right answer in a quiz', caption: 'The course: a plan for the day, characters and quizzes (made-up learner)', w: 1440, h: 1080 },
      { file: 'word', alt: 'The floating box up close, with the word 辣椒 tapped and its meaning, hot pepper, below', caption: 'Tap a word to look it up (made-up lines)', w: 1440, h: 1080 },
      { file: 'screens', alt: 'Three phones: with pinyin and English, with only the Chinese, and with the box shrunk to a dot', caption: 'Hide what you already know (made-up lines)', w: 1440, h: 1080 },
      { file: 'saved', alt: 'Tingdong’s main screen with three saved words', caption: 'Saved words, which come back as flashcards (sample words)', w: 1440, h: 1080 },
      { file: 'culture', alt: 'Six paintings: a Peking opera face, a lion dance, tea being poured, hotpot, Spring Festival and a train through a building in Chongqing', caption: 'Food, festivals and places, each with its word', w: 1440, h: 1080 },
    ],
  },
];

export const featuredProjects = projects.filter((project) => project.featured);
