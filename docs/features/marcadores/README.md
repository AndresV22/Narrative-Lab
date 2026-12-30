# Marcadores y posiciones

[Manual de usuario](../../../USER_MANUAL.md#marcadores-y-posiciones) · [Todas las funciones](../../../docs/features/README.md)

- **Mientras escribes.** Coloca el cursor, abre **Marcadores**, escribe un nombre como «Retomar diálogo» y pulsa **Marcar posición**. Abre el nombre para volver o elimina la entrada que ya no necesites.
- **Mientras lees.** Selecciona un pasaje y pulsa **Marcar**. Añade un nombre o nota. Al volver a él se recupera la selección. **Marcadores → Marcar aquí** guarda la posición sin resaltar texto.
- **Al volver otro día.** Usa los accesos para continuar de la biblioteca. Las posiciones automáticas dependen del navegador. Los marcadores explícitos se conservan en el respaldo.

## Implementación

- [ui/bindings/organization.js](../../../src/ui/bindings/organization.js)
- [ui/reader.js](../../../src/ui/reader.js)
- [editor/positions.js](../../../src/editor/positions.js)
