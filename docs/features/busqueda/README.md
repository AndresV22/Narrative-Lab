# Búsqueda global y reemplazo

[Manual de usuario](../../../USER_MANUAL.md#búsqueda-global-y-reemplazo) · [Todas las funciones](../../../docs/features/README.md)

La búsqueda abre con un ejemplo. Escribe una palabra, por ejemplo «Mara». Las coincidencias se ordenan por libro y el texto coincidente se resalta en el fragmento.

Usa la **Búsqueda global** de la cabecera para localizar contenido en la biblioteca. Escribe una frase distintiva. Cada resultado muestra unas palabras alrededor de la coincidencia. Púlsalo para abrirlo en su libro. Cuando la vista lo permite verás la coincidencia señalada.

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
