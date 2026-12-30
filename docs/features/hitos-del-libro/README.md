# Hitos del libro

[Manual de usuario](../../../USER_MANUAL.md#hitos-del-libro) · [Todas las funciones](../README.md)

En **Planificación → Hitos**, pulsa **Nuevo hito**. Dale un nombre, añade una fecha si te interesa y pulsa **Guardar hito**. El resumen muestra el primer hito pendiente, priorizando las fechas más cercanas.

- Para «Revisar el primer acto», deja **Palabras del manuscrito** en 0. Usa **Completar** y **Reabrir** para cambiar el estado.
- Para «Llegar a 10.000 palabras», introduce 10000. El hito se cumple al alcanzar esa extensión real del libro y vuelve a pendiente si el texto se acorta por debajo de ella.

Puedes editar los hitos y eliminarlos con confirmación. El respaldo JSON incluye los hitos, sus fechas y el estado de los manuales.

## Implementación

- [domain/writing-plan.js](../../../src/domain/writing-plan.js)
- [ui/writing-milestones.js](../../../src/ui/writing-milestones.js)
- [narrative/export.js](../../../src/narrative/export.js)
