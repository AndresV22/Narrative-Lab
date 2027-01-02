# Biblioteca y actividad

[Manual de usuario](../../../USER_MANUAL.md#biblioteca-y-actividad) · [Todas las funciones](../../../docs/features/README.md)

En **Mis libros**, alterna entre portadas y lista. Ordena por actividad reciente, título, creación o progreso. Pulsa la **estrella** de la portada para añadir o quitar un favorito. Elige **Favoritos** en la barra lateral para verlos juntos.

- En **Series**, pulsa **+** para iniciar una serie o elige su nombre para abrirla. En **Libros** puedes abrir cada entrega por separado. Si aún no has añadido una imagen, verás una portada con el título en la barra lateral.
- En **Colecciones**, pulsa **+**, escribe un nombre como «Misterio», marca los libros y pulsa **Crear colección**.
- En la portada, pulsa **•••** para guardar el libro en varias colecciones o crear otra.
- Junto a una colección, pulsa **•••** para cambiar sus libros. Desmarca los que quieras retirar o pulsa **Ninguno** para vaciarla y confirma con **Guardar cambios**. Los libros siguen en la biblioteca.
- Para eliminar una colección, pulsa **•••** junto a su nombre, **Eliminar colección** y confirma con **Eliminar**. Se conservan todos los libros, los favoritos y las demás colecciones. Estas preferencias son locales y no alteran el JSON.

Cada portada abre **Inicio**. También puedes elegir el libro en la barra lateral. **Continuar escribiendo** recupera el último capítulo o escena de este navegador. **Continuar leyendo** retoma la lectura guardada. Estos accesos aparecen cuando hay una posición que recuperar.

En **Actividad de la biblioteca**, compara todos los libros o selecciona un subconjunto con las casillas. Prueba a marcar solo los volúmenes de una saga. El filtro cambia las estadísticas y mantiene el resto de las obras en la biblioteca.

- Consulta el total de libros, palabras, páginas estimadas, capítulos, escenas, personajes y eventos.
- El gráfico circular muestra la proporción de cada obra con texto. Si solo una tiene palabras, verás un anillo completo. Los títulos sin palabras siguen en el recuento de libros. Las barras permiten comparar estados, categorías principales y palabras por libro. Las páginas reales dependerán del formato de impresión.

Para retirar una obra, ábrela y pulsa **Eliminar libro** al pie de la barra. Confirma el título y consulta **Papelera** si quieres recuperarla.

## Implementación

- [ui/ui-shell.js](../../../src/ui/ui-shell.js)
- [ui/series/library.js](../../../src/ui/series/library.js)
- [ui/views/bookshelf.js](../../../src/ui/views/bookshelf.js)
- [ui/views/library-dashboard.js](../../../src/ui/views/library-dashboard.js)
- [narrative/workspace-stats.js](../../../src/narrative/workspace-stats.js)
