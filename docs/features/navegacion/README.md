# Paneles y navegación

[Manual de usuario](../../../USER_MANUAL.md#paneles-y-navegación) · [Todas las funciones](../../../docs/features/README.md)

La barra de navegación cambia según estés en la biblioteca o dentro de un libro. **Biblioteca** vuelve al conjunto de obras. En un libro, pulsa el título de un grupo para plegarlo. Manuscrito, Universo, Planificación, Recursos, Revisión, Publicación y Guía agrupan las tareas. En la barra expandida, pasa el cursor sobre una herramienta o recórrela con Tab. Pulsa la chincheta para fijar un acceso bajo Inicio. Para quitarlo, pulsa la chincheta junto al acceso fijado o en su grupo original. El botón **×** del aviso de respaldo lo oculta durante 14 días sin registrar una descarga.

- **Cabecera.** Busca contenido, cambia de tema, abre acciones rápidas, comprueba el guardado o entra en Ajustes y Autor. Con un libro abierto también puedes guardar una versión del libro.
- **Centro.** Aquí se abre la sección elegida. Si un formulario ofrece **Guardar**, úsalo antes de cambiar de vista. Guardar el espacio de trabajo no confirma un formulario pendiente.
- **Laterales.** En ventanas estrechas la barra izquierda se contrae automáticamente. Usa las flechas para desplegarla o volver a los iconos. Al ampliar la ventana se recupera tu preferencia de escritorio. En escritorio, arrastra el separador o enfócalo y usa las flechas. Un doble clic recupera el ancho inicial. El panel de información depende del espacio y del libro abierto. Con **Paneles** puedes intercambiar los lados.
- **Teclado.** Tab y Mayús + Tab recorren los controles. En los diálogos usa el botón de cierre o Esc. Si quieres conservar una edición, confírmala antes de cerrar.

Si no encuentras una herramienta, abre las acciones rápidas con **Ctrl o ⌘ + K**, escribe parte del nombre, recorre las opciones con las flechas y confirma con Enter. Puedes guardar, descargar el respaldo actual o la versión anterior, buscar en la biblioteca y abrir Ajustes. Con un libro abierto también aparecen sus secciones y, al escribir, los modos del editor.

## Implementación

- [ui/ui-shell.js](../../../src/ui/ui-shell.js)
- [ui/panel-widths.js](../../../src/ui/panel-widths.js)
- [ui/workspace-controls.js](../../../src/ui/workspace-controls.js)
