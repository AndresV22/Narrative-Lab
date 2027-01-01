# Vista de página y concentración

[Manual de usuario](../../../USER_MANUAL.md#vista-de-página-y-concentración) · [Todas las funciones](../../../docs/features/README.md)

Si ves la barra compacta, abre **Página** para acceder a los márgenes, tamaño de hoja, zoom, exportación y pantalla completa. En ventanas pequeñas el panel derecho se abre sobre el texto. Pulsa **Contraer panel** para cerrarlo antes de seguir escribiendo.

Activa el icono de hoja para ver el documento paginado. Vuelve a pulsarlo para escribir en una superficie continua. El texto es el mismo en las dos vistas. Puedes cambiar de vista y seguir escribiendo donde dejaste el cursor.

- **Hoja.** Elige Carta, A4, Legal o A5. Los márgenes horizontales ajustan ambos lados y los verticales ajustan arriba y abajo. Se expresan en centímetros y actúan dentro de la hoja. Usa Tab para pasar al siguiente control sin perder la selección del texto. Las hojas se reajustan tras una breve pausa. Pulsa Enter en un campo de margen para volver al punto donde escribías. Espera a que cargue la fuente antes de valorar los cortes.
- **Zoom.** Acerca o aleja la vista para trabajar con comodidad. El zoom cambia la representación en pantalla. Para cambiar el tamaño real de las letras utiliza el control de fuente.
- **Papel cálido** suaviza el fondo. **Máquina de escribir** mantiene la línea del cursor en el centro al escribir, al pulsar Enter y al hacer una pausa. Funciona en vista continua y en modo página, incluso si cambias el zoom. El navegador recuerda estas preferencias.
- **Concentración** esconde paneles y herramientas. Usa Esc o vuelve a pulsar el control para recuperarlos. **Pantalla completa** amplía el editor y permite volver con el mismo botón.

Al escribir en capítulos largos, el editor reutiliza las hojas anteriores al cambio. Las líneas se redistribuyen al modificar la fuente, el tamaño de hoja o los márgenes. Evita insertar párrafos vacíos para forzar un corte. Comprueba el resultado final en la vista de impresión.

## Implementación

- [editor/editor-page-sizes.js](../../../src/editor/editor-page-sizes.js)
- [editor/editor-paginate.js](../../../src/editor/editor-paginate.js)
- [editor/writing-modes.js](../../../src/editor/writing-modes.js)
