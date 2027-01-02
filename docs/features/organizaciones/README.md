# Organizaciones y facciones

[Manual de usuario](../../../USER_MANUAL.md#organizaciones-y-facciones) · [Todas las funciones](../README.md)

En **Sede** elige un lugar. Si falta, créalo primero en Lugares. Para corregir o retirar una organización, pulsa **Abrir ficha** y después **Editar ficha** o **Eliminar ficha**.

En **Sociedades → Organizaciones**, pulsa **Nueva organización o facción** y elige la plantilla. Crea, por ejemplo, la Orden del Faro y la Guardia del Norte.

- Elige la Orden en el selector y pulsa **Añadir subgrupo**. Comprueba que la Guardia depende de la Orden. Un grupo solo puede tener un superior directo y la jerarquía no admite círculos.
- Pulsa **Añadir miembro** y elige un personaje. Escribe Cartógrafa como cargo de Clara y guarda. Para cambiar su función pulsa **Editar cargo**.
- Selecciona **Abrir ficha** para revisar sus campos y vínculos. En el apartado de relaciones exteriores puedes crear un pacto.

En una serie, los personajes disponibles proceden del catálogo común. Si falta alguien, revisa su participación en las entregas.

## Implementación

- [ui/world/societies.js](../../../src/ui/world/societies.js)
- [ui/world/forms.js](../../../src/ui/world/forms.js)
- [domain/world/model.js](../../../src/domain/world/model.js)
