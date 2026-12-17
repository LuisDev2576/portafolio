# Estudio azul · Luis Daniel Martínez

[Portafolio público](https://luisdev2576.web.app/) · [Proyectos](https://luisdev2576.web.app/proyectos/) · [Perfil](https://luisdev2576.web.app/perfil/) · [Descargar CV](https://luisdev2576.web.app/assets/CV_Luis_Martinez.pdf)

![Estudio azul, portafolio de Luis Daniel Martínez](public/assets/estudio-azul.jpg)

Sitio personal de desarrollo de software. Astro genera una página HTML por proyecto. Las galerías, los videos y las demos funcionan con TypeScript en el navegador. El sitio se sirve desde Firebase Hosting. El panel privado de analítica usa Preact, Firebase Authentication y Realtime Database. Las demos son independientes de los datos internos de los proyectos.

## Qué se puede probar

| Proyecto                                                            | Experiencia                                                                                                                                                        |
| ------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| [Casa soñada](https://luisdev2576.web.app/proyectos/casa-sonada/)   | Video de Dream House, galería de día y de noche, seis sistemas y una maqueta 3D que se puede girar.                                                                |
| [Áurea Studio](https://luisdev2576.web.app/proyectos/aurea-studio/) | Video del diseño de una pulsera en 3D hasta su foto de producto, capturas del editor y una comparación de tres acabados.                                           |
| [iDOC](https://luisdev2576.web.app/proyectos/idoc/)                 | Video de la búsqueda del acta 17 en una bodega 3D y demo interactiva para ubicar cajas de archivo.                                                                 |
| [Funny Cat](https://luisdev2576.web.app/proyectos/funnycat/)        | Catálogo de muebles para gatos. Elige entre tres modelos y diez telas para ver el producto y una vista previa del mensaje de WhatsApp.                             |
| [Día a día](https://luisdev2576.web.app/proyectos/dia-a-dia/)       | Capturas de la aplicación Android en teléfono y tableta con datos de ejemplo. La demo web permite marcar hábitos, filtrar por grupo y consultar el avance semanal. |

El repositorio contiene el código del portafolio y los recursos preparados para su presentación pública. Las demostraciones se ejecutan localmente y se reinician al recargar la página.

Áurea Studio, Casa soñada, iDOC, Funny Cat y Día a día tienen avances silenciosos de 7,8 segundos en la portada y en cada ficha. Se pausan al salir de la pantalla y respetan las preferencias de reducción de movimiento y ahorro de datos del navegador. El video completo en Full HD con audio y subtítulos en español solo se carga al pulsar «Ver video».

En Funny Cat, «Sigue el punto» recorre la tienda en 24 segundos. En Día a día, el corte ampliado de «Un salto cada día» dura 1 minuto y 44 segundos e incluye una vista previa de los ajustes de texto y del sistema de puntos.

## Torsión

La escultura de la portada tiene [128 láminas](src/scripts/torsion/model.ts) que giran a velocidad constante frente a una cámara fija. WebGL 2 dibuja la escena en una sola llamada por fotograma. Si el navegador no ofrece WebGL, Canvas 2D proyecta las mismas láminas.

Puedes pulsar la figura para pausar y reanudar el movimiento. La animación se detiene cuando queda fuera de la vista. Si el sistema tiene activada la reducción de movimiento, la portada comienza en pausa.

## Desarrollo

Usa Node.js 24.16 o posterior de la rama 24, npm y Google Chrome para las pruebas.

```sh
npm ci
npm run dev
```

- `npm run check` revisa los tipos de Astro y TypeScript.
- `npm run format` aplica el formato de Prettier.
- `npm run build` genera el sitio estático en `dist/`.
- `npm run preview` permite revisar esa compilación en local.
- `npm run verify` comprueba el formato y los tipos, compila y ejecuta Playwright en móvil y escritorio. Incluye navegación, demos, reproducción de videos, rutas, descargas, uso sin JavaScript y comprobaciones automáticas de accesibilidad con axe.
- `npm run test:analytics` prueba los permisos, el registro de eventos, la eliminación de visitas y el panel. Requiere Firebase CLI y Java 21. Usa exclusivamente los emuladores locales del proyecto ficticio `demo-portafolio`. La prueba inicializa y limpia su base de datos de prueba.
- `npm run maps` regenera las vistas de referencia de los mapas de clics después de cambios de diseño. Este paso también está incluido en `npm run assets`. Vuelve a compilar para incluir los cambios en `dist/`.
- `BASE_URL=https://luisdev2576.web.app npm test` prueba la versión pública con un perfil de navegador limpio.

## Contenido

El perfil se mantiene en [site.ts](src/data/site.ts). Los textos, las tecnologías, los enlaces y el orden de cada galería están en [projects.ts](src/data/projects.ts). Cada carpeta de [public/media](public/media) contiene las imágenes WebP y el video MP4 de su ficha.

Para ocultar temporalmente un proyecto, añade `hidden: true` a su ficha. Para volver a publicarlo, quita esa propiedad. La compilación conserva los archivos originales en el repositorio y excluye de la web las fichas, los enlaces del perfil y los recursos ocultos.

Al sustituir una película, actualiza sus dos avances, fotogramas y subtítulos junto con la duración y la descripción. Usa los ocho primeros caracteres del SHA-256 del MP4 completo en `featuredVideo.version` para que el navegador cargue juntos los archivos de la nueva versión.

Después de editar la portada, la animación o los proyectos, ejecuta `npm run assets` para actualizar el primer fotograma de Torsión y las imágenes para compartir. Revisa los archivos generados y vuelve a compilar. La maqueta de Casa soñada se carga bajo demanda, con una vista estática de respaldo.

## Currículum

«Ver CV» descarga el PDF original desde el encabezado o el perfil. Firebase Hosting también redirige los enlaces anteriores al mismo archivo. El PDF es público en Hosting y se excluye del historial de Git.

El [lector del CV](https://luisdev2576.web.app/leer-cv/) presenta el mismo documento con PDF.js, controles de zoom y texto adaptable. Al cambiar la estructura o la paginación del documento, revisa los marcadores de [reader.ts](src/scripts/reader.ts) y las pruebas de lectura. Para los mapas del CV se sustituye el documento por un esquema antes de generar las imágenes.

Si falta `public/assets/CV_Luis_Martinez.pdf`, al iniciar el desarrollo o compilar se recupera la versión publicada y se comprueba su SHA-256 antes de guardarla. Para actualizar el CV, sustituye la copia local, ejecuta `shasum -a 256 public/assets/CV_Luis_Martinez.pdf` y actualiza la huella de [cv.ts](src/data/cv.ts). Publica desde esa misma copia del proyecto. El comando `npm run assets` conserva el PDF original.

## Analítica privada

Abre el [panel de administración](https://luisdev2576.web.app/admin/) con la cuenta de Google autorizada. «Explorar ejemplo» permite recorrer los informes con datos simulados en memoria, separados de la actividad real. Al entrar como administrador se desactiva la medición de este navegador.

### Estadísticas generales

En el pie de página se indica si se envían estadísticas. No hay un aviso de entrada. La opción «Privacidad» permite desactivar la medición. Se respetan Global Privacy Control, Do Not Track y los rechazos de la versión anterior. La desactivación se conserva hasta que se cambie la opción o se borren los datos locales.

Para visitantes nuevos, ambas opciones están activas de forma predeterminada. En «Privacidad» pueden desactivar las estadísticas generales y compartir el recorrido por separado. Se respetan Global Privacy Control, Do Not Track, las preferencias guardadas y los rechazos de la versión anterior. Recorridos previamente autorizados conservan su vencimiento de 30 días.

Las estadísticas generales se suman por día de Bogotá y página. Incluyen aperturas, categoría de procedencia, tipo de dispositivo, tiempo activo, clics por categoría, solicitudes del PDF, uso de demos, secciones, profundidad y reproducción por décimas del video. Recargar suma otra apertura. No deduplican personas.

Cada suma lleva una clave aleatoria independiente que evita sobrescribir otras contribuciones y no se reutiliza. Las reglas de `/totals` solo aceptan números enteros acotados en los contadores previstos para el día actual. Los navegadores públicos no pueden leer, borrar ni modificar aportes existentes. El panel consolida estos contadores en lotes atómicos y elimina los días vencidos al entrar. Los totales no permiten localizar ni retirar aportes de una persona. Como en otras mediciones desde el navegador, las solicitudes bloqueadas y el tráfico artificial pueden afectar las cifras.

### Recorridos compartidos

La opción «Compartir mi recorrido» permite consultar los siguientes informes. La autorización dura 30 días. Sus cifras se solapan con las estadísticas generales.

| Informe     | Qué permite consultar                                                                                                                                                                  |
| ----------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Resumen     | Navegadores únicos y recurrentes, sesiones, procedencia, actividad reciente, lectura del CV y solicitudes del PDF.                                                                     |
| Proyectos   | Aperturas, tiempo activo, profundidad, demos y paso de cada tarjeta a su ficha.                                                                                                        |
| Interacción | Exposición por sección, imágenes, zonas de clic por dispositivo y desplazamiento.                                                                                                      |
| Videos      | Segundos reproducidos, cobertura sin repeticiones, saltos y última posición. Selecciona un segundo para ver el video o abrir las sesiones que lo reprodujeron o salieron en ese punto. |
| Recorridos  | Línea de tiempo con pausas y controles de reproducción, filtros y exportación de sesiones en CSV o de cada recorrido en JSON.                                                          |

Desde «Privacidad» se puede detener el envío de recorridos o borrar los registros asociados al navegador mientras conserve sus datos locales. Las páginas públicas siguen funcionando sin analítica.

- Solo para compartir recorridos se usa una identidad anónima de Firebase. Un mismo visitante puede usar varios navegadores o compartir uno. Los informes no almacenan IP, URL de procedencia, parámetros de consulta, texto escrito ni capturas del visitante.
- Una sesión cambia tras 30 minutos sin actividad. El tiempo deja de sumar si la página se oculta o pasan 60 segundos sin interacción, salvo durante la reproducción visible de la película. La sección debe permanecer visible en al menos un 35 % durante un segundo acumulado. Los tiempos de secciones simultáneas se pueden solapar.
- El recorrido se reconstruye a partir de eventos y posiciones aproximadas sobre imágenes de referencia del sitio. Una exposición no demuestra lectura. El clic de descarga tampoco permite observar lo que ocurre en el PDF una vez descargado.
- La retención de video distingue el tiempo real de reproducción y los tramos únicos. Los avances automáticos se miden por separado. La última posición registrada de un video incompleto sirve como indicio de salida. Se desconoce su motivo.
- Las visitas se envían por lotes, con reintentos en la pestaña. Si el navegador se cierra sin conexión o bloquea el envío, la visita puede quedar incompleta. El panel consulta cambios cada 20 segundos en primer plano. Usa la hora de Bogotá y muestra hasta 30 días. Los registros anteriores se eliminan al abrir el panel con la cuenta autorizada. No hay una tarea de borrado en segundo plano.

La configuración web se obtiene de `/__/firebase/init.json` en Hosting. La cuenta de acceso se configura fuera de Git, en el nodo privado `/access/owner` de Realtime Database. Las [reglas](database.rules.json) exigen acceso con Google y correo verificado coincidente para leer `/views`. Las identidades anónimas solo pueden escribir y borrar sus propios registros. El proyecto ya tiene habilitados Google y acceso anónimo en Authentication. Para una instalación nueva hay que configurar estos proveedores y los dominios autorizados antes de publicar el panel.

## Publicación

[firebase.json](firebase.json) configura las cabeceras, la caché y el directorio que sirve Hosting. Cada URL tiene su propio archivo y las rutas inexistentes reciben una respuesta 404.

Con la CLI de Firebase instalada y una cuenta con acceso al proyecto `luisdev2576`, `npm run deploy` valida el sitio y publica únicamente Hosting. Es posible comprobar las cabeceras en local con `firebase emulators:start --only hosting --project luisdev2576` después de compilar. El emulador usa el puerto 5427.

Si cambian las reglas de analítica, ejecuta primero `npm run test:analytics` y después `firebase deploy --only database --project luisdev2576`. Publica Hosting tras verificar que las nuevas reglas acepten el esquema de eventos. El desarrollo en localhost utiliza los emuladores en los puertos 9147 y 9148.
