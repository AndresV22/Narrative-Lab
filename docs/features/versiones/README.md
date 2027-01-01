# Historial de una escena

[Manual de usuario](../../../USER_MANUAL.md#historial-de-una-escena) · [Todas las funciones](../../../docs/features/README.md)

En **Versión elegida**, el texto tachado indica lo que quitaste. En **Actual**, el texto subrayado indica lo que añadiste. Si solo agregaste «verde» a «El bosque», verás una marca únicamente en **Actual**. Al sustituir una palabra, verás las dos marcas juntas al recorrer los cambios.

Usa **Anterior** y **Siguiente** para revisar los cambios. Cuando solo cambian espacios en blanco, **·** representa un espacio, **↵** un salto de línea y **⇥** una tabulación. Son ayudas visuales y no se guardan en tu escena. Activa **Texto completo** para leer sin marcas. Los cambios de formato por sí solos no se cuentan como cambios de texto.

Abre una escena y elige **Historial → Guardar versión** antes de probar otro final. Al empezar a modificar una escena con contenido ya guardado también se conserva el estado anterior.

Selecciona una versión por fecha y título. Compara **Versión elegida** con **Actual** y pulsa **Restaurar versión**. Revisa el título y la fecha en la ventana. **Cancelar** o Esc conserva el texto actual. **Restaurar escena** recupera el título y el texto de esa versión y conserva una copia del estado anterior. Se conservan hasta 20 versiones por escena y viajan en el JSON. Para recuperar varios capítulos juntos consulta las versiones del libro.

## Implementación

- [Comparación por palabras](../../../src/narrative/word-comparison.js)

- [ui/manuscript-tools.js](../../../src/ui/manuscript-tools.js)
- [domain/recovery.js](../../../src/domain/recovery.js)
