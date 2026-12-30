# Previsión de escritura

[Manual de usuario](../../../USER_MANUAL.md#previsión-de-escritura) · [Todas las funciones](../README.md)

En **Planificación → Resumen** compara el final previsto según tu plan con la estimación basada en tu ritmo reciente. Para la primera fecha se respetan los días de escritura y las vacaciones. Para la segunda se divide el avance neto registrado entre los días naturales desde la primera sesión de los últimos 28 días, incluidos los descansos.

Si quedan 3.000 palabras y avanzas 300 netas al día, la estimación es de diez días. Es orientativa, sobre todo con pocas sesiones. Se necesita una extensión objetivo y un avance neto positivo para ver la previsión reciente.

## Implementación

- [domain/writing-schedule.js](../../../src/domain/writing-schedule.js)
- [ui/writing-plan.js](../../../src/ui/writing-plan.js)
