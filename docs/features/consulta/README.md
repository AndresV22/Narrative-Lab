# Consultar fichas y diccionario

[Manual de usuario](../../../USER_MANUAL.md#consultar-fichas-y-diccionario) · [Todas las funciones](../../../docs/features/README.md)

Si la categoría está vacía, pulsa Crear para abrir la ficha. Sin coincidencias indica que el filtro no encontró resultados. Volver al manuscrito recupera el cursor.

Mientras escribes, pulsa **Consultar** para ver personajes, lugares y notas del libro. Elige una categoría y una entrada. Con **Volver al manuscrito** o Esc vuelves al cursor y a la posición anterior. También puedes escribir **@Ana** y pulsar la sugerencia si coincide con una ficha. La mención permanece como texto.

En **Consultar → Diccionario**, introduce una palabra por línea. Por ejemplo, añade «Brumaria» para evitar que el corrector señale ese nombre inventado. Para retirar una excepción borra su línea. El diccionario se comparte entre los libros de este navegador y queda fuera del JSON.

## Implementación

- [ui/manuscript-tools.js](../../../src/ui/manuscript-tools.js)
- [editor/dictionary.js](../../../src/editor/dictionary.js)
