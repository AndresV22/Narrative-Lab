# Frases destacadas

[Manual de usuario](../../../USER_MANUAL.md#frases-destacadas) · [Todas las funciones](../../../docs/features/README.md)

Al añadir o quitar una frase, comprueba el fragmento y su origen. Quitar la ficha conserva el texto original.

Selecciona una frase en el editor y pulsa **Guardar en frases destacadas**. En **Herramientas → Frases destacadas** abre la entrada. Añade una descripción o nota, asigna opcionalmente un personaje y guarda. Úsalo, por ejemplo, para reunir las frases características de Ana.

Pulsa **Ir al origen** para recuperar el contexto. Si el fragmento original cambió o ya no está, revisa la referencia antes de eliminar el destacado. También puedes quitar la marca desde la lectura seleccionando parte del texto resaltado y eligiendo **Quitar destacado**. Si abarca varios, revisa la confirmación.

## Implementación

- [ui/bindings/highlights.js](../../../src/ui/bindings/highlights.js)
- [ui/views/guide-settings-notes.js](../../../src/ui/views/guide-settings-notes.js)
- [editor/highlight-source.js](../../../src/editor/highlight-source.js)
