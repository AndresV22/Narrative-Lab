# Rinconcito narrativo

Planifica una historia, escribe por escenas o capítulos y revisa el manuscrito completo desde el navegador. Puedes trabajar sin conexión después de la primera carga. Los libros se guardan en este dispositivo. Para llevarlos a otro equipo, descarga un respaldo JSON.

[Ediciones y precios](#ediciones-y-precios) · [Recorrido visual](#recorrido-visual) · [Más herramientas](#más-herramientas) · [Instalación](#requisitos) · [Hoja de ruta](ROADMAP.md) · [Historial de cambios](CHANGELOG.md) · [Licencia](#licencia)

## Ediciones y precios

Rinconcito narrativo funcionará sin suscripción ni cuenta obligatoria. El siguiente modelo comercial está previsto para próximas versiones. La versión 1.9.0 sigue funcionando como hasta ahora, sin compras ni activación.

| Edición | Precio en USD | Qué incluye |
| --- | ---: | --- |
| Gratuita | Gratis | Las funciones de la edición gratuita y todas las correcciones y mejoras de esas funciones. |
| Autor | US$39, pago único | Las funciones adquiridas y todas sus correcciones y mejoras, aunque cambie el número de versión. |
| Autor Vitalicio | US$99, pago único | Todas las funciones actuales y futuras de Rinconcito narrativo. |

Si ya tienes **Autor**, puedes pasar a **Autor Vitalicio** pagando la diferencia de **US$60**. La licencia de Autor no caduca si prefieres mantenerla.

Por ejemplo, si tu edición incluye el editor, también recibes las mejoras del editor. Si más adelante se publica una herramienta independiente para escribir guiones, Autor Vitalicio la incluye desde su lanzamiento. Antes de iniciar las ventas publicaremos la lista de funciones de cada edición.

En todas las ediciones mantienes el control de tus textos. Puedes trabajar sin conexión, recuperar tus proyectos mediante respaldos JSON y vender tus obras sin pagar regalías a Rinconcito. Los manuscritos se guardan en tu dispositivo. Conserva una copia de seguridad fuera del navegador.

## Ayuda

**1.9.0** incorpora [series y entregas](docs/features/series/README.md), [catálogo común](docs/features/catalogo/README.md) y [cronología maestra](docs/features/cronologia-serie/README.md). Desde **Series** en la biblioteca puedes [planificar la saga](docs/features/saga/README.md), [revisar la continuidad](docs/features/continuidad-saga/README.md), [limitar las revelaciones](docs/features/spoilers/README.md), [consultar estadísticas y buscar](docs/features/estadisticas-saga/README.md), [exportar documentos](docs/features/exportar-saga/README.md) y [vincular universos](docs/features/universos/README.md).

Los respaldos de series sin planificación usan el esquema 8. Para incluir la planificación o los universos se usa el esquema 9. Los libros autónomos se pueden exportar en esquema 7. Consulta [compatibilidad e importación](docs/features/importacion/README.md).

**1.8.0** incorpora [fondos locales](docs/features/fondos/README.md), [colecciones](docs/features/biblioteca/README.md), [inicio del libro](docs/features/inicio-libro/README.md) y navegación con secciones plegables. Abre **Primeros pasos** para conocer las herramientas. El fondo de escritura permanece fijo al desplazarte por el texto. Dentro del libro usa **+ Abrir** para alternar entre pestañas, **Vista dividida** para consultar otra ficha y **Paneles** para distribuir el espacio. Las capturas del recorrido ilustran la interfaz anterior.

Puedes [comparar versiones de una escena](docs/features/versiones/README.md) y [vincular varios personajes a un evento](docs/features/linea-tiempo/README.md). Cada evento admite una fecha civil y otra narrativa a la vez. En el [mapa de relaciones](docs/features/mapa/README.md), las líneas entre personajes de una misma generación tienen carriles separados.

El [manual de usuario](USER_MANUAL.md) explica cómo empezar, organizar el manuscrito y recuperar tus datos. Ábrelo en la barra lateral de la biblioteca o de una serie, o en **Guía → Manual de usuario** dentro de un libro. Busca por título o contenido y pulsa un tema para leerlo.

El [índice de funcionalidades](docs/features/README.md) enlaza cada README con sus instrucciones y módulos de implementación.

## Recorrido visual

### Biblioteca

Cada libro tiene su propia portada. **Continuar escribiendo** te devuelve al último capítulo o escena que editaste. Debajo de las portadas puedes comparar la actividad de todos tus libros o elegir solo algunos.

![Biblioteca con cuatro portadas y un acceso para retomar Marea baja](docs/biblioteca.png)

### Editor de texto

Usa **Nueva nota** o **Diario** para [guardar apuntes](USER_MANUAL.md#apuntes-del-editor) y volver al mismo punto del texto.

Escribe en una hoja con márgenes o en una vista continua. Al mover un fragmento entre escenas, puedes conservar su formato, incluidas las citas, las listas y las sangrías.

![Editor de la escena Marea baja con la barra de formato y la vista de página](docs/editor.png)

### Explorador

Despliega los capítulos para ver sus escenas, arrástralas a otro capítulo y consulta el avance de cada uno. La numeración es opcional y no modifica los títulos.

![Explorador de La memoria del faro con tres capítulos, seis escenas y sus estados](docs/explorador.png)

### Personajes y fichas

Consulta el reparto y distingue de un vistazo a los protagonistas, antagonistas y personajes secundarios. Puedes descargar las fichas en PDF, juntas o por separado.

![Reparto de La memoria del faro con nombres, roles y descripciones](docs/personajes.png)

<details>
<summary><strong>Ver la ficha de Clara Vidal Ríos</strong></summary>

Registra sus apodos, procedencia y gustos. Más abajo puedes desarrollar su personalidad, sus objetivos, sus conflictos y cómo cambia a lo largo de la historia.

![Ficha de Clara con su papel en la historia, lugar de nacimiento y preferencias](docs/ficha.png)

</details>

### Árbol de relaciones

Elige un personaje en **Mapa / grafo → Solo personajes** para explorar sus vínculos. En este ejemplo, Clara aparece debajo de sus padres y abuelos. La leyenda permite identificar cada tipo de relación por color.

![Árbol familiar de Clara Vidal Ríos con tres generaciones](docs/relaciones.png)

### Tablero Kanban

Organiza la revisión en columnas y arrastra las tareas a medida que avanzas. Cada libro admite varios tableros y cada tarea puede tener descripción, fechas y color.

![Tablero de revisión con tareas por hacer, en curso y terminadas](docs/kanban.png)

## Más herramientas

### Planificar la historia

| Función | Qué puedes hacer |
| --- | --- |
| Plantillas | Empezar un proyecto con una estructura predefinida. |
| Metadatos y perfil de autor | El nombre, la categoría, el narrador, el estado y la meta se guardan al editar la ficha. El perfil de autor se mantiene por separado. |
| Sinopsis, prólogo y epílogo | Resumir la obra y escribir su apertura y cierre fuera de los capítulos. |
| Actos | Agrupar capítulos por etapas de la historia sin alterar su orden de lectura. |
| Escaleta | Filtrar escenas, editar varias filas y descargar las columnas visibles en CSV. |
| Estados y progreso | Elegir nombres y colores e indicar qué estados cuentan como terminados. |
| Fichas de escena | Anotar el punto de vista, el conflicto, la tensión y el resultado sin incluirlos en el texto exportado. |
| Banco de escenas | Apartar un pasaje sin perderlo ni sumarlo al recuento de palabras. |
| Tramas | Seguir los hitos y el progreso de la trama principal y las subtramas. |
| Lugares | Vincular cada escenario con sus personajes, eventos y tramas. |
| Contexto histórico y reglas del mundo | Separar los antecedentes de la historia de las reglas que debe respetar. |
| Línea de tiempo | Ordenar los acontecimientos por fecha para contrastarlos con el orden narrativo. |
| Relaciones | Conectar personajes con capítulos, escenas y eventos, y explorar la red completa. |
| Notas y extras | Conservar ideas y materiales complementarios fuera del manuscrito. |

### Escribir y revisar

| Función | Qué puedes hacer |
| --- | --- |
| Concentración y máquina de escribir | Ocultar los paneles o mantener centrada la línea activa mientras escribes. |
| [Pestañas del libro](docs/features/pestanas/README.md) | Pestañas para alternar entre textos y fichas de un libro y retomar la escritura. |
| [Vista dividida](docs/features/vista-dividida/README.md) | Vista dividida para consultar capítulos, escenas, fichas y notas junto al manuscrito. |
| [Distribución de paneles](docs/features/paneles/README.md) | Distribución personalizable con navegación a izquierda o derecha, paneles ajustables y opción de restablecer. |
| [Recorrido de primeros pasos](docs/features/recorrido/README.md) | Recorrido opcional de primeros pasos en la biblioteca y dentro del libro. |
| Apariencia | Alternar entre Lino, Grafito, Brasas y Salvia, con papel cálido opcional. |
| Reorganización | Dividir en el cursor, duplicar, fusionar o convertir capítulos y escenas con una copia previa en el historial. |
| Marcadores | Guardar posiciones con nombre para regresar a pasajes concretos. |
| Consulta y diccionario | Consultar fichas con `@Nombre` y guardar términos propios en el diccionario local. |
| Comentarios y destacados | Anotar fragmentos de varios párrafos y volver al texto desde una frase destacada. |
| Búsqueda global y acciones rápidas | Localizar contenido desde la cabecera o abrir una acción con Ctrl/⌘ + K. |
| Buscar y reemplazar | Revisar coincidencias por campo y excluir las que quieras conservar. |
| Modo lectura | Retomar un pasaje, buscar en el manuscrito y revisar comentarios, destacados y marcadores sin perder el lugar. |
| Panel de progreso | Comparar las palabras escritas con la meta y consultar métricas del fragmento activo. |
| Continuidad | Detectar contradicciones entre escenas, revisar fechas y justificar excepciones. |
| Análisis narrativo | Revisar avisos sobre la historia y posibles conflictos cronológicos. |
| Guía de escritura | Consultar la guía desde la barra lateral sin salir de la aplicación. |

### Proteger y compartir el trabajo

| Función | Qué puedes hacer |
| --- | --- |
| Autoguardado | Comprobar cuándo se guardó el texto y recuperar la copia local anterior si hace falta. |
| Historial | Comparar hasta 20 versiones por escena, distinguir cambios de palabras y saltos de línea y guardar copias del libro completo. |
| Papelera | Recuperar libros, capítulos y escenas eliminados en ese navegador. |
| Respaldos JSON | Descargar la biblioteca manualmente o a intervalos e importar respaldos anteriores. |
| Exportación | Preparar un capítulo o un libro en TXT, Markdown, DOCX, EPUB o PDF mediante impresión, con títulos de escena y objetivos opcionales. |

## Desarrollo

La aplicación usa HTML, módulos de JavaScript, Vite y Tailwind CSS. Funciona como PWA mediante un service worker, sin servidor de aplicación ni framework de interfaz.

## Requisitos

- [Node.js](https://nodejs.org/) 24 recomendado para desarrollo, pruebas y compilación.
- Navegador moderno (Chrome, Firefox, Safari, Edge).

## Cómo ejecutarla (desarrollo)

```bash
npm install
npm run dev
```

Abre la URL que indique Vite (normalmente `http://localhost:5173`). Las plantillas se cargan desde `public/data/templates.json` (en build se copia a `dist/data/`).

## Build de producción

```bash
npm run build
npm run preview
```

El resultado queda en **`dist/`**. Para despliegues autorizados, `base` está configurado como `./` para que funcione también en subcarpetas.

## Calidad de código

Pruebas de series y sagas 1.9.0 · [Series y entregas](docs/pruebas-fase-10-etapa-1.md) · [Planificación y continuidad](docs/pruebas-fase-10-etapa-2.md) · [Biblioteca ficticia de saga](docs/ejemplo-saga-v9.json)

Pruebas manuales del rediseño 1.8.0 · [Primera etapa](docs/pruebas-1.8.0-etapa-1.md) · [Segunda etapa](docs/pruebas-1.8.0-etapa-2.md) · [Verificación de correcciones](docs/retest-1.8.0-etapa-2.md)

- `npm run lint` — ESLint
- `npm test` — Vitest (una pasada)
- `npm run test:watch` — Vitest en modo observación
- `npm run test:e2e` — Playwright con Chrome instalado. Usa un perfil temporal y el puerto local 5178. Escribe mediante el teclado y verifica las descargas sin tocar la biblioteca del usuario.

Las pruebas se guardan junto al módulo que verifican con el patrón `src/**/*.test.js`. Para ejecutar solo una parte, usa por ejemplo `npm test -- src/application` o `npm test -- src/app.test.js`.

Vitest usa **jsdom** para probar el DOM. Las pruebas de integración de `App` cubren la creación de libros, varias vistas y el guardado inmediato. Las del repositorio usan **fake-indexeddb** en memoria y comprueban también la lectura de datos con el esquema anterior a esta reorganización. La suite incluye modelos, fragmentos, preferencias, autoguardado, editor y funciones narrativas.

**Limitación:** la suite no sustituye pruebas manuales de **impresión / PDF** entre navegadores ni el aspecto exacto del maquetado en pantalla.

## Accesibilidad

Los modales usan foco atrapado, `aria-modal`, cierre con Escape y retorno de foco al elemento que abrió el diálogo. Convención: botones que abren modales llevan `data-modal-opener="id-del-modal"`.

## Interfaz: cabecera, barras laterales y paneles

- **Barra superior**: marca, búsqueda global, estado de guardado, accesos a **Ajustes**, **Perfil de autor**, **Guardar snapshot** (solo con libro abierto y fuera de **Ajustes** globales) y botón **Panel** para mostrar u ocultar el **panel derecho de progreso** en pantallas grandes (`lg+`).
- **Barra lateral izquierda** (`aside` de navegación):
  - En **biblioteca**: inicio, nuevo libro, plantillas, lista de libros con miniatura de carátula, exportar/importar workspace, guía de escritura y ajustes. Puedes **contraerla** a iconos para ganar espacio.
  - Con **libro abierto**: navegación por secciones (ver listado abajo), volver a biblioteca, eliminar libro. Muestra avisos de copia de seguridad si hace tiempo que no registras una exportación.
- **Panel central**: la vista activa (editor, listas, grafo, etc.).
- **Panel derecho** (escritorio, `lg+`): **progreso** de palabras respecto a la meta (solo **manuscrito**: prólogo, capítulos, escenas y epílogo; no cuenta sinopsis, contexto, reglas, extras, notas ni planificación anexa), desglose por capítulo, acceso al **análisis**, **métricas en tiempo real** del fragmento que editas (párrafos según bloques `p`/encabezados en el HTML, proporción de diálogo, repeticiones frecuentes) y **relaciones recientes**. El panel se **anima** al abrir/cerrar (ancho como la barra lateral) y **no se muestra** si no hay libro abierto o si la vista activa es **Ajustes** globales. En textos muy largos las métricas del editor se desactivan para mantener fluidez.

## Biblioteca y workspace

- **Inicio / biblioteca**: panel de **resumen del workspace** con totales (libros, palabras, páginas estimadas, capítulos, escenas, personajes, eventos), gráfico **donut** del reparto de palabras entre libros, barras por **estado** y por **categoría**, comparativa de **palabras por libro** y rejilla de **tarjetas** con carátula.
- **Perfil de autor**: datos del workspace (accesible desde la cabecera), independientes de cada libro.
- **Nuevo libro** abre los metadatos. Al guardarlos se muestra **Capítulos y escenas**. Los libros existentes se abren en **Inicio**.
- La estrella de la portada alterna favoritos. El **+** junto a **Colecciones** crea grupos de libros. Pulsa **•••** para editar los miembros de una colección o las colecciones de un libro. Para borrar el grupo sin perder sus libros, pulsa **••• → Eliminar colección** junto a su nombre.

## Navegación por libro (barra lateral)

Agrupada en secciones:

| Sección | Contenido |
|--------|-----------|
| **Plan** | Prólogo, capítulos y escenas, modo lectura, planificación, actos, epílogo |
| **Notas del autor** | Sinopsis, contexto histórico, reglas del mundo, personajes, **tramas**, **lugares**, objetos, línea de tiempo, **Kanban**, extras, notas |
| **Herramientas** | Frases destacadas, revisión de estilo, **continuidad**, **análisis** (con contador de avisos en el menú), **mapa / grafo**, historial de snapshots, relaciones, publicación, exportar libro, metadatos del libro |
| **Guía** | Guía de escritura y manual de usuario |

## Funciones destacadas por área

### Apariencia

Usa el icono de paleta de la cabecera o **Ajustes → Apariencia** para cambiar entre Lino, Grafito, Brasas y Salvia. El logo de la cabecera y la pestaña adopta el color del tema. En **Fondo** puedes elegir **Según el tema** o fijar una imagen distinta para escribir. La elección se guarda en este navegador. Consulta las [paletas y sus mediciones de contraste](docs/temas.md).

### Espacio de escritura

- **Continuar escribiendo** abre la última escena o el último texto de capítulo de este navegador. La portada abre **Inicio**.
- **Papel cálido** cambia el fondo del documento y **Máquina de escribir** mantiene la línea activa centrada al cambiar de párrafo, ajustar el zoom y hacer una pausa. Ambos ajustes se recuerdan localmente. **Concentración** oculta los paneles y las herramientas hasta pulsar Esc o volver a activar el botón.
- **Ctrl/⌘ K** busca acciones y secciones. **Ctrl/⌘ S** guarda los cambios pendientes. En escritorio se puede arrastrar el borde de los paneles o usar las flechas al enfocarlo. Un doble clic recupera el ancho inicial.

### Consulta y revisión del manuscrito

- En el editor, abre **Consultar** para ver personajes, lugares y notas. Vuelve con **Manuscrito** o Esc para recuperar el cursor y la posición de lectura. Si escribes `@Nombre` y coincide con el nombre de un personaje, pulsa el botón que muestra ese nombre para consultar su ficha. La mención queda como texto.
- En **Consultar → Diccionario** añade una palabra por línea para que el corrector del navegador omita nombres y términos inventados. La lista es local y se comparte entre libros.
- Abre **Modo lectura** desde la barra lateral o **Capítulos → Lectura continua**. Usa el índice para ir a un capítulo o escena. La biblioteca ofrece **Continuar leyendo**. El navegador recuerda la posición por libro y puedes elegir **Desde el inicio**.
- En **Aa**, elige lectura continua, página o doble página en pantallas amplias. Pasa de página con los botones, las flechas del teclado o deslizando el dedo. Puedes ampliar a pantalla completa y ajustar el papel, la fuente, el tamaño, el interlineado, la sangría, la alineación, el espacio entre párrafos y el ancho de la columna continua.
- Los indicadores muestran el avance y los minutos restantes del capítulo y del libro. En **Aa → Palabras por minuto → Personalizar** puedes indicar tu ritmo. En **Aa** también puedes ocultar los indicadores, los títulos de escena o las anotaciones y restablecer las preferencias. Estos ajustes son locales y no cambian el texto ni la exportación.
- Selecciona texto dentro de un capítulo o escena para destacar, comentar, copiar, marcar o **Editar**. Tras corregir el pasaje, pulsa **Volver a la lectura**. Con **Marcar** recuperas la selección al abrir el marcador. **Marcadores → Marcar aquí** guarda solo la posición. Para quitar un destacado, selecciona parte de la frase y pulsa **Quitar destacado**.
- Las vistas de página usan hojas verticales de proporción A5 y texto justificado por defecto. En doble página, el lector muestra una sola hoja en pantallas estrechas.
- **Revisión** reúne comentarios, destacados y marcadores. Filtra por tipo y fragmento, salta al pasaje y resuelve o reabre comentarios. Los marcadores y el estado de los comentarios viajan en el respaldo JSON. Los respaldos anteriores siguen siendo compatibles.
- **Buscar** recorre coincidencias con la opción de distinguir mayúsculas. **Exportar** abre las opciones del manuscrito sin salir del lector.
- En **Buscar y reemplazar** revisa la vista previa, desmarca los campos que quieras conservar y aplica los cambios. Se guarda una copia del libro en el historial antes del reemplazo. La búsqueda distingue mayúsculas y trabaja dentro de cada fragmento de texto, sin atravesar etiquetas de formato.

### Publicación

En **Publicación** puedes duplicar un perfil, preparar una edición de lectura o impresión y revisar la maquetación antes de exportar. Consulta [la guía](USER_MANUAL.md#preparar-una-edición) y las [medidas oficiales de KDP](https://kdp.amazon.com/es_ES/help/topic/GVBQ3CMEQW3W2VL6).

- [PDF directo](USER_MANUAL.md#descargar-un-pdf-directo) para el interior con fuentes incrustadas e índice navegable. El frontal se descarga por separado.
- [EPUB 3](USER_MANUAL.md#crear-un-libro-epub) con portada, navegación y metadatos para lectores digitales.
- [Word](USER_MANUAL.md#preparar-un-documento-de-word) con estilos, secciones y márgenes simétricos para corrección.
- [Historial por libro](USER_MANUAL.md#historial-de-exportaciones) para consultar fecha, formato, perfil y extensión de cada salida.

### Planificación de la escritura

En **Planificación** puedes [definir metas](USER_MANUAL.md#metas-de-escritura) por libro, elegir una fecha objetivo o un ritmo flexible, reservar descansos y [planificar la semana](USER_MANUAL.md#plan-semanal-de-escritura) por días, minutos y capítulos. El resumen compara el plan con el ritmo reciente.

Las [sesiones](USER_MANUAL.md#sesiones-de-escritura) se registran localmente de forma automática o manual. Puedes corregir el historial, distinguir palabras escritas, pegadas y eliminadas y decidir si el pegado cuenta para tus metas. Los respaldos antiguos siguen siendo compatibles.

En **Actividad** puedes consultar el [calendario mensual y anual](USER_MANUAL.md#calendario-de-actividad) y comparar tendencias de palabras y tiempo. Desde **Sesiones** inicia una [cuenta atrás o Pomodoro](USER_MANUAL.md#temporizador-de-escritura). El resumen reúne las rachas opcionales, el próximo hito y el siguiente paso del diario.

### Organización del manuscrito

En **Capítulos y escenas** puedes alternar entre tres vistas del mismo libro. El navegador recuerda la vista elegida.

- **Lista** conserva el acceso habitual al capítulo y a sus escenas.
- **Explorador** agrupa los capítulos por acto. Abre una escena pulsando el título o arrástrala sobre otro capítulo para moverla. Puedes plegar ramas y activar la numeración visual. El orden general de los capítulos determina el orden de lectura.
- **Escaleta** permite editar celdas, filtrar, ordenar por encabezado y elegir columnas. Selecciona filas para cambiar varios estados o selecciona solo escenas para moverlas juntas. El CSV contiene las filas filtradas y las columnas visibles, incluidas las notas privadas si seleccionaste esa columna.

**Estados** permite elegir nombres, colores y orden para cada libro. El primer estado es el predeterminado. Marca como **Final** los estados que cuentan para el progreso. Se contabiliza cada escena y, en capítulos sin escenas, el capítulo completo.

Abre **Ficha** para editar el resumen, objetivo, conflicto, resultado, punto de vista, personajes, lugar, fecha narrativa, tramas, tensión, emoción, etiquetas y notas privadas. Las fichas se guardan en el respaldo y quedan fuera del texto exportado.

Usa **•••** o el botón secundario en una fila para duplicar, fusionar con el siguiente fragmento, mover, convertir o excluir de la exportación. En el editor, coloca el cursor entre dos fragmentos y elige **Dividir en el cursor**. Al dividir el texto de un capítulo, las escenas pasan a la segunda parte. También puedes iniciar un capítulo desde una escena. Las fusiones conservan el primer título. Antes de modificar la estructura se crea una copia en **Historial**.

**Banco** guarda escenas fuera del manuscrito y del recuento de palabras. Busca una escena y elige un capítulo para recuperarla. El banco viaja en el JSON v7. Excluir un capítulo afecta a la exportación del libro y excluir una escena afecta también a la del capítulo.

En el editor, usa las flechas para cambiar de capítulo o escena. **Marcadores** guarda posiciones con nombre en el respaldo. La última posición del cursor se guarda en el navegador.

### Escritura y estructura

Al entrar en un capítulo puedes abrir una escena, crearla o elegir **Escribir el capítulo completo**. Si el capítulo ya tiene texto, el botón se llama **Editar texto del capítulo**. La barra de herramientas se mantiene visible mientras se desplaza el documento.

Dentro de una cita, **Enter** continúa en la misma cita. Pulsa **Enter** en la última línea vacía para volver al texto normal. En modo página, el editor vuelve a calcular los cortes cuando termina de cargar la tipografía.

#### Formato y portapapeles

- **Borrar formato** convierte las citas, títulos y elementos de lista seleccionados en párrafos normales. También quita estilos de letra, sangría, alineación e interlineado. Si solo colocas el cursor, se limpia el bloque actual. Los comentarios y destacados se conservan.
- Selecciona texto, escribe el tamaño en píxeles y pulsa **Enter** o usa los botones **−** y **+**. Con el cursor solo, el tamaño se aplica a lo que escribas a continuación. Puedes ajustar el interlineado y la sangría de varios párrafos a la vez.
- Usa **Ctrl/⌘ + C** y **Ctrl/⌘ + V** para copiar entre capítulos y escenas en ambas vistas. Se conservan citas, títulos, párrafos, listas, sangrías, alineación, interlineado, fuente, tamaño, color y estilos de letra. Los cortes visuales entre hojas se vuelven a unir.
- Las anotaciones quedan en el texto original. Para asociar una nueva a la copia, selecciona el fragmento y pulsa **Comentar** o **Destacar**. La selección puede abarcar varios párrafos.
- La barra incluye **Deshacer**, **Rehacer**, **Tachado**, **Superíndice** y **Subíndice**. Puedes deshacer una palabra escrita de corrido o una sustitución completa con **Ctrl/⌘ + Z** y rehacer con **Ctrl/⌘ + Mayús + Z**.

#### Otras herramientas

- Metadatos del libro (nombre, autor, fecha, categoría, narrador, estado, meta de palabras, carátula).
- Sinopsis, prólogo, epílogo, **extras** como bloques listables; **notas**; capítulos con **objetivo del capítulo**; escenas con **arrastrar y soltar**; **actos** que agrupan capítulos.
- **Contexto histórico** y **reglas del mundo** como vistas dedicadas.
- Editor enriquecido con barra de herramientas y atajos (Ctrl/Cmd+B, I, U; guión largo — con **Ctrl/Cmd+Shift+-** u **Opción+M** (Mac) / **Alt+M** (Windows)). Comentarios y **frases destacadas** enlazadas al texto.
- **Búsqueda global** desde la cabecera.

### Personajes, tiempo y relaciones

- Fichas de personajes con imagen (data URL).
- **Línea de tiempo** permite editar, vincular y ordenar eventos. Si un respaldo contiene una fecha textual como «Invierno», se conserva hasta que elijas otra fecha o pulses **Quitar fecha**. El análisis contrasta las fechas que puede interpretar en el orden de la línea.
- En **Relaciones**, busca por nombres, descripción o palabras combinadas, con o sin tildes. Usa los filtros de tipo y visibilidad para acotar los resultados. Las relaciones más recientes aparecen primero, en páginas de 20. Despliega una fila para editar la descripción, ocultar el vínculo en el grafo o eliminarlo. Ocultarlo conserva el vínculo para el análisis. **Vínculos rápidos** reúne los cuatro formularios directos y **Nueva relación** abre el asistente completo.
- **Relaciones** entre personajes, capítulos, escenas y entre eventos; gestión en vista dedicada. Las **tramas** y los **lugares** también participan en el modelo de relaciones y puedes gestionar sus vínculos principales **desde su propio editor** (sin depender de abrir solo la vista Relaciones).

### Notas y extras

En **Notas del autor**, el área de escritura aprovecha la altura de la ventana. Usa **Guardar nota** o **Guardar extra** en la parte superior para volver a la lista. Las herramientas se distribuyen en filas. Cuando queda poco ancho, elige **Texto**, **Párrafo**, **Revisión** o **Página**.

### Tramas y lugares

- **Tramas** (sección *Notas del autor*): listado donde cada fila muestra de forma clara el **tipo** (principal, secundaria, subtrama), el **porcentaje de completado** y el **estado** (no iniciada, en desarrollo, resuelta). El editor de una trama está **centrado** en el panel (ancho máximo coherente con el resto de formularios) e incluye objetivo narrativo, conflicto, progreso, **hitos**, descripción enriquecida y un bloque de **relaciones**: puedes **vincular o quitar** personajes, eventos y capítulos con selectores y botones en la misma pantalla.
- **Lugares**: listado por nombre y tipo; el editor también está **centrado** y permite describir el lugar y **vincular o quitar** personajes, tramas y eventos **en contexto**, sin tener que ir primero a la vista Relaciones para crear esos vínculos básicos.
- **Mapa / grafo de relaciones**:
  - **Solo personajes**: elige un **personaje raíz** para ver su **subred conexa** con trazado **ortogonal** (solo líneas horizontales/verticales) y **leyenda por tipo de vínculo** (p. ej. familiar, pareja), útil para visualizar redes y lecturas tipo **árbol genealógico** según los vínculos que definas. Pulsa **Raíz** para centrar el personaje elegido o **⊙** para volver a ver toda la red.
  - **Personajes + capítulos** y **Todo**: vistas más amplias; el modo «Todo» incluye la **vista clásica por anillos** además de la red cuando aplica.

### Kanban (por libro)

- Uno o varios **tableros** por libro; cada tablero tiene **columnas** y **tareas**.
- **Arrastrar y soltar** tareas entre columnas y para reordenar; **reordenar columnas** por arrastre.
- Cada tarea puede tener fechas de inicio y fin estimado, descripción y color de fondo.

### Continuidad narrativa

1. En **Capítulos y escenas → Ficha**, indica la fecha narrativa, las horas de inicio y fin, el lugar y los personajes presentes. Si la escena cruza medianoche, indica la fecha final. El punto de vista no implica presencia física. Vincula los eventos y las tramas que correspondan.
2. Abre **Revisión → Continuidad**. Filtra por prioridad, capítulo o personaje. Pulsa el nombre de una escena para leerla en el editor o **Ficha** para corregir los datos sin salir del panel.
3. Si una contradicción es deliberada, elige **Descartar o marcar como intencional**. Puedes guardar una justificación y restaurar la alerta en **Decisiones anteriores**. Si cambian los datos que originaron el aviso, la decisión deja de aplicarse.
4. Desde el editor de capítulos o escenas, pulsa **Continuidad** para desplegar el contador y los detalles. Puedes desactivarlo y volver a habilitarlo en la sección Continuidad. Esta preferencia se guarda en el navegador.

#### Fechas y calendarios

Puedes escribir fechas civiles como `24/05/2026` o `2026-05-24`, días relativos como `Día 15` o fechas de tu mundo. En **Continuidad → Calendario ficticio**, define el nombre, el orden de los meses y cuántos días dura cada uno. Si creas un mes llamado Bruma, escribe `3 Bruma 12` para el tercer día de ese mes en el año 12. La duración de los meses se repite cada año. Usa el mismo formato en personajes y en **Línea de tiempo → Fecha narrativa libre**. Los nombres de meses se guardan como texto. Si los renombras, revisa las fechas que usaban el nombre anterior.

Solo se comparan fechas de un mismo sistema. El texto libre anterior se conserva. La comprobación es local y se basa en las fichas, sin interpretar la prosa.

- **Prioridad alta**. Presencia simultánea en lugares distintos, aparición anterior al nacimiento o posterior a la muerte, o un intervalo invertido.
- **Prioridad media**. Evento vinculado fuera de las fechas de la escena o cambio de lugar en menos tiempo del configurado (15 minutos por defecto) entre una salida y una llegada conocidas. Este último aviso es orientativo y no calcula distancias.
- **Informativa**. Retroceso temporal entre escenas del presente. Los flashbacks y anticipaciones se contrastan en su fecha narrativa. Los sueños y recuerdos se excluyen de las comprobaciones de presencia y eventos.

En **Línea de tiempo → Cronología visual**, alterna entre el manuscrito y el orden cronológico. Cada fila agrupa las apariciones de un personaje. Cambia el zoom entre meses, días y horas, filtra por personaje, lugar o trama y pulsa una tarjeta para abrirla. Los días relativos se agrupan en periodos de 30 días en el zoom mensual.

En **Personajes → Ficha del personaje → Continuidad** puedes consultar la primera y la última aparición, las ausencias consecutivas, los lugares y las escenas. La edad se calcula cuando la fecha de nacimiento y la escena tienen años comparables.

#### Conocimiento y objetos

- En **Continuidad → Qué sabe cada personaje**, crea un dato o secreto. Añade un registro para la escena en que un personaje lo descubre y otro para la escena en que lo usa. Si lo utiliza antes de descubrirlo, el aviso enlaza las dos escenas. Solo se contrastan registros del mismo personaje.
- En **Universo → Objetos** o **Continuidad → Objetos**, añade una descripción, una imagen opcional y el estado, portador y lugar iniciales. Registra entregas, traslados, usos, pérdidas, recuperaciones, destrucciones y reparaciones. El historial permite detectar, por ejemplo, que alguien usa una llave perdida o que la lleva otro personaje.

También puedes abrir ambas herramientas desde **Ficha de escena**. Al añadir un registro se preselecciona esa escena. Pulsa **Aplicar a la ficha** y luego **Guardar ficha**. Si cierras la ficha sin guardarla, se descartan los cambios.

Se usan las fechas comparables y, dentro de un mismo día, las horas conocidas. Si faltan datos para ordenar dos escenas, se toma como referencia el orden del manuscrito y el aviso es orientativo.

#### Reglas e informes

En **Continuidad → Reglas de continuidad**, activa o desactiva comprobaciones por libro y ajusta el tiempo mínimo entre lugares. Por ejemplo, puedes desactivar los avisos por apariciones después de la muerte si tu historia permite resurrecciones.

**Exportar informe** incluye todos los avisos del libro y las decisiones anteriores, incluso si hay filtros activos. Descarga el informe en Word (DOCX) o CSV, o elige **Imprimir / PDF** y selecciona **Guardar como PDF** en el navegador.

### Revisión de estilo

En el editor, pulsa **Estilo** para activar los subrayados opcionales del fragmento. En la revisión del libro, compara vocabulario, diálogo y ritmo por capítulo, resuelve comentarios y descarga el informe como CSV o DOCX, o guárdalo como PDF desde el diálogo de impresión.

En **Revisión → Revisión de estilo**, elige una categoría para revisar repeticiones, muletillas, adverbios, extensión, inicios similares, diálogos, tipografía y expresiones propias. Puedes abrir el texto, conservar una decisión o corregir espacios con vista previa. Los perfiles y decisiones de cada libro se incluyen en el JSON. Consulta el [manual](USER_MANUAL.md#revisión-de-estilo) y los [criterios de los cinco perfiles](docs/criterios-de-estilo.md).

### Análisis y calidad

- Vista **Análisis del libro**: puntuación de **salud narrativa**, resumen estadístico, lista de **problemas narrativos** (avisos e informativos), **conflictos en la línea de tiempo**. El icono de avisos en la barra lateral refleja solo incidencias de severidad alta.

### Versiones y exportación

El **Historial** de una escena permite guardar, comparar y restaurar hasta 20 versiones del título y el texto. Al empezar a modificar una escena con contenido guardado se conserva el estado anterior. Restaurar una versión también conserva el estado que estás sustituyendo.

En **Exportar capítulo completo** se incluye el texto del capítulo seguido de sus escenas en orden. Tanto ahí como en **Exportar libro** puedes activar los títulos de escenas y los objetivos del capítulo. Ambos se ocultan por defecto. Estas opciones no cambian el JSON de respaldo.

- **Snapshots** del libro (historial); creación manual desde la cabecera y **snapshots automáticos** configurables en **Ajustes** (intervalo en minutos o desactivado).
- Exporta el manuscrito en Markdown, TXT, PDF directo, impresión, DOCX o EPUB. Puedes aplicar un perfil de Publicación desde el editor, el lector, el capítulo o el libro. El respaldo JSON conserva los perfiles y el historial sin exigir esos datos a libros anteriores.

## Datos, copias de seguridad y ajustes

El autoguardado espera una pausa y, si se continúa escribiendo, intenta guardar cada 10 segundos o al cumplirse el intervalo configurado si es mayor. También intenta guardar al ocultar la pestaña. El indicador confirma el guardado al completarse la transacción.

La **Papelera** de la biblioteca y de Capítulos permite recuperar libros, capítulos y escenas o eliminarlos definitivamente. Si también eliminaste el libro o capítulo que contenía una escena, restáuralo primero. La papelera queda en el navegador y se excluye del respaldo.

En **Ajustes → Descargar respaldos JSON automáticamente**, elige 15 minutos, una hora o un día. Se solicita una descarga al activar la opción y otra al guardar cambios una vez transcurrido el intervalo. Está desactivada por defecto. Comprueba que el navegador permite las descargas automáticas y revisa la carpeta de descargas.

**Ajustes → Recuperación local** permite descargar el JSON del guardado inmediatamente anterior. Cada nuevo guardado reemplaza esa copia. Se almacena en el mismo navegador y también se elimina al borrar los datos locales. Guarda respaldos externos periódicamente. Un cierre inesperado puede perder cambios aún pendientes.

Si otra pestaña ha guardado una versión más reciente, la aplicación bloquea la sobrescritura. Descarga el respaldo de tus cambios antes de recargar. Puedes importar esa copia conservando ambos libros. Los JSON v7 anteriores se siguen admitiendo. El historial de cada escena viaja en el campo opcional `versions`. Las preferencias, el diccionario y la copia de recuperación local quedan fuera del JSON.

- Los datos se guardan en **IndexedDB** en este origen (dominio/puerto).
- **Exportar workspace (JSON)** en la barra lateral para una copia completa (libros, relaciones, tableros Kanban, snapshots, etc.).
- **Importar** ese JSON con opciones de reemplazar todo o fusionar.
- En **Ajustes** (barra lateral o cabecera): corrector ortográfico nativo del navegador, intervalo de **guardado automático**, **snapshots automáticos**, modo del **panel de progreso** (actualizar al espacio/punto o mientras escribes), recordatorio de exportación y **pie de página** con copyright y **versión de la app** (alineada con `package.json` en el build).

## Limitaciones

- `document.execCommand` está obsoleto pero sigue siendo la opción más compatible para un editor ligero sin dependencias pesadas.
- El EPUB generado es **mínimo**; algunos lectores pueden ser exigentes con la estructura OPF/NCX.

## Estructura del proyecto

```
index.html
vite.config.js
tailwind.config.js
src/
  main.js                Arranque, estilos y conexión con IndexedDB
  app.js                 Estado, navegación y coordinación de la interfaz
  application/           Autoguardado
  infrastructure/        Repositorio IndexedDB y preferencias locales
  domain/                Modelos, fragmentos e intercambio del workspace
  core/                  Tipos y utilidades compartidas
  editor/                Texto enriquecido, fuentes y paginación
  narrative/             Análisis, búsqueda, relaciones y exportación
  ui/
    components/          Estructura de la ventana
    views/               Plantillas de las vistas
    bindings/            Eventos y formularios por funcionalidad
    ui-main.js           Selección de la vista y registro de manejadores
  styles/                CSS y Tailwind
  assets/                Imágenes e iconos locales
public/data/templates.json
```

### Cómo extender la aplicación

- **Persistencia**. `main.js` inyecta en `App` un repositorio con `load`, `save` y `clear`. El servicio de autoguardado controla los tiempos y notifica el estado. Se puede probar con un objeto que implemente `save`.
- **Editor**. Centraliza en `domain/fragments.js` la lectura, escritura y título de exportación de cada tipo de fragmento. Añade el caso correspondiente a `fragments.test.js`.
- **Vistas de libro**. Añade la plantilla en `ui/views/`, selecciónala en `renderMain` y registra su manejador de eventos en `bookBindings` si lo necesita. Usa `src/app.test.js` para comprobar la interacción desde el DOM.

## Licencia

© 2027 Andrés Alcaíno. Rinconcito narrativo es software propietario de código cerrado. La [licencia de uso](LICENSE) permite escribir, publicar y comercializar tus obras en cualquier edición. El titular del software conserva los derechos sobre el código propio.

Las copias distribuidas anteriormente conservan los permisos que recibieron, incluidos los de Apache License 2.0 cuando corresponda. Los componentes de terceros se rigen por sus propias licencias.
