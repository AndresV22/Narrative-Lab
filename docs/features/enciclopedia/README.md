# Enciclopedia y vínculos

[Manual de usuario](../../../USER_MANUAL.md#enciclopedia-y-vínculos) · [Todas las funciones](../README.md)

Abre un libro o una serie y entra en **Construcción de mundos → Enciclopedia**. En un libro verás sus fichas locales. En una serie verás las fichas de mundo de la serie y su catálogo común. Son datos de autor.

1. Pulsa **Nueva ficha**, escribe un nombre como Orden del Faro y elige una **Plantilla**. Completa los campos con asterisco y pulsa **Guardar ficha**.
2. Busca por nombre o alias, filtra por categoría y etiqueta o cambia entre **Tarjetas** y **Lista**. Para crear dos etiquetas escribe Costa, Fareros.
3. Abre la ficha y pulsa **Añadir vínculo**. Elige una relación y los dos extremos. Por ejemplo, vincula la Orden con la Llave de nácar y explica quién la custodia.
4. En **Vínculos** puedes editar o quitar una relación sin borrar las fichas. Un vínculo que procede de un campo como **Sede** se cambia en **Editar ficha** de la ficha de origen.

Las fichas del libro y del catálogo conservan sus datos originales. Desde la enciclopedia puedes añadirles alias, etiquetas y campos personalizados. Para cambiar el nombre de un personaje usa su ficha de personaje.

En vista de autor se pueden buscar alias y palabras del diccionario desde la búsqueda general y la de la serie. Al abrir una ficha especializada desde la búsqueda, el foco queda en **Abrir en**. Pulsa **Enter** para consultar los detalles y editar sus campos.

## Implementación

- [ui/world/explorer.js](../../../src/ui/world/explorer.js)
- [domain/world/directory.js](../../../src/domain/world/directory.js)
- [domain/world/model.js](../../../src/domain/world/model.js)
- [ui/world/art.js](../../../src/ui/world/art.js)
- [styles/world.css](../../../src/styles/world.css)
