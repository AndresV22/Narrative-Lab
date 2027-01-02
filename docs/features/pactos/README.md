# Alianzas y rivalidades

[Manual de usuario](../../../USER_MANUAL.md#alianzas-y-rivalidades) · [Todas las funciones](../README.md)

Selecciona una conexión y pulsa **Editar pacto** o **Eliminar pacto**. Al quitarla se conservan las dos fichas.

El mapa de pactos permite consultar los acuerdos y conflictos de cada organización.

En **Sociedades → Alianzas y rivalidades**, pulsa **Nuevo pacto**. Elige **Alianza** o **Rivalidad**, selecciona dos grupos distintos, explica el motivo y pulsa **Guardar vínculo**. Por ejemplo, la Liga de la Sal disputa a la Orden del Faro los peajes del puerto.

Las líneas continuas indican alianzas y las discontinuas, rivalidades. Pulsa una relación en **Acuerdos y conflictos** para resaltar sus extremos y leer el detalle. Pulsa un grupo para abrir su ficha. Los filtros permiten estudiar cada tipo por separado.

Cada pareja tiene un solo pacto activo. Si cambia la relación, elige **Editar pacto**, revisa el cambio y guarda. Puedes quitarlo desde **Vínculos** en la ficha.

## Implementación

- [ui/world/societies.js](../../../src/ui/world/societies.js)
- [ui/world/forms.js](../../../src/ui/world/forms.js)
- [domain/world/model.js](../../../src/domain/world/model.js)
