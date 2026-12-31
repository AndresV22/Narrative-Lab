# Crear un libro EPUB

[Manual de usuario](../../../USER_MANUAL.md#crear-un-libro-epub) · [Todas las funciones](../README.md)

En **Herramientas → Publicación**, completa **Datos de publicación** con el autor, el idioma (por ejemplo, es) y los datos editoriales disponibles. En **Portada** elige **Imagen completa** o **Fondo, título y autor** si quieres incluirla. Selecciona **EPUB** y pulsa **Exportar edición**.

Abre el archivo EPUB 3 en tu lector y usa su índice de navegación. La opción **Índice enlazado** añade además una página de índice al texto. Cambia el tamaño de letra para comprobar la lectura. El texto se adapta a la pantalla, por lo que las páginas pueden diferir de la vista previa impresa.

## Implementación

- [narrative/publication-epub.js](../../../src/narrative/publication-epub.js)
- [ui/publication-export.js](../../../src/ui/publication-export.js)
- [ui/publication-cover.js](../../../src/ui/publication-cover.js)
