# Catálogo y evolución

[Manual de usuario](../../../USER_MANUAL.md#catálogo-y-evolución) · [Todas las funciones](../README.md)

En una ficha común, **Eliminar del catálogo** quita la ficha compartida y conserva las copias de cada libro. Revisa antes dependencias, protecciones y vínculos del universo.

Abre una serie y entra en **Catálogo común**. Cada libro aporta personajes, lugares, objetos, relaciones, reglas y sucesos. Busca una ficha por nombre y revisa su procedencia.

1. Pulsa **Revisar coincidencias** si dos entregas tienen fichas con el mismo nombre. Elige **Mantenerlas separadas** si son homónimos o **Vincular con la primera ficha** si son la misma. Vincular conserva los datos locales.
2. En **Ver ficha**, elige otra entrega y pulsa **Reutilizar ficha**. Se crea una copia local vinculada con los datos comunes. Para una relación, primero incorpora sus dos extremos. **Retirar** desvincula la participación y conserva ambas fichas. Si vuelves a elegir esa entrega, **Reutilizar ficha** recupera el vínculo con sus datos locales.
3. En **Evolución**, elige un personaje y dos libros. **Editar solo aquí** permite que Clara sea cartógrafa a los 24 años y capitana a los 27. Puedes indicar su residencia y situación. Las relaciones proceden de cada libro.
4. Con **Editar datos comunes**, marca solo las entregas a actualizar y revisa los valores anteriores antes de confirmar. Las entregas protegidas quedan fuera. Un cambio local nunca se propaga por su cuenta.
5. En **Mapa conjunto**, elige una ficha central. Pulsa una conexión para consultar su procedencia o un nombre de la lista inferior para cambiar el centro.

## Implementación

- [domain/catalog.js](../../../src/domain/catalog.js)
- [ui/series/catalog.js](../../../src/ui/series/catalog.js)
- [domain/series.js](../../../src/domain/series.js)
