# Series y entregas

[Manual de usuario](../../../USER_MANUAL.md#series-y-entregas) · [Todas las funciones](../README.md)

En **Mi biblioteca**, pulsa **Iniciar serie**. Escribe el título y, si quieres, elige una portada y la primera entrega. También puedes pulsar **Organizar en serie** bajo una portada para **Convertir en serie** o **Agregar a una serie existente**. Un libro pertenece a una sola serie. Las colecciones se mantienen aparte.

- En la barra lateral, **Series** reúne tus sagas. Pulsa **+** para iniciar otra o elige un título para abrirla. Con la barra contraída, pasa el puntero sobre cada icono de capas para leer el título.
- En **Entregas → Añadir entrega**, crea un libro o incorpora uno independiente. Elige novela, precuela, relato o historia paralela.
- Selecciona **Publicación**, **Cronología** o **Lectura recomendada** y usa las flechas. Una precuela puede ser la tercera publicación y la primera en la cronología. Cada orden se guarda por separado.
- Pulsa **Proteger** para conservar la entrega en modo de solo lectura. Pulsa **Protegida** para volver a editarla. Para regresar desde el libro, usa **Volver a la serie**.
- En **Sinopsis y notas**, escribe el resumen, las reglas generales y las notas que pertenecen a la serie.
- En **Respaldos JSON**, revisa la exportación de la serie completa o elige **Libro autónomo**. Si el libro incluye enciclopedia, su respaldo autónomo usa el esquema 10 u 11. Guarda primero esa versión. Para abrir el texto en 1.8.0, elige **Copia compatible sin enciclopedia (esquema 7)**. Conserva la prosa y omite las fichas de mundo y los enlaces de menciones. Para recuperar los vínculos necesitas la serie completa. Si hay entregas protegidas, **Reemplazar todo** queda desactivado. Usa **Fusionar (nuevos ids si hay conflicto)** para mantener ambas copias.

**Antes de separar o eliminar**, descarga la serie. En **Entregas → ••• → Separar de la serie**, el libro vuelve a ser independiente y editable, con sus fichas e historial. En **Configuración → Eliminar serie**, se conservan todos los libros y se pierden los vínculos, los órdenes y el material exclusivo de la serie.

## Implementación

- [domain/series.js](../../../src/domain/series.js)
- [ui/series/library.js](../../../src/ui/series/library.js)
- [ui/series/space.js](../../../src/ui/series/space.js)
- [ui/ui-shell.js](../../../src/ui/ui-shell.js)
- [styles/series.css](../../../src/styles/series.css)

Consulta [Planificación y continuidad](../saga/README.md) para los respaldos privados de la saga y las copias sin planificación.
