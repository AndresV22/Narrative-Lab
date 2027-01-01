# Línea de tiempo

[Manual de usuario](../../../USER_MANUAL.md#línea-de-tiempo) · [Todas las funciones](../../../docs/features/README.md)

Al crear o editar, escribe en el título junto a la tarjeta. Puedes añadir hora inicial, fecha final y hora final. Si el final es anterior al inicio, se conserva el último intervalo válido. Para una llamada de 23:50 a 00:10, indica como fecha final el día siguiente. El orden manual se conserva en eventos sin hora. Entre eventos del mismo día con hora se muestran primero los más tempranos. Pulsa **Guardar evento** para volver a la tarjeta.

Busca un nombre, marca a la persona y repite la búsqueda. Puedes escribir «Lia» para encontrar a «Lía». **Fuera del filtro** muestra las personas que ya marcaste y que la búsqueda actual oculta. Borra el filtro para revisar o desmarcar casillas. **Vincular seleccionados** incluye todas las personas marcadas. **Quitar** desvincula solo a esa persona.

En **Línea de tiempo → + Evento**, pon un título, describe lo sucedido y asigna un número de **Orden** para situarlo en la lista. Dejar huecos entre números, por ejemplo 10, 20 y 30, facilita insertar un evento intermedio.

Puedes usar **Fecha** y **Fecha narrativa libre** juntas o por separado. Por ejemplo, escribe 10/05/2200 y «Primera marea». La tarjeta muestra ambas. **Quitar fecha narrativa** conserva la fecha civil y borrar la fecha civil conserva el texto libre. Los respaldos anteriores mantienen etiquetas como «Invierno».

Quita los vínculos incorrectos y pulsa **Guardar evento**. Para contrastar el evento con una escena selecciónalo también en la ficha de esa escena. Para eliminarlo abre el evento y revisa la confirmación.

## Implementación

- [ui/views/timeline-extras.js](../../../src/ui/views/timeline-extras.js)
- [ui/bindings/timeline.js](../../../src/ui/bindings/timeline.js)
