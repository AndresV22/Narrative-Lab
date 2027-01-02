# Plantillas de la enciclopedia

[Manual de usuario](../../../USER_MANUAL.md#plantillas-de-la-enciclopedia) · [Todas las funciones](../README.md)

En **Construcción de mundos → Plantillas**, elige un tipo existente o pulsa **Nueva plantilla**. Por ejemplo, crea Reliquia para registrar los objetos sagrados de tu historia.

- Usa **Añadir campo**. Escribe Custodio y elige **Otra ficha** para enlazar un personaje. También puedes guardar texto, números, una respuesta de sí o no o una lista de opciones separadas por comas.
- Marca **Obligatorio** si quieres exigir una respuesta. Pulsa **Guardar campo** y después **Crear ficha con esta plantilla**.
- Cada cambio de campos crea una versión. Las fichas existentes conservan sus valores y su versión. Para adoptar una versión más reciente, abre **Editar ficha**, elige la nueva versión y completa los campos nuevos antes de guardar.

Al editar un campo se conserva el tipo y las opciones anteriores. Para registrar un dato de otro tipo, añade otro campo.

## Implementación

- [ui/world/forms.js](../../../src/ui/world/forms.js)
- [ui/world/explorer.js](../../../src/ui/world/explorer.js)
- [domain/world/model.js](../../../src/domain/world/model.js)
