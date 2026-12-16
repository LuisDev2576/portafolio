export type Slug = 'casa-sonada' | 'aurea-studio' | 'idoc' | 'licitaradar' | 'dia-a-dia';

export type Slide = {
  image: string;
  label: string;
  alt: string;
  detail?: string;
};

export type Project = {
  slug: Slug;
  name: string;
  area: string;
  type: string;
  summary: string;
  technical: string;
  tech: string[];
  action: string;
  duration: string;
  transcript: string;
  featuredVideo?: { title: string; src: string };
  slides: Slide[];
  demoNote: string;
  demoDetail?: string;
  ai?: { title: string; items: { label: string; value: string }[] };
  links?: { label: string; href: string }[];
};

export const projects: Project[] = [
  {
    name: 'Casa soñada',
    slug: 'casa-sonada',
    area: 'Recorrido web interactivo',
    type: 'Web interactiva',
    summary:
      'En Dream House llevé mi maqueta de Blender a la web. Puedes recorrer 13 espacios de día y de noche, consultar el plano y explorar seis sistemas de la casa.',
    technical:
      'Preparé 26 imágenes WebP. JavaScript precarga cada vista y sincroniza la iluminación entre la galería, las miniaturas y el visor. La web funciona sin conexión.',
    tech: ['JavaScript', 'Blender', 'HTML', 'CSS'],
    action: 'Modelo 3D',
    duration: '1:20',
    featuredVideo: {
      title: 'Del plano a la web',
      src: '/media/casa-sonada/recorrido.mp4?v=74537e67',
    },
    transcript:
      'La cubierta se eleva sobre la maqueta de Dream House. En la web elijo la sala, cambio la iluminación de día a noche y amplío el plano. En la maqueta sigo el recorrido del agua hasta la cocina y el de la electricidad hasta la sala. Al anochecer, la casa se ilumina con la energía que captaron 47 paneles solares y almacenaron 12 baterías.',
    demoNote: 'Versión interactiva de la maqueta de Blender.',
    demoDetail:
      'Modelé los espacios y el mobiliario en Blender. Usé esas vistas como referencia para generar con GPT los interiores que aparecen en la web.',
    slides: [
      {
        image: 'inicio',
        label: 'La web',
        alt: 'Portada de Casa soñada con filtros por zona, selector de iluminación y galería de la cocina.',
      },
      {
        image: 'noche',
        label: 'Noche',
        alt: 'La misma cocina iluminada de noche en la interfaz oscura.',
        detail:
          'Cuando cambia la luz, la galería, las miniaturas y el visor hacen la misma transición de 700 ms. El navegador recuerda la última opción elegida.',
      },
      {
        image: 'plano',
        label: 'Plano',
        alt: 'Sección de la web con la distribución y las áreas de la casa.',
        detail:
          'Junto al plano ampliable mostré las áreas del lote y de la vivienda. La planta permite ubicar los espacios que se recorren en la galería.',
      },
      {
        image: 'sistemas',
        label: 'Sistemas',
        alt: 'Comparador de seis sistemas de la vivienda, con la red de agua seleccionada.',
        detail:
          'Preparé seis vistas en Blender desde el mismo ángulo. En la web original cambian cada seis segundos y se pausan cuando la sección sale de pantalla.',
      },
      {
        image: 'solar',
        label: 'Solar',
        alt: 'Dos visores del proyecto, uno para la cubierta solar y otro para las baterías.',
        detail:
          'Construí dos visores para comparar los planos con sus perspectivas. Uno muestra la cubierta con 47 paneles solares y el otro, el cuarto con 12 baterías.',
      },
    ],
    ai: {
      title: 'Desarrollo con IA',
      items: [
        { label: 'Uso de Codex', value: 'Programación' },
        { label: 'Modelo de IA', value: 'GPT para imágenes' },
      ],
    },
  },
  {
    name: 'Áurea Studio',
    slug: 'aurea-studio',
    area: 'Diseño de joyería en 3D',
    type: 'Configurador 3D',
    summary:
      'Creé un editor para diseñar pulseras en 3D, combinar piezas y consultar el precio en pesos colombianos. El taller puede preparar fotografías para su catálogo.',
    technical:
      'Representé las piezas en el navegador con Three.js y WebGL. Cada cambio de tamaño, tejido o color se refleja en la pulsera sin salir del editor.',
    tech: ['TypeScript', 'Three.js', 'WebGL', 'Firebase'],
    action: 'Probar acabados',
    duration: '0:55',
    featuredVideo: {
      title: 'De la inspiración a la foto',
      src: '/media/aurea-studio/recorrido.mp4?v=fc77b52e',
    },
    transcript:
      'En el editor de Áurea, la pulsera Carmín pasa de roja a azul. Se cambia la inicial del dije, se añaden dos balines y se gira la pieza en 3D. En el estudio se coloca sobre travertino y lino, se ajusta la iluminación y se genera una foto de producto. El video tiene música y efectos de sonido, sin narración.',
    demoNote:
      'Simulación de materiales para el portafolio. La disponibilidad real se consulta en Áurea.',
    demoDetail:
      'Para comparar el material conservé la misma cámara y las mismas luces en tres renders de la pulsera. Las opciones de esta demo son ilustrativas.',
    slides: [
      {
        image: 'editor',
        label: 'Editor',
        alt: 'Editor real de Áurea con la pulsera Aurora y el selector de piezas.',
      },
      {
        image: 'dijes',
        label: 'Dijes',
        alt: 'Catálogo de dijes junto a la vista tridimensional de la pulsera Amuletos.',
      },
      {
        image: 'estudio',
        label: 'Estudio',
        alt: 'Ajustes de referencia, iluminación, formato y fondo para crear una foto de producto.',
        detail:
          'El estudio permite elegir una referencia visual, el formato y el fondo. La integración con Gemini prepara fotografías de producto para el taller.',
      },
      {
        image: 'catalogo',
        label: 'Diseños',
        alt: 'Pantalla Mis diseños de Áurea con las pulseras guardadas.',
      },
    ],
    ai: {
      title: 'IA en el producto',
      items: [
        { label: 'Función', value: 'Fotografía de producto' },
        { label: 'Modelo de IA', value: 'Gemini Nano Banana 3' },
      ],
    },
    links: [
      { label: 'Abrir Áurea Studio', href: 'https://aurea-studio-438789047257.us-central1.run.app/' },
      { label: 'Código en GitHub', href: 'https://github.com/LuisDev2576/aurea-studio' },
    ],
  },
  {
    name: 'iDOC',
    slug: 'idoc',
    area: 'Gestión documental',
    type: 'Aplicación web y móvil',
    summary:
      'Diseñé un buscador para encontrar documentos sin conocer el número de la caja. Puedes buscar por nombre, código o ubicación y ver la caja resaltada en la bodega 3D.',
    technical:
      'La aplicación móvil usa Kotlin Multiplatform. La web y el móvil comparten datos mediante Firebase para convertir la ubicación de cada caja en una posición en la estantería.',
    tech: ['Kotlin', 'Firebase', 'TypeScript', 'React'],
    action: 'Ubicar una caja',
    duration: '1:23',
    featuredVideo: {
      title: '¿Dónde está el acta 17?',
      src: '/media/idoc/recorrido.mp4?v=b011bf1b',
    },
    transcript:
      'Al buscar el acta 17 del Comité de Archivo, iDOC Web localiza la caja AC-042 en el Archivo Metropolitano y la resalta en verde en el estante. El recorrido también muestra el contrato de custodia, la capacidad de la bodega, la devolución de un escáner y los permisos por sede.',
    demoNote:
      'El video muestra iDOC Web con datos ficticios. La demo de la bodega usa cajas y ubicaciones de ejemplo.',
    slides: [
      { image: 'buscador', label: 'Buscador', alt: 'Ejemplo del buscador con la caja B-03 resaltada.' },
      {
        image: 'estante-c',
        label: 'Bodega 3D',
        alt: 'Estantería tridimensional de demostración con la caja C-05 destacada.',
      },
      {
        image: 'portada',
        label: 'Caja',
        alt: 'Ilustración de una caja azul con carpetas de colores y etiqueta de archivo.',
      },
      { image: 'archivo', label: 'Archivo', alt: 'Vista de detalle del archivador de iDOC.' },
    ],
    links: [{ label: 'Conocer iDOC', href: 'https://idocsas.co/software/' }],
  },
  {
    name: 'LicitaRadar',
    slug: 'licitaradar',
    area: 'Análisis de licitaciones',
    type: 'Automatización',
    summary:
      'Creé una herramienta que organiza las convocatorias de SECOP II según el perfil de la empresa. Así el equipo puede revisar primero las más relevantes.',
    technical:
      'Las búsquedas programadas en Cloud Functions aplican filtros, evalúan la afinidad de los resultados y guardan las oportunidades en Firestore. Los cierres ambiguos quedan marcados para revisión.',
    tech: ['TypeScript', 'React', 'Firestore', 'Cloud Functions'],
    action: 'Filtrar ofertas',
    duration: '0:09',
    transcript:
      'Al cambiar el perfil de empresa se reordenan las oportunidades de prueba y se identifica una convocatoria cuyo cierre requiere revisión.',
    demoNote: 'Demostración con convocatorias ficticias y sin datos de clientes.',
    slides: [
      {
        image: 'panel',
        label: 'Panel',
        alt: 'Panel de ejemplo con oportunidades priorizadas para una empresa de tecnología.',
      },
      {
        image: 'ofertas',
        label: 'Ofertas',
        alt: 'Vista ilustrativa de convocatorias para un perfil de dotación.',
      },
      {
        image: 'revision',
        label: 'Revisión',
        alt: 'Ejemplo de una convocatoria con un plazo pendiente de verificar.',
      },
      {
        image: 'radar',
        label: 'Radar',
        alt: 'Ilustración tridimensional de un radar verde con varias señales.',
      },
    ],
  },
  {
    name: 'Día a día',
    slug: 'dia-a-dia',
    area: 'Seguimiento de hábitos',
    type: 'Aplicación Android',
    summary:
      'Creé Día a día para registrar mis hábitos en Android. Puedo marcar las actividades de cada día y ver cómo cambia mi rutina a lo largo de la semana.',
    technical:
      'En esta versión interactiva cada casilla vincula un hábito con un día. Al cambiar un registro, TypeScript recalcula el avance diario y el total semanal en el navegador.',
    tech: ['Android', 'Firebase'],
    action: 'Marcar hábitos',
    duration: '0:09',
    transcript:
      'Se completa un hábito y se corrige un registro de otro día. El contador diario y la vista semanal se actualizan.',
    demoNote:
      'Recreación web de la app Android con una semana de ejemplo. Los cambios se quedan en esta página.',
    slides: [
      {
        image: 'hoy',
        label: 'Hoy',
        alt: 'Propuesta móvil con las cuatro actividades del día y el progreso semanal.',
      },
      {
        image: 'semana',
        label: 'Semana',
        alt: 'Registro de ejemplo con tareas y días marcados en violeta.',
      },
      {
        image: 'portada',
        label: 'Calendario',
        alt: 'Calendario ilustrado con casillas y marcas violetas.',
      },
      { image: 'rutina', label: 'Rutina', alt: 'Detalle del calendario de seguimiento personal.' },
    ],
  },
];

export const projectUrl = (p: Project) => '/proyectos/' + p.slug + '/';
export const media = (p: Project, image: string, small = false) =>
  '/media/' + p.slug + '/' + image + (small ? '-sm' : '') + '.webp';
export const cover = (p: Project, small = false) => {
  if (p.slug === 'idoc' || p.slug === 'casa-sonada') {
    return media(p, small ? 'miniatura' : 'fotograma-sm');
  }
  return media(p, 'portada', small);
};
export const featured = ['aurea-studio', 'casa-sonada', 'idoc'].map((slug) =>
  projects.find((p) => p.slug === slug)!,
);
