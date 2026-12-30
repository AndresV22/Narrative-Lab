# Línea de tiempo

[Manual de usuario](../../../USER_MANUAL.md#línea-de-tiempo) · [Todas las funciones](../../../docs/features/README.md)

En **Línea de tiempo → + Evento**, pon un título, describe lo sucedido y asigna un número de **Orden** para situarlo en la lista. Dejar huecos entre números, por ejemplo 10, 20 y 30, facilita insertar un evento intermedio.

Elige una fecha civil o escribe la **Fecha narrativa libre** de tu mundo. Si un respaldo conserva una etiqueta como «Invierno», puedes mantenerla, sustituirla o usar **Quitar fecha** cuando aparezca. Un texto libre puede conservarse aunque el sistema no sepa situarlo en un día concreto.

Selecciona un personaje y pulsa **Vincular**. Quita los vínculos incorrectos y pulsa **Guardar evento**. Para contrastar el evento con una escena selecciónalo también en la ficha de esa escena. Para eliminarlo abre el evento y revisa la confirmación.

## Implementación

- [ui/views/timeline-extras.js](../../../src/ui/views/timeline-extras.js)
- [ui/bindings/timeline.js](../../../src/ui/bindings/timeline.js)
