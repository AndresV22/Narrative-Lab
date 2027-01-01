# Capítulos y escenas

[Manual de usuario](../../../USER_MANUAL.md#capítulos-y-escenas) · [Todas las funciones](../../../docs/features/README.md)

En **Manuscrito → Capítulos y escenas**, pulsa **+ Capítulo**. Abre su título para ver el objetivo, la lista de escenas y la opción de escribir de corrido. Pulsa la etiqueta **Objetivo del capítulo** para situar el cursor en el campo y anota qué debe cambiar, por ejemplo «Ana decide entrar al faro».

- **Con escenas.** Pulsa **+ Escena** o abre una existente. Escribe su título y contenido. Usa **← Escenas** para volver al capítulo. Las flechas del editor permiten pasar al fragmento vecino.
- **Sin escenas.** Pulsa **Escribir el capítulo completo**. Cuando ya tenga contenido, vuelve con **Editar texto del capítulo**.
- **Combinando ambos.** El texto propio del capítulo va primero y luego sus escenas en orden. Evita copiar la misma introducción en ambos sitios.
- **Lista.** Arrastra una fila a su nueva posición. Usa la cruz para eliminar un capítulo o escena y revisa la confirmación. La papelera permite recuperarlos.
- **Exportar capítulo completo.** Selecciona las opciones de títulos y objetivos y elige un formato. Para compartir una sola escena usa **Exportar** dentro del editor.

Alterna **Lista**, **Explorador** y **Escaleta** para trabajar sobre los mismos contenidos. El navegador recuerda la vista elegida.

## Implementación

- [ui/views/chapters-scenes.js](../../../src/ui/views/chapters-scenes.js)
- [ui/bindings/scene.js](../../../src/ui/bindings/scene.js)
