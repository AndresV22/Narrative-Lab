# Reorganizar el manuscrito

[Manual de usuario](../../../USER_MANUAL.md#reorganizar-el-manuscrito) · [Todas las funciones](../../../docs/features/README.md)

Abre **•••** o el menú contextual de una fila. Las opciones dependen del fragmento y de su posición. Las operaciones de reestructuración guardan una versión previa en Historial. Comprueba el resultado antes de seguir escribiendo.

- **Duplicar** crea una copia para probar otra versión. Comprueba si quieres que ambas figuren en la obra.
- **Dividir en el cursor** aparece en el editor. Coloca el cursor donde empezará la segunda parte. Al dividir el texto de un capítulo, sus escenas pasan a la segunda parte.
- **Fusionar con…** une el fragmento al siguiente del mismo nivel y conserva el primer título. Revisa el nombre del destino y confirma.
- **Mover escena a…** cambia su capítulo. **Nuevo capítulo desde esta escena** abre una división a partir de esa posición. **Convertir en capítulo** da a la escena su propio capítulo.
- **Convertir texto en escena** permite pasar de un capítulo escrito de corrido a una estructura por escenas.
- **Excluir de la exportación** conserva el contenido. En un capítulo se aplica al libro completo. En una escena se aplica al capítulo y al libro. Desmarca la opción para volver a incluirlo.

## Implementación

- [domain/structure.js](../../../src/domain/structure.js)
- [ui/bindings/organization.js](../../../src/ui/bindings/organization.js)
