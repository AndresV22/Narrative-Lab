# Biblioteca y actividad

[Manual de usuario](../../../USER_MANUAL.md#biblioteca-y-actividad) · [Todas las funciones](../../../docs/features/README.md)

En **Mis libros**, alterna entre portadas y lista. Ordena por actividad reciente, título, creación o progreso. Pulsa **•••** en una obra para marcarla como favorita o escribir una colección, por ejemplo «Misterio». Guarda y elige **Favoritos** o la colección en el filtro **Todos**. Vacía el nombre para retirar el libro de la colección. Estos ajustes son locales y no alteran el JSON.

Cada portada abre **Capítulos y escenas**. También puedes elegir el libro en la barra lateral. **Continuar escribiendo** recupera el último capítulo o escena de este navegador. **Continuar leyendo** retoma la lectura guardada. Estos accesos aparecen cuando hay una posición que recuperar.

En **Actividad de la biblioteca**, compara todos los libros o selecciona un subconjunto con las casillas. Prueba a marcar solo los volúmenes de una saga. El filtro cambia las estadísticas y mantiene el resto de las obras en la biblioteca.

- Consulta el total de libros, palabras, páginas estimadas, capítulos, escenas, personajes y eventos.
- El gráfico circular reparte las palabras entre las obras. Las barras permiten comparar estados, categorías principales y palabras por libro. Las páginas reales dependerán del formato de impresión.

Para retirar una obra, ábrela y pulsa **Eliminar libro** al pie de la barra. Confirma el título y consulta **Papelera** si quieres recuperarla.

## Implementación

- [ui/views/library-dashboard.js](../../../src/ui/views/library-dashboard.js)
- [narrative/workspace-stats.js](../../../src/narrative/workspace-stats.js)
