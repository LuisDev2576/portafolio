export const labels = {
  home: 'Inicio',
  profile: 'Perfil',
  list: 'Proyectos',
  cv: 'CV en línea',
  'aurea-studio': 'Áurea Studio',
  'casa-sonada': 'Casa soñada',
  idoc: 'iDOC',
  funnycat: 'Funny Cat',
  'dia-a-dia': 'Día a día',
} as const;
export type Route = keyof typeof labels;
export type ProjectKey = Exclude<Route, 'home' | 'profile' | 'list' | 'cv'>;
export const projects: ProjectKey[] = ['aurea-studio', 'casa-sonada', 'idoc', 'funnycat', 'dia-a-dia'];
export const devices = { mobile: 'Móvil', tablet: 'Tableta', desktop: 'Escritorio' };
export const sources = {
  direct: 'Directo o privado',
  github: 'GitHub',
  linkedin: 'LinkedIn',
  search: 'Buscadores',
  social: 'Redes sociales',
  other: 'Otro sitio',
  internal: 'Portafolio',
};
export const areas: Record<string, string> = {
  'cv-overview': 'Perfil profesional',
  'cv-tv': 'Mercado Play · Android TV',
  'cv-skills': 'Competencias técnicas',
  'cv-ai': 'Agentes de IA',
  'cv-lives': 'Lives en Clips',
  'cv-wm': 'WM Wireless & Mobile',
  'cv-sublime': 'Sublime Tech',
  intro: 'Presentación',
  featured: 'Destacados',
  more: 'Más proyectos',
  list: 'Listado',
  bio: 'Perfil profesional',
  work: 'Experiencia',
  lives: 'Lives en Clips',
  play: 'Mercado Play',
  wm: 'WM Wireless & Mobile',
  sublime: 'Sublime Tech',
  practice: 'Cómo trabajo',
  portfolio: 'En el portafolio',
  film: 'Reproductor',
  gallery: 'Galería',
  summary: 'Descripción',
  demo: 'Demo interactiva',
  implementation: 'Implementación',
  stack: 'Tecnologías',
  links: 'Enlaces externos',
  ai: 'Inteligencia artificial',
  footer: 'Pie de página',
};
export const actions: Record<string, string> = {
  'text-mode': 'Cambiar formato de lectura',
  'cv-top': 'Descargar CV · menú',
  'cv-profile': 'Descargar CV · perfil',
  'cv-reader': 'Descargar CV · lector',
  read: 'Leer CV en línea',
  animation: 'Animación de portada',
  start: 'Ver video',
  dismiss: 'Cerrar video',
  try: 'Abrir demo',
  untry: 'Volver a la galería',
  expand: 'Ampliar',
  shrink: 'Cerrar ampliación',
  zoom: 'Cambiar zoom',
  'zoom-in': 'Acercar CV',
  'zoom-out': 'Alejar CV',
  fit: 'Ajustar CV',
  linkedin: 'LinkedIn',
  github: 'GitHub',
  external: 'Visitar proyecto',
  systems: 'Sistema de la casa',
  rotate: 'Girar maqueta',
  finish: 'Acabado',
  box: 'Caja de archivo',
  fabric: 'Tela',
  model: 'Modelo',
  filter: 'Grupo',
  day: 'Día',
  habit: 'Hábito',
  content: 'Contenido',
  native: 'Control del video',
  logo: 'Inicio · fotografía',
  back: 'Volver a inicio',
  'back-profile': 'Volver al perfil',
  skip: 'Ir al contenido',
};
export type Kind =
  | 'open'
  | 'leave'
  | 'hide'
  | 'resume'
  | 'idle'
  | 'depth'
  | 'seen'
  | 'click'
  | 'play'
  | 'pause'
  | 'watch'
  | 'seek'
  | 'finish'
  | 'buffer'
  | 'fail'
  | 'rate'
  | 'sound'
  | 'full'
  | 'captions'
  | 'close'
  | 'rotate'
  | 'checkpoint';
// t y las duraciones en ms. Clic = x/y del documento en %, profundidad visible.
// watch = inicio y final de un tramo continuo de película y tiempo de reloj.
export type Trace = { t: number; k: Kind; i?: string; a?: number; b?: number; c?: number };
export type Snapshot = {
  visit: string;
  page: Route;
  started: number;
  seq: number;
  active: number;
  depth: number;
  device: keyof typeof devices;
  source: keyof typeof sources;
  duration: number;
  consent: 1;
  sections: Record<string, number>;
  events: Trace[];
};
export type View = Snapshot & { id: string; uid: string; updated: number };
export const DAY = 86400000;
export const dayNumber = (t: number) => Math.floor((t - 5 * 3600000) / DAY);
export type PageCounts = Record<string, number>;
export type DailyCounts = Record<string, Partial<Record<Route, PageCounts>>>;
export const RETENTION = 30 * DAY;
export const BREAK = 30 * 60000;
export const isProject = (s: string): s is ProjectKey => projects.some((p) => p === s);
export function pageFor(url: string): Route | undefined {
  const path = url.replace(/\/index\.html$/, '/').replace(/\/$/, '');
  if (path === '') return 'home';
  if (path === '/perfil') return 'profile';
  if (path === '/proyectos') return 'list';
  if (path === '/leer-cv') return 'cv';
  const item = path.split('/')[2];
  if (isProject(item) && path === '/proyectos/' + item) return item;
}
export function pageAreas(page: Route) {
  if (page === 'home')
    return ['intro', 'featured', 'more', ...projects.map((p) => 'card-' + p), 'footer'];
  if (page === 'profile')
    return [
      'bio',
      'lives',
      'play',
      'wm',
      'sublime',
      'practice',
      'portfolio',
      ...projects.map((p) => 'card-' + p),
      'footer',
    ];
  if (page === 'list') return ['list', ...projects.map((p) => 'card-' + p), 'footer'];
  if (page === 'cv')
    return [
      'reader-1',
      'cv-overview',
      'cv-tv',
      'cv-skills',
      'cv-ai',
      'reader-2',
      'cv-lives',
      'cv-wm',
      'cv-sublime',
      'footer',
    ];
  return [
    'film',
    'summary',
    'gallery',
    'implementation',
    'stack',
    'demo',
    ...(['aurea-studio', 'funnycat', 'idoc'].includes(page) ? ['links'] : []),
    ...(['aurea-studio', 'funnycat', 'casa-sonada'].includes(page) ? ['ai'] : []),
    'footer',
  ];
}
export const requestedCv = (e: Trace) =>
  e.k === 'click' && ['cv-top', 'cv-profile', 'cv-reader'].includes(e.i || '');
export const openedDemo = (e: Trace) => e.k === 'click' && e.i === 'try';
export function asTime(ms: number) {
  const seconds = Math.max(0, Math.floor(ms / 1000));
  return (
    (seconds >= 3600 ? Math.floor(seconds / 3600) + ':' : '') +
    String(Math.floor(seconds / 60) % 60).padStart(seconds >= 3600 ? 2 : 1, '0') +
    ':' +
    String(seconds % 60).padStart(2, '0')
  );
}
