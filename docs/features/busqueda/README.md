# Búsqueda global y reemplazo

[Manual de usuario](../../../USER_MANUAL.md#búsqueda-global-y-reemplazo) · [Todas las funciones](../../../docs/features/README.md)

La búsqueda abre con un ejemplo. Escribe una palabra, por ejemplo «Mara». Las coincidencias se ordenan por libro y el texto coincidente se resalta en el fragmento.

Usa la **Búsqueda global** de la cabecera para localizar contenido en la biblioteca. Escribe una frase distintiva. Cada resultado muestra unas palabras alrededor de la coincidencia. Pulsa el resultado para abrirlo en su libro o serie. Cuando la vista lo permite verás la coincidencia señalada.

- Pulsa **Enter** en el buscador para abrir el primer resultado. Si no hay coincidencias puedes seguir escribiendo.
- Usa **↓** para pasar del campo al primer resultado y **↑** o **↓** para recorrer la lista. Pulsa **Enter** para abrir la opción enfocada. Desde el primer resultado, **↑** vuelve al campo.
- Pulsa **Esc** para cerrar la búsqueda y volver al control que la abrió.

Por ejemplo, busca «Sel». Si es el primer resultado, **Enter** abre su ficha en la Enciclopedia. Pulsa **Enter** de nuevo en **Abrir en Idiomas y diccionario** para ver la palabra en su idioma.

En vista de autor también puedes encontrar fichas de la enciclopedia, alias y palabras del diccionario. Con límite de lector, las fichas privadas del mundo quedan ocultas.

La búsqueda abarca sinopsis, prólogo, contexto, reglas, extras, eventos, notas, tramas, lugares, capítulos y escenas. Para recorrer el manuscrito como lector usa **Buscar** en Modo lectura. Para encontrar un comando usa las acciones rápidas.

**Cambiar una expresión dentro del libro abierto**

1. En **Capítulos y escenas → Buscar y reemplazar**, escribe el texto original y su sustitución. Por ejemplo, cambia «Puerto Gris» por «Puerto Norte».
2. Pulsa **Revisar coincidencias** y desmarca los campos que quieras conservar. Se distinguen mayúsculas y una palabra repartida entre estilos puede quedar fuera.
3. Pulsa **Aplicar y guardar snapshot**. Revisa el resultado. Si necesitas volver atrás, consulta **Historial / snapshots**. Restaurar una versión afecta al libro completo.

## Implementación

- [ui/ui-modals.js](../../../src/ui/ui-modals.js)
- [narrative/search.js](../../../src/narrative/search.js)
- [ui/manuscript-tools.js](../../../src/ui/manuscript-tools.js)
- [narrative/replacement-plan.js](../../../src/narrative/replacement-plan.js)
