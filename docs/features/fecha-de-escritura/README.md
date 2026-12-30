# Fecha objetivo y descansos

[Manual de usuario](../../../USER_MANUAL.md#fecha-objetivo-y-descansos) · [Todas las funciones](../README.md)

En **Planificación → Configuración**, elige **Con fecha objetivo**, indica la extensión prevista y el último día para escribir. Marca tus días habituales. Usa **Añadir descanso** para excluir vacaciones, incluidos ambos extremos del intervalo. Guarda la planificación.

Si faltan 1.200 palabras y hay cuatro días de trabajo disponibles, el resumen sugerirá 300 para hoy. La cifra se recalcula con lo que queda del manuscrito y los días disponibles. Las metas de actividad permanecen independientes. Si ya no quedan días, ajusta el plazo o los descansos.

Elige **A mi ritmo** para trabajar sin fecha límite. Se usa la meta diaria o, si vale 0, la semanal repartida entre los días habituales.

## Implementación

- [domain/writing-schedule.js](../../../src/domain/writing-schedule.js)
- [ui/writing-plan.js](../../../src/ui/writing-plan.js)
