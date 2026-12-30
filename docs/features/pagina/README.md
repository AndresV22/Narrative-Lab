# Vista de página y concentración

[Manual de usuario](../../../USER_MANUAL.md#vista-de-página-y-concentración) · [Todas las funciones](../../../docs/features/README.md)

Activa el icono de hoja para ver el documento paginado. Vuelve a pulsarlo para escribir en una superficie continua. El texto es el mismo en las dos vistas.

- **Hoja.** Elige Carta, A4, Legal o A5. Los márgenes horizontales ajustan ambos lados y los verticales ajustan arriba y abajo. Se expresan en centímetros y actúan dentro de la hoja. Espera a que cargue la fuente antes de valorar los cortes.
- **Zoom.** Acerca o aleja la vista para trabajar con comodidad. El zoom cambia la representación en pantalla. Para cambiar el tamaño real de las letras utiliza el control de fuente.
- **Papel cálido** suaviza el fondo. **Máquina de escribir** mantiene centrada la línea activa. El navegador recuerda estas preferencias.
- **Concentración** esconde paneles y herramientas. Usa Esc o vuelve a pulsar el control para recuperarlos. **Pantalla completa** amplía el editor y permite volver con el mismo botón.

Las líneas se redistribuyen al modificar la fuente, el tamaño de hoja o los márgenes. Evita insertar párrafos vacíos para forzar un corte. Comprueba el resultado final en la vista de impresión.

## Implementación

- [editor/editor-page-sizes.js](../../../src/editor/editor-page-sizes.js)
- [editor/editor-paginate.js](../../../src/editor/editor-paginate.js)
- [editor/writing-modes.js](../../../src/editor/writing-modes.js)
