# Rachas de escritura

[Manual de usuario](../../../USER_MANUAL.md#rachas-de-escritura) · [Todas las funciones](../README.md)

Activa **Mostrar rachas de escritura en el resumen** en **Planificación → Configuración** y pulsa **Guardar planificación**. El resumen mostrará tu racha actual y la mejor del libro. Esta opción viene desactivada.

Cuenta cada día previsto en el que sumaste palabras para la meta, aunque escribieras menos de lo planeado. Los descansos y las vacaciones se saltan. Si escribes el viernes y el lunes y descansas el fin de semana, llevas dos días consecutivos. Tienes todo el día de hoy para continuar la racha.

El cálculo usa los días habituales, las excepciones semanales y los descansos configurados. Cambiar el horario o editar sesiones anteriores puede modificar el resultado.

## Implementación

- [domain/writing-activity.js](../../../src/domain/writing-activity.js)
- [domain/writing-schedule.js](../../../src/domain/writing-schedule.js)
- [ui/writing-plan.js](../../../src/ui/writing-plan.js)
