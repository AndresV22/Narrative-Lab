# Balance de palabras

[Manual de usuario](../../../USER_MANUAL.md#balance-de-palabras) · [Todas las funciones](../README.md)

Abre **Planificación → Resumen → Balance de hoy**. Las palabras netas son las escritas más las pegadas menos las eliminadas. Por ejemplo, 100 escritas, 30 pegadas y 10 eliminadas dan 120 netas. Por defecto solo 100 cuentan para las metas. Activa **Contar también las palabras pegadas para las metas** en **Configuración** para que cuenten 130.

Se comparan las palabras antes y después de editar. Alargar una palabra o cambiar su formato no añade otra. Deshacer y rehacer ajustan el registro original. Eliminar escenas o capítulos registra las palabras eliminadas. Organizar escenas, importar un libro o restaurar una versión no se registra como escritura.

La extensión del manuscrito refleja el texto actual, incluidos prólogo y epílogo. Puede diferir del balance de sesiones si has restaurado texto, trabajado con el registro desactivado o anotado trabajo externo.

## Implementación

- [domain/word-delta.js](../../../src/domain/word-delta.js)
- [application/writing-tracker.js](../../../src/application/writing-tracker.js)
- [editor/editor.js](../../../src/editor/editor.js)
- [core/utils.js](../../../src/core/utils.js)
