# Diálogos y corrección tipográfica

[Manual de usuario](../../../USER_MANUAL.md#diálogos-y-corrección-tipográfica) · [Todas las funciones](../README.md)

En **Revisión de estilo → Diálogos**, busca posibles guiones en lugar de rayas, espacios tras la raya inicial o problemas de puntuación y mayúsculas en incisos con verbos de habla frecuentes. Si ves «- Hola. —dijo Ana», revisa si corresponde «—Hola —dijo Ana». Usa **Ir al texto** para decidir en contexto.

**Tipografía** señala signos repetidos, comillas sin pareja en un párrafo y espacios sobrantes. Comprueba si buscas un efecto expresivo o si una cita continúa en otro párrafo.

1. Para espacios repetidos o sobrantes antes de puntuación, pulsa **Vista previa**. Compara el pasaje original y la propuesta.
2. Elige **Cancelar** para conservar el texto o **Aplicar corrección** para modificar solo ese caso. Cuando hay varios estilos dentro de la selección, corrige manualmente en el editor.
3. Si necesitas recuperar el original, abre **Historial / snapshots** y busca **Antes de corregir estilo**. Recuerda que restaurar ese snapshot afecta a todo el libro.

## Implementación

- [ui/style-review.js](../../../src/ui/style-review.js)
- [narrative/style-review.js](../../../src/narrative/style-review.js)
