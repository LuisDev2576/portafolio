# Estudio azul · Luis Daniel Martínez

[Portafolio público](https://luisdev2576.web.app/) · [Proyectos](https://luisdev2576.web.app/proyectos/) · [Currículum breve](https://luisdev2576.web.app/cv/)

![Estudio azul, portafolio de Luis Daniel Martínez](public/assets/estudio-azul.jpg)

Sitio personal de desarrollo de software. Astro genera una página HTML por proyecto. Las galerías, los videos y las demos funcionan con TypeScript en el navegador. El sitio se sirve desde Firebase Hosting, sin cuentas de visitante, servicios de seguimiento ni conexiones a los datos internos de los proyectos.

## Qué se puede probar

| Proyecto | Experiencia |
| --- | --- |
| [Casa soñada](https://luisdev2576.web.app/proyectos/casa-sonada/) | Video de Dream House, galería de día y de noche, seis sistemas y una maqueta 3D que se puede girar. |
| [Áurea Studio](https://luisdev2576.web.app/proyectos/aurea-studio/) | Video del diseño de una pulsera en 3D hasta su foto de producto, capturas del editor y una comparación de tres acabados. |
| [iDOC](https://luisdev2576.web.app/proyectos/idoc/) | Video de la búsqueda del acta 17 en una bodega 3D y demo interactiva para ubicar cajas de archivo. |
| [Funny Cat](https://luisdev2576.web.app/proyectos/funnycat/) | Catálogo de muebles para gatos. Elige entre tres modelos y diez telas para ver el producto y una vista previa del mensaje de WhatsApp. |
| [LicitaRadar](https://luisdev2576.web.app/proyectos/licitaradar/) | Priorización de convocatorias ficticias para distintos perfiles de empresa. |
| [Día a día](https://luisdev2576.web.app/proyectos/dia-a-dia/) | Capturas de la aplicación Android en teléfono y tableta con datos de ejemplo. La demo web permite marcar hábitos, filtrar por grupo y consultar el avance semanal. |

El repositorio contiene el código del portafolio y los recursos preparados para su presentación pública. Las demostraciones se ejecutan localmente y se reinician al recargar la página.

Las tarjetas de Áurea Studio, Casa soñada e iDOC y sus fichas muestran avances silenciosos de 7,8 segundos. Al pulsar «Ver video» se carga el video completo en Full HD con audio y subtítulos en español. Áurea dura 55 segundos, Dream House 1 minuto y 20 segundos e iDOC 1 minuto y 23 segundos. Los avances se pausan al salir de la pantalla y respetan las preferencias de reducción de movimiento y ahorro de datos del navegador.

Las fichas de Funny Cat y Día a día incluyen recorridos sin audio de 18 y 17 segundos, respectivamente, con subtítulos descriptivos en español. En la portada se usan imágenes estáticas para ambos proyectos.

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
- `BASE_URL=https://luisdev2576.web.app npm test` prueba la versión pública con un perfil de navegador limpio.

## Contenido

El perfil se mantiene en [site.ts](src/data/site.ts). Los textos, las tecnologías, los enlaces y el orden de cada galería están en [projects.ts](src/data/projects.ts). Cada carpeta de [public/media](public/media) contiene las imágenes WebP y el video MP4 de su ficha.

Después de editar el perfil, la animación o los proyectos, ejecuta `npm run assets` para actualizar el PDF, el primer fotograma de Torsión y las imágenes para compartir. Revisa los archivos generados y vuelve a compilar. La maqueta de Casa soñada se carga bajo demanda, con una vista estática de respaldo.

## Publicación

[firebase.json](firebase.json) configura las cabeceras, la caché y el directorio que sirve Hosting. Cada URL tiene su propio archivo y las rutas inexistentes reciben una respuesta 404.

Con la CLI de Firebase instalada y una cuenta con acceso al proyecto `luisdev2576`, `npm run deploy` valida el sitio y publica únicamente Hosting. Es posible comprobar las cabeceras en local con `firebase emulators:start --only hosting --project luisdev2576` después de compilar. El emulador usa el puerto 5427.
