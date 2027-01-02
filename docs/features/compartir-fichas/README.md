# Compartir fichas entre entregas

[Manual de usuario](../../../USER_MANUAL.md#compartir-fichas-entre-entregas) · [Todas las funciones](../README.md)

En una serie, abre **Construcción de mundos → Compartir fichas**. Por ejemplo, usa la misma Orden del Faro en dos libros y conserva en cada uno el nombre que le corresponde en esa época.

1. Pulsa **Compartir**, marca las entregas y selecciona **Revisar cambios**. Las protegidas quedan fuera. Si falta un personaje o lugar, vincula primero su ficha en **Catálogo común**.
2. Revisa las dependencias, como la base de una moneda. En una copia existente usa **Comparar las dos versiones**. Para sustituir los datos locales marca expresamente la casilla de ese libro. Sin marcarla se conserva su variante.
3. Pulsa **Aplicar cambios**. Cada libro recibe su propia copia. Los vínculos generales de la serie permanecen en ella.
4. Para desvincular, desmarca la entrega y confirma la revisión. Separar un libro también conserva sus copias. Antes de eliminar una serie, descarga su respaldo y revisa las fichas exclusivas que se perderán.

Al compartir un mapa, revisa el tamaño de la imagen y las fichas que se añadirán a cada entrega. Si falta un lugar del catálogo, vincúlalo a la entrega desde **Catálogo común** y vuelve a intentarlo. Las rutas que ya hayas personalizado en el libro se conservan.

Las menciones de entregas vinculadas aparecen en la ficha común. El límite de lectura mantiene privadas las fichas de mundo. Guarda los respaldos completos solo para uso de autor.

## Implementación

- [domain/world/share.js](../../../src/domain/world/share.js)
- [ui/world/forms.js](../../../src/ui/world/forms.js)
- [ui/series/space.js](../../../src/ui/series/space.js)
- [domain/series.js](../../../src/domain/series.js)
