export type Slug = 'casa-sonada' | 'aurea-studio' | 'idoc' | 'funnycat' | 'licitaradar' | 'dia-a-dia';

export type Slide = {
  image: string;
  label: string;
  alt: string;
  detail?: string;
};

export type Project = {
  slug: Slug;
  hidden?: boolean;
  name: string;
  area: string;
  type: string;
  summary: string;
  technical: string;
  tech: string[];
  action: string;
  duration: string;
  transcript: string;
  featuredVideo?: { title: string; version: string };
  slides: Slide[];
  demoNote: string;
  demoDetail?: string;
  ai?: { title: string; items: { label: string; value: string }[] };
  links?: { label: string; href: string }[];
};

const catalog: Project[] = [
  {
    name: 'Casa soñada',
    slug: 'casa-sonada',
    area: 'Visita web de día y de noche',
    type: 'Visualización arquitectónica web',
    summary:
      'Convertí mi modelo de Blender en un recorrido web por 13 espacios. Puedes alternar entre día y noche, ampliar el plano y comparar seis sistemas de la casa.',
    technical:
      'Preparé dos vistas WebP por espacio. JavaScript espera a que las imágenes estén listas para cambiar la luz a la vez en la galería, las miniaturas y el visor.',
    tech: ['JavaScript', 'Blender', 'HTML', 'CSS', 'WebP'],
    action: 'Girar maqueta 3D',
    duration: '1:20',
    featuredVideo: {
      title: 'Del plano a la web',
      version: '74537e67',
    },
    transcript:
      'La cubierta se eleva sobre la maqueta de Dream House. En la web elijo la sala, cambio la iluminación de día a noche y amplío el plano. En la maqueta sigo el recorrido del agua hasta la cocina y el de la electricidad hasta la sala. Al anochecer, la casa se ilumina con la energía que captaron 47 paneles solares y almacenaron 12 baterías.',
    demoNote: 'Esta maqueta giratoria es una adaptación del modelo de Blender para el portafolio.',
    demoDetail:
      'La geometría de la maqueta pesa menos de 40 kB comprimida. El navegador la descarga al abrir la demo y la dibuja en Canvas para que puedas girarla.',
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
          'Puedes cambiar la luz sin perder la habitación seleccionada. El navegador recuerda tu elección para la próxima visita.',
      },
      {
        image: 'plano',
        label: 'Plano',
        alt: 'Sección de la web con la distribución y las áreas de la casa.',
        detail:
          'El plano ampliable sitúa las habitaciones y muestra sus áreas. La presentación original también se puede abrir sin conexión si descargas sus archivos.',
      },
      {
        image: 'sistemas',
        label: 'Sistemas',
        alt: 'Comparador de seis sistemas de la vivienda, con la red de agua seleccionada.',
        detail:
          'Usé una sola cámara de Blender para mostrar seis sistemas, desde las tuberías hasta la red eléctrica. Así puedes compararlos sin perder de vista la distribución.',
      },
      {
        image: 'solar',
        label: 'Solar',
        alt: 'Dos visores del proyecto, uno para la cubierta solar y otro para las baterías.',
        detail:
          'Dos visores permiten comparar planta y perspectiva de la cubierta y del cuarto de baterías. El diseño contempla 47 paneles y 12 baterías.',
      },
    ],
    ai: {
      title: 'Creación de la presentación',
      items: [
        {
          label: 'Asistencia al programar',
          value: 'Codex',
        },
        {
          label: 'Imágenes de interiores',
          value: 'GPT a partir de vistas de Blender',
        },
      ],
    },
  },
  {
    name: 'Áurea Studio',
    slug: 'aurea-studio',
    area: 'Diseño y cotización de pulseras',
    type: 'Configurador 3D de joyería',
    summary:
      'Desarrollé un editor para armar pulseras en 3D y cotizarlas en pesos colombianos. El taller puede usar el mismo diseño para generar imágenes de catálogo.',
    technical:
      'Conecté el editor de Three.js con las tarifas del taller. Si falta el precio de una pieza, el editor la señala y evita mostrar un total incompleto.',
    tech: ['TypeScript', 'Three.js', 'WebGL', 'Node.js', 'Firebase'],
    action: 'Comparar acabados',
    duration: '0:55',
    featuredVideo: {
      title: 'De la inspiración a la foto',
      version: 'fc77b52e',
    },
    transcript:
      'En el editor de Áurea, la pulsera Carmín pasa de roja a azul. Se cambia la inicial del dije, se añaden dos balines y se gira la pieza en 3D. En el estudio se coloca sobre travertino y lino, se ajusta la iluminación y se genera una foto de producto. El video tiene música y efectos de sonido, sin narración.',
    demoNote:
      'Esta demo compara tres acabados ilustrativos. Consulta las piezas y los precios disponibles en el editor de Áurea.',
    demoDetail:
      'Usé la misma cámara y la misma luz en los tres renders. Así puedes comparar los acabados sin que cambie el encuadre.',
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
        detail:
          'En el modo de compra, el catálogo ofrece las piezas disponibles o bajo pedido. Si el diseño incluye un dije fuera de venta, puedes consultar alternativas.',
      },
      {
        image: 'estudio',
        label: 'Estudio',
        alt: 'Ajustes de referencia, iluminación, formato y fondo para crear una foto de producto.',
        detail:
          'El taller elige el encuadre, el fondo y la luz. Gemini genera la imagen y luego compara las piezas visibles con el diseño para advertir de posibles diferencias.',
      },
      {
        image: 'catalogo',
        label: 'Diseños',
        alt: 'Pantalla Mis diseños de Áurea con las pulseras guardadas.',
        detail:
          'Sin iniciar sesión, el diseño se guarda en el navegador. Al entrar con Google, puedes sincronizarlo con tu cuenta y retomarlo en otro dispositivo.',
      },
    ],
    ai: {
      title: 'IA en el estudio fotográfico',
      items: [
        {
          label: 'Generación de imágenes',
          value: 'Gemini Nano Banana 3',
        },
        {
          label: 'Revisión visual',
          value: 'Gemini 3.5 Flash Lite',
        },
      ],
    },
    links: [
      {
        label: 'Abrir editor de Áurea',
        href: 'https://aurea-studio-438789047257.us-central1.run.app/',
      },
    ],
  },
  {
    name: 'iDOC',
    slug: 'idoc',
    area: 'Del documento a su caja en 3D',
    type: 'Gestión documental web y móvil',
    summary:
      'Diseñé un buscador para encontrar una carpeta sin conocer el número de la caja. El visor 3D señala la caja y su ficha muestra el cliente y el contrato de custodia.',
    technical:
      'Puedes buscar por nombre, dependencia o serie documental en las bodegas autorizadas. Con Three.js convertí cada código de ubicación en una posición en la estantería.',
    tech: ['React', 'Three.js', 'TypeScript', 'Kotlin Multiplatform', 'Firestore', 'Cloud Functions'],
    action: 'Ubicar una caja',
    duration: '1:23',
    featuredVideo: {
      title: '¿Dónde está el acta 17?',
      version: 'b011bf1b',
    },
    transcript:
      'Al buscar el acta 17 del Comité de Archivo, iDOC Web localiza la caja AC-042 en el Archivo Metropolitano y la resalta en verde en el estante. El recorrido también muestra el contrato de custodia, la capacidad de la bodega, la devolución de un escáner y los permisos por sede.',
    demoNote:
      'El video y la demo usan datos ficticios. La demo permite elegir entre tres cajas de ejemplo.',
    slides: [
      {
        image: 'buscador',
        label: 'Buscador',
        alt: 'Ejemplo del buscador con la caja B-03 resaltada.',
      },
      {
        image: 'estante-c',
        label: 'Bodega 3D',
        alt: 'Estantería tridimensional de demostración con la caja C-05 destacada.',
        detail:
          'También puedes buscar una caja por código o posición. Para dibujar la bodega en 3D reutilicé la geometría de los estantes y las cajas que se repiten.',
      },
      {
        image: 'portada',
        label: 'Caja',
        alt: 'Ilustración de una caja azul con carpetas de colores y etiqueta de archivo.',
        detail:
          'La ficha registra los cambios de ubicación de cada caja. También permite consultar el historial de sus asignaciones a clientes y contratos.',
      },
      {
        image: 'archivo',
        label: 'Archivo',
        alt: 'Vista de detalle del archivador de iDOC.',
        detail:
          'En la aplicación móvil usé Kotlin Multiplatform. El visor de Android interpreta el código de ubicación para situar cada caja en el plano de la bodega.',
      },
    ],
    links: [
      {
        label: 'Conocer el software de iDOC',
        href: 'https://idocsas.co/software/',
      },
    ],
    demoDetail:
      'Elige una caja y observa el estante y el nivel resaltados. En iDOC, cada resultado del buscador enlaza con su ubicación en la bodega.',
  },
  {
    name: 'Funny Cat',
    slug: 'funnycat',
    area: 'Catálogo con selector de telas',
    type: 'Catálogo web de muebles para gatos',
    summary:
      'Creé un catálogo de 25 muebles para gatos. En 20 modelos puedes comparar diez telas y abrir WhatsApp con el nombre del mueble y el color ya escritos.',
    technical:
      'Con Python generé las fichas desde un catálogo en JSON y alineé 200 imágenes WebP. JavaScript cambia la tela sin que el mueble salte de sitio y actualiza la consulta por WhatsApp.',
    tech: ['JavaScript', 'Python', 'HTML', 'CSS', 'Firebase Hosting'],
    action: 'Probar telas',
    duration: '0:24',
    featuredVideo: {
      title: 'Sigue el punto',
      version: '000992f1',
    },
    transcript:
      'El punto de funnycat.co se convierte en la cara de un gato y sigue al cursor por la tienda. En el catálogo se filtran los gimnasios y se abre Apolo. Su tela cambia a borgoña, menta y azul rey. Tras visitar «Nosotros», el gato vuelve a su sitio en la dirección web.',
    demoNote: 'Prueba diez telas en tres modelos. El mensaje es una vista previa y no se envía.',
    demoDetail:
      'Al elegir una tela, JavaScript sincroniza la imagen y el texto de la consulta. En la tienda, el cliente decide si envía el mensaje desde WhatsApp.',
    slides: [
      {
        image: 'telas',
        label: 'Telas',
        alt: 'Selector de las diez telas de Atenea con la variante Menta activa.',
      },
      {
        image: 'inicio',
        label: 'Inicio',
        alt: 'Portada de Funny Cat Colombia con el gimnasio Apolo y acceso al catálogo.',
        detail:
          'La portada lleva directamente a la ficha de Apolo o al catálogo completo. Cada producto tiene una dirección propia para compartirlo.',
      },
      {
        image: 'catalogo',
        label: 'Catálogo',
        alt: 'Catálogo con filtros de categoría y tarjetas de Huella, Dark y Atenea.',
        detail:
          'JavaScript actualiza los productos, el contador y la URL al filtrar. Puedes enviar el enlace de una categoría o volver a la anterior con el navegador.',
      },
      {
        image: 'pared',
        label: 'Pared',
        alt: 'Selección de gimnasios de pared con los diseños Maca, Curve y Curvi.',
        detail:
          'Los cinco diseños de pared conservan la distribución de sus módulos al cambiar de tela. Cada variante usa una imagen propia con fondo transparente.',
      },
      {
        image: 'medidas',
        label: 'Medidas',
        alt: 'Ficha técnica de Atenea con las dimensiones, los materiales y otros gimnasios.',
        detail:
          'La ficha reúne medidas, materiales y opciones de la misma categoría. El botón de WhatsApp prepara la consulta con el producto y la tela elegidos.',
      },
    ],
    ai: {
      title: 'Imágenes del catálogo',
      items: [
        {
          label: '10 muestras de tela',
          value: 'Generadas con ImageGen',
        },
        {
          label: '200 vistas de producto',
          value: 'Preparadas en WebP a partir de los originales',
        },
      ],
    },
    links: [
      {
        label: 'Visitar Funny Cat',
        href: 'https://funnycat.co/',
      },
    ],
  },
  {
    name: 'LicitaRadar',
    slug: 'licitaradar',
    hidden: true,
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
    area: 'Hábitos con metas flexibles',
    type: 'Aplicación Android',
    summary:
      'En Día a día puedes pasar de días fijos a una meta semanal sin perder tu historial. Al compartir un grupo, decides quién puede ver tu progreso o marcar días contigo.',
    technical:
      'Guardé cada cambio de frecuencia con una fecha de inicio. El calendario aplica la regla vigente en cada fecha y carga los meses anteriores desde Firestore cuando los consultas.',
    tech: ['Kotlin', 'Jetpack Compose', 'Firebase Auth', 'Firestore', 'Cloud Functions'],
    action: 'Marcar hábitos',
    duration: '1:44',
    featuredVideo: {
      title: 'Un salto cada día',
      version: '133ed486',
    },
    transcript:
      'Un teléfono con tenis salta la cuerda. Al registrar el hábito, la racha llega a 21 días. Se muestran el calendario, las animaciones y los grupos compartidos. Sofía acepta una invitación y marca un hábito. El teléfono riega una planta y registra la tarea desde el widget. La versión ampliada incluye una vista previa de los ajustes de texto y los puntos. El día termina con diez de diez hábitos completados.',
    demoNote:
      'El video y las capturas usan datos de ejemplo. El widget, el ajuste del tamaño del texto y los puntos se muestran como adelantos. La demo se reinicia al recargar la página.',
    demoDetail:
      'Elige un día, marca un hábito o corrige un registro. El avance semanal se actualiza al instante y puedes filtrar los resultados por grupo.',
    slides: [
      {
        image: 'telefonos',
        label: 'Inicio',
        alt: 'Pantalla de Día a día en Android con los temas claro y oscuro y el historial semanal.',
      },
      {
        image: 'grupos',
        label: 'Grupos',
        alt: 'Lista completa de hábitos y vista filtrada por el grupo Aprender.',
        detail:
          'Al compartir un grupo puedes dar permiso para ver el progreso o también para marcar y desmarcar días. La app notifica las invitaciones y los cambios de permiso.',
      },
      {
        image: 'historial',
        label: 'Rachas',
        alt: 'Calendario de lectura con once días de racha y un resumen mensual con 23 días marcados.',
        detail:
          'Si corriges una fecha, la app actualiza las rachas y el resumen mensual. Al abrir el tablero consulta los últimos 30 días y pide el historial anterior cuando hace falta.',
      },
      {
        image: 'frecuencia',
        label: 'Metas',
        alt: 'Programación para lunes, miércoles y viernes junto al historial anual.',
        detail:
          'Si entrenas lunes y miércoles, puedes fijar una meta de tres días por semana a partir del próximo lunes. Las semanas anteriores conservan su programación.',
      },
      {
        image: 'tableta',
        label: 'Tableta',
        alt: 'Día a día en una tableta Android con más columnas del historial visibles.',
        detail:
          'En una tableta caben más días del historial. Ajusté con Jetpack Compose la cantidad de columnas visibles para mantener a mano el registro de hoy.',
      },
    ],
  },
];

export const projects = catalog.filter((p) => !p.hidden);
export const hiddenProjects = catalog.filter((p) => p.hidden);

export const projectUrl = (p: Project) => '/proyectos/' + p.slug + '/';
export const media = (p: Project, image: string, small = false) =>
  '/media/' + p.slug + '/' + image + (small ? '-sm' : '') + '.webp';
export const cover = (p: Project, small = false) => {
  if (p.slug === 'funnycat') return media(p, 'inicio', small);
  if (p.slug === 'dia-a-dia') return media(p, 'telefonos', small);
  if (p.slug === 'idoc' || p.slug === 'casa-sonada') {
    return media(p, small ? 'miniatura' : 'fotograma-sm');
  }
  return media(p, 'portada', small);
};
export const featured = ['aurea-studio', 'casa-sonada', 'idoc'].flatMap((slug) =>
  projects.filter((p) => p.slug === slug),
);
