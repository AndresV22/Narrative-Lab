# Preparar una edición

[Manual](../../../USER_MANUAL.md#preparar-una-edición)

Usa los pasos **Contenido**, **Interior**, **Portada** y **Datos** para ir directamente a cada bloque. Abre las secciones adicionales para ajustar tipografía, capítulos o páginas iniciales y finales. **Revisar** lleva el foco a la página de la vista previa. Solo **Exportar edición** genera el archivo.

Abre **Publicación** y pulsa **Duplicar** para crear una edición independiente. Escribe un nombre distinto, por ejemplo «Lectura de prueba», y pulsa **Crear copia**. Con **Renombrar** y **Guardar nombre** cambias solo el nombre del perfil activo. **Cancelar** o Esc cierra la ventana sin aplicar cambios. Elige una plantilla y un formato. Los cambios se guardan en el perfil del libro y viajan en el JSON.

En **Contenido e índice** selecciona las partes de la obra. Ajusta la tipografía, los capítulos, los márgenes y el pie. Completa **Datos de publicación** y las páginas iniciales o finales que necesites. Si cambias un ajuste durante la preparación, la vista previa se recalcula con el ajuste más reciente. Usa las flechas o el índice para recorrer las páginas y revisa los avisos antes de pulsar **Exportar edición**.

En **Páginas iniciales y finales**, escribe los **Agradecimientos**. Aparecen después del relato y antes de la biografía en el libro completo. Si activas **Índice enlazado**, pulsa su título en el índice para revisar la página.

Por ejemplo, llama «Lectores» a un perfil EPUB con portada y «Imprenta» a uno PDF. Puedes elegir el perfil desde el editor o el lector. Las ediciones y su historial se guardan con el libro. Un cambio de perfil no modifica el texto original.

Para Amazon KDP elige tapa blanda o dura y confirma el tamaño y el papel. El margen interior automático considera la extensión. Para imprimir usa escala 100 % y desactiva los encabezados del navegador. Word y EPUB pueden redistribuir el contenido. En **Portada** puedes descargar un JPG frontal. Para impresión prepara la cubierta completa por separado con la calculadora oficial de KDP.

## Implementación

- [domain/publication](../../../src/domain/publication.js)
- [domain/kdp](../../../src/domain/kdp.js)
- [narrative/publication](../../../src/narrative/publication.js)
- [ui/publication](../../../src/ui/publication.js)
- [ui/publication-layout](../../../src/ui/publication-layout.js)
- [ui/publication-cover](../../../src/ui/publication-cover.js)
- [ui/publication-export](../../../src/ui/publication-export.js)
