# Historial y snapshots del libro

[Manual de usuario](../../../USER_MANUAL.md#historial-y-snapshots-del-libro) · [Todas las funciones](../../../docs/features/README.md)

Para activar **Comparar**, guarda al menos dos versiones y selecciona una distinta en cada lista.

Un **snapshot** es una copia de un libro en un momento concreto. Úsalo antes de una reescritura amplia. Con el libro abierto pulsa **Guardar snapshot** en la cabecera o entra en **Historial / snapshots**, escribe un nombre reconocible y guarda. En Ajustes puedes programar versiones automáticas del libro abierto.

1. En **Comparar snapshots** selecciona dos versiones distintas como A y B. Pulsa **Comparar** para revisar diferencias de palabras, estructura y capítulos modificados.
2. Guarda el trabajo actual y elige **Restaurar…** en la versión que buscas. La confirmación sustituye el libro actual y conserva una versión **Antes de restaurar**.
3. Elimina versiones antiguas solo si ya no las necesitas. Eliminar un snapshot es definitivo.

Los snapshots permanecen en el mismo espacio de trabajo. Para conservarlos fuera del dispositivo descarga un respaldo JSON.

## Implementación

- [ui/bindings/snapshots.js](../../../src/ui/bindings/snapshots.js)
- [narrative/snapshot-diff.js](../../../src/narrative/snapshot-diff.js)
