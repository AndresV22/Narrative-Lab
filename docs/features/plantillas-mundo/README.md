# Plantillas de la enciclopedia

[Manual de usuario](../../../USER_MANUAL.md#plantillas-de-la-enciclopedia) · [Todas las funciones](../README.md)

En **Construcción de mundos → Plantillas**, elige un tipo existente o pulsa **Nueva plantilla**. Por ejemplo, crea Reliquia para registrar los objetos sagrados de tu historia.

- Usa **Añadir campo**. Escribe Custodio y elige **Otra ficha** para enlazar un personaje. También puedes guardar texto, números, una respuesta de sí o no o una lista de opciones separadas por comas.
- Marca **Obligatorio** si quieres exigir una respuesta. Pulsa **Guardar campo** y después **Crear ficha con esta plantilla**.
- En **Nueva plantilla** o **Editar plantilla**, selecciona una imagen PNG, JPEG o WebP de hasta 1 MB. Aparecerá en las fichas que usen esa plantilla. Puedes cambiarla o marcar **Quitar imagen**.
- **Eliminar campo** retira el campo para fichas nuevas. Las anteriores conservan sus datos. En **Editar ficha** puedes **Conservar campos** o **Usar campos actuales**. Si adoptas los actuales perderás en esa ficha los valores de los campos retirados.
- **Eliminar plantilla** retira la opción para crear fichas. Las plantillas integradas o en uso se pueden restaurar. Una plantilla propia sin fichas se elimina definitivamente.

Al editar un campo se conserva el tipo y las opciones anteriores. Para registrar un dato de otro tipo, añade otro campo.

## Implementación

- [ui/world/forms.js](../../../src/ui/world/forms.js)
- [ui/world/explorer.js](../../../src/ui/world/explorer.js)
- [domain/world/model.js](../../../src/domain/world/model.js)
