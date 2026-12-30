# Tableros Kanban

[Manual de usuario](../../../USER_MANUAL.md#tableros-kanban) · [Todas las funciones](../../../docs/features/README.md)

Un tablero organiza tareas de trabajo. Cada libro puede tener varios, por ejemplo «Investigación» y «Revisión final».

1. Abre **Kanban → + Nuevo tablero**. Ponle nombre y ábrelo. Puedes modificar el título desde la lista o dentro del tablero.
2. Usa **+ Columna** y nombra las etapas, por ejemplo «Pendiente», «En curso» y «Hecho». Arrastra el asa de una columna al espacio entre otras para reordenarlas.
3. Añade una **+ Tarea** en la columna inicial. Abre la tarjeta y completa título, descripción, inicio, fin estimado y color de fondo. Puedes quitar el color. Guarda o cancela la edición.
4. Arrastra las tareas entre columnas o dentro de una misma columna. Desplázate horizontalmente si el tablero es ancho. **← Tableros** vuelve a la lista.

Mover una tarea a «Hecho» es independiente del estado de una escena. Antes de eliminar una columna mueve las tarjetas que quieras conservar. Eliminar la columna también borra sus tareas. Revisa igualmente el nombre antes de eliminar un tablero.

## Implementación

- [ui/views/kanban.js](../../../src/ui/views/kanban.js)
- [ui/bindings/kanban.js](../../../src/ui/bindings/kanban.js)
