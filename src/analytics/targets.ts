import { pageFor, type Snapshot } from './model';

export function source(): Snapshot['source'] {
  if (!document.referrer) return 'direct';
  try {
    const url = new URL(document.referrer);
    const host = url.hostname;
    if (url.origin === location.origin) return 'internal';
    if (/(^|\.)(linkedin\.com|lnkd\.in)$/.test(host)) return 'linkedin';
    if (/(^|\.)github\.com$/.test(host)) return 'github';
    if (/(^|\.)(google\.[a-z.]+|bing\.com|duckduckgo\.com|search\.yahoo\.com)$/.test(host))
      return 'search';
    if (
      /(^|\.)(t\.co|x\.com|twitter\.com|facebook\.com|instagram\.com|reddit\.com|whatsapp\.com)$/.test(
        host,
      )
    )
      return 'social';
    return 'other';
  } catch {
    return 'direct';
  }
}
const selectors: Record<string, string> = {
  intro: '.intro',
  featured: '.selected > .section-header',
  more: '.more > h2',
  list: '.worklist',
  bio: '.bio',
  work: '.career',
  lives: '.work-product:first-of-type',
  play: '.work-product:nth-of-type(2)',
  wm: '.employer:nth-of-type(2)',
  sublime: '.employer:nth-of-type(3)',
  practice: '.practice',
  portfolio: '.portfolio-links',
  film: '.film.feature',
  gallery: '[data-photo]',
  demo: '[data-demo]',
  summary: '.summary',
  implementation: '[data-note]',
  stack: '.implementation .chips',
  links: '.live-links',
  ai: '.case .ai',
  footer: '.footer',
};
export function regions() {
  const result = new Map<string, Element>();
  for (const [id, selector] of Object.entries(selectors)) {
    const el = document.querySelector(selector);
    if (el) result.set(id, el);
  }
  document
    .querySelectorAll<HTMLAnchorElement>('.tile-body, .worklist a, .portfolio-links a')
    .forEach((link) => {
      const p = pageFor(link.pathname);
      if (p) result.set('card-' + p, link.closest('.tile') ?? link);
    });
  document.querySelectorAll('[data-reader-page]').forEach((el, n) => {
    if (n < 9) result.set('reader-' + (n + 1), el);
  });
  return result;
}
// Solo códigos de elementos conocidos. Nunca texto, campos, coordenadas exactas ni URLs.
export function targetOf(el: Element) {
  const topic = el.closest<HTMLElement>('[data-cv-topic]')?.dataset.cvTopic;
  if (topic) return 'area-' + topic;
  const film = el.closest<HTMLElement>('[data-film-preview]')?.dataset.filmPreview;
  const a = el.closest('a');
  if (a) {
    if (a.hasAttribute('download'))
      return a.closest('header') ? 'cv-top' : a.closest('.bio') ? 'cv-profile' : 'cv-reader';
    if (a.matches('[data-play]')) return 'start';
    if (a.matches('[data-slide]')) return 'slide-' + (Number(a.dataset.slide) + 1);
    if (a.matches('.expand')) return 'expand';
    if (a.matches('.skip')) return 'skip';
    if (a.matches('.back')) return a.pathname === '/perfil/' ? 'back-profile' : 'back';
    if (a.matches('.identity')) return 'logo';
    if (a.origin === location.origin) {
      const page = pageFor(a.pathname);
      if (page === 'cv') return 'read';
      if (page)
        return (
          (a.closest('.project-picker')
            ? 'switch-'
            : a.closest('.tile, .worklist, .portfolio-links')
              ? 'card-'
              : 'nav-') + page
        );
    }
    if (a.hostname === 'github.com') return 'github';
    if (a.hostname === 'www.linkedin.com') return 'linkedin';
    return 'external';
  }
  const b = el.closest('button');
  if (b) {
    if (b.matches('[data-try]')) return b.getAttribute('aria-pressed') === 'true' ? 'untry' : 'try';
    if (b.matches('[data-toggle-clip]') && film)
      return (b.hasAttribute('data-paused') ? 'on-' : 'off-') + film;
    if (b.closest('.sculpture')) return 'animation';
    const buttons: Record<string, string> = {
      'close-film': 'dismiss',
      magnify: 'zoom',
      close: 'shrink',
      step: 'systems',
      rotation: 'rotate',
      source: 'finish',
      'location-label': 'box',
      fabric: 'fabric',
      model: 'model',
      filter: 'filter',
      day: 'day',
      habit: 'habit',
    };
    if (b.matches('[data-zoom-in]')) return 'zoom-in';
    if (b.matches('[data-zoom-out]')) return 'zoom-out';
    if (b.matches('[data-fit]')) return 'fit';
    if (b.matches('[data-reading]')) return 'text-mode';
    for (const [key, action] of Object.entries(buttons)) {
      if (b.matches('[data-' + key + ']')) {
        const selector = 'button[data-' + key + ']';
        const index = Array.from(document.querySelectorAll(selector)).indexOf(b) + 1;
        const name = key === 'source' && b.hasAttribute('data-location-label') ? 'box' : action;
        return document.querySelectorAll(selector).length > 1 ? name + '-' + index : name;
      }
    }
  }
  if (el.closest('video')) return 'native';
  if (el.closest('.model-stage')) return 'rotate';
  for (const [name, selector] of Object.entries(selectors))
    if (el.closest(selector)) return 'area-' + name;
  return 'content';
}

export function visible(el: Element, dialog: Element | null) {
  if (dialog && !dialog.contains(el)) return false;
  const rect = el.getBoundingClientRect();
  if (rect.width < 1 || rect.height < 1) return false;
  const w = Math.max(0, Math.min(rect.right, innerWidth) - Math.max(0, rect.left));
  const h = Math.max(0, Math.min(rect.bottom, innerHeight) - Math.max(0, rect.top));
  return w * h >= 0.35 * Math.min(innerHeight, rect.height) * Math.min(innerWidth, rect.width);
}
