# Papelera

[Manual de usuario](../../../USER_MANUAL.md#papelera) · [Todas las funciones](../../../docs/features/README.md)

Abre **Papelera** desde la biblioteca o desde Capítulos. Busca el libro, capítulo o escena eliminado y pulsa **Restaurar**. Si también se borró el contenedor, recupera primero el libro, después el capítulo y por último la escena.

**Eliminar definitivamente** borra la entrada sin posibilidad de restaurarla desde la papelera. Otros elementos como notas o tareas no tienen esta vía de recuperación. Antes de una limpieza importante, guarda una versión del libro.

La papelera pertenece al navegador y queda fuera del JSON. Recupera cualquier fragmento que quieras trasladar antes de exportar la biblioteca.

## Implementación

- [domain/recovery.js](../../../src/domain/recovery.js)
- [ui/manuscript-tools.js](../../../src/ui/manuscript-tools.js)
