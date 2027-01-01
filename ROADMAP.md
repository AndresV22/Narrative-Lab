# Hoja de ruta de Rinconcito narrativo

El objetivo es acompañar al escritor desde el primer borrador hasta la publicación, con trabajo local y sin conexión. El [historial de cambios](CHANGELOG.md) detalla lo incluido en cada versión.

## Avance

| Fase | Estado | Qué permite hacer |
| --- | --- | --- |
| 1 · Protección y recuperación | Completada | Guardar sin interrumpir la escritura, recuperar borrados, comparar versiones y conservar respaldos. |
| 2 · Biblioteca y escritura | Completada | Retomar el último texto, escribir sin distracciones, personalizar la apariencia y copiar entre escenas conservando el formato. |
| 3 · Organización del manuscrito | Publicada en [1.2.0](https://github.com/AndresV22/Narrative-Lab/releases/tag/1.2.0) | Organizar actos, capítulos y escenas desde la lista, el explorador o la escaleta. Revisar estados y fichas, reorganizar fragmentos y leer el libro seguido. |
| 4 · Lectura y revisión | Publicada en [1.3.0](https://github.com/AndresV22/Narrative-Lab/releases/tag/1.3.0) | Retomar la lectura, buscar, marcar y comentar pasajes, corregirlos en el editor y exportar el manuscrito. |
| 5 · Continuidad narrativa | Publicada en [1.4.0](https://github.com/AndresV22/Narrative-Lab/releases/tag/1.4.0) | Comparar fichas, calendarios y horarios, explorar la cronología, seguir a personajes y objetos, revisar qué sabe cada personaje, configurar reglas por libro y exportar avisos y decisiones. |
| 6 · Revisión de estilo | Publicada en [1.5.0](https://github.com/AndresV22/Narrative-Lab/releases/tag/1.5.0) | Revisar el estilo con perfiles y subrayados opcionales, comparar vocabulario y ritmo, resolver comentarios y exportar informes. |
| 7 · Planificación de la escritura | Publicada en [1.6.0](https://github.com/AndresV22/Narrative-Lab/releases/tag/1.6.0) | Metas, plazos, plan semanal, previsiones, sesiones, historial y balance de palabras. Calendario mensual y anual, temporizador, rachas opcionales, gráficos, diario e hitos. |
| 8 · Preparación para publicar | Publicada en [1.7.0](https://github.com/AndresV22/Narrative-Lab/releases/tag/1.7.0) | Preparar perfiles, maquetar el interior, revisar la portada y el índice, exportar PDF, EPUB o Word y consultar el historial por libro. |
| [9 · Rediseño visual y experiencia de usuario](#fase-9) | Publicada en [1.8.0](https://github.com/AndresV22/Narrative-Lab/releases/tag/1.8.0) | Organizar la biblioteca, personalizar el espacio de trabajo y alternar entre documentos con pestañas y vista dividida. |
| [10 · Series, sagas y universos compartidos](#fase-10) | Publicada en [1.9.0](https://github.com/AndresV22/Narrative-Lab/releases/tag/1.9.0) | Organizar entregas, compartir fichas y cronologías, planificar la saga y revisar su continuidad y sus revelaciones. |

Las fases 1 y 2 se entregaron a lo largo de las versiones 1.1.0 a 1.1.2.

Las versiones 1.7.1 y 1.7.2 incorporaron correcciones de estabilidad, rendimiento y usabilidad.

<a id="fase-9"></a>
### Fase 9 · Rediseño visual y experiencia de usuario

1. **Biblioteca.** Destacar portadas, estanterías, colecciones, favoritos y proyectos recientes. Preparar la distribución para las series.
2. **Navegación.** Agrupar y plegar secciones, fijar favoritos y personalizar accesos.
3. **Editor.** Organizar las herramientas por categorías, ofrecer controles contextuales y recuperar altura para el texto en ambas vistas.
4. **Inicio del libro.** Reunir progreso, pendientes, última sesión y accesos directos sin añadir pasos para retomar la escritura.
5. **Sistema visual.** Unificar botones, formularios, tarjetas, ventanas, espaciados y estados de interacción.
6. **Temas.** Afinar contraste, legibilidad y jerarquía en Lino, Grafito, Brasas y Salvia.
7. **Espacio de trabajo.** Mostrar, ocultar y reorganizar paneles.
8. **Pestañas.** Alternar entre capítulos, fichas y documentos conservando el punto de trabajo.
9. **Vista dividida.** Consultar un capítulo, una ficha o una nota junto al texto.
10. **Primeros pasos.** Ofrecer un recorrido interactivo opcional.
11. **Vistas vacías.** Explicar qué se puede hacer y ofrecer una primera acción.
12. **Accesibilidad.** Mejorar el uso del teclado, el foco visible y la identificación de controles.
13. **Diseño adaptable.** Mantener las acciones y el contenido accesibles en distintas resoluciones y niveles de zoom.
14. **Rendimiento.** Verificar la fluidez con bibliotecas grandes y manuscritos extensos.

<a id="fase-10"></a>
### Fase 10 · Series, sagas y universos compartidos

#### Etapa 1 · Libros y datos compartidos

- **Biblioteca.** Ofrecer **Iniciar serie**, **Convertir en serie** y **Agregar a una serie existente**. Conservar la escritura independiente.
- **Espacio de la serie.** Portada, título, descripción, género, autor, estado, configuración, sinopsis, reglas generales y notas.
- **Libros.** Crear, incorporar, reordenar y separar entregas. Distinguir orden de publicación, cronológico y de lectura recomendado, incluidas precuelas, relatos e historias paralelas.
- **Catálogo común.** Incorporar automáticamente personajes, lugares, objetos, relaciones, reglas y acontecimientos de cada libro. Mostrar su procedencia, reutilizar fichas y consultar el mapa conjunto.
- **Evolución.** Separar datos permanentes de cambios por entrega. Comparar edad, ocupación, residencia, estado y relaciones sin sobrescribir el pasado.
- **Línea de tiempo maestra.** Reunir eventos de los libros y de la serie. Filtrar por libro, lugar o personaje, comparar sucesos simultáneos y alternar entre orden narrativo y cronológico. Admitir fechas aproximadas, desconocidas y calendarios ficticios.
- **Respaldos.** Importar libros con vista previa de conflictos y exportar tanto entregas autónomas como la serie completa en JSON.

**Protección de la información**

- Pedir confirmación ante posibles duplicados. Dos personajes con el mismo nombre pueden ser personas distintas.
- Distinguir los cambios locales de los compartidos y permitir proteger entregas terminadas.
- Al retirar una participación, conservar la ficha común. Al separar un libro, incluir los datos que necesita. Al eliminar una serie, ofrecer conservar sus libros.
- Mantener los respaldos antiguos como libros independientes. Solicitar equivalencias para comparar calendarios incompatibles.
- Cargar solo los datos necesarios para la vista actual, incluso con millones de palabras.

#### Etapa 2 · Planificación y continuidad de la saga

- **Plan global.** Preparar entregas futuras, objetivos por libro, trama principal, arcos y revelaciones.
- **Cabos sueltos.** Registrar pistas, secretos, profecías y promesas con su origen, resolución prevista y estado.
- **Continuidad.** Detectar posibles contradicciones de fechas, edades, estado de personajes y objetos, conocimientos, lugares, relaciones y reglas. Admitir excepciones intencionadas.
- **Spoilers.** Limitar la información visible hasta una entrega, también al preparar documentos para terceros.
- **Estadísticas.** Comparar palabras, avance, tiempo de escritura y lectura, apariciones, ritmo y puntos de vista.
- **Búsqueda.** Localizar referencias en manuscritos, fichas y notas de toda la serie.
- **Exportación.** Generar volúmenes individuales o conjuntos, la biblia de la serie, la cronología y los informes de continuidad.
- **Universos.** Vincular varias series, historias derivadas y libros independientes que comparten un mundo.

## Modelo de monetización

Las tres ediciones usarán una [licencia propietaria](LICENSE). El escritor podrá trabajar sin suscripciones, cuentas de Rinconcito ni servicios de almacenamiento remoto. Los proyectos y los respaldos permanecerán bajo su control. La versión 1.9.0 conserva su funcionamiento.

| Edición | Precio en USD | Actualizaciones incluidas |
| --- | ---: | --- |
| Gratuita | Gratis | Correcciones y mejoras de sus funciones. |
| Autor | US$39, pago único | Correcciones y mejoras de las funciones adquiridas, incluso en versiones mayores. |
| Autor Vitalicio | US$99, pago único | Todas las funciones actuales y futuras de la aplicación. |

**Paso de Autor a Autor Vitalicio** · Se descuentan los US$39 ya abonados. Con estos precios se pagan **US$60**.

### Preparación del lanzamiento comercial

- Publicar la lista de funciones de cada edición y distinguir una mejora de una herramienta nueva. Una mejora se incluye en todas las ediciones que ya ofrecen esa función.
- Permitir que el escritor active y recupere su licencia en sus dispositivos sin iniciar sesión. Mantener los datos de licencia fuera de los respaldos de los libros.
- Probar que cada edición permite recuperar y exportar los manuscritos. Si un proyecto contiene datos de herramientas que la edición no incluye, conservarlos al abrirlo, guardarlo y volverlo a exportar.
- Revisar las condiciones de compra, las licencias de terceros y el alojamiento de la distribución comercial.

## Próximas fases

Las versiones son objetivos de planificación. Cada fase se revisará antes de desarrollar sus funcionalidades.

| Fase | Versión prevista | Resultado para el escritor |
| --- | --- | --- |
| [11 · Construcción de mundos](#fase-11) | 1.10.0 | Crear una enciclopedia interconectada del mundo narrativo. |
| [12 · Personajes y arcos narrativos](#fase-12) | 1.11.0 | Seguir la evolución de cada personaje y sus relaciones. |
| [13 · Análisis narrativo avanzado](#fase-13) | 1.12.0 | Revisar ritmo, tensión, estructura y equilibrio del relato. |
| [14 · Respaldos locales y traslado de proyectos](#fase-14) | 1.13.0 | Recuperar versiones y llevar la obra a otro dispositivo mediante archivos. |
| [15 · Lectores beta y colaboración editorial](#fase-15) | 1.14.0 | Compartir borradores y decidir qué sugerencias incorporar. |
| [16 · Escritorio y móvil](#fase-16) | 2.0.0 | Escribir y consultar el proyecto desde distintos dispositivos. |

<a id="fase-11"></a>
### Fase 11 · Construcción de mundos

- Enciclopedia enlazada, menciones con `@` y plantillas de fichas personalizables para libros y series.
- Organizaciones, facciones, jerarquías, alianzas, rivalidades, culturas, civilizaciones, religiones, política y economía.
- Idiomas y diccionarios ficticios, monedas, unidades, especies, criaturas y sistemas de magia o tecnología con costes y límites.
- Geografía jerárquica, mapas propios con ubicaciones enlazadas, acontecimientos históricos y eras.

<a id="fase-12"></a>
### Fase 12 · Personajes y arcos narrativos

- Fichas opcionales y entrevistas guiadas sobre deseos, necesidades, miedos, conflictos, valores y dilemas.
- Arcos de transformación, evolución emocional, decisiones y consecuencias. Seguir secretos, quién los conoce y cuándo se revelan.
- Árbol genealógico avanzado y evolución de las relaciones por escena o capítulo.
- Comparador de personajes, voz propia, expresiones habituales, protagonismo y tiempo de aparición.

<a id="fase-13"></a>
### Fase 13 · Análisis narrativo avanzado

- Curvas de tensión, ritmo y emociones por escena o capítulo. Separar mediciones automáticas de valoraciones del autor.
- Distribución de puntos de vista, presencia de personajes y equilibrio entre diálogo, acción y descripción.
- Seguimiento de tramas y subtramas, posibles abandonos y escenas redundantes.
- Estructuras opcionales como tres actos, viaje del héroe y Save the Cat. Visualizar la función de cada escena.
- Comparar capítulos, simular tiempos de lectura y exportar informes.

<a id="fase-14"></a>
### Fase 14 · Respaldos locales y traslado de proyectos

- Permitir respaldos automáticos en una carpeta elegida por el escritor cuando el dispositivo lo permita. Mantener la descarga manual de JSON.
- Configurar la frecuencia, conservar un historial y ofrecer cifrado opcional para las copias.
- Trasladar proyectos entre dispositivos mediante archivos. Detectar conflictos y mostrar una vista previa antes de restaurar o combinar cambios.

<a id="fase-15"></a>
### Fase 15 · Lectores beta y colaboración editorial

- Exportar un archivo de lectura con los capítulos elegidos y la información aprobada hasta la entrega indicada. Explicar que una copia entregada no se puede revocar a distancia.
- Recibir comentarios y sugerencias mediante un archivo de revisión. Comparar versiones y aceptar o rechazar cada cambio antes de incorporarlo al manuscrito.
- Cuestionarios, seguimiento de lectura con consentimiento, comentarios consolidados e informes editoriales exportables.

<a id="fase-16"></a>
### Fase 16 · Escritorio y móvil

- Aplicación instalable para Windows, macOS y Linux con apertura directa de proyectos, respaldos en carpetas locales, atajos nativos y actualizaciones automáticas.
- Experiencia adaptada a tabletas y teléfonos para escribir, leer y capturar ideas rápidamente.
- Notificaciones opcionales de planificación, uso sin conexión e intercambio de proyectos mediante archivos compatibles entre dispositivos.

## Criterios comunes

- Mantener la compatibilidad de los respaldos anteriores y probar la importación y reexportación cuando cambien los datos.
- Verificar los flujos afectados en Chrome con libros ficticios, incluidos manuscritos largos cuando corresponda.
- Revisar los cuatro temas, la navegación por teclado y la legibilidad en pantallas pequeñas.
- Actualizar las pruebas, el [README](README.md) y el historial antes de cerrar cada fase.
