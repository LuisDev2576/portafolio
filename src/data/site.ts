import type { Slug } from './projects';

export const author = {
  name: 'Luis Daniel Martínez',
  fullName: 'Luis Daniel Martínez Barrios',
  role: 'Desarrollador de software',
  specialty: 'Desarrollador Android y Android TV',
  location: 'Cartagena, Colombia',
  github: 'https://github.com/LuisDev2576',
  linkedin: 'https://www.linkedin.com/in/luis2576',
};

export const mercadoLibre = [
  {
    product: 'Lives en Clips',
    platform: 'Android móvil',
    period: 'Abr 2026 – actualidad',
    description:
      'Construí la librería de chat que usan creadores y espectadores. Si un envío falla, el mensaje queda escrito para reintentarlo. También implementé la pausa y reanudación de las transmisiones.',
    tools: ['Kotlin', 'Jetpack Compose', 'Amazon IVS Chat', 'Navigation Compose'],
  },
  {
    product: 'Mercado Play',
    platform: 'Android TV',
    period: 'Mar 2025 – abr 2026',
    description:
      'Desarrollé carruseles configurables desde el servidor y ajusté el foco al navegar con el control remoto. Para medir qué tarjetas llegaban a verse, eliminé registros duplicados y envié los eventos por lotes.',
    tools: ['Leanback', 'Coroutines', 'StateFlow', 'Retrofit', 'Datadog'],
  },
];

export const profileHighlights: { slug: Slug; tools: string[] }[] = [
  { slug: 'dia-a-dia', tools: ['Kotlin', 'Jetpack Compose', 'Firestore'] },
  { slug: 'idoc', tools: ['Kotlin Multiplatform', 'React', 'Three.js'] },
  { slug: 'aurea-studio', tools: ['TypeScript', 'Three.js', 'WebGL'] },
  { slug: 'casa-sonada', tools: ['Blender', 'JavaScript', 'WebP'] },
  { slug: 'funnycat', tools: ['Python', 'JavaScript', 'Firebase Hosting'] },
];

export const previousRoles = [
  {
    company: 'WM Wireless & Mobile',
    period: 'May 2024 – mar 2025',
    description:
      'Migré aplicaciones de Java a Kotlin, de XML a Jetpack Compose y de GreenDAO a Room. También formé al equipo en Compose.',
  },
  {
    company: 'Sublime Tech',
    period: 'Oct 2019 – ene 2024',
    description:
      'Desarrollé formularios con fotos y geolocalización que funcionaban sin conexión. Al recuperar la red, la aplicación sincronizaba los datos con Firebase.',
  },
];
