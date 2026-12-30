# Autoguardado y conflictos

[Manual de usuario](../../../USER_MANUAL.md#autoguardado-y-conflictos) · [Todas las funciones](../../../docs/features/README.md)

El espacio de trabajo o **workspace** es el conjunto de tus libros y tu perfil. Se guarda en el almacenamiento local del navegador. Comprueba el indicador de la cabecera antes de cerrar.

El autoguardado espera la pausa indicada en Ajustes. Si escribes sin parar, intenta guardar cada 10 segundos o al cumplirse el intervalo configurado si es mayor. También lo intenta al ocultar la pestaña. Para solicitarlo ahora pulsa **Ctrl o ⌘ + S**. Un cierre brusco puede perder cambios pendientes.

**Si hay un conflicto entre pestañas**, evita seguir editando en las dos. La aplicación bloquea la sobrescritura de una versión más reciente. Descarga el respaldo de los cambios pendientes antes de recargar. Después importa con nuevos identificadores para comparar ambas copias.

Si el guardado falla, mantén abierta la sesión, intenta descargar el JSON y comprueba el espacio disponible. Evita borrar los datos del sitio para solucionar un error de guardado.

## Implementación

- [application/autosave.js](../../../src/application/autosave.js)
- [infrastructure/workspace-repository.js](../../../src/infrastructure/workspace-repository.js)
