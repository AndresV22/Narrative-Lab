# Idiomas y diccionario

[Manual de usuario](../../../USER_MANUAL.md#idiomas-y-diccionario) · [Todas las funciones](../README.md)

Abre **Saberes y naturaleza → Idiomas y diccionario** en el libro o la serie. Pulsa **Nuevo idioma**, escribe Talés y describe su escritura. Puedes añadir la gramática y vincular a sus hablantes desde el lápiz de edición.

1. Con Talés seleccionado, pulsa **Nueva palabra**. Escribe Ael, indica cómo suena, elige la categoría y escribe el significado.
2. Añade variantes separadas por comas, un ejemplo y su traducción. Vincula palabras relacionadas si ya existen.
3. Busca por palabra, variante o significado y filtra por categoría. «alun» encuentra «Alún». Cambia de idioma para ver sus propias acepciones.

En vista de autor también puedes buscar términos y alias desde la búsqueda general y la de la serie. En la búsqueda general, pulsa **Enter** para abrir la primera ficha y otra vez **Enter** en **Abrir en Idiomas y diccionario** para volver a la palabra. Con límite de lector, la búsqueda de la barra superior usa los textos aprobados para esa serie y oculta las fichas privadas de mundo.

## Implementación

- [Pantallas y formularios](../../../src/ui/world/atlas.js)
- [Validación y cálculos](../../../src/domain/world/atlas.js)
- [Dependencias entre entregas](../../../src/domain/world/share.js)
- [Pruebas de interfaz](../../../e2e/atlas.spec.js)
