# Copiar y pegar con formato

[Manual de usuario](../../../USER_MANUAL.md#copiar-y-pegar-con-formato) · [Todas las funciones](../../../docs/features/README.md)

Selecciona el pasaje y utiliza **Ctrl o ⌘ + C**. Abre otra escena o capítulo, sitúa el cursor en el destino y pulsa **Ctrl o ⌘ + V**. Para trasladar una lista o una cita completa, incluye todos sus párrafos en la selección.

Entre editores de la aplicación se conservan fuente, tamaño, color, énfasis, títulos, citas, listas, alineación, interlineado y sangrías. Puedes pasar de vista continua a hojas. Los cortes visuales de página se reúnen al copiar.

Las anotaciones siguen en el original. Para señalar la copia vuelve a seleccionarla y elige **Comentar** o **Guardar en frases destacadas**. Si pasas por una aplicación de texto plano o copias desde la lectura, puede perderse el formato. Para descartar los estilos tras pegar utiliza **Borrar formato**.

## Implementación

- [editor/clipboard.js](../../../src/editor/clipboard.js)
- [editor/clear-format.js](../../../src/editor/clear-format.js)
