# Exportar manuscrito y planificación

[Manual de usuario](../../../USER_MANUAL.md#exportar-manuscrito-y-planificación) · [Todas las funciones](../../../docs/features/README.md)

**Elige qué vas a entregar**

- **Herramientas → Exportar libro** reúne prólogo, capítulos con sus escenas y epílogo. Revisa qué capítulos y escenas excluiste. Los textos de planificación se exportan por separado.
- **Exportar capítulo completo** incluye primero su texto propio y después las escenas incluidas, en orden.
- **Exportar** en la barra del editor permite elegir el fragmento actual, el capítulo completo cuando corresponda o el libro. En una escena elige **Solo esta escena**. En el texto de capítulo elige **Solo el texto del capítulo** para omitir sus escenas. Otros fragmentos individuales se imprimen como PDF.
- **Exportar** desde el lector abre las opciones del manuscrito.
- **Material de planificación** reúne sinopsis, contexto, reglas, personajes, extras y notas. Elige PDF, DOCX, TXT o EPUB. Para una ficha individual usa Personajes. Para todos los datos de trabajo usa JSON.

Activa **Mostrar títulos de escenas** o **Mostrar objetivos del capítulo** cuando quieras que aparezcan en la salida correspondiente. Ambas opciones están desmarcadas por defecto. Si falta texto, comprueba el alcance elegido, las exclusiones y el banco de escenas.

**Elige el formato**

- **Markdown (.md)** sirve para continuar trabajando con texto y marcas de estructura.
- **Texto (.txt)** prioriza las palabras y los saltos de párrafo. Pierde estilos como negrita o fuente.
- **PDF (imprimir)** abre la impresión del navegador. Revisa la vista previa, selecciona una impresora o **Guardar como PDF** y confirma el destino. Si aparecen URL o fechas del navegador, revisa los encabezados y pies de impresión.
- **Word (.docx)** crea un documento editable. Revisa las fuentes disponibles en el equipo receptor.
- **EPUB** produce un libro electrónico básico. Pruébalo en el lector de destino porque puede redistribuir párrafos y cambiar la tipografía.

Para ajustar la salida paginada revisa la hoja y los márgenes del editor. El zoom de pantalla y las preferencias del lector no determinan el tamaño de impresión. Abre el archivo descargado y revisa el principio, un cambio de capítulo y el final antes de compartirlo.

## Implementación

- [ui/editor-export.js](../../../src/ui/editor-export.js)
- [ui/bindings/export.js](../../../src/ui/bindings/export.js)
- [narrative/export.js](../../../src/narrative/export.js)
